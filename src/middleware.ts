import { defineMiddleware } from 'astro:middleware';
import { compress } from './server/compress';
import contentVersion from './config/content-version.json';
import { withEtag } from './server/etag';
import { applySecurityHeaders, isPlatformOnlyHost } from './server/security-headers';

/** The GitHub Pages site also answered on the explicit file name. */
const INDEX_FILE = /\/index\.html\/?$/;

export const onRequest = defineMiddleware(async ({ request, url, redirect }, next) => {
	if (INDEX_FILE.test(url.pathname)) {
		const moved = redirect(url.pathname.replace(INDEX_FILE, '/') + url.search, 301);
		applySecurityHeaders(moved.headers);
		return moved;
	}
	const response = await withEtag(await next(), request);
	if (isPlatformOnlyHost(request.headers)) response.headers.set('X-Robots-Tag', 'noindex');
	applySecurityHeaders(response.headers);
	// Lets the IndexNow workflow wait until a release is live before it tells search engines.
	response.headers.set('X-Content-Version', contentVersion.hash.slice(0, 12));
	return compress(response, request.headers.get('accept-encoding') ?? '');
});
