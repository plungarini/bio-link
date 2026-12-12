import { createCachedValue } from '../cache';
import { fetchJson, warnOnFailure } from '../http';
import type { FetchLike } from '../http';
import { parseSnapshot } from './parse-snapshot';
import type { StatsRepository } from './repository';

export interface ApiStatsOptions {
	url: string;
	fetcher?: FetchLike;
	now?: () => number;
}

export function createApiStatsRepository(options: ApiStatsOptions): StatsRepository {
	const { url, fetcher, now } = options;
	const load = async () =>
		parseSnapshot(await fetchJson(url, { timeoutMs: 3000, ...(fetcher && { fetcher }) }));
	const cache = createCachedValue({
		load: warnOnFailure('stats', load),
		ttlMs: 5 * 60_000,
		maxStaleMs: 30 * 60_000,
		retryMs: 30_000,
		...(now && { now }),
	});
	return { getSnapshot: () => cache.get() };
}
