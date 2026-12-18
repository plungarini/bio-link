import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config/site';
import { UMAMI, UMAMI_LOADER, UMAMI_POLICY } from '../../src/config/umami-loader.mjs';

describe('analytics loader', () => {
	it('loads the script and counts the site the site config names', () => {
		expect(UMAMI.src).toBe(SITE.umami.src);
		expect(UMAMI.websiteId).toBe(SITE.umami.websiteId);
		expect(UMAMI.domains).toBe(SITE.host);
	});

	it('sets every data attribute before the script is appended, and keeps the old options', () => {
		const append = UMAMI_LOADER.indexOf('appendChild');
		for (const name of ['data-website-id', 'data-domains', 'data-do-not-track', 'data-performance']) {
			const at = UMAMI_LOADER.indexOf(name);
			expect(at).toBeGreaterThan(-1);
			expect(at).toBeLessThan(append);
		}
		expect(UMAMI_LOADER).toContain("'data-do-not-track','true'");
	});

	it('sets the script address through one Trusted Types policy that only accepts that address', () => {
		expect(UMAMI_LOADER).toContain(`createPolicy("${UMAMI_POLICY}"`);
		expect(UMAMI_LOADER).toContain('url!==src');
	});

	it('cannot end its own script element early', () => {
		expect(UMAMI_LOADER).not.toMatch(/<\/script|<!--/i);
	});
});
