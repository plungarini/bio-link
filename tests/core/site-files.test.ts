import { LLMS_FULL, LLMS_SUMMARY } from '../../src/config/llms-prose';
import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../../src/core/apps';
import { buildLlmsFull, buildLlmsTxt, buildSitemap } from '../../src/core/site-files';
import { HUB, snapshot, statsApp } from './fixtures';

const catalog = buildCatalog(
	snapshot(statsApp('a', 'Ay'), statsApp('b', 'Bee')),
	[{ packageId: 'a', about: 'Longer text.' }],
	HUB,
);

describe('buildSitemap', () => {
	it('lists both pages with trailing slashes', () => {
		const xml = buildSitemap('https://a.it/', '/evenhub-apps/', '2026-12-12T05:17:52Z');
		expect(xml).toContain('<loc>https://a.it/</loc>');
		expect(xml).toContain('<loc>https://a.it/evenhub-apps/</loc>\n    <lastmod>2026-12-12</lastmod>');
		expect(xml.match(/<lastmod>/g)).toHaveLength(1);
	});

	it('leaves out an unknown date', () => {
		expect(buildSitemap('https://a.it', '/evenhub-apps/', 'nope')).not.toContain('lastmod');
	});
});

describe('llms files', () => {
	it('lists apps in the summary', () => {
		expect(buildLlmsTxt(LLMS_SUMMARY, catalog)).toContain(
			`glasses)\n\n- [Ay](${HUB}a): Ay tagline.\n- [Bee](${HUB}b): Bee tagline.\n\n## Source code`,
		);
	});

	it('adds package id and about in the full file', () => {
		const full = buildLlmsFull(LLMS_FULL, catalog);
		expect(full).toContain(`- **Ay** (\`a\`): Ay tagline. Longer text. Listing: ${HUB}a\n`);
		expect(full).toContain(`- **Bee** (\`b\`): Bee tagline. Listing: ${HUB}b\n\n## Pages and links`);
	});

	it('does not repeat a tagline that opens the about text', () => {
		const repeated = buildCatalog(
			snapshot(statsApp('a', 'Ay')),
			[{ packageId: 'a', about: 'Ay tagline. More.' }],
			HUB,
		);
		expect(buildLlmsFull(LLMS_FULL, repeated)).toContain(': Ay tagline. More. Listing:');
	});

	it('links the apps page when the catalog is empty', () => {
		for (const text of [buildLlmsTxt(LLMS_SUMMARY, { apps: [] }), buildLlmsFull(LLMS_FULL, { apps: [] })]) {
			expect(text).toContain('list of published apps');
			expect(text).not.toContain(HUB);
		}
	});
});
