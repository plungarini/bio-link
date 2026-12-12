import node from '@astrojs/node';
import { createHash } from 'node:crypto';
import { SPECULATION_JSON } from './src/config/speculation-rules.mjs';
import { THEME_SCRIPT } from './src/config/theme-script.mjs';
import { defineConfig } from 'astro/config';

const hashOf = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`;

export default defineConfig({
	site: 'https://bio.pietro.lungarini.it',
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	trailingSlash: 'always',
	security: {
		// Astro hashes its own scripts and styles; the theme script, the prefetch rules and the analytics are named here.
		csp: {
			algorithm: 'SHA-256',
			scriptDirective: {
				resources: ["'self'", 'https://cloud.umami.is'],
				hashes: [hashOf(THEME_SCRIPT), hashOf(SPECULATION_JSON)],
			},
			// Components set a few `style` attributes, such as each app's pastel colour.
			styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
			directives: [
				"default-src 'none'",
				"img-src 'self' data: https://cdn-pub.evenhub.evenrealities.com https://avatars.githubusercontent.com",
				"font-src 'self'",
				"connect-src 'self' https://cloud.umami.is https://api-gateway.umami.is https://gateway.umami.is",
				"manifest-src 'self'",
				"form-action 'self'",
				"frame-ancestors 'none'",
				"base-uri 'self'",
				"object-src 'none'",
			],
		},
		allowedDomains: [
			{ hostname: 'bio.pietro.lungarini.it' },
			{ hostname: '**.hosted.app' },
			{ hostname: 'localhost' },
		],
	},
	build: { inlineStylesheets: 'always' },
	compressHTML: false,
	vite: {
		build: {
			// Inlined CSS would otherwise carry the small font subsets as data URIs on every page.
			assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
		},
	},
});
