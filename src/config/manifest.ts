/** Page background of each theme: the single source for the theme-color meta tag and the manifest. */
export const THEME_COLORS = { light: '#faf3e6', dark: '#131619' };

export const MANIFEST_ICONS = [
	{ src: '/assets/favicon-192.png', sizes: '192x192', type: 'image/png' },
	{ src: '/assets/favicon-512.png', sizes: '512x512', type: 'image/png' },
];

export const MANIFEST_SHORT_NAME = 'plungarini';

/** What the site is built with, for humans.txt. */
export const SITE_TOOLS = ['Astro', 'Node.js', 'TypeScript'];
