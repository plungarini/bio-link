import type { Env } from './env';
import { json } from './responses';

/** The newest snapshot with its apps; the raw store answers are left out unless `?full=1`. */
export async function latest(url: URL, env: Env): Promise<Response> {
	const row = await env.DB.prepare('SELECT taken_at, ok, partial, total FROM snapshots ORDER BY taken_at DESC LIMIT 1').first();
	if (!row) return json({ error: 'no snapshots yet' }, 404);
	const { results } = await env.DB.prepare('SELECT json FROM app_snapshots WHERE taken_at = ?1 ORDER BY package_id')
		.bind(row.taken_at)
		.all();
	const full = url.searchParams.get('full') === '1';
	const apps = results.map((r) => {
		const app = JSON.parse(r.json);
		if (!full) delete app.raw;
		return app;
	});
	return json({ taken_at: row.taken_at, ok: !!row.ok, partial: !!row.partial, total: row.total, apps });
}
