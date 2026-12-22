import { defineMiddleware } from 'astro:middleware';
import contentVersion from './config/content-version.json';
import {
	applySecurityHeaders,
	compress,
	isPlatformOnlyHost,
	withEtag,
} from './server';

export const onRequest = defineMiddleware(async ({ request }, next) => {
	const response = await withEtag(await next(), request);
	if (isPlatformOnlyHost(request.headers)) response.headers.set('X-Robots-Tag', 'noindex');
	applySecurityHeaders(response.headers);
	// Lets the IndexNow workflow wait until a release is live before it tells search engines.
	response.headers.set('X-Content-Version', contentVersion.hash.slice(0, 12));
	return compress(response, request.headers.get('accept-encoding') ?? '');
});
