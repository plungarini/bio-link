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
	/** A value known before the first read (build-time data): it answers at once and a refresh runs behind it. */
	seed?: T;
	/** How long the seed counts as fresh from its first read, so the refresh it starts can finish unwaited. */
	seedGraceMs?: number;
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

interface Entry<T> {
	value: T;
	freshUntil: number;
	staleUntil: number;
}

/** A seed is stale until it is first read, and never past its stale window: it stays until a load replaces it. */
function seedEntry<T>(value: T): Entry<T> {
	return { value, freshUntil: 0, staleUntil: Infinity };
}

/**
 * Adapters log their own failures, so the last good value stays. While the server starts no visitor waits and the
 * load finishes before the port opens; otherwise the load keeps running and the caller answers with its fallback.
 */
export function createCachedValue<T>(options: CachedValueOptions<T>): CachedValue<T> {
	const { load, ttlMs, maxStaleMs, retryMs, ttlFor, now = Date.now, seed, seedGraceMs = 2000 } = options;
	const { staleWaitMs = 600, coldWaitMs = 800 } = options;
	const grace = maxStaleMs - ttlMs;
	let entry: Entry<T> | null = seed === undefined ? null : seedEntry(seed);
	let seedPending = seed !== undefined;
	let failedAt: number | null = null;
	let inFlight: Promise<void> | null = null;

	async function run(): Promise<void> {
		try {
			const value = await load();
			const loadedAt = now();
			const freshUntil = loadedAt + (ttlFor ? ttlFor(value, loadedAt) : ttlMs);
			entry = { value, freshUntil, staleUntil: freshUntil + grace };
			failedAt = null;
		} catch {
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

	/** A read with a value in hand: fresh, stale while refreshing, or past the stale window. */
	async function readEntry(held: Entry<T>): Promise<T> {
		const time = now();
		if (seedPending) {
			seedPending = false;
			held.freshUntil = time + seedGraceMs;
			void refresh();
			return held.value;
		}
		if (time >= held.freshUntil) {
			await (time < held.staleUntil ? waitAtMost(refresh(), staleWaitMs) : refresh());
		}
		return currentValue() ?? held.value;
	}

	return {
		async get() {
			if (entry) return readEntry(entry);
			if (isStarting()) await refresh();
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
