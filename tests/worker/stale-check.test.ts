import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../server/src/index';
import { fakeD1 } from './fake-d1';

const HOUR = 3_600_000;

function run(lastOk: string | null, topic: string | null = 'topic-x') {
	const { db } = fakeD1(() => (lastOk ? [{ taken_at: lastOk }] : []));
	const fetcher = vi.fn(async () => new Response('ok'));
	vi.stubGlobal('fetch', fetcher);
	let work: Promise<unknown> = Promise.resolve();
	return worker.scheduled({}, { DB: db, NTFY_TOPIC: topic ?? undefined }, { waitUntil: (p) => (work = p) }).then(() => work).then(() => fetcher);
}

afterEach(() => vi.unstubAllGlobals());

describe('scheduled stale check', () => {
	it('stays quiet while the last good snapshot is recent', async () => {
		const fetcher = await run(new Date(Date.now() - 5 * HOUR).toISOString());
		expect(fetcher).not.toHaveBeenCalled();
	});

	it('alerts ntfy once the last good snapshot is older than 20 hours', async () => {
		const fetcher = await run(new Date(Date.now() - 30 * HOUR).toISOString());
		expect(fetcher).toHaveBeenCalledTimes(1);
		const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
		expect(url).toBe('https://ntfy.sh/topic-x');
		expect(String(init.body)).toMatch(/for 30 h/);
	});

	it('alerts when no snapshot ever arrived, and does nothing without a topic', async () => {
		expect(String(((await run(null)).mock.calls[0] as unknown as [string, RequestInit])[1].body)).toMatch(/ever arrived/);
		expect(await run(null, null)).not.toHaveBeenCalled();
	});

	it('never throws, even when ntfy is unreachable', async () => {
		const { db } = fakeD1(() => []);
		vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
		let work: Promise<unknown> = Promise.resolve();
		await worker.scheduled({}, { DB: db, NTFY_TOPIC: 't' }, { waitUntil: (p) => (work = p) });
		await expect(work).resolves.toBeUndefined();
	});
});
