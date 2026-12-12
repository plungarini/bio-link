import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
const TEXT = /^(text\/|application\/(xml|json))/;

/** Neither the Node adapter nor the platform compresses rendered pages, so we do. */
export async function compress(response: Response, acceptEncoding: string): Promise<Response> {
	const type = response.headers.get('Content-Type') ?? '';
	if (!response.body || !TEXT.test(type) || response.headers.has('Content-Encoding')) {
		return response;
	}
	const headers = new Headers(response.headers);
	headers.append('Vary', 'Accept-Encoding');

	const encoding = /\bbr\b/.test(acceptEncoding)
		? 'br'
		: /\bgzip\b/.test(acceptEncoding)
			? 'gzip'
			: null;
	if (!encoding) return new Response(response.body, { status: response.status, headers });

	const raw = Buffer.from(await response.arrayBuffer());
	const body =
		encoding === 'br'
			? await brotli(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
			: await gzipAsync(raw);
	headers.set('Content-Encoding', encoding);
	headers.delete('Content-Length');
	return new Response(new Uint8Array(body), { status: response.status, headers });
}
