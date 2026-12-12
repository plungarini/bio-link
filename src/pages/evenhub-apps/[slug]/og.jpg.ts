import type { APIRoute } from 'astro';
import { APPS_PAGE } from '../../../config/site';
import { loadAppPage, renderAppCard, setImageCache } from '../../../server';

/** The share card of one app. Unknown slugs get nothing, so there is no way to make the server draw at will. */
export const GET: APIRoute = async ({ params, request }) => {
	const slug = params.slug ?? '';
	const { app, degraded } = await loadAppPage(slug);
	if (!app) return new Response(null, { status: degraded ? 503 : 404 });

	try {
		const jpeg = await renderAppCard(app);
		const headers = new Headers({ 'Content-Type': 'image/jpeg' });
		setImageCache(headers, degraded);
		return new Response(new Uint8Array(jpeg), { headers });
	} catch {
		// A card that cannot be drawn falls back to the one of the apps list, so a share never shows nothing.
		return new Response(null, {
			status: 302,
			headers: { Location: new URL(APPS_PAGE.ogImage.path, request.url).href, 'Cache-Control': 'no-store' },
		});
	}
};
