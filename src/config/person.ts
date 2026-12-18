import type { PersonFacts } from '../core/seo';

/** Structured data about the site owner, used by the JSON-LD builders. */
export const PERSON: PersonFacts = {
	name: 'Pietro Lungarini',
	givenName: 'Pietro',
	familyName: 'Lungarini',
	alternateName: 'wheresbebo',
	jobTitle: 'Full stack web developer',
	description:
		'Full stack web developer based in Cesena, Italy. Builds consumer apps, AI-native products, utility tools, and apps for Even Realities G2 smart glasses.',
	nationality: 'Italy',
	address: { locality: 'Cesena', region: 'Emilia-Romagna', country: 'IT' },
	knowsLanguage: [
		{ name: 'Italian', code: 'it' },
		{ name: 'English', code: 'en' },
		{ name: 'Spanish', code: 'es' },
	],
	knowsAbout: [
		'Full-stack web development',
		'Firebase',
		'Google Cloud Platform',
		'TypeScript',
		'Node.js',
		'Python',
		'Angular',
		'React',
		'Vue.js',
		'Next.js',
		'React Native',
		'Flutter',
		'AI integration',
		'Large Language Models',
		'Smart glasses development',
		'Even Realities G2',
		'Wearable computing',
		'Progressive Web Apps',
		'Consumer apps',
	],
	/** Profiles beyond the social links, which come live from the content repository. */
	sameAs: [],
	githubUrl: 'https://github.com/plungarini',
	supportUrl: 'https://buymeacoffee.com/wheresbebo',
	/** Only the address: name, language, description and dates come from the loaded GitHub repository. */
	sourceCode: { url: 'https://github.com/plungarini/even-apps' },
};
