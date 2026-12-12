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
			name: 'Pietro Lungarini, Bio and Links',
		});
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
