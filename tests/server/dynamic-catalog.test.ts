import { describe, expect, it } from 'vitest';
import { LLMS_FULL, LLMS_SUMMARY } from '../../src/config/llms-prose';
import { MARKDOWN_SITE } from '../../src/config/markdown-site';
import { APPS_PAGE, SITE } from '../../src/config/site';
import type { SiteContent } from '../../src/core/content';
import {
	appImagePath,
	appPageFacts,
	buildAppJsonLd,
	buildAppsJsonLd,
	buildHomeJsonLd,
	withSocialProfiles,
} from '../../src/core/seo';
import {
	buildAppMarkdown,
	buildAppsMarkdown,
	buildLlmsFull,
	buildLlmsTxt,
	buildSitemap,
	sitePages,
} from '../../src/core/site-files';
import { createCatalogLoader } from '../../src/server/pages/catalog';
import { FACTS, HUB, snapshot, statsApp } from '../core/fixtures';

const content: SiteContent = {
	homeLinks: [],
	socialLinks: [{ id: 'mail', icon: 'mail', label: 'Mail', url: 'mailto:x@example.test', enabled: true }, { id: 'mast', icon: 'x', label: 'Fedi', url: 'https://example.test/@me', enabled: true }],
	appOverrides: [],
};

/** The real catalog loader, fed by fake repositories, so the whole path from snapshot to output runs. */
async function load(...apps: ReturnType<typeof statsApp>[]) {
	const load = createCatalogLoader({
		content: { getContent: async () => content, isFallback: () => false } as never,
		stats: { getSnapshot: async () => snapshot(...apps), isFallback: () => false } as never,
		hubUrl: HUB,
	});
	return load();
}

const base = ['one', 'two', 'three'].map((id) =>
	statsApp(`pkg.${id}`, `Base ${id}`, { updatedAt: '2026-03-01T00:00:00Z' }),
);
const ninth = statsApp('pkg.zzfake', 'Zorblax Quill', {
	tagline: 'Zorblax tagline unique.',
	category: ['Quillcraft'],
	tags: ['zork', 'quillwork'],
	createdAt: '2026-06-01T00:00:00Z',
	updatedAt: '2026-07-04T08:09:10Z',
});
const slug = 'zorblax-quill';

async function everything(...apps: ReturnType<typeof statsApp>[]) {
	const { catalog, dates, socialLinks } = await load(...apps);
	const app = catalog.apps.find((entry) => entry.packageId === 'pkg.zzfake');
	const images = { home: SITE.ogImage.path, apps: APPS_PAGE.ogImage.path };
	const facts = withSocialProfiles(FACTS, socialLinks);
	const social = socialLinks.map(({ label, url }) => ({ label, url }));
	const page = app && { ...appPageFacts(facts, app), modified: dates.app?.(app.slug) };
	return {
		app,
		sitemap: buildSitemap(facts.url, sitePages(facts.appsPath, catalog.apps, dates, images)),
		llms: buildLlmsTxt(LLMS_SUMMARY, catalog, social),
		full: buildLlmsFull(LLMS_FULL, catalog, social),
		appsMd: buildAppsMarkdown(MARKDOWN_SITE, catalog),
		appMd: app ? buildAppMarkdown(MARKDOWN_SITE, app) : '',
		list: JSON.stringify(buildAppsJsonLd(facts, { path: APPS_PAGE.path, title: 't', description: 'd' }, catalog)),
		own: app && page ? JSON.stringify(buildAppJsonLd(facts, page, app)) : '',
		home: JSON.stringify(buildHomeJsonLd(facts)),
		cardPath: appImagePath(APPS_PAGE.path, slug, APPS_PAGE.ogImage.path),
	};
}

describe('a ninth app', () => {
	it('shows up in every generated output, with its own data', async () => {
		const out = await everything(...base, ninth);
		expect(out.app?.slug).toBe(slug);
		const url = `${FACTS.url}${APPS_PAGE.path}${slug}/`;
		expect(out.sitemap).toContain(`<loc>${url}</loc>\n    <lastmod>2026-07-04T08:09:10Z</lastmod>`);
		expect(out.sitemap).toContain(`<image:loc>${FACTS.url}${out.cardPath}</image:loc>`);
		for (const text of [out.llms, out.full, out.appsMd]) {
			expect(text).toContain('Zorblax Quill');
			expect(text).toContain(`${APPS_PAGE.path}${slug}/`);
		}
		expect(out.llms).toContain('Zorblax tagline unique.');
		expect(out.full).toContain('- Category: Quillcraft');
		expect(out.full).toContain('- Tags: zork, quillwork');
		expect(out.appMd).toContain('Zorblax Quill');
		expect(out.list).toContain('Zorblax Quill');
		expect(out.list).toContain(`${url}#app`);
		expect(out.own).toContain('Zorblax Quill');
		expect(out.own).toContain('"dateModified":"2026-07-04T08:09:10Z"');
		expect(out.own).toContain('zork');
		expect(out.own).toContain('quillwork');
	});

	it('counts the apps from the catalog, never from a written number', async () => {
		const withNinth = await everything(...base, ninth);
		const without = await everything(...base);
		expect((withNinth.llms.match(/\(https:\/\/bio[^)]*\/evenhub-apps\/[a-z-]+\/\)/g) ?? []).length).toBe(4);
		expect((without.llms.match(/\(https:\/\/bio[^)]*\/evenhub-apps\/[a-z-]+\/\)/g) ?? []).length).toBe(3);
	});

	it('disappears everywhere when removed', async () => {
		const out = await everything(...base);
		expect(out.app).toBeUndefined();
		for (const text of [out.sitemap, out.llms, out.full, out.appsMd, out.list]) {
			expect(text).not.toContain('Zorblax');
			expect(text).not.toContain(slug);
		}
	});

	it('takes the social profiles from the live links, in llms files and the Person node', async () => {
		const out = await everything(...base);
		for (const text of [out.llms, out.full]) {
			expect(text).toContain('- [Fedi](https://example.test/@me)');
			expect(text).not.toContain('{{social}}');
		}
		expect(out.home).toContain('https://example.test/@me');
		expect(out.home).not.toContain('mailto:x@example.test');
		expect(out.llms).not.toContain('x@example.test');
	});
});
