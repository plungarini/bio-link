import { describe, expect, it } from 'vitest';
import { aboutBody, appPagePath, buildCatalog } from '../../src/core/apps';
import { appPageFacts, buildAppJsonLd } from '../../src/core/seo';
import { FACTS, HUB, snapshot, statsApp } from './fixtures';

type Node = Record<string, any>;

const catalog = buildCatalog(
	snapshot(statsApp('a', 'The Void', { stats: { likes: 3 } }), statsApp('b', 'Bee', { tagline: 'Buzz' })),
	[{ packageId: 'a', about: 'The Void tagline. It counts.' }],
	HUB,
);
const [app, plain] = catalog.apps;
const URL_OF_APP = 'https://bio.pietro.lungarini.it/evenhub-apps/the-void/';

describe('appPagePath', () => {
	it('nests the slug under the apps page', () => {
		expect(appPagePath('/evenhub-apps/', 'the-void')).toBe('/evenhub-apps/the-void/');
	});
});

describe('aboutBody', () => {
	it('drops a tagline that opens the about text', () => {
		expect(aboutBody(app!)).toBe('It counts.');
	});

	it('keeps any other text, and has nothing without one', () => {
		expect(aboutBody({ tagline: 'T.', about: 'Other words.' })).toBe('Other words.');
		expect(aboutBody({ tagline: 'T.', about: 'T.' })).toBeUndefined();
		expect(aboutBody(plain!)).toBeUndefined();
	});
});

describe('appPageFacts', () => {
	it('gives each app its own path, title and description', () => {
		expect(appPageFacts(FACTS, app!)).toEqual({
			path: '/evenhub-apps/the-void/',
			title: 'The Void for Even Realities G2 · Pietro Lungarini',
			description: 'The Void tagline. It counts. An Even Realities G2 app by Pietro Lungarini.',
		});
		expect(appPageFacts(FACTS, plain!).description).toContain('Buzz. An Even');
	});

	it('opens the description with the first paragraph while it fits a search snippet', () => {
		const lead = 'Hear a bird? Birdie listens through your G2.';
		const [short, long] = buildCatalog(
			snapshot(
				statsApp('s', 'Short', { description: `${lead}\n\n» Head\nBody.` }),
				statsApp('l', 'Long', { description: `${'Words and more words. '.repeat(10)}\n\n» Head\nBody.` }),
			),
			[],
			HUB,
		).apps;
		expect(appPageFacts(FACTS, short!).description).toBe(`${lead} An Even Realities G2 app by Pietro Lungarini.`);
		expect(appPageFacts(FACTS, long!).description).toBe('Long tagline. An Even Realities G2 app by Pietro Lungarini.');
	});
});

describe('buildAppJsonLd', () => {
	const graph = (buildAppJsonLd(FACTS, appPageFacts(FACTS, app!), app!) as { '@graph': Node[] })['@graph'];
	const [page, breadcrumb, software] = graph;

	it('describes the page, its trail and the app', () => {
		expect(graph.map((node) => node['@type'])).toEqual([
			'WebPage',
			'BreadcrumbList',
			'SoftwareApplication',
			'Person',
			'WebSite',
		]);
		expect(page).toMatchObject({ url: URL_OF_APP, mainEntity: { '@id': `${URL_OF_APP}#app` } });
		expect(breadcrumb!.itemListElement.map((item: Node) => item.item)).toEqual([
			'https://bio.pietro.lungarini.it/',
			'https://bio.pietro.lungarini.it/evenhub-apps/',
			URL_OF_APP,
		]);
		expect(software).toMatchObject({
			name: 'The Void',
			url: `${HUB}a`,
			'@id': `${URL_OF_APP}#app`,
			datePublished: '2026-05-01T00:00:00Z',
		});
	});

	it('names the app website as the same app, only when there is one', () => {
		const website = 'https://a.example/';
		const [own] = buildCatalog(snapshot(statsApp('a', 'Ay')), [{ packageId: 'a', website }], HUB).apps;
		const nodes = (buildAppJsonLd(FACTS, appPageFacts(FACTS, own!), own!) as { '@graph': Node[] })['@graph'];
		expect(nodes[2]).toMatchObject({ url: `${HUB}a`, sameAs: [website] });
		expect(software).not.toHaveProperty('sameAs');
	});

	it('prefers the about text as the app description', () => {
		expect(software!.description).toBe('The Void tagline. It counts.');
		const bee = buildAppJsonLd(FACTS, appPageFacts(FACTS, plain!), plain!) as { '@graph': Node[] };
		expect(bee['@graph'][2]!.description).toBe('Buzz');
	});

	it('gives the page and the app the date the page was last changed, when known', () => {
		const dated = { ...appPageFacts(FACTS, app!), modified: '2026-12-09T10:00:00Z' };
		const nodes = (buildAppJsonLd(FACTS, dated, app!) as { '@graph': Node[] })['@graph'];
		expect(nodes[0]).toMatchObject({ dateModified: '2026-12-09T10:00:00Z' });
		expect(nodes[2]).toMatchObject({ dateModified: '2026-12-09T10:00:00Z' });
		expect(page).not.toHaveProperty('dateModified');
	});

	it('describes the app by the opening paragraph of its description', () => {
		const [rich] = buildCatalog(
			snapshot(statsApp('a', 'Rich', { description: 'Intro.\n\n» Head\nBody.' })),
			[],
			HUB,
		).apps;
		const { '@graph': nodes } = buildAppJsonLd(FACTS, appPageFacts(FACTS, rich!), rich!) as { '@graph': Node[] };
		expect(nodes[2]!.description).toBe('Intro.');
	});
});
