import type { APIRoute } from 'astro';
import { loadAppPage, renderAppCard, fallbackCard, setImageCache } from '../../../server';

/** The share card of one app. Unknown slugs get nothing, so there is no way to make the server draw at will. */
export const GET: APIRoute = async ({ params }) => {
	const slug = params.slug ?? '';
	try {
		const { app, degraded } = await loadAppPage(slug);
		if (!app) return new Response(null, { status: degraded ? 503 : 404 });
		const jpeg = await renderAppCard(app);
		const headers = new Headers({ 'Content-Type': 'image/jpeg' });
		setImageCache(headers, degraded);
		return new Response(new Uint8Array(jpeg), { headers });
	} catch {
		return fallbackCard('apps');
	}
};
