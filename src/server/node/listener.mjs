import { statSync } from 'node:fs';
import { join, posix, resolve, sep } from 'node:path';
import { isProbePath } from './probe-path.mjs';
import securityHeaders from '../security-headers.json' with { type: 'json' };

const PUBLIC_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';
/** Email signature images are fixed files that rarely change, so mail clients can keep them for a month. */
const SIG_CACHE = 'public, max-age=2592000, stale-while-revalidate=604800';
/** Errors such as 404 or 412 must not be cached for a day. */
const CACHEABLE = [200, 206, 304];

/** A file copied from public/: hashed assets get their own cache header from the adapter. */
function isPublicFile(clientDir, url) {
	try {
		const path = posix.normalize(decodeURIComponent(url.split(/[?#]/)[0]));
		const file = resolve(join(clientDir, path));
		if (path.startsWith('/_astro/') || !file.startsWith(resolve(clientDir) + sep)) return false;
		return statSync(file).isFile();
	} catch {
		return false;
	}
}

const IMMUTABLE = 'public, max-age=31536000, immutable';
/** The only pages with a slash-less address worth redirecting: the apps list and each app under it. */
const REDIRECTED_PREFIX = '/evenhub-apps';

/**
 * Hashed build files get `immutable` from the adapter only when it streams the body, so a HEAD request, which
 * sends no body, would miss it.
 */
function immutableOnHead(res) {
	const writeHead = res.writeHead;
	res.writeHead = function (status, ...rest) {
		if (CACHEABLE.includes(status)) this.setHeader('Cache-Control', IMMUTABLE);
		return writeHead.call(this, status, ...rest);
	};
}

/**
 * A slash-less address that no page can have gets its slash here, so it is answered with the 404 at once
 * instead of a redirect to the slash form that then answers 404. Real pages and files are left alone.
 */
export function withSlashForUnknownPage(url) {
	const [path = '', query] = url.split(/\?(.*)/s);
	const last = path.slice(path.lastIndexOf('/') + 1);
	const skip =
		!path.startsWith('/') ||
		path.startsWith('//') ||
		path.endsWith('/') ||
		last.includes('.') ||
		path.startsWith('/_astro/') ||
		path === REDIRECTED_PREFIX ||
		path.startsWith(`${REDIRECTED_PREFIX}/`);
	return skip ? url : `${path}/${query === undefined ? '' : `?${query}`}`;
}

/** Set as the head is written: the file server would otherwise answer `max-age=0`. */
function cacheOnSuccess(res, url) {
	const value = url.startsWith('/sig/') ? SIG_CACHE : PUBLIC_CACHE;
	const writeHead = res.writeHead;
	res.writeHead = function (status, ...rest) {
		if (CACHEABLE.includes(status)) this.setHeader('Cache-Control', value);
		return writeHead.call(this, status, ...rest);
	};
}

/**
 * Wraps the Astro handler. The security headers are set here too, because files and trailing
 * slash redirects never reach the middleware.
 *
 * @param {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => void} handler
 * @param {string} clientDir
 * @returns {import('node:http').RequestListener}
 */
export function createListener(handler, clientDir) {
	return (req, res) => {
		for (const [name, value] of Object.entries(securityHeaders)) res.setHeader(name, value);
		const url = req.url ?? '/';
		if (isProbePath(url)) {
			res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
			return res.end('Not found');
		}
		if (isPublicFile(clientDir, url)) cacheOnSuccess(res, url);
		else if (req.method === 'HEAD' && url.startsWith('/_astro/')) immutableOnHead(res);
		else req.url = withSlashForUnknownPage(url);
		handler(req, res);
	};
}
