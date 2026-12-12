import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../../src/core/apps';
import { appKeywords, buildAppsJsonLd, buildHomeJsonLd, serializeJsonLd, withSocialProfiles } from '../../src/core/seo';
import { appNode } from '../../src/core/seo/app-node';
import { FACTS, HUB, PAGE, snapshot, statsApp } from './fixtures';

type Node = Record<string, any>;
const graph = (data: object) => (data as { '@graph': Node[] })['@graph'];

describe('buildHomeJsonLd', () => {
	const [profile, person, website] = graph(buildHomeJsonLd(FACTS));

	it('keeps the ids and uses trailing slash urls', () => {
		expect(profile).toMatchObject({
			'@type': 'ProfilePage',
			'@id': 'https://bio.pietro.lungarini.it/#profilepage',
			url: 'https://bio.pietro.lungarini.it/',
		});
		expect(profile!.significantLink).toHaveLength(4);
		expect(person).toMatchObject({
			'@id': 'https://pietro.lungarini.it/#person',
			subjectOf: { '@id': 'https://bio.pietro.lungarini.it/#profilepage' },
		});
		expect(website).toMatchObject({
			'@id': 'https://bio.pietro.lungarini.it/#website',
			url: 'https://bio.pietro.lungarini.it/',
			name: 'Pietro Lungarini',
			alternateName: 'Pietro Lungarini, Bio and Links',
		});
	});

	it('names the nationality as a country and links each profile once', () => {
		expect(person!.nationality).toEqual({ '@type': 'Country', name: 'Italy' });
		expect(person!.sameAs).not.toContain(FACTS.portfolioUrl);
		expect(person!.sameAs.join(' ')).not.toContain('twitter.com');
		const live = withSocialProfiles(FACTS, [{ url: 'https://x.com/live' }, { url: FACTS.person.sameAs[0]! }]);
		const linked = graph(buildHomeJsonLd(live))[1]!.sameAs as string[];
		expect(linked).toContain('https://x.com/live');
		expect(new Set(linked).size).toBe(linked.length);
	});
});

describe('page dates in structured data', () => {
	it('puts the date the page last changed on the home and apps pages, when known', () => {
		const [home] = graph(buildHomeJsonLd(FACTS, '2026-12-05T08:30:00Z'));
		expect(home).toMatchObject({ dateModified: '2026-12-05T08:30:00Z' });
		expect(graph(buildHomeJsonLd(FACTS))[0]).not.toHaveProperty('dateModified');
		const catalog = buildCatalog(snapshot(statsApp('a', 'Ay')), [], HUB);
		const [collection] = graph(buildAppsJsonLd(FACTS, { ...PAGE, modified: '2026-12-11T09:00:00Z' }, catalog));
		expect(collection).toMatchObject({ dateModified: '2026-12-11T09:00:00Z' });
	});
});

