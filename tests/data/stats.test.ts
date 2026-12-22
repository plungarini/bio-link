import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApiStatsRepository, parseSnapshot, readDefaultSnapshot } from '../../src/data/stats';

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
					tags: [],
					createdAt: '2026-04-23T15:33:26.398Z',
					iconUrl: 'https://cdn.example.com/one.svg',
					stats: { installs: 2578, likes: 177, views: 900, weeklyUsers: 53 },
				},
			],
		});
	});

	it('reads the description and normalizes its line endings', () => {
		const [entry] = parseSnapshot({ apps: [{ ...app, description: ' Hello.\r\n\r\n» Head\r\nBody. ' }] }).apps;
		expect(entry?.description).toBe('Hello.\n\n» Head\nBody.');
		const [bare] = parseSnapshot({ apps: [{ ...app, description: '  ' }] }).apps;
		expect(bare).not.toHaveProperty('description');
	});

	it('reads when the app was last changed, if the API says', () => {
		const [changed] = parseSnapshot({ apps: [{ ...app, updated_at: '2026-12-09T10:00:00.000Z' }] }).apps;
		expect(changed?.updatedAt).toBe('2026-12-09T10:00:00.000Z');
		const [plain] = parseSnapshot({ apps: [{ ...app, updated_at: 'yesterday' }] }).apps;
		expect(plain).not.toHaveProperty('updatedAt');
	});

	it('reads the screenshots: https only, deduped, at most six, lenient', () => {
		const url = (n: number) => `https://cdn.example.com/${n}.webp`;
		const shotsOf = (foreground: unknown) =>
			parseSnapshot({ apps: [{ ...app, assets: { icon: app.assets.icon, foreground } }] }).apps[0]?.screenshots;
		const many = Array.from({ length: 9 }, (_, n) => url(n));
		expect(shotsOf(many)).toEqual(many.slice(0, 6));
		expect(shotsOf([url(1), url(1), 'http://cdn.example.com/x.webp', null, 4, url(2)])).toEqual([url(1), url(2)]);
		for (const bad of [null, undefined, 'x', [], [null]]) expect(shotsOf(bad)).toBeUndefined();
	});

	it('tolerates nulls, missing fields, zeros and unsafe icons', () => {
		const bare = { package_id: 'com.example.two', name: 'Two', tagline: null, stats: null };
		const zero = {
			...app,
			assets: { icon: 'http://cdn.example.com/a.svg' },
			stats: { install_count: 0, like_count: null, page_view_count: 0 },
		};
		const [first, second] = parseSnapshot({ apps: [bare, zero] }).apps;
		expect(first).toMatchObject({ tagline: '', category: [], tags: [], createdAt: '', stats: {} });
		expect(second?.iconUrl).toBeUndefined();
		expect(second?.stats).toEqual({});
	});

	it('keeps clean tags: trimmed, deduped, capped, and ignores bad input', () => {
		const many = Array.from({ length: 15 }, (_, index) => `t${index}`);
		const tagsOf = (tags: unknown) => parseSnapshot({ apps: [{ ...app, tags }] }).apps[0]?.tags;
		expect(tagsOf([' bird ', 'Bird', '', '  ', 'x'.repeat(41), 'x'.repeat(40), 'wildlife'])).toEqual([
			'bird',
			'x'.repeat(40),
			'wildlife',
		]);
		expect(tagsOf(many)).toEqual(many.slice(0, 10));
		expect(tagsOf('bird')).toEqual([]);
		expect(tagsOf([1, 'ok'])).toEqual([]);
		expect(tagsOf(null)).toEqual([]);
		expect(tagsOf(undefined)).toEqual([]);
	});

	it('drops broken apps one by one', () => {
		const snapshot = parseSnapshot({ apps: [null, { name: 'No id' }, app] });
		expect(snapshot.apps.map((entry) => entry.name)).toEqual(['One']);
	});

	it('rejects a payload with nothing readable', () => {
		expect(() => parseSnapshot({ error: 'oops' })).toThrow();
		expect(() => parseSnapshot({ apps: [{}] })).toThrow();
		expect(() => parseSnapshot({ apps: [] })).toThrow();
	});
});

