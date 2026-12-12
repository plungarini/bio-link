import { defineMiddleware } from 'astro:middleware';
import { compress } from './server/compress';
import contentVersion from './config/content-version.json';
import { withEtag } from './server/etag';
import { warmShareCards } from './server/og/warm';
import { applySecurityHeaders, isPlatformOnlyHost } from './server/security-headers';

// The first request loads this module (server.mjs makes one at start), so every share card is drawn once now.
if (import.meta.env.PROD && !process.env.VITEST) warmShareCards();

export const onRequest = defineMiddleware(async ({ request }, next) => {
	const response = await withEtag(await next(), request);
	if (isPlatformOnlyHost(request.headers)) response.headers.set('X-Robots-Tag', 'noindex');
	applySecurityHeaders(response.headers);
	// Lets the IndexNow workflow wait until a release is live before it tells search engines.
	response.headers.set('X-Content-Version', contentVersion.hash.slice(0, 12));
	return compress(response, request.headers.get('accept-encoding') ?? '');
});
