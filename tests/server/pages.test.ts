import { describe, expect, it } from 'vitest';
import type { GithubProfile, GithubRepo } from '../../src/core/github';
import { createDefaultContentRepository } from '../../src/data/content';
import { readDefaultSnapshot } from '../../src/data/stats';
import { createAppPageLoader } from '../../src/server/pages/app';
import { createAppsPageLoader } from '../../src/server/pages/apps';
import { createCatalogLoader } from '../../src/server/pages/catalog';
import { createHomePageLoader } from '../../src/server/pages/home';

const content = createDefaultContentRepository();
const snapshot = readDefaultSnapshot();
const profile: GithubProfile = { login: 'a', name: 'A', bio: 'B' };
const repo: GithubRepo = { owner: 'a', name: 'b', description: '', language: '', url: '' };

const stats = (fallback: boolean) => ({
	getSnapshot: async () => snapshot,
	isFallback: () => fallback,
});
const github = (fallback: boolean) => ({
	getProfile: async () => profile,
	getRepo: async () => repo,
	isFallback: () => fallback,
});
const hubUrl = 'https://hub.example.com/';

describe('page loaders', () => {
	it('are degraded while GitHub data is the fallback', async () => {
		for (const fallback of [true, false]) {
			const sources = { content, stats: stats(false), github: github(fallback), hubUrl };
			expect((await createHomePageLoader(sources)()).degraded).toBe(fallback);
			expect((await createAppsPageLoader(sources)()).degraded).toBe(fallback);
		}
	});

	it('are degraded while stats are the fallback', async () => {
		const sources = { content, stats: stats(true), github: github(false), hubUrl };
		expect((await createAppsPageLoader(sources)()).degraded).toBe(true);
		expect((await createCatalogLoader(sources)()).degraded).toBe(true);
	});

	it('finds one app by the slug of the catalog', async () => {
		const load = createAppPageLoader({ content, stats: stats(false), hubUrl });
		const { app, socialLinks, degraded } = await load('birdie');
		expect(app?.packageId).toBe('com.plungarini.birdie');
		expect(socialLinks.length).toBeGreaterThan(0);
		expect(degraded).toBe(false);
		expect((await load('nothing-here')).app).toBeUndefined();
	});
});
