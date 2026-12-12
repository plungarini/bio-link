import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiStatsRepository, parseSnapshot } from '../../src/data/stats';

const app = {
	package_id: 'com.example.one',
	name: 'One',
	tagline: 'First',
	category: ['Education'],
	created_at: '2026-04-23T15:33:26.398Z',
	assets: { icon: 'https://cdn.example.com/one.svg' },
	stats: { install_count: 2578, like_count: 177, page_view_count: 900, wau: 53 },
};

afterEach(() => vi.restoreAllMocks());

describe('parseSnapshot', () => {
	it('maps the API fields', () => {
		expect(parseSnapshot({ taken_at: '2026-12-12T05:17:52Z', apps: [app] })).toEqual({
			takenAt: '2026-12-12T05:17:52Z',
			apps: [
				{
					packageId: 'com.example.one',
					name: 'One',
					tagline: 'First',
					category: ['Education'],
					createdAt: '2026-04-23T15:33:26.398Z',
					iconUrl: 'https://cdn.example.com/one.svg',
					stats: { installs: 2578, likes: 177, views: 900, weeklyUsers: 53 },
				},
			],
		});
	});

	it('tolerates nulls, missing fields, zeros and unsafe icons', () => {
		const bare = { package_id: 'com.example.two', name: 'Two', tagline: null, stats: null };
		const zero = {
			...app,
			assets: { icon: 'http://cdn.example.com/a.svg' },
			stats: { install_count: 0, like_count: null, page_view_count: 0 },
		};
		const [first, second] = parseSnapshot({ apps: [bare, zero] }).apps;
		expect(first).toMatchObject({ tagline: '', category: [], createdAt: '', stats: {} });
		expect(second?.iconUrl).toBeUndefined();
		expect(second?.stats).toEqual({});
	});

	it('drops broken apps one by one', () => {
		const snapshot = parseSnapshot({ apps: [null, { name: 'No id' }, app] });
		expect(snapshot.apps.map((entry) => entry.name)).toEqual(['One']);
	});

	it('rejects a payload with nothing readable', () => {
		expect(() => parseSnapshot({ error: 'oops' })).toThrow();
		expect(() => parseSnapshot({ apps: [{}] })).toThrow();
	});
});

describe('createApiStatsRepository', () => {
	it('answers null when the API fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = createApiStatsRepository({
			url: 'https://stats.example.com',
			fetcher: async () => new Response('nope', { status: 500 }),
		});
		expect(await repository.getSnapshot()).toBeNull();
	});
});
