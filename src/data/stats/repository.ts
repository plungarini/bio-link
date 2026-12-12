import type { StatsSnapshot } from '../../core/apps';

export interface StatsRepository {
	/** The committed fallback while the API has never answered. */
	getSnapshot(): Promise<StatsSnapshot>;
	/** True for that fallback, which must not be cached for long. */
	isFallback(snapshot: StatsSnapshot): boolean;
}
