import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
const TEXT = /^(text\/|application\/(xml|json))/;

/** Listed, and not refused with `q=0`. */
function accepts(acceptEncoding: string, encoding: string): boolean {
	return acceptEncoding.split(',').some((entry) => {
		const [name = '', ...params] = entry.split(';').map((part) => part.trim().toLowerCase());
		const quality = params.find((param) => param.startsWith('q='));
		return name === encoding && (!quality || Number(quality.slice(2)) > 0);
	});
}

/** Neither the Node adapter nor the platform compresses rendered pages, so we do. */
export async function compress(response: Response, acceptEncoding: string): Promise<Response> {
	const type = response.headers.get('Content-Type') ?? '';
	if (!response.body || !TEXT.test(type) || response.headers.has('Content-Encoding')) {
		return response;
	}
	const headers = new Headers(response.headers);
	headers.append('Vary', 'Accept-Encoding');

	const encoding = (['br', 'gzip'] as const).find((name) => accepts(acceptEncoding, name));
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
