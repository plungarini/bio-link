import { createHash } from 'node:crypto';

/** What a 304 repeats from the full answer. */
/** The page policy is kept: a cache that refreshes an entry from a 304 must not fall back to the weak baseline. */
const KEPT = ['ETag', 'Cache-Control', 'Vary', 'Expires', 'Content-Location', 'Content-Security-Policy'];

/** One entry of an `If-None-Match` header names this tag, or the header is `*`. Weakness is ignored. */
function matches(header: string | null, tag: string): boolean {
	if (!header) return false;
	const opaque = (value: string) => value.trim().replace(/^W\//, '');
	return header.split(',').some((entry) => opaque(entry) === '*' || opaque(entry) === opaque(tag));
}

/**
 * Tags a page with a validator of its body, and answers 304 when the visitor already has these exact
 * bytes. The tag covers the whole body, counters included, so a number that changed always gets through.
 */
export async function withEtag(response: Response, request: Request): Promise<Response> {
	const readOnly = request.method === 'GET' || request.method === 'HEAD';
	if (!readOnly || response.status !== 200 || !response.body || response.headers.has('ETag')) {
		return response;
	}
	const body = Buffer.from(await response.arrayBuffer());
	const tag = `W/"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`;
	const headers = new Headers(response.headers);
	headers.set('ETag', tag);
	if (!matches(request.headers.get('If-None-Match'), tag)) {
		return new Response(new Uint8Array(body), { status: 200, headers });
	}
	const kept = new Headers();
	for (const name of KEPT) {
		const value = headers.get(name);
		if (value) kept.set(name, value);
	}
	return new Response(null, { status: 304, headers: kept });
}
