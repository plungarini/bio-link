import type { APIRoute } from 'astro';
import { SITE } from '../../config/site';
import { buildSecurityTxt } from '../../core/site-files';
import { setFileCache } from '../../server';

export const GET: APIRoute = () => {
	const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
	setFileCache(headers, false);
	return new Response(buildSecurityTxt({ email: SITE.email, siteUrl: SITE.url, now: new Date() }), { headers });
};
