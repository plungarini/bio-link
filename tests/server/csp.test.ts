import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import config from '../../astro.config.mjs';
import { SPECULATION_JSON } from '../../src/config/speculation-rules.mjs';
import { THEME_SCRIPT, THEME_STORAGE_KEY } from '../../src/config/theme-script.mjs';

const csp = config.security?.csp;
if (!csp || csp === true) throw new Error('The site needs an explicit CSP');
const script = csp.scriptDirective ?? {};
const directives = csp.directives ?? [];

describe('content security policy', () => {
	it('allows the theme script by the hash of the text the page renders', () => {
		const hash = `sha256-${createHash('sha256').update(THEME_SCRIPT).digest('base64')}`;
		expect(script.hashes).toContain(hash);
	});

	it('allows the prefetch rules by the hash of the text the page renders', () => {
		const hash = `sha256-${createHash('sha256').update(SPECULATION_JSON).digest('base64')}`;
		expect(script.hashes).toContain(hash);
	});

	it('keeps the theme script free of anything that could end the element early', () => {
		expect(THEME_SCRIPT).not.toMatch(/<\/script|<!--/i);
		expect(THEME_SCRIPT).toContain(THEME_STORAGE_KEY);
	});

	it('never allows inline or eval scripts, or other origins than the analytics', () => {
		const resources = (script.resources ?? []).map((entry) => (typeof entry === 'string' ? entry : entry.resource));
		expect(resources).toEqual(["'self'", 'https://cloud.umami.is']);
	});

	it('denies everything not named, and framing, plugins and foreign bases', () => {
		for (const directive of ["default-src 'none'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
			expect(directives).toContain(directive);
		}
	});

	it('only lets images come from the site, data URIs and the two hosts of the API data', () => {
		const images = directives.find((directive) => directive.startsWith('img-src'));
		expect(images).toBe(
			"img-src 'self' data: https://cdn-pub.evenhub.evenrealities.com https://avatars.githubusercontent.com",
		);
	});
});
