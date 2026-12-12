import type { PersonFacts } from '../core/seo';

/** Structured data about the site owner, used by the JSON-LD builders. */
export const PERSON: PersonFacts = {
	name: 'Pietro Lungarini',
	givenName: 'Pietro',
	familyName: 'Lungarini',
	alternateName: 'wheresbebo',
	jobTitle: 'Full Stack Web Developer',
	description:
		'Senior full-stack developer based in Cesena, Italy. Builds consumer apps, AI-native products, utility tools, and apps for Even Realities G2 smart glasses.',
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
	sameAs: [
		'https://x.com/wheresbebo',
		'https://instagram.com/wheresbebo',
		'https://github.com/plungarini',
		'https://buymeacoffee.com/wheresbebo',
	],
	githubUrl: 'https://github.com/plungarini',
	supportUrl: 'https://buymeacoffee.com/wheresbebo',
	sourceCode: {
		name: 'even-apps',
		description: 'Apps built for EvenRealities smart glasses.',
		url: 'https://github.com/plungarini/even-apps',
		programmingLanguage: 'TypeScript',
	},
};
