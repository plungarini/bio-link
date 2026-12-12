import type { AppStats } from './types';

const RANKING = ['likes', 'weeklyUsers', 'installs'] as const;

/** Most liked first, then most weekly users, then most installs. A missing number counts as 0. */
export function byPopularity(a: { stats: AppStats }, b: { stats: AppStats }): number {
	for (const metric of RANKING) {
		const difference = (b.stats[metric] ?? 0) - (a.stats[metric] ?? 0);
		if (difference !== 0) return difference;
	}
	return 0;
}
