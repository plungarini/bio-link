import type { APIRoute } from 'astro';
import { loadCatalog, renderHomeCard, setImageCache } from '../server';

/** The share card of the home page. */
export const GET: APIRoute = async ({ request }) => {
	try {
		const { socialLinks, degraded } = await loadCatalog();
		const jpeg = await renderHomeCard(socialLinks);
		const headers = new Headers({ 'Content-Type': 'image/jpeg' });
		setImageCache(headers, degraded);
		return new Response(new Uint8Array(jpeg), { headers });
	} catch {
		return new Response(null, {
			status: 302,
			headers: { Location: new URL('/assets/og/og-preview.jpg', request.url).href, 'Cache-Control': 'no-store' },
		});
	}
};
