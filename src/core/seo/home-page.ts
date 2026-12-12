import { ogImage, personNode, personRef, websiteNode, websiteRef } from './shared-nodes';
import type { SiteFacts } from './types';

export function buildHomeJsonLd(facts: SiteFacts, modified?: string): object {
	const profileId = `${facts.url}/#profilepage`;
	const profilePage = {
		'@type': 'ProfilePage',
		'@id': profileId,
		url: `${facts.url}/`,
		name: facts.title,
		description: facts.description,
		...(modified && { dateModified: modified }),
		inLanguage: facts.language,
		mainEntity: personRef(facts),
		isPartOf: websiteRef(facts),
		hasPart: [{ '@id': `${facts.url}${facts.appsPath}#collectionpage` }],
		primaryImageOfPage: ogImage(facts),
		significantLink: [
			facts.person.githubUrl,
			facts.portfolioUrl,
			`${facts.url}${facts.appsPath}`,
			facts.person.supportUrl,
		],
	};
	return {
		'@context': 'https://schema.org',
		'@graph': [
			profilePage,
			{ ...personNode(facts), subjectOf: { '@id': profileId } },
			websiteNode(facts),
		],
	};
}
