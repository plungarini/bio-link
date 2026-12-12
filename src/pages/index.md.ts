import type { APIRoute } from 'astro';
import { MARKDOWN_SITE } from '../config/markdown-site';
import { buildHomeMarkdown } from '../core/site-files';
import { loadCatalog, setFileCache } from '../server';

/** The home page as Markdown, from the same data as llms-full.txt. */
export const GET: APIRoute = async () => {
	const { catalog, socialLinks, degraded } = await loadCatalog();
	const headers = new Headers({ 'Content-Type': 'text/markdown; charset=utf-8' });
	setFileCache(headers, degraded);
	const links = socialLinks.map(({ label, url }) => ({ label, url }));
	return new Response(buildHomeMarkdown(MARKDOWN_SITE, catalog, links), { headers });
};
