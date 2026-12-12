import type { APIRoute } from 'astro';
import { MANIFEST_ICONS, MANIFEST_SHORT_NAME, THEME_COLORS } from '../config/manifest';
import { SITE } from '../config/site';
import { buildManifest } from '../core/site-files';
import { setFileCache } from '../server';

export const GET: APIRoute = () => {
	const headers = new Headers({ 'Content-Type': 'application/manifest+json; charset=utf-8' });
	setFileCache(headers, false);
	const manifest = buildManifest({
		name: SITE.name,
		shortName: MANIFEST_SHORT_NAME,
		description: SITE.description,
		colors: THEME_COLORS,
		icons: MANIFEST_ICONS,
	});
	return new Response(JSON.stringify(manifest, null, '\t'), { headers });
};
