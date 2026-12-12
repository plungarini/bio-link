import type { StatsSnapshot } from '../../core/apps';

export interface StatsRepository {
	/** `null` while the API has never answered. */
	getSnapshot(): Promise<StatsSnapshot | null>;
}
