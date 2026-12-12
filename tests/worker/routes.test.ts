import { describe, expect, it } from 'vitest';
import worker from '../../server/src/index';
import { fakeD1 } from './fake-d1';

const SNAPSHOT = { taken_at: '2026-12-12T05:17:52Z' };
const storedApp = {
	package_id: 'com.example.birdie',
	summary: { name: 'Birdie' },
	raw: { apps_get: { data: { name: 'Birdie', description: 'About', icon: 'a/i.png', foreground: ['a/f.png'], downloads: 3, metrics: { rating: 4 } } } },
};

function setup(rows: Record<string, unknown[]> = {}) {
	const { db, prepared, batched } = fakeD1((sql) => {
		const hit = Object.keys(rows).find((fragment) => sql.includes(fragment));
		return hit ? (rows[hit] as unknown[]) : [];
	});
	const call = (path: string, init: RequestInit & { token?: string } = {}) =>
		worker.fetch(
			new Request(`https://stats.test${path}`, {
				...init,
				headers: { ...(init.token && { authorization: `Bearer ${init.token}` }) },
			}),
			{ DB: db, API_TOKEN: 'secret' },
		);
	return { call, prepared, batched };
}

describe('public routes', () => {
	it('answers health and CORS preflight without a token', async () => {
		const { call } = setup();
		expect((await call('/health')).status).toBe(200);
		const preflight = await call('/public', { method: 'OPTIONS' });
		expect(preflight.status).toBe(204);
		expect(preflight.headers.get('access-control-allow-origin')).toBe('*');
	});

	it('serves the public feed without raw data, with CDN urls and a short cache', async () => {
		const { call } = setup({ 'FROM snapshots': [SNAPSHOT], 'FROM app_snapshots': [{ json: JSON.stringify(storedApp) }] });
		const response = await call('/public');
		expect(response.headers.get('cache-control')).toBe('public, max-age=300');
		expect(response.headers.get('access-control-allow-origin')).toBe('*');
		const body = await response.json();
		expect(body.taken_at).toBe(SNAPSHOT.taken_at);
		expect(body.apps[0]).toMatchObject({
			name: 'Birdie',
			description: 'About',
			assets: { icon: 'https://cdn-pub.evenhub.evenrealities.com/a/i.png', foreground: ['https://cdn-pub.evenhub.evenrealities.com/a/f.png'] },
			stats: { downloads: 3, rating: 4 },
		});
		expect(JSON.stringify(body)).not.toContain('apps_get');
	});

	it('answers 404 while no snapshot exists, with CORS headers', async () => {
		const response = await setup().call('/public');
		expect(response.status).toBe(404);
		expect(response.headers.get('access-control-allow-origin')).toBe('*');
	});

	it('turns a database failure into a 500 that still carries CORS', async () => {
		const { db } = fakeD1(() => {
			throw new Error('d1 down');
		});
		const response = await worker.fetch(new Request('https://stats.test/public'), { DB: db });
		expect(response.status).toBe(500);
		expect(response.headers.get('access-control-allow-origin')).toBe('*');
	});
});

describe('private routes', () => {
	it.each(['/latest', '/metrics', '/snapshots'])('refuses %s without the right token', async (path) => {
		const { call } = setup();
		expect((await call(path)).status).toBe(401);
		expect((await call(path, { token: 'wrong' })).status).toBe(401);
	});

	it('refuses everything when no token is configured', async () => {
		const { db } = fakeD1();
		const response = await worker.fetch(new Request('https://stats.test/latest', { headers: { authorization: 'Bearer ' } }), { DB: db });
		expect(response.status).toBe(401);
	});

	it('answers 404 for an unknown route once authorized', async () => {
		expect((await setup().call('/nope', { token: 'secret' })).status).toBe(404);
	});

	it('latest drops the raw answers unless full=1', async () => {
		const rows = { 'FROM snapshots': [SNAPSHOT], 'FROM app_snapshots': [{ json: JSON.stringify(storedApp) }] };
		const lean = await (await setup(rows).call('/latest', { token: 'secret' })).json();
		expect(lean.apps[0].raw).toBeUndefined();
		const full = await (await setup(rows).call('/latest?full=1', { token: 'secret' })).json();
		expect(full.apps[0].raw).toBeDefined();
	});

	it('clamps the metrics limit and binds filters as parameters, never into the SQL text', async () => {
		const { call, prepared } = setup();
		await call("/metrics?package_id=a'b&limit=999999", { token: 'secret' });
		const bound = prepared.filter((p) => p.sql.includes('FROM metrics') && p.values.length > 0).at(-1)!;
		expect(bound.sql).not.toContain("a'b");
		expect(bound.values).toEqual(["a'b", 10000]);
	});
});
