import type { GithubProfile, GithubRepo } from '../../core/github';
import { createCachedValue } from '../cache';
import { fetchJson, warnOnFailure } from '../http';
import type { FetchLike } from '../http';
import { fallbackProfile, fallbackRepo } from './fallback';
import { parseProfile, parseRepo } from './parse-github';
import type { GithubRepository } from './repository';

export interface ApiGithubOptions {
	user: string;
	repo: string;
	token?: string | undefined;
	/** Build-time values: they answer at once while the live ones load. Not the fallback. */
	seed?: { profile?: GithubProfile; repo?: GithubRepo };
	fetcher?: FetchLike;
	now?: () => number;
}

export function createApiGithubRepository(options: ApiGithubOptions): GithubRepository {
	const { user, repo, token, seed, fetcher, now } = options;
	const headers = {
		accept: 'application/vnd.github+json',
		'user-agent': 'bio-link',
		...(token && { authorization: `Bearer ${token}` }),
	};
	const get = (path: string) =>
		fetchJson(`https://api.github.com/${path}`, {
			timeoutMs: 2000,
			headers,
			...(fetcher && { fetcher }),
		});
	// The long retry keeps a rate limited anonymous caller from asking on every request.
	const cached = <T>(load: () => Promise<T>, seeded?: T) =>
		createCachedValue({
			load: warnOnFailure('github', load),
			ttlMs: 60 * 60_000,
			maxStaleMs: 24 * 60 * 60_000,
			retryMs: 5 * 60_000,
			...(seeded !== undefined && { seed: seeded }),
			...(now && { now }),
		});

	const defaultProfile = fallbackProfile(user);
	const defaultRepo = fallbackRepo(user, repo);
	// Only feeds the star sum, so its failure must not cost the profile.
	const listRepos = warnOnFailure('github', () =>
		get(`users/${user}/repos?per_page=100&type=owner`),
	);
	const profile = cached(async () => {
		const [data, repos] = await Promise.allSettled([get(`users/${user}`), listRepos()]);
		if (data.status === 'rejected') throw data.reason;
		const owned = repos.status === 'fulfilled' ? repos.value : undefined;
		return parseProfile(data.value, owned, defaultProfile);
	}, seed?.profile);
	const appsRepo = cached(async () =>
		parseRepo(await get(`repos/${user}/${repo}`), defaultRepo),
		seed?.repo,
	);

	return {
		getProfile: async () => (await profile.get()) ?? defaultProfile,
		getRepo: async () => (await appsRepo.get()) ?? defaultRepo,
		isFallback: (value) => value === defaultProfile || value === defaultRepo,
	};
}
