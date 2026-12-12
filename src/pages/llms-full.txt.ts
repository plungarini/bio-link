import type { APIRoute } from 'astro';
import { LLMS_FULL } from '../config/llms-prose';
import { buildLlmsFull } from '../core/site-files';
import { loadCatalog, setFileCache } from '../server';

export const GET: APIRoute = async () => {
	const { catalog, socialLinks, degraded } = await loadCatalog();
	const headers = new Headers({ 'Content-Type': 'text/plain; charset=utf-8' });
	setFileCache(headers, degraded);
	return new Response(buildLlmsFull(LLMS_FULL, catalog, socialLinks), { headers });
};
