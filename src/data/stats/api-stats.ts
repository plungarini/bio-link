import type { StatsSnapshot } from '../../core/apps';
import { createCachedValue } from '../cache';
import { fetchJson, warnOnFailure } from '../http';
import type { FetchLike } from '../http';
import { parseSnapshot } from './parse-snapshot';
import type { StatsRepository } from './repository';

export interface ApiStatsOptions {
	url: string;
	fallback: StatsSnapshot;
	/** Build-time snapshot: answers at once while the live one loads. Not the fallback. */
	seed?: StatsSnapshot;
	fetcher?: FetchLike;
	now?: () => number;
}

const HOUR = 3_600_000;
/** The worker takes a new snapshot once a day; asking again a little later finds it. */
const SNAPSHOT_EVERY = 24 * HOUR;
const SNAPSHOT_MARGIN = 10 * 60_000;
const MIN_LIFETIME = 5 * 60_000;

/**
 * Until the next snapshot is due, never longer than a day. A snapshot that is overdue is asked
 * about every few minutes, so a late worker shows up soon after it runs.
 */
function lifetimeOf(snapshot: StatsSnapshot, now: number): number {
	const taken = Date.parse(snapshot.takenAt);
	if (Number.isNaN(taken)) return MIN_LIFETIME;
	const due = taken + SNAPSHOT_EVERY + SNAPSHOT_MARGIN - now;
	return Math.min(SNAPSHOT_EVERY, Math.max(MIN_LIFETIME, due));
}

export function createApiStatsRepository(options: ApiStatsOptions): StatsRepository {
	const { url, fallback, seed, fetcher, now } = options;
	const load = async () =>
		parseSnapshot(await fetchJson(url, { timeoutMs: 3000, ...(fetcher && { fetcher }) }));
	const cache = createCachedValue({
		load: warnOnFailure('stats', load),
		ttlMs: MIN_LIFETIME,
		maxStaleMs: 30 * 60_000,
		ttlFor: lifetimeOf,
		retryMs: 30_000,
		...(seed && { seed }),
		...(now && { now }),
	});
	return {
		getSnapshot: async () => (await cache.get()) ?? fallback,
		isFallback: (snapshot) => snapshot === fallback,
	};
}
