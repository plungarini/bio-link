import type { Env, Loose } from './env';
import { metricsOf } from './metrics';
import type { Metric } from './metrics';
import { json } from './responses';

const MAX_APPS = 40;
const MAX_APP_JSON = 1_800_000;

/** One app as stored: the raw answer is dropped when it is too big for a D1 row. */
function storedText(app: Loose): { text: string; trimmed: boolean } {
	const text = JSON.stringify(app);
	if (text.length <= MAX_APP_JSON) return { text, trimmed: false };
	const { raw, ...rest } = app;
	return { text: JSON.stringify({ ...rest, raw_dropped: true }), trimmed: true };
}

export async function ingest(request: Request, env: Env): Promise<Response> {
	let snap: Loose;
	try {
		snap = await request.json();
	} catch {
		return json({ error: 'body is not valid JSON' }, 400);
	}
	if (!snap || typeof snap.taken_at !== 'string' || Number.isNaN(Date.parse(snap.taken_at)) || !Array.isArray(snap.apps)) {
		return json({ error: 'expected {taken_at: ISO string, apps: [...]}' }, 400);
	}
	if (snap.apps.length > MAX_APPS) return json({ error: `too many apps (max ${MAX_APPS})` }, 413);

	const apps: Loose[] = snap.apps.filter((app: Loose) => app && typeof app.package_id === 'string');
	const statements = [
		env.DB.prepare(
			'INSERT OR REPLACE INTO snapshots (taken_at, ok, partial, total, app_count, received_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
		).bind(
			snap.taken_at,
			snap.ok ? 1 : 0,
			snap.partial ? 1 : 0,
			Number.isFinite(snap.total) ? snap.total : null,
			apps.length,
			new Date().toISOString(),
		),
	];
	let trimmed = 0;
	const metrics: Metric[] = [];
	for (const app of apps) {
		const stored = storedText(app);
		if (stored.trimmed) trimmed++;
		statements.push(
			env.DB.prepare('INSERT OR REPLACE INTO app_snapshots (taken_at, package_id, json) VALUES (?1, ?2, ?3)').bind(
				snap.taken_at,
				app.package_id,
				stored.text,
			),
		);
		metrics.push(...metricsOf(app));
	}
	if (metrics.length) {
		statements.push(
			env.DB.prepare(
				'INSERT OR REPLACE INTO metrics (taken_at, package_id, metric, value) ' +
					"SELECT ?1, json_extract(value,'$.p'), json_extract(value,'$.m'), json_extract(value,'$.v') FROM json_each(?2)",
			).bind(snap.taken_at, JSON.stringify(metrics)),
		);
	}
	await env.DB.batch(statements);
	return json({ ok: true, taken_at: snap.taken_at, apps: apps.length, metrics: metrics.length, raw_dropped_for: trimmed });
}
