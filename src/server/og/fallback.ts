import appsUri from '../../../public/assets/og/og-apps.jpg?inline';
import homeUri from '../../../public/assets/og/og-preview.jpg?inline';
import { setImageCache } from '../cache-headers';

const URIS = { home: homeUri, apps: appsUri } as const;
const bytes = new Map<keyof typeof URIS, Buffer>();

/**
 * The pre-drawn share card, served with 200 and the bytes themselves when a live card cannot be drawn: some crawlers
 * do not follow a redirect on og:image. Decoded once and kept in memory. The short degraded cache lets the live card
 * take over soon.
 */
export function fallbackCard(kind: keyof typeof URIS): Response {
	let jpeg = bytes.get(kind);
	if (!jpeg) {
		jpeg = Buffer.from(URIS[kind].split(',')[1]!, 'base64');
		bytes.set(kind, jpeg);
	}
	const headers = new Headers({ 'Content-Type': 'image/jpeg' });
	setImageCache(headers, true);
	return new Response(new Uint8Array(jpeg), { headers });
}
