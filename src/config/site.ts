import { THEME_STORAGE_KEY } from './theme-script.mjs';

export const SITE = {
	url: 'https://bio.pietro.lungarini.it',
	host: 'bio.pietro.lungarini.it',
	name: 'Pietro Lungarini',
	title: 'Pietro Lungarini · Full stack web developer',
	description:
		'Pietro Lungarini, full stack web developer building consumer apps, AI products, and apps for Even Realities G2 smart glasses.',
	role: '// full stack web developer',
	location: 'Cesena, Italy',
	email: 'pietro@lungarini.it',
	portfolioUrl: 'https://pietro.lungarini.it',
	social: { x: 'https://x.com/wheresbebo', instagram: 'https://instagram.com/wheresbebo' },
	twitterHandle: '@wheresbebo',
	avatarPath: '/assets/avatar.jpeg',
	ogImage: {
		path: '/assets/og/og-preview.png',
		width: 1200,
		height: 630,
		alt: 'Pietro Lungarini, full stack web developer',
	},
	umami: {
		src: 'https://cloud.umami.is/script.js',
		websiteId: 'eb53456b-c8dd-4c61-a762-1aae832a90a2',
	},
	github: { user: 'plungarini', appsRepo: 'even-apps' },
	statsUrl: 'https://evenhub-stats.plungarini.workers.dev/public',
	hubCatalogueUrl: 'https://hub.evenrealities.com/catalogue/',
	themeStorageKey: THEME_STORAGE_KEY,
} as const;

export const APPS_PAGE = {
	path: '/evenhub-apps/',
	heading: 'Even Hub - Apps',
	title: 'Even Realities G2 apps by Pietro Lungarini',
	intro: 'Apps I built for Even Realities G2 smart glasses',
	description:
		'Apps by Pietro Lungarini for Even Realities G2 smart glasses, available on the Even Hub, with live likes, installs and weekly users.',
	ogImage: {
		path: '/assets/og/og-apps.png',
		width: 1200,
		height: 630,
		alt: 'Even Realities G2 apps by Pietro Lungarini',
	},
} as const;

