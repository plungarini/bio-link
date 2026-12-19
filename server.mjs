// Production entry: the Astro standalone handler, plus cache and security headers on files.
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createListener } from './src/server/node/listener.mjs';
import { primeBeforeListening } from './src/server/node/warm-up.mjs';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
// Imported late: a static import would start the adapter before the line above runs.
const { handler, options } = await import('./dist/server/entry.mjs');

const port = Number(process.env.PORT ?? options.port ?? 8080);
const fallbackHost = options.host === true ? '0.0.0.0' : options.host || 'localhost';
const host = process.env.HOST ?? fallbackHost;
const clientDir = fileURLToPath(new URL('./dist/client/', import.meta.url));

const listener = createListener(handler, clientDir);
// The pages are warmed before the port opens: see `primeBeforeListening`.
await primeBeforeListening(listener);
const server = createServer(listener);
// Google's front end reuses a connection for minutes; Node's default 5 s would close it under a request.
server.keepAliveTimeout = 620_000;
server.headersTimeout = 625_000;
server.listen(port, host, () => console.log(`Listening on http://${host}:${port}`));
