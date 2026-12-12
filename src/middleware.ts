import { defineMiddleware } from 'astro:middleware';
import { compress } from './server/compress';

/** Only the platform's own domains are hidden: an unknown host must never deindex the site. */
const PLATFORM_HOST = /\.(hosted|run)\.app$/;
/** The GitHub Pages site also answered on the explicit file name. */
const INDEX_FILE = /\/index\.html\/?$/;

export const onRequest = defineMiddleware(async ({ request, url, redirect }, next) => {
	if (INDEX_FILE.test(url.pathname)) return redirect(url.pathname.replace(INDEX_FILE, '/') + url.search, 301);
	const response = await next();
	const forwarded = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
	const host = (forwarded.split(',')[0] ?? '').trim().toLowerCase().replace(/:\d+$/, '');

	if (PLATFORM_HOST.test(host)) response.headers.set('X-Robots-Tag', 'noindex');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return compress(response, request.headers.get('accept-encoding') ?? '');
});
