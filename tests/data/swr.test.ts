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
});
