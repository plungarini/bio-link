import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createListener, withSlashForUnknownPage } from '../../src/server/node/listener.mjs';

const clientDir = mkdtempSync(join(tmpdir(), 'bio-link-'));
let server: Server;
let origin = '';

/** Stands in for the adapter: it sets its own max-age=0 only when none is set yet. */
function handler(req: IncomingMessage, res: ServerResponse) {
	if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'public, max-age=0');
	res.statusCode = Number(req.headers['x-status'] ?? 200);
	res.end('ok');
}

beforeAll(async () => {
	mkdirSync(join(clientDir, '_astro'));
	writeFileSync(join(clientDir, 'robots.txt'), 'x');
	mkdirSync(join(clientDir, 'sig'));
	writeFileSync(join(clientDir, 'sig', 'avatar.png'), 'x');
	writeFileSync(join(clientDir, '_astro', 'a.js'), 'x');
	server = createServer(createListener(handler, clientDir));
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
	server.close();
	rmSync(clientDir, { recursive: true, force: true });
});

const cacheOf = async (path: string, status = 200) => {
	const response = await fetch(origin + path, { headers: { 'x-status': String(status) } });
	return response.headers.get('Cache-Control');
};

describe('createListener', () => {
	it('caches public files', async () => {
		const expected = 'public, max-age=86400, stale-while-revalidate=604800';
		expect(await cacheOf('/robots.txt')).toBe(expected);
		expect(await cacheOf('/robots.txt?v=2', 304)).toBe(expected);
	});

	it('caches email signature images for 30 days', async () => {
		expect(await cacheOf('/sig/avatar.png')).toBe('public, max-age=2592000, stale-while-revalidate=604800');
		expect(await cacheOf('/sig/missing.png')).toBe('public, max-age=0');
	});

	it('leaves pages, hashed assets and errors alone', async () => {
		expect(await cacheOf('/')).toBe('public, max-age=0');
		expect(await cacheOf('/missing.png')).toBe('public, max-age=0');
		expect(await cacheOf('/_astro/a.js')).toBe('public, max-age=0');
		expect(await cacheOf('/%2e%2e/robots.txt%00')).toBe('public, max-age=0');
		expect(await cacheOf('/robots.txt', 412)).toBe('public, max-age=0');
	});

	it('adds the security headers to every answer', async () => {
		const response = await fetch(origin + '/', { headers: { 'x-status': '301' }, redirect: 'manual' });
		expect(response.headers.get('Strict-Transport-Security')).toBe('max-age=63072000; includeSubDomains');
		expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
	});
});

describe('immutable build files on HEAD', () => {
	it('marks a hashed file immutable when only the head is sent', async () => {
		const head = await fetch(origin + '/_astro/a.js', { method: 'HEAD' });
		expect(head.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
		const missing = await fetch(origin + '/_astro/gone.js', { method: 'HEAD', headers: { 'x-status': '404' } });
		expect(missing.headers.get('Cache-Control')).toBe('public, max-age=0');
	});
});

describe('withSlashForUnknownPage', () => {
	it('adds the slash to an address no page can have, keeping the query', () => {
		expect(withSlashForUnknownPage('/nope')).toBe('/nope/');
		expect(withSlashForUnknownPage('/a/b?x=1')).toBe('/a/b/?x=1');
	});

	it('leaves the home page, files, the apps pages, build files and odd paths alone', () => {
		for (const url of ['/', '/robots.txt', '/.well-known/ard.json', '/evenhub-apps', '/evenhub-apps/birdie', '/_astro/x', '/nope/', '//host']) {
			expect(withSlashForUnknownPage(url)).toBe(url);
		}
	});
});

