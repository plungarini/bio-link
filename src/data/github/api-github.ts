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
	fetcher?: FetchLike;
	now?: () => number;
}

export function createApiGithubRepository(options: ApiGithubOptions): GithubRepository {
	const { user, repo, token, fetcher, now } = options;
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
	const cached = <T>(load: () => Promise<T>) =>
		createCachedValue({
			load: warnOnFailure('github', load),
			ttlMs: 60 * 60_000,
			maxStaleMs: 24 * 60 * 60_000,
			retryMs: 5 * 60_000,
			...(now && { now }),
		});

	const profile = cached(async () => {
		const [data, repos] = await Promise.all([
			get(`users/${user}`),
			get(`users/${user}/repos?per_page=100&type=owner`),
		]);
		return parseProfile(data, repos, fallbackProfile(user));
	});
	const appsRepo = cached(async () =>
		parseRepo(await get(`repos/${user}/${repo}`), fallbackRepo(user, repo)),
	);

	return {
		getProfile: async () => (await profile.get()) ?? fallbackProfile(user),
		getRepo: async () => (await appsRepo.get()) ?? fallbackRepo(user, repo),
	};
}