describe('buildAppsJsonLd', () => {
	const catalog = buildCatalog(
		snapshot(
			statsApp('a', 'Ay', { category: ['Education'], stats: { likes: 3, installs: 9 } }),
			statsApp('b', 'Bee', { category: ['Mystery'] }),
		),
		[],
		HUB,
	);
	const nodes = graph(buildAppsJsonLd(FACTS, PAGE, catalog));
	const items = nodes[2]!.itemListElement as { item: Node }[];

	it('keeps the graph', () => {
		expect(nodes.map((node) => node['@type'])).toEqual([
			'CollectionPage',
			'BreadcrumbList',
			'ItemList',
			'SoftwareSourceCode',
			'Person',
			'WebSite',
		]);
		expect(nodes[0]!['@id']).toBe('https://bio.pietro.lungarini.it/evenhub-apps/#collectionpage');
		expect(nodes[2]!.numberOfItems).toBe(2);
		expect(nodes[4]).not.toHaveProperty('subjectOf');
	});

	it('lists the apps in order by position, without a contradicting list order', () => {
		expect(nodes[2]!).not.toHaveProperty('itemListOrder');
		expect(items.map((entry: Node) => entry.position)).toEqual([1, 2]);
	});

	it('gives each item the short tagline, and the id and url of its own page', () => {
		const first = (items as Node[])[0]!;
		expect(first.item.description).toBe('Ay tagline.');
		expect(first.url).toBe('https://bio.pietro.lungarini.it/evenhub-apps/ay/');
		expect(first.item['@id']).toBe('https://bio.pietro.lungarini.it/evenhub-apps/ay/#app');
	});

	it('takes the page image when the page has one', () => {
		const image = { url: 'https://a.it/apps.png', width: 1200, height: 630 };
		const [page] = graph(buildAppsJsonLd(FACTS, { ...PAGE, image }, catalog));
		expect(page!.primaryImageOfPage).toEqual({ '@type': 'ImageObject', ...image });
		expect(nodes[0]!.primaryImageOfPage.url).toBe(FACTS.ogImageUrl);
	});

	it('maps categories and counts only existing numbers', () => {
		expect(items[0]!.item.applicationCategory).toBe('EducationalApplication');
		expect(items[0]!.item.interactionStatistic.map((s: Node) => s.userInteractionCount)).toEqual([3, 9]);
		expect(items[1]!.item.applicationCategory).toBe('UtilitiesApplication');
		expect(items[1]!.item).not.toHaveProperty('interactionStatistic');
		expect(JSON.stringify(nodes)).not.toContain('aggregateRating');
	});
});

describe('appNode facts from the data', () => {
	const app = buildCatalog(snapshot(statsApp('a', 'Ay')), [], HUB).apps[0]!;

	it('says the language and where to install, and claims no price, rating or version', () => {
		const node = appNode(app, { '@id': 'x' }, 'en');
		expect(node).toMatchObject({ inLanguage: 'en', installUrl: `${HUB}a` });
		for (const key of ['offers', 'isAccessibleForFree', 'aggregateRating', 'softwareVersion']) {
			expect(node).not.toHaveProperty(key);
		}
	});
});

describe('appNode screenshots', () => {
	const author = { '@id': 'x' };
	const app = (extra: Parameters<typeof statsApp>[2]) =>
		buildCatalog(snapshot(statsApp('a', 'Ay', extra)), [], HUB).apps[0]!;

	it('lists the screenshot URLs only when there are some', () => {
		const shots = ['https://cdn.example.com/1.webp', 'https://cdn.example.com/2.webp'];
		expect(appNode(app({ screenshots: shots }), author, 'en').screenshot).toEqual(shots);
		expect(appNode(app({}), author, 'en')).not.toHaveProperty('screenshot');
		expect(appNode(app({ screenshots: [] }), author, 'en')).not.toHaveProperty('screenshot');
	});
});

describe('appKeywords and appNode keywords', () => {
	const app = (extra: Parameters<typeof statsApp>[2]) =>
		buildCatalog(snapshot(statsApp('a', 'Ay', extra)), [], HUB).apps[0]!;

	it('lists categories first, then tags, lower case and deduped', () => {
		expect(appKeywords(app({ category: ['Education', 'Games'], tags: ['Bird', 'education', 'Science'] }))).toEqual([
			'education',
			'games',
			'bird',
			'science',
		]);
		expect(appKeywords(app({}))).toEqual([]);
	});

	it('puts them on the app node as a comma-separated string, only when there are some', () => {
		const author = { '@id': 'x' };
		expect(appNode(app({ category: ['Education'], tags: ['Bird'] }), author, 'en').keywords).toBe('education, bird');
		expect(appNode(app({}), author, 'en')).not.toHaveProperty('keywords');
	});

	it('reaches the apps list items', () => {
		const catalog = buildCatalog(snapshot(statsApp('a', 'Ay', { tags: ['bird'] })), [], HUB);
		const list = graph(buildAppsJsonLd(FACTS, PAGE, catalog))[2]!.itemListElement as { item: Node }[];
		expect(list[0]!.item.keywords).toBe('bird');
	});
});

describe('serializeJsonLd', () => {
	it('cannot close its script element', () => {
		const text = serializeJsonLd({ name: '</script><b>' });
		expect(text).not.toContain('<');
		expect(JSON.parse(text)).toEqual({ name: '</script><b>' });
	});
});
