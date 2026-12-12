import { OG_ICON_FETCH, OG_ICON_HOSTS } from '../../config/og';

/** Icon URLs carry a content hash, so a drawn icon never goes stale; a failure is only remembered for a minute. */
const cache = new Map<string, string | number>();

const FORBIDDEN = /<script|foreignObject|href\s*=\s*["']?(?!#)/i;

const toDataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

function allowed(url: string): boolean {
	try {
		const { protocol, hostname } = new URL(url);
		return protocol === 'https:' && OG_ICON_HOSTS.includes(hostname);
	} catch {
		return false;
	}
}

/** The SVG text when it is small, looks like an SVG and carries nothing active or external. */
function safeSvg(text: string): string | undefined {
	const head = text.trimStart().slice(0, 300).toLowerCase();
	const looksSvg = head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'));
	return looksSvg && !FORBIDDEN.test(text) ? text : undefined;
}

async function readBody(response: Response): Promise<string | undefined> {
	const declared = Number(response.headers.get('content-length'));
	if (declared > OG_ICON_FETCH.maxBytes || !response.body) return undefined;
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > OG_ICON_FETCH.maxBytes) {
			await reader.cancel();
			return undefined;
		}
		chunks.push(value);
	}
	return Buffer.concat(chunks).toString('utf8');
}

async function download(url: string): Promise<string | undefined> {
	try {
		const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(OG_ICON_FETCH.timeoutMs) });
		if (!response.ok) return undefined;
		const text = await readBody(response);
		return text === undefined ? undefined : safeSvg(text);
	} catch {
		return undefined;
	}
}

function remember(key: string, value: string | number): void {
	if (cache.size >= OG_ICON_FETCH.maxEntries && !cache.has(key)) cache.delete(cache.keys().next().value!);
	cache.set(key, value);
}

/** The icon at `url` recoloured to `color` as a data URI, or undefined when it cannot be had safely. */
export async function iconDataUri(url: string | undefined, color: string): Promise<string | undefined> {
	if (!url || !allowed(url)) return undefined;
	const key = `${url}|${color}`;
	const hit = cache.get(key);
	if (typeof hit === 'string') return hit;
	if (typeof hit === 'number' && Date.now() - hit < OG_ICON_FETCH.failureTtlMs) return undefined;

	const svg = await download(url);
	if (!svg) {
		remember(key, Date.now());
		return undefined;
	}
	const uri = toDataUri(svg.replaceAll('currentColor', color));
	remember(key, uri);
	return uri;
}

/** Forgets every icon; for tests. */
export const clearIconCache = (): void => cache.clear();
