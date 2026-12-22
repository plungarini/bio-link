import node from '@astrojs/node';
import { createHash } from 'node:crypto';
import { SPECULATION_JSON } from './src/config/speculation-rules.mjs';
import { UMAMI_BEACON, UMAMI_LOADER, UMAMI_POLICY } from './src/config/umami-loader.mjs';
import { THEME_SCRIPT } from './src/config/theme-script.mjs';
import { defineConfig } from 'astro/config';

const hashOf = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`;

const DAY = 86_400_000;
/** RFC 9116 wants an expiry no more than a year out: fixed once per build, not moved by every request. */
const SECURITY_TXT_EXPIRES = new Date(Date.now() + 360 * DAY).toISOString();

export default defineConfig({
	site: 'https://bio.pietro.lungarini.it',
	// No page renders Markdown; the default highlighter writes inline styles the policy would block.
	markdown: { syntaxHighlight: false },
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	trailingSlash: 'always',
	security: {
		// Astro hashes its own scripts and styles; the theme script, the prefetch rules and the analytics loader are named
		// here. `strict-dynamic` lets the hashed loader add the analytics script, so no host list is trusted for scripts.
		csp: {
			algorithm: 'SHA-256',
			scriptDirective: {
				strictDynamic: true,
				resources: ["'self'"],
				hashes: [hashOf(THEME_SCRIPT), hashOf(SPECULATION_JSON), hashOf(UMAMI_LOADER)],
			},
			// No component sets a `style` attribute (client code only uses CSSOM), so no inline-style exception is needed.
			styleDirective: { resources: ["'self'"] },
			directives: [
				"default-src 'none'",
				"img-src 'self' data: https://cdn-pub.evenhub.evenrealities.com https://avatars.githubusercontent.com",
				"font-src 'self'",
				`connect-src 'self' ${UMAMI_BEACON}`,
				"manifest-src 'self'",
				"form-action 'self'",
				"frame-ancestors 'none'",
				"base-uri 'self'",
				"object-src 'none'",
				"require-trusted-types-for 'script'",
				// The analytics loader is the only code that sets a script address, through this one policy.
				`trusted-types ${UMAMI_POLICY}`,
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
		define: { __SECURITY_TXT_EXPIRES__: JSON.stringify(SECURITY_TXT_EXPIRES) },
		// Bundled into the server build: loading it from node_modules reads 95 files on every start.
		ssr: { noExternal: ['zod'] },
		build: {
			// Inlined CSS would otherwise carry the small font subsets as data URIs on every page.
			assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
		},
	},
});
