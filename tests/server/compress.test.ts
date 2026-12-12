import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { compress } from '../../src/server/compress';

const html = '<p>hello</p>'.repeat(50);
const page = (type = 'text/html') => new Response(html, { headers: { 'Content-Type': type } });
const bytes = async (response: Response) => Buffer.from(await response.arrayBuffer());

describe('compress', () => {
	it('prefers brotli and marks the response', async () => {
		const out = await compress(page(), 'gzip, deflate, br');
		expect(out.headers.get('Content-Encoding')).toBe('br');
		expect(out.headers.get('Vary')).toBe('Accept-Encoding');
		expect(brotliDecompressSync(await bytes(out)).toString()).toBe(html);
	});

	it('falls back to gzip', async () => {
		const out = await compress(page(), 'gzip');
		expect(gunzipSync(await bytes(out)).toString()).toBe(html);
	});

	it('leaves clients without support and binary files alone', async () => {
		expect((await compress(page(), '')).headers.get('Content-Encoding')).toBeNull();
		expect((await compress(page('image/png'), 'br')).headers.get('Content-Encoding')).toBeNull();
	});

	it('honours q=0', async () => {
		const encodingFor = async (accept: string) =>
			(await compress(page(), accept)).headers.get('Content-Encoding');
		expect(await encodingFor('br;q=0, gzip')).toBe('gzip');
		expect(await encodingFor('br; q=0.000, gzip;q=0')).toBeNull();
		expect(await encodingFor('gzip;q=0.5, BR;q=0.1')).toBe('br');
	});
});
