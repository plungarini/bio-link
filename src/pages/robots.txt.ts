import type { APIRoute } from 'astro';
import { SITE } from '../config/site';
import { ARD_PATH, buildRobotsTxt } from '../core/site-files';
import { setFileCache } from '../server';

/** Cloudflare Content Signals (contentsignals.org): the site wants to be found, quoted and learned from. */
const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';

export const GET: APIRoute = () => {
	const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
	setFileCache(headers, false);
	return new Response(buildRobotsTxt({ siteUrl: SITE.url, contentSignal: CONTENT_SIGNAL, agentmap: `${SITE.url}${ARD_PATH}` }), { headers });
};
