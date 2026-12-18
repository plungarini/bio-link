import { describe, expect, it } from 'vitest';
import { withEtag } from '../../src/server/etag';

const page = (init: ResponseInit = {}) =>
	new Response('<p>hello</p>', {
		headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=60' },
		...init,
	});
const get = (headers: Record<string, string> = {}, method = 'GET') =>
	new Request('https://a.it/', { method, headers });

describe('withEtag', () => {
	it('tags a page with a weak validator of its body, and keeps the body', async () => {
		const out = await withEtag(page(), get());
		expect(out.headers.get('ETag')).toMatch(/^W\/"[\w-]{16,}"$/);
		expect(await out.text()).toBe('<p>hello</p>');
		const other = await withEtag(new Response('<p>other</p>', { headers: { 'Content-Type': 'text/html' } }), get());
		expect(other.headers.get('ETag')).not.toBe(out.headers.get('ETag'));
	});

	it('answers 304 with no body when the visitor already has this exact page', async () => {
		const tag = (await withEtag(page(), get())).headers.get('ETag')!;
		const out = await withEtag(page(), get({ 'If-None-Match': tag }));
		expect(out.status).toBe(304);
		expect(await out.text()).toBe('');
		expect(out.headers.get('ETag')).toBe(tag);
		expect(out.headers.get('Cache-Control')).toBe('public, max-age=60');
		expect(out.headers.has('Content-Type')).toBe(false);
	});

	it('repeats the full page policy on a 304, so a refreshed cache entry keeps it', async () => {
		const policy = "default-src 'none'; script-src 'self'";
		const full = () => page({ headers: { 'Content-Type': 'text/html', 'Content-Security-Policy': policy } });
		const tag = (await withEtag(full(), get())).headers.get('ETag')!;
		const out = await withEtag(full(), get({ 'If-None-Match': tag }));
		expect(out.status).toBe(304);
		expect(out.headers.get('Content-Security-Policy')).toBe(policy);
	});

	it('sends the page when the body changed, so a changed counter is never hidden', async () => {
		const stale = (await withEtag(new Response('<p>1</p>', { headers: { 'Content-Type': 'text/html' } }), get())).headers.get('ETag')!;
		const out = await withEtag(page(), get({ 'If-None-Match': stale }));
		expect(out.status).toBe(200);
	});

	it('reads a list of validators, a strong copy of the tag and the wildcard', async () => {
		const tag = (await withEtag(page(), get())).headers.get('ETag')!;
		for (const header of [`"x", ${tag}`, tag.slice(2), '*']) {
			expect((await withEtag(page(), get({ 'If-None-Match': header }))).status).toBe(304);
		}
	});

	it('leaves other methods, other statuses and responses that already have a validator alone', async () => {
		expect((await withEtag(page(), get({}, 'POST'))).headers.has('ETag')).toBe(false);
		expect((await withEtag(page({ status: 404 }), get())).headers.has('ETag')).toBe(false);
		const tagged = new Response('x', { headers: { ETag: '"own"', 'Content-Type': 'text/html' } });
		expect((await withEtag(tagged, get())).headers.get('ETag')).toBe('"own"');
	});

	it('does not touch a response without a body, such as a redirect', async () => {
		const out = await withEtag(new Response(null, { status: 301, headers: { Location: '/x/' } }), get());
		expect(out.status).toBe(301);
		expect(out.headers.has('ETag')).toBe(false);
	});
});
