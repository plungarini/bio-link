import type { APIRoute } from 'astro';
import { APPS_PAGE, SITE } from '../config/site';
import { buildSitemap, sitePages } from '../core/site-files';
import { loadCatalog, setFileCache, siteFacts } from '../server';

export const GET: APIRoute = async () => {
	const { catalog, degraded, dates } = await loadCatalog();
	const images = { home: SITE.ogImage.path, apps: APPS_PAGE.ogImage.path };
	const headers = new Headers({ 'Content-Type': 'application/xml; charset=utf-8' });
	setFileCache(headers, degraded);
	return new Response(buildSitemap(siteFacts.url, sitePages(siteFacts.appsPath, catalog.apps, dates, images)), {
		headers,
	});
};
