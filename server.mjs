// Production entry: the Astro standalone handler, plus cache and security headers on files.
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createListener } from './src/server/node/listener.mjs';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
// Imported late: a static import would start the adapter before the line above runs.
const { handler, options } = await import('./dist/server/entry.mjs');

const port = Number(process.env.PORT ?? options.port ?? 8080);
const fallbackHost = options.host === true ? '0.0.0.0' : options.host || 'localhost';
const host = process.env.HOST ?? fallbackHost;
const clientDir = fileURLToPath(new URL('./dist/client/', import.meta.url));

/** Rendering both pages once fills the content, stats and GitHub caches before visitors need them. */
function warmCaches() {
	// A wildcard address cannot be called, so use the matching loopback one.
	const local = { '0.0.0.0': '127.0.0.1', '::': '::1' }[host] ?? host;
	const origin = `http://${local.includes(':') ? `[${local}]` : local}:${port}`;
	for (const path of ['/', '/evenhub-apps/']) {
		fetch(origin + path)
			.then((response) => response.arrayBuffer())
			.catch(() => console.warn(`[warm-up] ${path} failed`));
	}
}

const server = createServer(createListener(handler, clientDir));
// Google's front end reuses a connection for minutes; Node's default 5 s would close it under a request.
server.keepAliveTimeout = 620_000;
server.headersTimeout = 625_000;
server.listen(port, host, () => {
	console.log(`Listening on http://${host}:${port}`);
	warmCaches();
});
