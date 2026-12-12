import { authorized } from './auth';
import type { Env } from './env';
import { ingest } from './ingest';
import { latest } from './latest';
import { metricsQuery } from './metrics-query';
import { publicFeed } from './public-feed';
import { CORS, json } from './responses';
import { snapshotList } from './snapshot-list';
import { staleCheck } from './stale-check';

interface Scheduling {
	waitUntil(work: Promise<unknown>): void;
}

async function privateRoute(request: Request, url: URL, env: Env): Promise<Response> {
	const { method } = request;
	const { pathname } = url;
	if (method === 'POST' && pathname === '/ingest') return ingest(request, env);
	if (method === 'GET' && pathname === '/latest') return latest(url, env);
	if (method === 'GET' && pathname === '/metrics') return metricsQuery(url, env);
	if (method === 'GET' && pathname === '/snapshots') return snapshotList(url, env);
	return json({ error: 'not found' }, 404);
}

export default {
	async scheduled(_event: unknown, env: Env, ctx: Scheduling): Promise<void> {
		ctx.waitUntil(staleCheck(env));
	},

	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
		if (url.pathname === '/health') return json({ ok: true }, 200, CORS);
		if (request.method === 'GET' && url.pathname === '/public') {
			try {
				return await publicFeed(url, env);
			} catch (error) {
				return json({ error: String((error as Error)?.message || error) }, 500, CORS);
			}
		}
		if (!(await authorized(request, env))) return json({ error: 'unauthorized' }, 401);
		try {
			return await privateRoute(request, url, env);
		} catch (error) {
			return json({ error: String((error as Error)?.message || error) }, 500);
		}
	},
};
