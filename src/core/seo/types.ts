export interface PersonFacts {
	name: string;
	givenName: string;
	familyName: string;
	alternateName: string;
	jobTitle: string;
	description: string;
	/** Country name. */
	nationality: string;
	address: { locality: string; region: string; country: string };
	knowsLanguage: { name: string; code: string }[];
	knowsAbout: string[];
	sameAs: string[];
	githubUrl: string;
	supportUrl: string;
	/** The apps repository; everything else about it comes from live GitHub data. */
	sourceCode: { url: string };
}

export interface SiteFacts {
	/** Origin, without a trailing slash. */
	url: string;
	/** BCP 47 code of the language the pages are written in. */
	language: string;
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

/** An image with an absolute URL. */
export interface ImageFacts {
	url: string;
	width: number;
	height: number;
}

export interface PageFacts {
	path: string;
	title: string;
	description: string;
	/** Omit to use the site image. */
	image?: ImageFacts;
	/** When the page last changed (UTC date-time); omit when unknown. */
	modified?: string | undefined;
}
