import type { APIRoute } from 'astro';
import { SITE } from '../../config/site';
import { buildSecurityTxt } from '../../core/site-files';
import { setFileCache } from '../../server';

/** Set once per build in astro.config.mjs, so the date does not move with every request. */
declare const __SECURITY_TXT_EXPIRES__: string;

export const GET: APIRoute = () => {
	const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
	setFileCache(headers, false);
	return new Response(buildSecurityTxt({ email: SITE.email, siteUrl: SITE.url, expires: __SECURITY_TXT_EXPIRES__ }), { headers });
};
