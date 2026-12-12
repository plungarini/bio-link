export interface PersonFacts {
	name: string;
	givenName: string;
	familyName: string;
	alternateName: string;
	jobTitle: string;
	description: string;
	nationality: string;
	address: { locality: string; region: string; country: string };
	knowsLanguage: { name: string; code: string }[];
	knowsAbout: string[];
	sameAs: string[];
	githubUrl: string;
	supportUrl: string;
	sourceCode: { name: string; description: string; url: string; programmingLanguage: string };
}

export interface SiteFacts {
	/** Origin, without a trailing slash. */
	url: string;
	title: string;
	description: string;
	email: string;
	portfolioUrl: string;
	ogImageUrl: string;
	ogImageSize: { width: number; height: number };
	appsPath: string;
	avatarUrl: string;
	person: PersonFacts;
}

export interface PageFacts {
	path: string;
	title: string;
	description: string;
}
