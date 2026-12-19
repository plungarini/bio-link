import { createServer } from 'node:http';

/** Both pages: rendering them loads the content, the app numbers and the GitHub data. */
const PATHS = ['/', '/evenhub-apps/'];
/** The longest the start may be held back: a slow upstream must not keep the server closed. */
const PRIME_BUDGET_MS = 1500;

/** Calls a path and drops the body. Never rejects. */
async function touch(origin, path) {
	try {
		const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(10_000) });
		await response.arrayBuffer();
	} catch {
		console.warn(`[warm-up] ${path} failed`);
	}
}

/**
 * Renders both pages on a private loopback port before the public port opens. Cloud Run gives the container its
 * full CPU only while it starts or answers a request, so work started after the port opens stalls, and what does
 * run competes with the first visitor. Until the port opens the platform holds that visitor's request.
 *
 * @param {import('node:http').RequestListener} listener
 * @param {number} [budgetMs]
 * @returns {Promise<void>} Never rejects.
 */
export async function primeBeforeListening(listener, budgetMs = PRIME_BUDGET_MS) {
	const started = performance.now();
	const server = createServer(listener);
	try {
		await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
		const origin = `http://127.0.0.1:${server.address().port}`;
		let timer;
		const budget = new Promise((done) => (timer = setTimeout(done, budgetMs, 'budget')));
		const outcome = await Promise.race([Promise.all(PATHS.map((path) => touch(origin, path))), budget]);
		clearTimeout(timer);
		console.log(`[warm-up] ${outcome === 'budget' ? 'stopped at' : 'done in'} ${Math.round(performance.now() - started)} ms`);
	} catch {
		console.warn('[warm-up] failed');
	} finally {
		server.close();
		server.closeAllConnections();
	}
}
