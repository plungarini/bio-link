export interface CachedValueOptions<T> {
	load: () => Promise<T>;
	ttlMs: number;
	/** How long a value may be served at all: the gap to `ttlMs` is the grace past its lifetime. */
	maxStaleMs: number;
	/** The lifetime of one loaded value, when it is not the same for all (`ttlMs` otherwise). */
	ttlFor?: (value: T, now: number) => number;
	retryMs: number;
	/** How long a stale read waits for the refresh: Cloud Run throttles the CPU between requests. */
	staleWaitMs?: number;
	/** How long a read with nothing cached waits for the first load. */
	coldWaitMs?: number;
	now?: () => number;
}

export interface CachedValue<T> {
	/** Never rejects; `null` while nothing has loaded yet. */
	get(): Promise<T | null>;
}

/** Set by the server entry while it warms the pages, before the public port opens (`warm-up.mjs`). */
const STARTING = Symbol.for('site.starting');

function isStarting(): boolean {
	return Reflect.get(globalThis, STARTING) === true;
}

export function createCachedValue<T>(options: CachedValueOptions<T>): CachedValue<T> {
	const { load, ttlMs, maxStaleMs, retryMs, ttlFor, now = Date.now } = options;
	const grace = maxStaleMs - ttlMs;
	const { staleWaitMs = 600, coldWaitMs = 800 } = options;
	let entry: { value: T; freshUntil: number; staleUntil: number } | null = null;
	let failedAt: number | null = null;
	let inFlight: Promise<void> | null = null;

	async function run(): Promise<void> {
		try {
			const value = await load();
			const loadedAt = now();
			const lifetime = ttlFor ? ttlFor(value, loadedAt) : ttlMs;
			entry = { value, freshUntil: loadedAt + lifetime, staleUntil: loadedAt + lifetime + grace };
			failedAt = null;
		} catch {
			// Adapters log their own failures; here the last good value simply stays.
			failedAt = now();
		} finally {
			inFlight = null;
		}
	}

	/** Shares the running load, and does not hammer an upstream that just failed. */
	function refresh(): Promise<void> {
		if (inFlight) return inFlight;
		if (failedAt !== null && now() - failedAt < retryMs) return Promise.resolve();
		inFlight = run();
		return inFlight;
	}

	/** Read through a function: the load assigns `entry` behind the type checker's back. */
	function currentValue(): T | null {
		return entry ? entry.value : null;
	}

	return {
		async get() {
			if (entry) {
				const time = now();
				if (time < entry.freshUntil) return entry.value;
				if (time < entry.staleUntil) {
					await waitAtMost(refresh(), staleWaitMs);
					return entry.value;
				}
				await refresh();
				return entry.value;
			}
			// No visitor waits while the server starts, and a load still running when the port opens would stall.
			if (isStarting()) await refresh();
			// Otherwise the load keeps running: the caller answers with its fallback in the meantime.
			else await waitAtMost(refresh(), coldWaitMs);
			return currentValue();
		},
	};
}

async function waitAtMost(work: Promise<void>, ms: number): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const limit = new Promise<void>((resolve) => {
		timer = setTimeout(resolve, ms);
	});
	await Promise.race([work, limit]);
	clearTimeout(timer);
}
