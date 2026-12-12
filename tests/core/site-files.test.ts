import { describe, expect, it } from 'vitest';
import { buildSitemap, sitePages } from '../../src/core/site-files';

describe('buildSitemap', () => {
	const xml = buildSitemap('https://a.it/', [
		{ path: '/', modified: '2026-12-05T08:30:00Z' },
		{ path: '/evenhub-apps/', modified: '2026-12-11T09:00:00Z' },
		{ path: '/evenhub-apps/ay/' },
	]);
	const entry = (path: string, modified?: string) =>
		`  <url>\n    <loc>https://a.it${path}</loc>\n${modified ? `    <lastmod>${modified}</lastmod>\n` : ''}  </url>`;

	it('dates each page, and leaves out a date it does not have rather than guess', () => {
		expect(xml).toContain(entry('/', '2026-12-05T08:30:00Z'));
		expect(xml).toContain(entry('/evenhub-apps/', '2026-12-11T09:00:00Z'));
		expect(xml).toContain(entry('/evenhub-apps/ay/'));
		expect(xml.match(/<lastmod>/g)).toHaveLength(2);
	});

	it('lists the share card of a page with an image, and none otherwise', () => {
		const withImage = buildSitemap('https://a.it', [
			{ path: '/', image: '/og.jpg' },
			{ path: '/evenhub-apps/ay/' },
		]);
		expect(withImage).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
		expect(withImage).toContain('<image:image>\n      <image:loc>https://a.it/og.jpg</image:loc>');
		expect(withImage.match(/<image:loc>/g)).toHaveLength(1);
	});

	it('has no priority or change frequency, which Google ignores', () => {
		expect(xml).not.toMatch(/priority|changefreq/);
	});
});

describe('sitePages', () => {
	const apps = [{ slug: 'ay' }, { slug: 'bee' }];

	it('lists the home page, the apps page and each app page, dated by page', () => {
		const dates = { home: 'H', apps: 'A', app: (slug: string) => `app-${slug}` };
		expect(sitePages('/evenhub-apps/', apps, dates)).toEqual([
			{ path: '/', modified: 'H' },
			{ path: '/evenhub-apps/', modified: 'A' },
			{ path: '/evenhub-apps/ay/', modified: 'app-ay' },
			{ path: '/evenhub-apps/bee/', modified: 'app-bee' },
		]);
	});

	it('gives each app the share card file of the apps list, inside its own folder', () => {
		const images = { home: '/og.jpg', apps: '/evenhub-apps/og.jpg' };
		expect(sitePages('/evenhub-apps/', apps, {}, images).map((page) => page.image)).toEqual([
			'/og.jpg',
			'/evenhub-apps/og.jpg',
			'/evenhub-apps/ay/og.jpg',
			'/evenhub-apps/bee/og.jpg',
		]);
	});

	it('lists the pages with no dates at all', () => {
		expect(sitePages('/evenhub-apps/', apps).every((page) => !('modified' in page))).toBe(true);
	});
});
