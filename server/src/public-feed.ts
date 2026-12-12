import type { Env, Loose } from './env';
import { publicApp } from './public-app';
import { CORS, json } from './responses';

async function addHistory(apps: Loose[], url: URL, days: number, env: Env): Promise<void> {
	const since = new Date(Date.now() - days * 86400000).toISOString().replace(/\.\d+Z$/, 'Z');
	const wanted = (url.searchParams.get('metrics') || '')
		.split(',')
		.map((name) => name.trim())
		.filter(Boolean);
	const { results } = await env.DB.prepare(
		'SELECT package_id, metric, taken_at, value FROM metrics WHERE taken_at >= ?1 ' +
			(wanted.length ? 'AND metric IN (SELECT value FROM json_each(?2)) ' : '') +
			'ORDER BY taken_at ASC LIMIT 20000',
	)
		.bind(...(wanted.length ? [since, JSON.stringify(wanted)] : [since]))
		.all();
	const byApp = new Map(apps.map((app) => [app.package_id, app]));
	for (const row of results) {
		const app = byApp.get(row.package_id);
		if (!app) continue;
		((app.history ||= {})[row.metric] ||= []).push([row.taken_at, row.value]);
	}
}

/** The public, CORS-open feed the link-in-bio site reads: the newest snapshot, optionally with history. */
export async function publicFeed(url: URL, env: Env): Promise<Response> {
	const row = await env.DB.prepare('SELECT taken_at FROM snapshots ORDER BY taken_at DESC LIMIT 1').first();
	if (!row) return json({ error: 'no snapshots yet' }, 404, CORS);
	const { results } = await env.DB.prepare('SELECT json FROM app_snapshots WHERE taken_at = ?1 ORDER BY package_id')
		.bind(row.taken_at)
		.all();
	const apps = results.map((r) => publicApp(JSON.parse(r.json)));
	const days = Math.min(Math.max(parseInt(url.searchParams.get('history') || '0', 10) || 0, 0), 90);
	if (days > 0) await addHistory(apps, url, days, env);
	return json({ taken_at: row.taken_at, count: apps.length, apps }, 200, { ...CORS, 'cache-control': 'public, max-age=300' });
}
