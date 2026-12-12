export interface CachedValueOptions<T> {
	load: () => Promise<T>;
	ttlMs: number;
	maxStaleMs: number;
	retryMs: number;
	/** How long a stale read waits for the refresh: Cloud Run throttles the CPU between requests. */
	staleWaitMs?: number;
	now?: () => number;
}

export interface CachedValue<T> {
	/** Never rejects; `null` only while nothing has ever loaded. */
	get(): Promise<T | null>;
}

export function createCachedValue<T>(options: CachedValueOptions<T>): CachedValue<T> {
	const { load, ttlMs, maxStaleMs, retryMs, staleWaitMs = 600, now = Date.now } = options;
	let entry: { value: T; loadedAt: number } | null = null;
	let failedAt: number | null = null;
	let inFlight: Promise<void> | null = null;

	async function run(): Promise<void> {
		try {
			const value = await load();
			entry = { value, loadedAt: now() };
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

	return {
		async get() {
			if (entry) {
				const age = now() - entry.loadedAt;
				if (age < ttlMs) return entry.value;
				if (age < maxStaleMs) {
					await waitAtMost(refresh(), staleWaitMs);
					return entry.value;
				}
			}
			await refresh();
			return entry ? entry.value : null;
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
