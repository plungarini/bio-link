import type { Env } from './env';
import { json } from './responses';

const FILTERS: [param: string, column: string, op: string][] = [
	['package_id', 'package_id', '='],
	['metric', 'metric', '='],
	['since', 'taken_at', '>='],
];

/** The metrics rows, oldest first, filtered by `package_id`, `metric` and `since`. */
export async function metricsQuery(url: URL, env: Env): Promise<Response> {
	const where: string[] = [];
	const args: unknown[] = [];
	for (const [param, column, op] of FILTERS) {
		const value = url.searchParams.get(param);
		if (value) {
			args.push(value);
			where.push(`${column} ${op} ?${args.length}`);
		}
	}
	const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '2000', 10) || 2000, 1), 10000);
	args.push(limit);
	const sql = `SELECT taken_at, package_id, metric, value FROM metrics ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY taken_at ASC LIMIT ?${args.length}`;
	const { results } = await env.DB.prepare(sql)
		.bind(...args)
		.all();
	return json({ count: results.length, results });
}
