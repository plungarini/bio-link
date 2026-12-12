import node from '@astrojs/node';
import { defineConfig } from 'astro/config';

export default defineConfig({
	site: 'https://bio.pietro.lungarini.it',
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	trailingSlash: 'always',
	security: {
		allowedDomains: [
			{ hostname: 'bio.pietro.lungarini.it' },
			{ hostname: '**.hosted.app' },
			{ hostname: 'localhost' },
		],
	},
	build: { inlineStylesheets: 'always' },
	compressHTML: false,
});
