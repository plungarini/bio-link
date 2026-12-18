import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/config/site';
import { ARD_PATH, buildArdManifest } from '../../src/core/site-files';

const manifest = buildArdManifest({ siteUrl: SITE.url, host: SITE.host, name: SITE.name });

describe('ARD manifest', () => {
	it('lives under the well-known path and states its spec version', () => {
		expect(ARD_PATH).toBe('/.well-known/ard.json');
		expect(manifest.specVersion).toBe('0.91');
	});

	it('gives every entry an identifier, a media type, a name and exactly one url', () => {
		expect(manifest.entries.length).toBeGreaterThan(0);
		for (const entry of manifest.entries) {
			expect(entry.identifier).toMatch(/^urn:air:bio\.pietro\.lungarini\.it:[a-z-]+$/);
			expect(entry.type).toMatch(/^[a-z]+\/[a-z.+-]+$/);
			expect(entry.url.startsWith(`${SITE.url}/`)).toBe(true);
			expect(entry.displayName).not.toBe('');
			expect(entry).not.toHaveProperty('data');
		}
	});

	it('has unique identifiers and 2 to 5 queries per entry', () => {
		const ids = manifest.entries.map((entry) => entry.identifier);
		expect(new Set(ids).size).toBe(ids.length);
		for (const { representativeQueries } of manifest.entries) {
			expect(representativeQueries.length).toBeGreaterThanOrEqual(2);
			expect(representativeQueries.length).toBeLessThanOrEqual(5);
		}
	});

	it('lists only files the site serves, with no invented MCP or agent card', () => {
		const types = new Set(manifest.entries.map((entry) => entry.type));
		expect([...types].sort()).toEqual(['application/xml', 'text/markdown', 'text/plain']);
		expect(manifest.entries.map((entry) => new URL(entry.url).pathname)).toEqual([
			'/llms.txt',
			'/llms-full.txt',
			'/index.md',
			'/evenhub-apps/index.md',
			'/sitemap.xml',
		]);
	});
});
