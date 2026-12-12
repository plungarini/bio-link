import type { APIRoute } from 'astro';
import { MARKDOWN_SITE } from '../../config/markdown-site';
import { buildAppsMarkdown } from '../../core/site-files';
import { loadCatalog, setFileCache } from '../../server';

/** The apps list as Markdown. */
export const GET: APIRoute = async () => {
	const { catalog, degraded } = await loadCatalog();
	const headers = new Headers({ 'Content-Type': 'text/markdown; charset=utf-8' });
	setFileCache(headers, degraded);
	return new Response(buildAppsMarkdown(MARKDOWN_SITE, catalog), { headers });
};
