import type { AppCatalog } from '../apps';
import { appNode } from './app-node';
import { ogImage, personNode, personRef, websiteNode, websiteRef } from './shared-nodes';
import type { PageFacts, SiteFacts } from './types';

export function buildAppsJsonLd(facts: SiteFacts, page: PageFacts, catalog: AppCatalog): object {
	const pageUrl = `${facts.url}${page.path}`;
	return {
		'@context': 'https://schema.org',
		'@graph': [
			collectionPageNode(facts, page, pageUrl),
			breadcrumbNode(facts, pageUrl),
			appListNode(facts, pageUrl, catalog),
			sourceCodeNode(facts),
			personNode(facts),
			websiteNode(facts),
		],
	};
}

function collectionPageNode(facts: SiteFacts, page: PageFacts, pageUrl: string) {
	return {
		'@type': 'CollectionPage',
		'@id': `${pageUrl}#collectionpage`,
		url: pageUrl,
		name: page.title,
		description: page.description,
		...(page.modified && { dateModified: page.modified }),
		inLanguage: 'en',
		isPartOf: websiteRef(facts),
		about: personRef(facts),
		creator: personRef(facts),
		mainEntity: { '@id': `${pageUrl}#applist` },
		breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
		primaryImageOfPage: ogImage(facts, page.image),
	};
}

function breadcrumbNode(facts: SiteFacts, pageUrl: string) {
	return {
		'@type': 'BreadcrumbList',
		'@id': `${pageUrl}#breadcrumb`,
		itemListElement: [
			{ '@type': 'ListItem', position: 1, name: 'Home', item: `${facts.url}/` },
			{ '@type': 'ListItem', position: 2, name: 'Even Hub Apps', item: pageUrl },
		],
	};
}

function appListNode(facts: SiteFacts, pageUrl: string, catalog: AppCatalog) {
	return {
		'@type': 'ItemList',
		'@id': `${pageUrl}#applist`,
		name: 'Even Realities G2 Apps',
		numberOfItems: catalog.apps.length,
		itemListOrder: 'https://schema.org/ItemListOrderDescending',
		itemListElement: catalog.apps.map((app, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			item: appNode(app, personRef(facts)),
		})),
	};
}

function sourceCodeNode(facts: SiteFacts) {
	const { name, description, url, programmingLanguage } = facts.person.sourceCode;
	return {
		'@type': 'SoftwareSourceCode',
		'@id': `${url}#repo`,
		name,
		description,
		codeRepository: url,
		programmingLanguage,
		author: personRef(facts),
	};
}
