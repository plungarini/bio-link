import type { APIRoute } from 'astro';
import { SITE } from '../../config/site';
import { buildArdManifest } from '../../core/site-files';
import { setFileCache } from '../../server';

/** Agentic Resource Discovery manifest, built from the site config. */
export const GET: APIRoute = () => {
	const headers = new Headers({ 'Content-Type': 'application/ai-catalog+json; charset=utf-8' });
	setFileCache(headers, false);
	const manifest = buildArdManifest({ siteUrl: SITE.url, host: SITE.host, name: SITE.name });
	return new Response(JSON.stringify(manifest, null, '\t'), { headers });
};
