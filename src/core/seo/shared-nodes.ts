import type { ImageFacts, SiteFacts } from './types';

export const personRef = (facts: SiteFacts) => ({ '@id': `${facts.portfolioUrl}/#person` });

export const websiteRef = (facts: SiteFacts) => ({ '@id': `${facts.url}/#website` });

export const ogImage = (facts: SiteFacts, image?: ImageFacts) => ({
	'@type': 'ImageObject',
	...(image ?? { url: facts.ogImageUrl, ...facts.ogImageSize }),
});

export function personNode(facts: SiteFacts) {
	const { person } = facts;
	return {
		'@type': 'Person',
		...personRef(facts),
		name: person.name,
		givenName: person.givenName,
		familyName: person.familyName,
		alternateName: person.alternateName,
		url: facts.portfolioUrl,
		image: facts.avatarUrl,
		jobTitle: person.jobTitle,
		description: person.description,
		nationality: { '@type': 'Country', name: person.nationality },
		email: `mailto:${facts.email}`,
		address: {
			'@type': 'PostalAddress',
			addressLocality: person.address.locality,
			addressRegion: person.address.region,
			addressCountry: person.address.country,
		},
		knowsLanguage: person.knowsLanguage.map(({ name, code }) => ({
			'@type': 'Language',
			name,
			alternateName: code,
		})),
		knowsAbout: person.knowsAbout,
		sameAs: person.sameAs,
	};
}

export function websiteNode(facts: SiteFacts) {
	return {
		'@type': 'WebSite',
		...websiteRef(facts),
		url: `${facts.url}/`,
		name: facts.person.name,
		alternateName: `${facts.person.name}, Bio and Links`,
		description: facts.description,
		inLanguage: facts.language,
		publisher: personRef(facts),
		about: personRef(facts),
	};
}
