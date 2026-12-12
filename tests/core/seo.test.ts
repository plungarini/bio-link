import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../../src/core/apps';
import { buildAppsJsonLd, buildHomeJsonLd, serializeJsonLd } from '../../src/core/seo';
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
		expect(person!.sameAs).toContain('https://x.com/wheresbebo');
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

	it('declares the list as ranked from the top', () => {
		expect(nodes[2]!.itemListOrder).toBe('https://schema.org/ItemListOrderDescending');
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

describe('serializeJsonLd', () => {
	it('cannot close its script element', () => {
		const text = serializeJsonLd({ name: '</script><b>' });
		expect(text).not.toContain('<');
		expect(JSON.parse(text)).toEqual({ name: '</script><b>' });
	});
});