describe('readDefaultSnapshot', () => {
	it('lists the apps with icons and no counters', () => {
		const { apps } = readDefaultSnapshot();
		expect(apps.length).toBeGreaterThan(0);
		for (const entry of apps) {
			expect(entry.iconUrl).toMatch(/^https:/);
			expect(Object.values(entry.stats).filter((value) => value !== undefined)).toEqual([]);
		}
	});
});

describe('how long a snapshot is kept', () => {
	const HOUR = 3_600_000;
	const takenAt = Date.parse('2026-12-12T05:17:52Z');
	const run = async (now: number) => {
		const fetcher = vi.fn(async () => Response.json({ taken_at: '2026-12-12T05:17:52Z', apps: [app] }));
		let time = now;
		const repository = createApiStatsRepository({
			url: 'https://stats.example.com',
			fallback: readDefaultSnapshot(),
			fetcher,
			now: () => time,
		});
		await repository.getSnapshot();
		return { fetcher, repository, at: (ms: number) => (time = now + ms) };
	};

	it('keeps it until the next daily snapshot is due, not for minutes', async () => {
		const { fetcher, repository, at } = await run(takenAt + HOUR);
		at(20 * HOUR);
		await repository.getSnapshot();
		expect(fetcher).toHaveBeenCalledTimes(1);
		at(23 * HOUR + 30 * 60_000); // 05:17 the next day is 23 h after the first read, plus the margin
		await repository.getSnapshot();
		expect(fetcher).toHaveBeenCalledTimes(2);
	});

	it('asks again after minutes when the daily snapshot is late, instead of waiting another day', async () => {
		const { fetcher, repository, at } = await run(takenAt + 25 * HOUR);
		at(4 * 60_000);
		await repository.getSnapshot();
		expect(fetcher).toHaveBeenCalledTimes(1);
		at(6 * 60_000);
		await repository.getSnapshot();
		expect(fetcher).toHaveBeenCalledTimes(2);
	});

	it('never keeps one longer than a day, whatever its date says', async () => {
		const { fetcher, repository, at } = await run(takenAt - 10 * HOUR);
		at(25 * HOUR);
		await repository.getSnapshot();
		expect(fetcher).toHaveBeenCalledTimes(2);
	});
});

describe('createApiStatsRepository', () => {
	const fallback = readDefaultSnapshot();
	const repositoryFor = (fetcher: () => Promise<Response>, now?: () => number) =>
		createApiStatsRepository({
			url: 'https://stats.example.com',
			fallback,
			fetcher,
			...(now && { now }),
		});

	it('answers the committed fallback when the API fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = repositoryFor(async () => new Response('nope', { status: 500 }));
		const snapshot = await repository.getSnapshot();
		expect(snapshot).toBe(fallback);
		expect(repository.isFallback(snapshot)).toBe(true);
	});

	it('keeps the last good value when the API answers an empty list', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		let time = 0;
		let apps: unknown[] = [app];
		const repository = repositoryFor(
			async () => Response.json({ apps }),
			() => time,
		);
		await repository.getSnapshot();
		apps = [];
		time = 60 * 60_000;
		const snapshot = await repository.getSnapshot();
		expect(snapshot.apps.map((entry) => entry.name)).toEqual(['One']);
		expect(repository.isFallback(snapshot)).toBe(false);
	});
});

describe('createApiStatsRepository with a seed', () => {
	const seed = parseSnapshot({ taken_at: '2026-12-12T05:17:52Z', apps: [app] });
	const fallback = readDefaultSnapshot();

	it('answers the seed at once while the live snapshot loads, and it is not the fallback', async () => {
		const fetcher = vi.fn(() => new Promise<Response>(() => {}));
		const repository = createApiStatsRepository({ url: 'https://stats.example.com', fallback, seed, fetcher });
		const snapshot = await repository.getSnapshot();
		expect(snapshot).toBe(seed);
		expect(repository.isFallback(snapshot)).toBe(false);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});
