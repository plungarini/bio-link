import { appPagePath, type AppCatalog, type AppListing } from '../apps';
import type { GithubRepo } from '../github';
import { ogImage, personNode, personRef, websiteNode, websiteRef } from './shared-nodes';
import type { PageFacts, SiteFacts } from './types';

/** `repo` is the loaded apps repository; without it the source code node is left out. */
export function buildAppsJsonLd(facts: SiteFacts, page: PageFacts, catalog: AppCatalog, repo?: GithubRepo): object {
	const pageUrl = `${facts.url}${page.path}`;
	return {
		'@context': 'https://schema.org',
		'@graph': [
			collectionPageNode(facts, page, pageUrl, repo),
			breadcrumbNode(facts, pageUrl),
			appListNode(facts, pageUrl, catalog),
			...(repo ? [sourceCodeNode(facts, repo)] : []),
			personNode(facts),
			websiteNode(facts),
		],
	};
}

function collectionPageNode(facts: SiteFacts, page: PageFacts, pageUrl: string, repo?: GithubRepo) {
	return {
		'@type': 'CollectionPage',
		'@id': `${pageUrl}#collectionpage`,
		url: pageUrl,
		name: page.title,
		description: page.description,
		...(page.modified && { dateModified: page.modified }),
		inLanguage: facts.language,
		isPartOf: websiteRef(facts),
		about: personRef(facts),
		creator: personRef(facts),
		mainEntity: { '@id': `${pageUrl}#applist` },
		...(repo && { hasPart: [{ '@id': sourceCodeId(facts) }] }),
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
		// Each app is described in full on its own page; the list only points there.
		itemListElement: catalog.apps.map((app, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			url: appUrl(facts, app),
		})),
	};
}

const appUrl = (facts: SiteFacts, app: AppListing) =>
	`${facts.url}${appPagePath(facts.appsPath, app.slug)}`;

const sourceCodeId = (facts: SiteFacts) => `${facts.person.sourceCode.url}#repo`;

/** Name, description, language and dates are the repository's own, as loaded; a missing one is left out. */
function sourceCodeNode(facts: SiteFacts, repo: GithubRepo) {
	const { url } = facts.person.sourceCode;
	return {
		'@type': 'SoftwareSourceCode',
		'@id': sourceCodeId(facts),
		name: repo.name,
		...(repo.description && { description: repo.description }),
		codeRepository: url,
		...(repo.language && { programmingLanguage: repo.language }),
		...(repo.createdAt && { dateCreated: repo.createdAt }),
		...(repo.pushedAt && { dateModified: repo.pushedAt }),
		author: personRef(facts),
	};
}
