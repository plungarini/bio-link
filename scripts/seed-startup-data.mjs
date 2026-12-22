// Saves the live stats and the GitHub payloads at build time, so the server starts from real data instead of
// waiting for the upstreams on its first request. It never fails the build: every problem is one warning.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TIMEOUT_MS = 8_000;
const SEED_FILE = fileURLToPath(new URL('../src/config/generated/startup-data.json', import.meta.url));
const KEYS = ['stats', 'githubUser', 'githubRepos', 'githubRepo'];

/** The addresses and names in `SITE`, read as text because this script runs without the TypeScript build. */
export function seedSourcesFrom(source) {
	const statsUrl = /export const SITE = \{[\s\S]*?\bstatsUrl:\s*'(https:\/\/[^']+)'/.exec(source)?.[1];
	const user = /export const SITE = \{[\s\S]*?\bgithub:\s*\{[^}]*?\buser:\s*'([^']+)'/.exec(source)?.[1];
	const repo = /export const SITE = \{[\s\S]*?\bgithub:\s*\{[^}]*?\bappsRepo:\s*'([^']+)'/.exec(source)?.[1];
	if (!statsUrl) throw new Error('SITE.statsUrl was not found in src/config/site.ts');
	if (!user) throw new Error('SITE.github.user was not found in src/config/site.ts');
	if (!repo) throw new Error('SITE.github.appsRepo was not found in src/config/site.ts');
	return { statsUrl, user, repo };
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Only the fields parseProfile reads from users/<user>. */
export function trimUser(user) {
	if (!isObject(user)) return undefined;
	const { login, name, bio, avatar_url, public_repos, followers, following } = user;
	return { login, name, bio, avatar_url, public_repos, followers, following };
}

/** Only the field parseProfile reads from each owned repo. */
export function trimRepos(repos) {
	if (!Array.isArray(repos)) return undefined;
	return repos.filter(isObject).map(({ stargazers_count }) => ({ stargazers_count }));
}

/** Only the fields parseRepo reads from repos/<user>/<repo>. */
export function trimRepo(repo) {
	if (!isObject(repo)) return undefined;
	const { name, description, language, html_url, owner, stargazers_count, forks_count, open_issues_count, created_at, pushed_at } = repo;
	return {
		name,
		description,
		language,
		html_url,
		owner: { avatar_url: isObject(owner) ? owner.avatar_url : undefined },
		stargazers_count,
		forks_count,
		open_issues_count,
		created_at,
		pushed_at,
	};
}

/** The JSON body of a 2xx answer, or undefined. A failure is reported by label only: no address, no token. */
async function fetchJson(fetcher, label, url, headers) {
	try {
		const response = await fetcher(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
		if (!response.ok) throw new Error(`answered ${response.status}`);
		return await response.json();
	} catch (error) {
		console.warn(`seed: ${label} skipped (${error instanceof Error ? error.message : 'failed'})`);
		return undefined;
	}
}

/** Builds the seed document. Each part is left out when its fetch failed. */
export async function buildSeed({ statsUrl, user, repo, token, fetcher = fetch, now = () => new Date() }) {
	const headers = {
		accept: 'application/vnd.github+json',
		'user-agent': 'bio-link',
		...(token && { authorization: `Bearer ${token}` }),
	};
	const name = encodeURIComponent(user);
	const [stats, githubUser, githubRepos, githubRepo] = await Promise.all([
		fetchJson(fetcher, 'stats', statsUrl),
		fetchJson(fetcher, 'github user', `https://api.github.com/users/${name}`, headers),
		fetchJson(fetcher, 'github repos', `https://api.github.com/users/${name}/repos?per_page=100&type=owner`, headers),
		fetchJson(fetcher, 'github repo', `https://api.github.com/repos/${name}/${encodeURIComponent(repo)}`, headers),
	]);
	const parts = {
		stats: stats === null ? undefined : stats,
		githubUser: trimUser(githubUser),
		githubRepos: trimRepos(githubRepos),
		githubRepo: trimRepo(githubRepo),
	};
	for (const [key, value] of Object.entries(parts)) {
		if (value === undefined && key !== 'stats' && { githubUser, githubRepos, githubRepo }[key] !== undefined) {
			console.warn(`seed: ${key} skipped (unexpected shape)`);
		}
	}
	return {
		takenAt: now().toISOString(),
		...Object.fromEntries(Object.entries(parts).filter(([, value]) => value !== undefined)),
	};
}

/** Runs the whole step and never throws: the file is written even with only `takenAt`. */
export async function seedStartupData({
	readSource = () => readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8'),
	write = (text) => {
		mkdirSync(dirname(SEED_FILE), { recursive: true });
		writeFileSync(SEED_FILE, text);
	},
	fetcher = fetch,
	now = () => new Date(),
	token = process.env.GITHUB_TOKEN,
} = {}) {
	let seed = { takenAt: now().toISOString() };
	try {
		const { statsUrl, user, repo } = seedSourcesFrom(readSource());
		seed = await buildSeed({ statsUrl, user, repo, token, fetcher, now });
	} catch (error) {
		console.warn(`seed: ${error instanceof Error ? error.message : 'failed'}`);
	}
	try {
		write(`${JSON.stringify(seed, null, '\t')}\n`);
		const saved = KEYS.filter((key) => key in seed);
		console.log(`seed: saved ${saved.length > 0 ? saved.join(', ') : 'no data'}`);
	} catch (error) {
		console.warn(`seed: not written (${error instanceof Error ? error.message : 'failed'})`);
	}
	return seed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	seedStartupData().finally(() => {
		process.exitCode = 0;
	});
}
