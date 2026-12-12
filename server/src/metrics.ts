import type { Loose } from './env';

export interface Metric {
	p: string;
	m: string;
	v: number;
}

/** The numbers the store reports for an app, from the raw answer or from the collector's summary. */
export function statsOf(app: Loose): Loose {
	const data = app.raw?.apps_get?.data;
	if (data && typeof data === 'object') {
		const out: Loose = {};
		for (const [key, value] of Object.entries(data)) {
			if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
		}
		if (data.metrics && typeof data.metrics === 'object') Object.assign(out, data.metrics);
		return out;
	}
	const stats = app.stats;
	return stats && typeof stats === 'object' && !stats.error ? stats : {};
}

function numericLeaves(obj: unknown, prefix = '', out: Record<string, number> = {}, depth = 0): Record<string, number> {
	if (!obj || typeof obj !== 'object' || Array.isArray(obj) || depth > 4) return out;
	for (const [key, value] of Object.entries(obj as Loose)) {
		const path = prefix ? `${prefix}.${key}` : key;
		if (typeof value === 'number' && Number.isFinite(value)) out[path] = value;
		else if (value && typeof value === 'object' && !Array.isArray(value)) numericLeaves(value, path, out, depth + 1);
	}
	return out;
}

/** Every number of an app as a flat `{p, m, v}` row for the metrics table. */
export function metricsOf(app: Loose): Metric[] {
	const out: Metric[] = [];
	for (const [m, v] of Object.entries(numericLeaves(statsOf(app)))) out.push({ p: app.package_id, m, v });
	const testers = app.testers?.total;
	if (typeof testers === 'number') out.push({ p: app.package_id, m: 'testers_total', v: testers });
	const builds = app.builds?.total;
	if (typeof builds === 'number') out.push({ p: app.package_id, m: 'builds_total', v: builds });
	return out;
}
