import type { APIRoute } from 'astro';
import { buildSitemap } from '../core/site-files';
import { loadCatalog, setFileCache, siteFacts } from '../server';

export const GET: APIRoute = async () => {
	const { catalog, degraded } = await loadCatalog();
	const newest = catalog.apps.map((app) => app.createdAt.slice(0, 10)).sort().at(-1);
	const headers = new Headers({ 'Content-Type': 'application/xml; charset=utf-8' });
	setFileCache(headers, degraded);
	return new Response(buildSitemap(siteFacts.url, siteFacts.appsPath, newest), { headers });
};
