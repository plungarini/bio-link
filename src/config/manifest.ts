/** Page background of each theme: the single source for the theme-color meta tag and the manifest. */
export const THEME_COLORS = { light: '#faf3e6', dark: '#131619' };

export const MANIFEST_ICONS = [
	{ src: '/assets/favicon-192.png', sizes: '192x192', type: 'image/png' },
	{ src: '/assets/favicon-512.png', sizes: '512x512', type: 'image/png' },
	// The avatar on the dark page background, inside the safe zone, so a launcher can crop it to any shape.
	{ src: '/assets/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
	{ src: '/assets/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];

export const MANIFEST_SHORT_NAME = 'plungarini';

/** What the site is built with, for humans.txt. */
export const SITE_TOOLS = ['Astro', 'Node.js', 'TypeScript'];
