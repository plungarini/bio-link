import { describe, expect, it } from 'vitest';
import { buildCatalog, formatCount, formatFull, toSlug, totalStats } from '../../src/core/apps';
import { HUB, snapshot, statsApp } from './fixtures';

describe('toSlug', () => {
	it.each([
		['The Void', 'the-void'],
		['Reddit Feed', 'reddit-feed'],
		['  Café: 2!  ', 'cafe-2'],
	])('turns %s into %s', (name, slug) => expect(toSlug(name)).toBe(slug));
});

describe('buildCatalog', () => {
	const data = snapshot(
		statsApp('new', 'New', { createdAt: '2026-06-01T00:00:00Z' }),
		statsApp('b', 'Bee'),
		statsApp('old', 'Old', { createdAt: '2026-01-01T00:00:00Z' }),
		statsApp('a', 'Ay'),
		statsApp('gone', 'Gone'),
	);

	it('is empty without a snapshot', () => {
		expect(buildCatalog(null, [{ packageId: 'a' }], HUB)).toEqual({ apps: [] });
	});

	it('breaks ties with override order, then oldest first, and drops hidden apps', () => {
		const catalog = buildCatalog(
			data,
			[{ packageId: 'a' }, { packageId: 'missing' }, { packageId: 'b' }, { packageId: 'gone', hidden: true }],
			HUB,
		);
		expect(catalog.apps.map((app) => app.packageId)).toEqual(['a', 'b', 'old', 'new']);
	});

	it('orders by likes, then weekly users, then installs', () => {
		const ranked = snapshot(
			statsApp('unpublished', 'U', { stats: {} }),
			statsApp('installs', 'I', { stats: { likes: 5, weeklyUsers: 2, installs: 90 } }),
			statsApp('liked', 'L', { stats: { likes: 9 } }),
			statsApp('users', 'W', { stats: { likes: 5, weeklyUsers: 3 } }),
			statsApp('fewer', 'F', { stats: { likes: 5, weeklyUsers: 2, installs: 10 } }),
		);
		const catalog = buildCatalog(ranked, [{ packageId: 'fewer' }], HUB);
		expect(catalog.apps.map((app) => app.packageId)).toEqual(['liked', 'users', 'installs', 'fewer', 'unpublished']);
	});

	it('cycles colours by position among unlisted apps', () => {
		const catalog = buildCatalog(data, [{ packageId: 'a', color: 'butter' }], HUB);
		expect(catalog.apps.map((app) => app.color)).toEqual(['butter', 'peach', 'sage', 'lilac', 'clay']);
	});

	it('gives a listed app without a colour the one of its position', () => {
		const catalog = buildCatalog(data, [{ packageId: 'a' }, { packageId: 'b' }], HUB);
		expect(catalog.apps.slice(0, 2).map((app) => app.color)).toEqual(['peach', 'sage']);
	});

	it('applies overrides and defaults the listing url', () => {
		const [first, second] = buildCatalog(
			data,
			[{ packageId: 'a', name: 'The Void', tagline: 'T', about: 'About', url: '/x' }, { packageId: 'b' }],
			HUB,
		).apps;
		expect(first).toMatchObject({ name: 'The Void', slug: 'the-void', tagline: 'T', about: 'About', url: '/x' });
		expect(second).toMatchObject({ name: 'Bee', tagline: 'Bee tagline.', url: `${HUB}b` });
		expect(second).not.toHaveProperty('about');
	});

	it('takes the website from the override only', () => {
		const website = 'https://a.example/';
		const [a, b] = buildCatalog(
			snapshot(statsApp('a', 'Ay', { stats: { likes: 1 } }), statsApp('b', 'Bee')),
			[{ packageId: 'a', website }],
			HUB,
		).apps;
		expect(a).toMatchObject({ website, url: `${HUB}a` });
		expect(b).not.toHaveProperty('website');
	});

	it('takes the API description as the about text, and lets an override win', () => {
		const described = snapshot(
			statsApp('a', 'The Void', { description: 'From the API.' }),
			statsApp('b', 'Bee', { description: 'Bee from the API.' }),
		);
		const [first, second] = buildCatalog(described, [{ packageId: 'a', about: 'Edited.' }], HUB).apps;
		expect(first).toMatchObject({ about: 'Edited.' });
		expect(second).toMatchObject({ about: 'Bee from the API.' });
	});
});

describe('formatCount', () => {
	it.each([
		[53, '53'],
		[999, '999'],
		[1000, '1k'],
		[2578, '2.6k'],
		[9960, '10k'],
		[12653, '13k'],
		[999_600, '1M'],
		[1_200_000, '1.2M'],
	])('formats %i as %s', (value, text) => expect(formatCount(value)).toBe(text));
});

describe('formatFull', () => {
	it.each([
		[734, '734'],
		[12_453, '12,453'],
		[999_999, '999,999'],
		[1_000_000, '1M'],
		[1_250_000, '1.3M'],
	])('formats %i as %s', (value, text) => expect(formatFull(value)).toBe(text));
});

describe('totalStats', () => {
	it('sums each metric and leaves out the ones without numbers', () => {
		const apps = [{ stats: { likes: 2, views: 10 } }, { stats: { likes: 3, weeklyUsers: 4 } }, { stats: {} }];
		expect(totalStats(apps)).toEqual({ likes: 5, views: 10, weeklyUsers: 4 });
	});
});
