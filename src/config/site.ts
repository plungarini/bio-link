import { THEME_STORAGE_KEY } from './theme-script.mjs';
import { UMAMI } from './umami-loader.mjs';

export const SITE = {
	url: 'https://bio.pietro.lungarini.it',
	host: 'bio.pietro.lungarini.it',
	name: 'Pietro Lungarini',
	language: 'en',
	/** Meta robots of every indexable page: full previews allowed. */
	robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
	title: 'Pietro Lungarini · Full stack web developer',
	description:
		'Pietro Lungarini, full stack web developer building consumer apps, AI products, and apps for Even Realities G2 smart glasses.',
	role: '// full stack web developer',
	location: 'Cesena, Italy',
	email: 'pietro@lungarini.it',
	portfolioUrl: 'https://pietro.lungarini.it',
	twitterHandle: '@wheresbebo',
	avatarPath: '/assets/avatar.jpeg',
	ogImage: {
		path: '/og.jpg',
		width: 1200,
		height: 630,
		type: 'image/jpeg',
		alt: 'Pietro Lungarini, full stack web developer',
	},
	umami: { src: UMAMI.src, websiteId: UMAMI.websiteId },
	github: { user: 'plungarini', appsRepo: 'even-apps' },
	statsUrl: 'https://evenhub-stats.plungarini.workers.dev/public',
	hubCatalogueUrl: 'https://hub.evenrealities.com/catalogue/',
	themeStorageKey: THEME_STORAGE_KEY,
} as const;

export const APPS_PAGE = {
	path: '/evenhub-apps/',
	heading: 'Even Hub - Apps',
	cardLinkLabel: '// app page',
	title: 'Even Realities G2 apps by Pietro Lungarini',
	intro: 'Apps I built for Even Realities G2 smart glasses',
	description:
		'Apps by Pietro Lungarini for Even Realities G2 smart glasses, available on the Even Hub, with live likes, installs and weekly users.',
	ogImage: {
		path: '/evenhub-apps/og.jpg',
		width: 1200,
		height: 630,
		type: 'image/jpeg',
		alt: 'Even Realities G2 apps by Pietro Lungarini',
	},
} as const;

