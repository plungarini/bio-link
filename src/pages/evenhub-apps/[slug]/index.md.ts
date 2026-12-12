import type { APIRoute } from 'astro';
import { MARKDOWN_SITE } from '../../../config/markdown-site';
import { buildAppMarkdown, NOT_FOUND_MARKDOWN, UNAVAILABLE_MARKDOWN } from '../../../core/site-files';
import { loadAppPage, setFileCache } from '../../../server';

/** One app as Markdown; the slug comes from the live catalog. */
export const GET: APIRoute = async ({ params }) => {
	const { app, degraded } = await loadAppPage(params.slug ?? '');
	const headers = new Headers({ 'Content-Type': 'text/markdown; charset=utf-8' });
	if (app) {
		setFileCache(headers, degraded);
		return new Response(buildAppMarkdown(MARKDOWN_SITE, app), { headers });
	}
	// A missing app while the sources are down may only be a failed fetch, so it is not cached as gone.
	headers.set('Cache-Control', 'no-store');
	return new Response(degraded ? UNAVAILABLE_MARKDOWN : NOT_FOUND_MARKDOWN, {
		status: degraded ? 503 : 404,
		headers,
	});
};
