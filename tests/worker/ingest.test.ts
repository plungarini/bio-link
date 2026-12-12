import { describe, expect, it } from 'vitest';
import worker from '../../server/src/index';
import { fakeD1 } from './fake-d1';

function post(body: unknown, raw = false) {
	const { db, batched } = fakeD1();
	const request = new Request('https://stats.test/ingest', {
		method: 'POST',
		headers: { authorization: 'Bearer secret' },
		body: raw ? (body as string) : JSON.stringify(body),
	});
	return { send: () => worker.fetch(request, { DB: db, API_TOKEN: 'secret' }), batched };
}

const app = { package_id: 'com.example.a', stats: { downloads: 5, nested: { likes: 2 } }, testers: { total: 7 } };

describe('POST /ingest', () => {
	it('rejects a body that is not JSON', async () => {
		expect((await post('{nope', true).send()).status).toBe(400);
	});

	it('rejects a snapshot without a valid date or apps list', async () => {
		expect((await post({ taken_at: 'yesterday', apps: [] }).send()).status).toBe(400);
		expect((await post({ taken_at: '2026-12-12T05:00:00Z' }).send()).status).toBe(400);
	});

	it('rejects too many apps', async () => {
		const apps = Array.from({ length: 41 }, (_, i) => ({ package_id: `p${i}` }));
		expect((await post({ taken_at: '2026-12-12T05:00:00Z', apps }).send()).status).toBe(413);
	});

	it('stores the snapshot, every app and the flattened metrics in one batch', async () => {
		const { send, batched } = post({ taken_at: '2026-12-12T05:00:00Z', ok: true, apps: [app, { name: 'no id' }] });
		const body = await (await send()).json();
		expect(body).toMatchObject({ ok: true, apps: 1, metrics: 3, raw_dropped_for: 0 });
		expect(batched).toHaveLength(1);
		const metrics = JSON.parse(String(batched[0]!.at(-1)!.values[1]));
		expect(metrics).toEqual([
			{ p: 'com.example.a', m: 'downloads', v: 5 },
			{ p: 'com.example.a', m: 'nested.likes', v: 2 },
			{ p: 'com.example.a', m: 'testers_total', v: 7 },
		]);
	});

	it('drops the raw answer of an app too big for a D1 row and says so', async () => {
		const huge = { package_id: 'big', raw: { blob: 'x'.repeat(1_900_000) } };
		const { send, batched } = post({ taken_at: '2026-12-12T05:00:00Z', apps: [huge] });
		expect((await (await send()).json()).raw_dropped_for).toBe(1);
		const stored = JSON.parse(String(batched[0]![1]!.values[2]));
		expect(stored).toEqual({ package_id: 'big', raw_dropped: true });
	});
});
