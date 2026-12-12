import { describe, expect, it } from 'vitest';
import version from '../../src/config/content-version.json';
import { hashRenderedSources } from '../../scripts/content-hash.mjs';

describe('content version', () => {
	it('is a day, and matches the files that render the pages', async () => {
		expect(version.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		// A sitemap date must be true: when this fails, a page changed, so run `npm run content:stamp`.
		expect(await hashRenderedSources()).toBe(version.hash);
	});
});
