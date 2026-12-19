import { describe, expect, it, vi } from 'vitest';
import { createCachedValue } from '../../src/data/cache';

function setup(load: () => Promise<string>) {
	let time = 0;
	const cache = createCachedValue({
		load,
		ttlMs: 100,
		maxStaleMs: 1000,
		retryMs: 50,
		now: () => time,
	});
	return { cache, advance: (ms: number) => (time += ms) };
}

describe('createCachedValue with a lifetime per value', () => {
	it('keeps a value fresh for the time its own lifetime says, and as long past it as the grace allows', async () => {
		let time = 0;
		const load = vi.fn<() => Promise<string>>().mockResolvedValueOnce('a').mockResolvedValue('b');
		const cache = createCachedValue({
			load,
			ttlMs: 100,
			maxStaleMs: 1000, // 900 ms of grace past the lifetime
			ttlFor: () => 5000,
			retryMs: 50,
			now: () => time,
		});
		await cache.get();
		time = 4999;
		expect(await cache.get()).toBe('a');
		expect(load).toHaveBeenCalledTimes(1);
		time = 5001;
		expect(await cache.get()).toBe('b');
		expect(load).toHaveBeenCalledTimes(2);
	});
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createCachedValue', () => {
	it('serves a fresh value without loading again', async () => {
		const load = vi.fn(async () => 'a');
		const { cache, advance } = setup(load);
		await cache.get();
		advance(99);
		expect(await cache.get()).toBe('a');
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('refreshes a stale value within the same call when the upstream is quick', async () => {
		const load = vi.fn<() => Promise<string>>().mockResolvedValueOnce('a').mockResolvedValue('b');
		const { cache, advance } = setup(load);
		await cache.get();
		advance(200);
		expect(await cache.get()).toBe('b');
	});

	it('serves the stale value when the refresh is slow, and keeps the late result', async () => {
		let finish: (value: string) => void = () => {};
		const slow = new Promise<string>((resolve) => (finish = resolve));
		const load = vi.fn<() => Promise<string>>().mockResolvedValueOnce('a').mockReturnValue(slow);
		let time = 0;
		const cache = createCachedValue({
			load,
			ttlMs: 100,
			maxStaleMs: 1000,
			retryMs: 50,
			staleWaitMs: 5,
			now: () => time,
		});
		await cache.get();
		time = 200;
		expect(await cache.get()).toBe('a');
		finish('b');
		await settle();
		expect(await cache.get()).toBe('b');
	});

	it('waits for the refresh once past the stale limit', async () => {
		const load = vi.fn<() => Promise<string>>().mockResolvedValueOnce('a').mockResolvedValue('b');
		const { cache, advance } = setup(load);
		await cache.get();
		advance(1000);
		expect(await cache.get()).toBe('b');
	});

	it('keeps the last good value when the refresh fails', async () => {
		const load = vi
			.fn<() => Promise<string>>()
			.mockResolvedValueOnce('a')
			.mockRejectedValue(new Error('down'));
		const { cache, advance } = setup(load);
		await cache.get();
		advance(5000);
		expect(await cache.get()).toBe('a');
	});

	it('shares one load between concurrent calls', async () => {
		const load = vi.fn(async () => 'a');
		const { cache } = setup(load);
		expect(await Promise.all([cache.get(), cache.get()])).toEqual(['a', 'a']);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('answers null when never loaded and retries only after the delay', async () => {
		const load = vi
			.fn<() => Promise<string>>()
			.mockRejectedValueOnce(new Error('down'))
			.mockResolvedValue('a');
		const { cache, advance } = setup(load);
		expect(await cache.get()).toBeNull();
		expect(await cache.get()).toBeNull();
		expect(load).toHaveBeenCalledTimes(1);
		advance(50);
		expect(await cache.get()).toBe('a');
	});

	it('answers null after the cold wait and keeps the load running', async () => {
		let finish: (value: string) => void = () => {};
		const load = vi.fn(() => new Promise<string>((resolve) => (finish = resolve)));
		const cache = createCachedValue({
			load,
			ttlMs: 100,
			maxStaleMs: 1000,
			retryMs: 50,
			coldWaitMs: 5,
		});
		expect(await cache.get()).toBeNull();
		finish('a');
		await settle();
		expect(await cache.get()).toBe('a');
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('waits about 800 ms on a cold start by default', async () => {
		vi.useFakeTimers();
		const { cache } = setup(() => new Promise<string>(() => {}));
		let answer: string | null | undefined;
		void cache.get().then((value) => (answer = value));
		await vi.advanceTimersByTimeAsync(799);
		expect(answer).toBeUndefined();
		await vi.advanceTimersByTimeAsync(1);
		expect(answer).toBeNull();
		vi.useRealTimers();
	});
});

describe('createCachedValue while the server starts', () => {
	const STARTING = Symbol.for('site.starting');
	const flags = globalThis as Record<symbol, unknown>;

	it('waits for the first load to finish, however long it takes', async () => {
		flags[STARTING] = true;
		try {
			const cache = createCachedValue({
				load: () => new Promise<string>((resolve) => setTimeout(resolve, 60, 'loaded')),
				ttlMs: 100,
				maxStaleMs: 1000,
				retryMs: 50,
				coldWaitMs: 5,
			});
			expect(await cache.get()).toBe('loaded');
		} finally {
			delete flags[STARTING];
		}
	});

	it('answers with nothing after the cold wait once the server is open', async () => {
		const cache = createCachedValue({
			load: () => new Promise<string>((resolve) => setTimeout(resolve, 60, 'loaded')),
			ttlMs: 100,
			maxStaleMs: 1000,
			retryMs: 50,
			coldWaitMs: 5,
		});
		expect(await cache.get()).toBeNull();
	});
});
