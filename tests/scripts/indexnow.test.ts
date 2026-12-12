import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { INDEXNOW_KEY, buildPayload, parseSitemap, selectUrls, waitForVersion } from '../../scripts/indexnow.mjs';

const SITEMAP = `<?xml version="1.0"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://a.it/</loc><lastmod>2026-12-05T08:30:00Z</lastmod></url>
  <url>
    <loc>https://a.it/evenhub-apps/</loc>
    <lastmod>2026-12-12T04:58:21Z</lastmod>
  </url>
  <url><loc>https://a.it/evenhub-apps/x/?a=1&amp;b=2</loc></url>
</urlset>`;

describe('parseSitemap', () => {
	it('reads each page and its date, and the escaped characters of a url', () => {
		expect(parseSitemap(SITEMAP)).toEqual([
			{ url: 'https://a.it/', modified: '2026-12-05T08:30:00Z' },
			{ url: 'https://a.it/evenhub-apps/', modified: '2026-12-12T04:58:21Z' },
			{ url: 'https://a.it/evenhub-apps/x/?a=1&b=2' },
		]);
	});
});

describe('selectUrls', () => {
	const pages = parseSitemap(SITEMAP);

	it('takes every page when no time is given', () => {
		expect(selectUrls(pages, 'a.it')).toHaveLength(3);
	});

	it('takes the pages changed since the time, and those with no date, which may have changed', () => {
		const since = new Date('2026-12-10T00:00:00Z');
		expect(selectUrls(pages, 'a.it', since)).toEqual(['https://a.it/evenhub-apps/', 'https://a.it/evenhub-apps/x/?a=1&b=2']);
	});

	it('never submits a url of another host, which IndexNow would refuse as a whole', () => {
		const foreign = [...pages, { url: 'https://evil.example/x/' }];
		expect(selectUrls(foreign, 'a.it')).not.toContain('https://evil.example/x/');
	});
});

describe('buildPayload', () => {
	it('names the host, the key and where the search engine finds it', () => {
		expect(buildPayload('a.it', ['https://a.it/'])).toEqual({
			host: 'a.it',
			key: INDEXNOW_KEY,
			keyLocation: `https://a.it/${INDEXNOW_KEY}.txt`,
			urlList: ['https://a.it/'],
		});
	});
});

describe('waitForVersion', () => {
	const answer = (version?: string) => async () =>
		new Response('', { headers: version ? { 'X-Content-Version': version } : {} });

	it('returns once the live site reports the release', async () => {
		const fetcher = vi.fn<() => Promise<Response>>().mockImplementationOnce(answer('old')).mockImplementationOnce(answer('new'));
		await waitForVersion({ site: 'https://a.it', version: 'new', fetcher, sleep: async () => {} });
		expect(fetcher).toHaveBeenCalledTimes(2);
	});

	it('gives up, so nothing is sent for a release that never went live', async () => {
		const fetcher = vi.fn(answer('old'));
		await expect(
			waitForVersion({ site: 'https://a.it', version: 'new', fetcher, sleep: async () => {}, attempts: 3 }),
		).rejects.toThrow(/not live/);
		expect(fetcher).toHaveBeenCalledTimes(3);
	});

	it('keeps waiting through a failed request', async () => {
		const fetcher = vi.fn<() => Promise<Response>>().mockRejectedValueOnce(new Error('down')).mockImplementation(answer('new'));
		await waitForVersion({ site: 'https://a.it', version: 'new', fetcher, sleep: async () => {} });
		expect(fetcher).toHaveBeenCalledTimes(2);
	});
});

describe('the key file', () => {
	it('is served from the site root and holds exactly the key', () => {
		expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
		const file = `public/${INDEXNOW_KEY}.txt`;
		expect(existsSync(file)).toBe(true);
		expect(readFileSync(file, 'utf8').trim()).toBe(INDEXNOW_KEY);
	});
});
