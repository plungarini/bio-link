import type { Env } from './env';
import { json } from './responses';

/** The newest snapshots, for checking that the collector is delivering. */
export async function snapshotList(url: URL, env: Env): Promise<Response> {
	const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '30', 10) || 30, 1), 500);
	const { results } = await env.DB.prepare(
		'SELECT taken_at, ok, partial, total, app_count, received_at FROM snapshots ORDER BY taken_at DESC LIMIT ?1',
	)
		.bind(limit)
		.all();
	return json({ count: results.length, results });
}
