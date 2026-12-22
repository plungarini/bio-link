import { createServer } from 'node:http';

/** Both pages: rendering them loads the content, the app numbers and the GitHub data. */
const PATHS = ['/', '/evenhub-apps/'];
/** Read by the data cache: while it is set, a first read waits for its load to finish. */
const STARTING = Symbol.for('site.starting');
/** A safety net only: every upstream call has its own shorter timeout, so a page answers well before this. */
const PAGE_TIMEOUT_MS = 5000;

/** Calls a path, drops the body and records how long it took. Never rejects. */
async function touch(origin, path, timings, timeoutMs) {
	const started = performance.now();
	try {
		const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(timeoutMs) });
		return await response.text();
	} catch {
		console.warn(`[warm-up] ${path} did not answer`);
		return '';
	} finally {
		timings.push(`${path} ${Math.round(performance.now() - started)}`);
	}
}

/**
 * Renders both pages on a private loopback port before the public port opens, and waits until their data has
 * loaded. Cloud Run gives the container its full CPU only while it starts or answers a request, so a load still
 * running when the port opens stalls and then fails. Until the port opens the platform holds a visitor's request.
 * The wait is bounded by the upstream timeouts, not by a cap of its own.
 *
 * @param {import('node:http').RequestListener} listener
 * @param {number} [pageTimeoutMs]
 * @returns {Promise<void>} Never rejects.
 */
export async function primeBeforeListening(listener, pageTimeoutMs = PAGE_TIMEOUT_MS) {
	const started = performance.now();
	const timings = [];
	const server = createServer(listener);
	globalThis[STARTING] = true;
	try {
		await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
		const origin = `http://127.0.0.1:${server.address().port}`;
		await Promise.all(PATHS.map((path) => touch(origin, path, timings, pageTimeoutMs)));
	} catch {
		console.warn('[warm-up] failed');
	} finally {
		delete globalThis[STARTING];
		server.close();
		server.closeAllConnections();
		const uptime = Math.round(process.uptime() * 1000);
		console.log(`[warm-up] done in ${Math.round(performance.now() - started)} ms (${timings.join(', ')}), up ${uptime} ms`);
	}
}
