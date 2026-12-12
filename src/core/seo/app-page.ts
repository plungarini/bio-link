import { appPagePath, parseDescription, type AppListing } from '../apps';
import { appNode } from './app-node';
import { ogImage, personNode, personRef, websiteNode, websiteRef } from './shared-nodes';
import type { PageFacts, SiteFacts } from './types';

/** What a search result shows; longer text is cut, so a longer opening gives way to the tagline. */
const SNIPPET_MAX = 160;

export function appPageFacts(facts: SiteFacts, app: AppListing): PageFacts {
	const credit = `An Even Realities G2 app by ${facts.person.name}.`;
	const lead = app.about ? parseDescription(app.about)[0]?.paragraphs[0] : undefined;
	const opening = lead && lead.length + credit.length < SNIPPET_MAX ? lead : app.tagline.trim();
	return {
		path: appPagePath(facts.appsPath, app.slug),
		title: `${app.name} for Even Realities G2 · ${facts.person.name}`,
		description: `${endSentence(opening)} ${credit}`,
	};
}

const endSentence = (text: string): string => (/[.!?]$/.test(text) ? text : `${text}.`);

export function buildAppJsonLd(facts: SiteFacts, page: PageFacts, app: AppListing): object {
	const pageUrl = `${facts.url}${page.path}`;
	const appRef = { '@id': `${pageUrl}#app` };
	return {
		'@context': 'https://schema.org',
		'@graph': [
			webPageNode(facts, page, pageUrl, appRef),
			breadcrumbNode(facts, pageUrl, app.name),
			{
				...appNode(app, personRef(facts), facts.language),
				...(page.modified && { dateModified: page.modified }),
				...appRef,
			},
			personNode(facts),
			websiteNode(facts),
		],
	};
}

function webPageNode(facts: SiteFacts, page: PageFacts, pageUrl: string, appRef: { '@id': string }) {
	return {
		'@type': 'WebPage',
		'@id': `${pageUrl}#webpage`,
		url: pageUrl,
		name: page.title,
		description: page.description,
		...(page.modified && { dateModified: page.modified }),
		inLanguage: facts.language,
		isPartOf: websiteRef(facts),
		creator: personRef(facts),
		mainEntity: appRef,
		breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
		primaryImageOfPage: ogImage(facts, page.image),
	};
}

function breadcrumbNode(facts: SiteFacts, pageUrl: string, appName: string) {
	const trail = [
		['Home', `${facts.url}/`],
		['Even Hub Apps', `${facts.url}${facts.appsPath}`],
		[appName, pageUrl],
	];
	return {
		'@type': 'BreadcrumbList',
		'@id': `${pageUrl}#breadcrumb`,
		itemListElement: trail.map(([name, item], index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name,
			item,
		})),
	};
}
