import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	buildSeed,
	seedSourcesFrom,
	seedStartupData,
	trimRepo,
	trimRepos,
	trimUser,
} from '../../scripts/seed-startup-data.mjs';

const SOURCE = `export const SITE = {
	github: { user: 'someone', appsRepo: 'apps' },
	statsUrl: 'https://stats.example.dev/public',
	other: 1,
};`;

type Init = RequestInit;
const NOW = () => new Date('2026-12-22T10:00:00.000Z');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.restoreAllMocks());

describe('seedSourcesFrom', () => {
	it('reads the stats address, the GitHub user and the apps repo', () => {
		expect(seedSourcesFrom(SOURCE)).toEqual({
			statsUrl: 'https://stats.example.dev/public',
			user: 'someone',
			repo: 'apps',
		});
	});

	it('reads the real config', () => {
		const real = seedSourcesFrom(readFileSync(new URL('../../src/config/site.ts', import.meta.url), 'utf8'));
		expect(real.statsUrl).toMatch(/^https:\/\//);
		expect(real.user.length).toBeGreaterThan(0);
		expect(real.repo.length).toBeGreaterThan(0);
	});

	it('throws a clear error when a value is missing', () => {
		expect(() => seedSourcesFrom('export const SITE = {};')).toThrow('SITE.statsUrl');
	});
});

describe('trimming', () => {
	it('keeps only the user fields the parser reads', () => {
		expect(trimUser({ login: 'a', followers: 2, id: 9, email: 'x' })).toMatchObject({ login: 'a', followers: 2 });
		expect(trimUser({ login: 'a', id: 9 })).not.toHaveProperty('id');
		expect(trimUser([])).toBeUndefined();
	});

	it('keeps only the star count of each owned repo', () => {
		expect(trimRepos([{ stargazers_count: 4, name: 'a' }, null])).toEqual([{ stargazers_count: 4 }]);
		expect(trimRepos({ message: 'rate limited' })).toBeUndefined();
	});

	it('keeps only the repo fields the parser reads', () => {
		const repo = trimRepo({ name: 'r', html_url: 'u', owner: { avatar_url: 'a', login: 'l' }, id: 1, stargazers_count: 2 });
		expect(repo).toMatchObject({ name: 'r', html_url: 'u', owner: { avatar_url: 'a' }, stargazers_count: 2 });
		expect(repo).not.toHaveProperty('id');
		expect(repo?.owner).not.toHaveProperty('login');
		expect(trimRepo('nope')).toBeUndefined();
	});
});

describe('buildSeed', () => {
	const route = (url: string) => {
		if (!url.includes('api.github.com')) return json({ apps: 3 });
		if (url.includes('/repos?')) return json([{ stargazers_count: 5, name: 'x' }]);
		if (url.includes('/repos/')) return json({ name: 'apps', stargazers_count: 1, owner: { avatar_url: 'a' }, extra: 1 });
		return json({ login: 'someone', followers: 7, extra: 1 });
	};

	it('saves all four parts and sends the token only to GitHub', async () => {
		const fetcher = vi.fn(async (url: string, _init?: Init) => route(url));
		const seed = await buildSeed({
			statsUrl: 'https://stats.example.dev/public',
			user: 'someone',
			repo: 'apps',
			token: 'secret',
			fetcher,
			now: NOW,
		});
		expect(seed.takenAt).toBe('2026-12-22T10:00:00.000Z');
		expect(seed.stats).toEqual({ apps: 3 });
		expect(seed.githubUser).toMatchObject({ login: 'someone', followers: 7 });
		expect(seed.githubRepos).toEqual([{ stargazers_count: 5 }]);
		expect(seed.githubRepo).toMatchObject({ name: 'apps', stargazers_count: 1 });
		const urls = fetcher.mock.calls.map(([url]) => url);
		expect(urls).toContain('https://api.github.com/users/someone');
		expect(urls).toContain('https://api.github.com/users/someone/repos?per_page=100&type=owner');
		expect(urls).toContain('https://api.github.com/repos/someone/apps');
		const github = fetcher.mock.calls.find(([url]) => url.includes('api.github.com'));
		expect(new Headers(github?.[1]?.headers).get('authorization')).toBe('Bearer secret');
		expect(fetcher.mock.calls.find(([url]) => !url.includes('api.github.com'))?.[1]?.headers).toBeUndefined();
	});

	it('sends no authorization without a token', async () => {
		const fetcher = vi.fn(async (_url: string, _init?: Init) => json([]));
		await buildSeed({ statsUrl: 'https://s.dev/p', user: 'u', repo: 'r', fetcher, now: NOW });
		for (const [, init] of fetcher.mock.calls.slice(1)) {
			expect(new Headers(init?.headers).has('authorization')).toBe(false);
		}
	});

	it('leaves out a part that failed, answered non-2xx or was not JSON, without printing the token', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const fetcher = vi.fn(async (url: string) =>
			url.includes('api.github.com') ? json({}, 403) : new Response('<html>', { status: 200 }),
		);
		const seed = await buildSeed({
			statsUrl: 'https://stats.example.dev/public',
			user: 'someone',
			repo: 'apps',
			token: 'secret',
			fetcher,
			now: NOW,
		});
		expect(seed).toEqual({ takenAt: '2026-12-22T10:00:00.000Z' });
		const printed = warn.mock.calls.flat().join(' ');
		expect(printed).not.toContain('secret');
		expect(printed).not.toContain('stats.example.dev');
	});

	it('keeps the parts that worked when one failed', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const fetcher = async (url: string) => (url.includes('/repos/') ? json({}, 500) : route(url));
		const seed = await buildSeed({ statsUrl: 'https://s.dev/p', user: 'someone', repo: 'apps', fetcher, now: NOW });
		expect(seed).not.toHaveProperty('githubRepo');
		expect(seed).toHaveProperty('githubUser');
		expect(seed).toHaveProperty('stats');
	});
});

describe('seedStartupData', () => {
	it('writes the file and never throws when every fetch fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		const write = vi.fn();
		const seed = await seedStartupData({
			readSource: () => SOURCE,
			write,
			fetcher: async () => {
				throw new Error('offline');
			},
			now: NOW,
		});
		expect(seed).toEqual({ takenAt: '2026-12-22T10:00:00.000Z' });
		expect(JSON.parse(write.mock.calls[0]![0])).toEqual(seed);
		expect(log).toHaveBeenCalledWith('seed: saved no data');
	});

	it('still writes takenAt when the config cannot be read', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const write = vi.fn();
		await seedStartupData({ readSource: () => 'nothing', write, fetcher: vi.fn(), now: NOW });
		expect(JSON.parse(write.mock.calls[0]![0])).toEqual({ takenAt: '2026-12-22T10:00:00.000Z' });
	});

	it('does not throw when the write fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		await expect(
			seedStartupData({
				readSource: () => SOURCE,
				write: () => {
					throw new Error('disk full');
				},
				fetcher: async () => json({}),
				now: NOW,
			}),
		).resolves.toBeDefined();
	});
});
