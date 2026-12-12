import { LLMS_FULL, LLMS_SUMMARY } from '../../src/config/llms-prose';
import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../../src/core/apps';
import { buildLlmsFull, buildLlmsTxt, buildSitemap, sitePages } from '../../src/core/site-files';
import { HUB, snapshot, statsApp } from './fixtures';

const PAGES = 'https://bio.pietro.lungarini.it/evenhub-apps/';

const catalog = buildCatalog(
	snapshot(statsApp('a', 'Ay'), statsApp('b', 'Bee')),
	[{ packageId: 'a', about: 'Longer text.' }],
	HUB,
);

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

	it('lists the pages with no dates at all', () => {
		expect(sitePages('/evenhub-apps/', apps).every((page) => !('modified' in page))).toBe(true);
	});
});

describe('llms files', () => {
	it('lists apps in the summary', () => {
		expect(buildLlmsTxt(LLMS_SUMMARY, catalog)).toContain(
			`glasses)\n\n- [Ay](${HUB}a): Ay tagline. [Details](${PAGES}ay/)\n- [Bee](${HUB}b): Bee tagline. [Details](${PAGES}bee/)\n\n## Source code`,
		);
	});

	it('adds package id and about in the full file', () => {
		const full = buildLlmsFull(LLMS_FULL, catalog);
		expect(full).toContain(`- **Ay** (\`a\`): Ay tagline. Longer text. Listing: ${HUB}a Page: ${PAGES}ay/\n`);
		expect(full).toContain(`- **Bee** (\`b\`): Bee tagline. Listing: ${HUB}b Page: ${PAGES}bee/\n\n## Pages and links`);
	});

	it('does not repeat a tagline that opens the about text', () => {
		const repeated = buildCatalog(
			snapshot(statsApp('a', 'Ay')),
			[{ packageId: 'a', about: 'Ay tagline. More.' }],
			HUB,
		);
		expect(buildLlmsFull(LLMS_FULL, repeated)).toContain(': Ay tagline. More. Listing:');
	});

	it('writes a structured description as one plain line', () => {
		const rich = buildCatalog(
			snapshot(statsApp('a', 'Ay', { description: 'Intro.\n\n» Head\nBody.\n\n[x](y)' })),
			[],
			HUB,
		);
		expect(buildLlmsFull(LLMS_FULL, rich)).toContain(': Ay tagline. Intro. Head. Body. [x](y) Listing:');
	});

	it('links the apps page when the catalog is empty', () => {
		for (const text of [buildLlmsTxt(LLMS_SUMMARY, { apps: [] }), buildLlmsFull(LLMS_FULL, { apps: [] })]) {
			expect(text).toContain('list of published apps');
			expect(text).not.toContain(HUB);
		}
	});
});
