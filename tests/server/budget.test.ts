import { createServer, type Server } from 'node:http';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { filesUnder, ROOT } from '../architecture/source-files';

/** Without a build there is nothing to weigh: a visible skip locally, a failure in CI. */
const built = filesUnder('dist/server').includes('dist/server/entry.mjs');
const required = built || Boolean(process.env['CI']);

const size = (file: string) => statSync(join(ROOT, file)).size;

/** Raw HTML budget per page: measured size plus about 10 percent. */
const PAGES: [string, number][] = [
	['/', 56_000],
	['/evenhub-apps/', 89_500],
	['/nope/', 25_500],
];
const INLINE_CSS = 32 * 1024;

describe('static assets', () => {
	it('keeps the grain tile under 45 KB', () => {
		expect(size('src/assets/noise.webp')).toBeLessThan(45 * 1024);
	});

	it('keeps every shipped woff2 file under 75 KB', () => {
		const fonts = filesUnder('dist/client', /\.woff2$/);
		if (fonts.length === 0) return expect(required, 'no woff2 in dist/client: run `npm run build`').toBe(false);
		expect(fonts.filter((file) => size(file) > 75 * 1024).map((file) => `${file}: ${size(file)} B`)).toEqual([]);
	});

});

describe.skipIf(!required)('page budgets (needs `npm run build`)', () => {
	let server: Server;
	let origin = '';
	beforeAll(async () => {
		expect(built, 'dist/server is missing: run `npm run build` first').toBe(true);
		process.env['ASTRO_NODE_AUTOSTART'] = 'disabled';
		process.env['STARTUP_SEED'] = 'off';
		const { handler } = await import(pathToFileURL(join(ROOT, 'dist/server/entry.mjs')).href);
		server = createServer(handler);
		await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
		origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
	}, 60_000);
	afterAll(() => new Promise((done) => (server ? server.close(done) : done(undefined))));

	it.each(PAGES)('%s stays within the HTML and inline CSS budgets', async (path, raw) => {
		const html = await (await fetch(origin + path)).text();
		expect(Buffer.byteLength(html), `${path}: raw HTML`).toBeLessThanOrEqual(raw);
		const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].reduce((sum, match) => sum + Buffer.byteLength(match[1]!), 0);
		expect(css, `${path}: ${css} B inline CSS, budget ${INLINE_CSS} B`).toBeLessThanOrEqual(INLINE_CSS);
	});
});
