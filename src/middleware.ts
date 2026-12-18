import { defineMiddleware } from 'astro:middleware';
import contentVersion from './config/content-version.json';
import {
	applySecurityHeaders,
	compress,
	isPlatformOnlyHost,
	markdownTwin,
	varyOnAccept,
	warmShareCards,
	withEtag,
} from './server';

/** Lets the first page request, and the cache warm-up in server.mjs, finish before the cards compete for the CPU. */
const WARM_DELAY_MS = 5000;

// The first request loads this module (server.mjs makes one at start), so every share card is drawn shortly after.
// The timer is unref'd: it never keeps the process alive.
if (import.meta.env.PROD && !process.env.VITEST) setTimeout(warmShareCards, WARM_DELAY_MS).unref();

export const onRequest = defineMiddleware(async ({ request, url }, next) => {
	const twin = markdownTwin(request.method, url.pathname, request.headers.get('accept'));
	const response = await withEtag(await (twin ? next(twin) : next()), request);
	varyOnAccept(response.headers, url.pathname);
	if (isPlatformOnlyHost(request.headers)) response.headers.set('X-Robots-Tag', 'noindex');
	applySecurityHeaders(response.headers);
	// Lets the IndexNow workflow wait until a release is live before it tells search engines.
	response.headers.set('X-Content-Version', contentVersion.hash.slice(0, 12));
	return compress(response, request.headers.get('accept-encoding') ?? '');
});
