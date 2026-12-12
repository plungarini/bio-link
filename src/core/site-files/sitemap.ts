import { appPagePath } from '../apps';

export interface SitemapPage {
	path: string;
	/** UTC date-time of the last significant change; left out when it is not known. */
	modified?: string | undefined;
}

export interface PageDates {
	home?: string | undefined;
	apps?: string | undefined;
	app?: (slug: string) => string | undefined;
}

/** Every page of the site, in order. A date that is not known is left off, never guessed. */
export function sitePages(appsPath: string, apps: { slug: string }[], dates: PageDates = {}): SitemapPage[] {
	const page = (path: string, modified: string | undefined): SitemapPage =>
		modified ? { path, modified } : { path };
	return [
		page('/', dates.home),
		page(appsPath, dates.apps),
		...apps.map(({ slug }) => page(appPagePath(appsPath, slug), dates.app?.(slug))),
	];
}

/**
 * Google uses `lastmod` only while it is always accurate, so each date here comes from a real change
 * (see `freshness.ts`). `priority` and `changefreq` are ignored by Google and left out.
 */
export function buildSitemap(siteUrl: string, pages: SitemapPage[]): string {
	const root = siteUrl.replace(/\/+$/, '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...pages.map(({ path, modified }) =>
			[
				'  <url>',
				`    <loc>${root}${path}</loc>`,
				...(modified ? [`    <lastmod>${modified}</lastmod>`] : []),
				'  </url>',
			].join('\n'),
		),
		'</urlset>',
		'',
	].join('\n');
}
