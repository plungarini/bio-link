import type { APIRoute } from 'astro';
import { loadCatalog, renderAppsCard, setImageCache } from '../../server';

/** The share card of the apps list, drawn from the live catalog. */
export const GET: APIRoute = async ({ request }) => {
	try {
		const { catalog, degraded } = await loadCatalog();
		const jpeg = await renderAppsCard(catalog.apps);
		const headers = new Headers({ 'Content-Type': 'image/jpeg' });
		setImageCache(headers, degraded);
		return new Response(new Uint8Array(jpeg), { headers });
	} catch {
		return new Response(null, {
			status: 302,
			headers: { Location: new URL('/assets/og/og-apps.png', request.url).href, 'Cache-Control': 'no-store' },
		});
	}
};
