import type { AppStats } from './types';

const METRICS = ['likes', 'installs', 'views', 'weeklyUsers'] as const;

/** Sums every metric across the apps. A metric nobody has a number for is left out. */
export function totalStats(apps: { stats: AppStats }[]): AppStats {
	const totals: AppStats = {};
	for (const metric of METRICS) {
		const sum = apps.reduce((total, app) => total + (app.stats[metric] ?? 0), 0);
		if (sum > 0) totals[metric] = sum;
	}
	return totals;
}
