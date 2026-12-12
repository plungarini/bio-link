import type { APIRoute } from 'astro';
import { SITE_TOOLS } from '../config/manifest';
import { SITE } from '../config/site';
import { buildHumansTxt } from '../core/site-files';
import { setFileCache } from '../server';

export const GET: APIRoute = () => {
	const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
	setFileCache(headers, false);
	const { name, role, location, email, url: siteUrl, portfolioUrl } = SITE;
	return new Response(buildHumansTxt({ name, role, location, email, siteUrl, portfolioUrl, tools: SITE_TOOLS }), {
		headers,
	});
};
