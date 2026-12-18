/** Pages that have a Markdown twin next to them, as `index.md`. */
const TWIN_PAGE = /^\/(evenhub-apps\/([^/.]+\/)?)?$/;

interface Range {
	type: string;
	quality: number;
}

function parseAccept(header: string): Range[] {
	return header
		.split(',')
		.map((entry) => {
			const [type = '', ...params] = entry.split(';').map((part) => part.trim().toLowerCase());
			const q = params.find((param) => param.startsWith('q='));
			const quality = q === undefined ? 1 : Number(q.slice(2));
			return { type, quality: Number.isFinite(quality) ? quality : 0 };
		})
		.filter((range) => range.type !== '');
}

/** The quality a range list gives a type, the most specific range winning. */
function qualityOf(ranges: Range[], type: string): number {
	const [main = ''] = type.split('/');
	const exact = ranges.find((range) => range.type === type);
	const group = ranges.find((range) => range.type === `${main}/*`);
	const any = ranges.find((range) => range.type === '*/*');
	return (exact ?? group ?? any)?.quality ?? 0;
}

/**
 * The path of the Markdown twin when the visitor asks for Markdown ahead of HTML (`Accept: text/markdown`, as
 * coding agents send), otherwise undefined. A wildcard never counts, so browsers keep getting the page.
 */
export function markdownTwin(method: string, pathname: string, accept: string | null): string | undefined {
	if ((method !== 'GET' && method !== 'HEAD') || !accept || !TWIN_PAGE.test(pathname)) return undefined;
	const ranges = parseAccept(accept);
	const markdown = ranges.find((range) => range.type === 'text/markdown');
	if (!markdown || markdown.quality <= 0) return undefined;
	const html = qualityOf(ranges, 'text/html');
	const listedFirst = ranges.findIndex((r) => r.type === 'text/markdown') < ranges.findIndex((r) => r.type === 'text/html');
	if (markdown.quality > html || (markdown.quality === html && (listedFirst || html === 0))) return `${pathname}index.md`;
	return undefined;
}

/** A page and its Markdown twin share one address, so a cache must key on the Accept header. */
export function varyOnAccept(headers: Headers, pathname: string): void {
	if (TWIN_PAGE.test(pathname)) headers.append('Vary', 'Accept');
}
