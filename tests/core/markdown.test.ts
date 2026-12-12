import { describe, expect, it } from 'vitest';
import { MARKDOWN_SITE } from '../../src/config/markdown-site';
import { buildCatalog } from '../../src/core/apps';
import { buildAppMarkdown, buildAppsMarkdown, buildHomeMarkdown } from '../../src/core/site-files';
import { HUB, snapshot, statsApp } from './fixtures';

const PAGES = MARKDOWN_SITE.appsUrl;
const apps = [
	statsApp('a', 'Ay', { category: ['Education'], tags: ['bird'], description: 'Intro.\n\n» Head\nBody.', stats: { likes: 7 } }),
	statsApp('b', 'Bee'),
	statsApp('c', 'Sea'),
];
const catalog = (...list: typeof apps) => buildCatalog(snapshot(...list), [], HUB);
const find = (slug: string, list = apps) => catalog(...list).apps.find((app) => app.slug === slug)!;

describe('app markdown', () => {
	it('writes the app from the catalog entry', () => {
		const md = buildAppMarkdown(MARKDOWN_SITE, find('ay'));
		expect(md).toContain('# Ay\n\n> Ay tagline.\n');
		expect(md).toContain('## Head\n\nBody.');
		expect(md).toContain(`- Page: ${PAGES}ay/\n- Listing: ${HUB}a\n- Package: a\n- Category: Education\n- Tags: bird\n- Likes: 7`);
	});

	it('cannot be made to start headings by remote text', () => {
		const md = buildAppMarkdown(MARKDOWN_SITE, catalog(statsApp('a', 'Ay\n# X', { description: '# Boss' })).apps[0]!);
		expect(md.match(/^# /gm)).toHaveLength(1);
		expect(md).toContain('\\# Boss');
	});
});

describe('apps and home markdown', () => {
	it('list every app of the catalog, so a fourth appears without a code change', () => {
		for (const list of [apps, [...apps, statsApp('d', 'Dee')]]) {
			const md = buildAppsMarkdown(MARKDOWN_SITE, catalog(...list));
			expect(md.match(/^- \[/gm)).toHaveLength(list.length);
			for (const { name } of list) expect(md).toContain(`[${name}](${PAGES}${name.toLowerCase()}/index.md): ${name} tagline.`);
		}
	});

	it('home lists apps, contact and enabled social links', () => {
		const md = buildHomeMarkdown(MARKDOWN_SITE, catalog(...apps), [{ label: 'X', url: 'https://x.com/u' }]);
		expect(md).toContain(`# ${MARKDOWN_SITE.name}\n\n> ${MARKDOWN_SITE.summary}`);
		expect(md).toContain(`[Sea](${PAGES}sea/index.md)`);
		expect(md).toContain(`[Email](mailto:${MARKDOWN_SITE.email})\n- [X](https://x.com/u)`);
	});

	it('links the apps page when there are no apps', () => {
		expect(buildAppsMarkdown(MARKDOWN_SITE, { apps: [] })).toContain(`- [Even Hub apps](${PAGES})`);
	});
});
