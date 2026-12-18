import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../../src/core/apps';
import { appKeywords, buildAppsJsonLd, buildHomeJsonLd, serializeJsonLd, withSocialProfiles } from '../../src/core/seo';
import { appNode } from '../../src/core/seo/app-node';
import type { GithubRepo } from '../../src/core/github';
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
		expect(JSON.stringify(person)).not.toContain('buymeacoffee');
		expect(person!.jobTitle).toBe('Full stack web developer');
		expect(person!.description).toContain('Even Realities G2');
		const live = withSocialProfiles(FACTS, [{ url: 'https://x.com/live' }, { url: 'https://x.com/live' }]);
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
	const repo: GithubRepo = {
		owner: 'o',
		name: 'even-apps',
		description: 'Live repo text.',
		language: 'JavaScript',
		url: 'https://github.com/o/even-apps',
		createdAt: '2025-01-02T03:04:05Z',
		pushedAt: '2026-12-01T00:00:00Z',
	};
	const nodes = graph(buildAppsJsonLd(FACTS, PAGE, catalog, repo));
	const items = nodes[2]!.itemListElement as Node[];
	const nodeOf = (app: Parameters<typeof statsApp>[0], extra: Parameters<typeof statsApp>[2]) => {
		const listed = buildCatalog(snapshot(statsApp(app, 'X', extra)), [], HUB).apps[0]!;
		return appNode(listed, { '@id': 'x' }, 'en');
	};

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

	it('keeps each list item to a position and the url of the app page', () => {
		expect(items[0]).toEqual({
			'@type': 'ListItem',
			position: 1,
			url: 'https://bio.pietro.lungarini.it/evenhub-apps/ay/',
		});
	});

	it('builds the source code node from the loaded repository and links it from the page', () => {
		expect(nodes[3]).toMatchObject({
			'@type': 'SoftwareSourceCode',
			name: 'even-apps',
			description: 'Live repo text.',
			programmingLanguage: 'JavaScript',
			dateCreated: '2025-01-02T03:04:05Z',
			dateModified: '2026-12-01T00:00:00Z',
		});
		expect(nodes[0]!.hasPart).toEqual([{ '@id': nodes[3]!['@id'] }]);
	});

	it('leaves out what the repository does not say, and the node when there is no repository', () => {
		const bare = graph(buildAppsJsonLd(FACTS, PAGE, catalog, { ...repo, language: '', createdAt: undefined, pushedAt: undefined }))[3]!;
		for (const key of ['programmingLanguage', 'dateCreated', 'dateModified']) expect(bare).not.toHaveProperty(key);
		const none = graph(buildAppsJsonLd(FACTS, PAGE, catalog));
		expect(none.map((node) => node['@type'])).not.toContain('SoftwareSourceCode');
		expect(none[0]).not.toHaveProperty('hasPart');
	});

	it('takes the page image when the page has one', () => {
		const image = { url: 'https://a.it/apps.png', width: 1200, height: 630 };
		const [page] = graph(buildAppsJsonLd(FACTS, { ...PAGE, image }, catalog));
		expect(page!.primaryImageOfPage).toEqual({ '@type': 'ImageObject', ...image });
		expect(nodes[0]!.primaryImageOfPage.url).toBe(FACTS.ogImageUrl);
	});

	it('maps categories and counts only existing numbers', () => {
		const [first, second] = catalog.apps.map((app) => appNode(app, { '@id': 'x' }, 'en'));
		expect(first!.applicationCategory).toBe('EducationalApplication');
		expect(first!.interactionStatistic!.map((s: Node) => s.userInteractionCount)).toEqual([3, 9]);
		expect(second!.applicationCategory).toBe('UtilitiesApplication');
		expect(second).not.toHaveProperty('interactionStatistic');
		expect(nodeOf('p', { category: ['Productivity'] }).applicationCategory).toBe('UtilitiesApplication');
		expect(JSON.stringify(nodes)).not.toContain('aggregateRating');
	});

	it('describes an app by the first paragraph of its store text, else the tagline', () => {
		expect(nodeOf('d', { description: 'First one.\n\n» Head\nMore text.' }).description).toBe('First one.');
		expect(nodeOf('e', {}).description).toBe('X tagline.');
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

});

describe('serializeJsonLd', () => {
	it('cannot close its script element', () => {
		const text = serializeJsonLd({ name: '</script><b>' });
		expect(text).not.toContain('<');
		expect(JSON.parse(text)).toEqual({ name: '</script><b>' });
	});
});
