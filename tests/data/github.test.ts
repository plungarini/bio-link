import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiGithubRepository, fallbackProfile, fallbackRepo } from '../../src/data/github';

const user = { login: 'someone', name: 'Some One', bio: 'Bio', public_repos: 3 };

function repositoryFor(answer: (url: string) => Response) {
	return createApiGithubRepository({
		user: 'someone',
		repo: 'apps',
		fetcher: async (url) => answer(url),
	});
}

const failure = () => new Response('limit', { status: 403 });

afterEach(() => vi.restoreAllMocks());

describe('createApiGithubRepository', () => {
	it('sums the stars of the owned repositories', async () => {
		const repository = repositoryFor((url) =>
			Response.json(url.includes('/repos?') ? [{ stargazers_count: 2 }, {}] : user),
		);
		const profile = await repository.getProfile();
		expect(profile).toMatchObject({ name: 'Some One', stars: 2 });
		expect(repository.isFallback(profile)).toBe(false);
	});

	it('keeps the profile when only the repository list fails', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = repositoryFor((url) =>
			url.includes('/repos?') ? failure() : Response.json(user),
		);
		const profile = await repository.getProfile();
		expect(profile).toMatchObject({ name: 'Some One', repos: 3 });
		expect(profile.stars).toBeUndefined();
		expect(repository.isFallback(profile)).toBe(false);
		expect(warn).toHaveBeenCalledTimes(1);
	});

	it('marks the committed stand-ins as fallback', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = repositoryFor(failure);
		const profile = await repository.getProfile();
		const repo = await repository.getRepo();
		expect(profile.login).toBe('someone');
		expect(repo.name).toBe('apps');
		expect(repository.isFallback(profile)).toBe(true);
		expect(repository.isFallback(repo)).toBe(true);
	});
});

describe('repository dates', () => {
	it('reads created and pushed dates, and drops one that is not a date', async () => {
		const repo = { name: 'apps', language: 'JavaScript', created_at: '2025-01-02T03:04:05Z', pushed_at: 'soon' };
		const repository = repositoryFor((url) => Response.json(url.includes('/repos/') ? repo : user));
		const loaded = await repository.getRepo();
		expect(loaded).toMatchObject({ language: 'JavaScript', createdAt: '2025-01-02T03:04:05Z' });
		expect(loaded.pushedAt).toBeUndefined();
	});
});

describe('createApiGithubRepository with a seed', () => {
	it('answers the seeds at once while the live data loads, and they are not the fallback', async () => {
		const profile = { ...fallbackProfile('someone'), name: 'Seeded' };
		const repo = { ...fallbackRepo('someone', 'apps'), description: 'Seeded repo' };
		const fetcher = vi.fn(() => new Promise<Response>(() => {}));
		const repository = createApiGithubRepository({ user: 'someone', repo: 'apps', seed: { profile, repo }, fetcher });
		expect(await repository.getProfile()).toBe(profile);
		expect(await repository.getRepo()).toBe(repo);
		expect(repository.isFallback(profile)).toBe(false);
		expect(repository.isFallback(repo)).toBe(false);
	});
});
