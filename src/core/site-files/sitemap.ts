import { appPagePath } from '../apps';
import { appImagePath } from '../seo';

export interface SitemapPage {
	path: string;
	/** UTC date-time of the last significant change; left out when it is not known. */
	modified?: string | undefined;
	/** Site path of the page's share card. */
	image?: string;
}

export interface PageDates {
	home?: string | undefined;
	apps?: string | undefined;
	app?: (slug: string) => string | undefined;
}

/** Site paths of the share cards of the home page and of the apps list; each app's follows from the latter. */
export interface PageImages {
	home: string;
	apps: string;
}

/** Every page of the site, in order. A date that is not known is left off, never guessed. */
export function sitePages(
	appsPath: string,
	apps: { slug: string }[],
	dates: PageDates = {},
	images?: PageImages,
): SitemapPage[] {
	const page = (path: string, modified: string | undefined, image?: string): SitemapPage => ({
		path,
		...(modified && { modified }),
		...(image && { image }),
	});
	return [
		page('/', dates.home, images?.home),
		page(appsPath, dates.apps, images?.apps),
		...apps.map(({ slug }) =>
			page(
				appPagePath(appsPath, slug),
				dates.app?.(slug),
				images && appImagePath(appsPath, slug, images.apps),
			),
		),
	];
}

/**
 * Google uses `lastmod` only while it is always accurate, so each date here comes from a real change
 * (see `freshness.ts`). `priority` and `changefreq` are ignored by Google and left out.
 */
export function buildSitemap(siteUrl: string, pages: SitemapPage[]): string {
	const root = siteUrl.replace(/\/+$/, '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
	const image = (path: string) => `    <image:image>\n      <image:loc>${root}${path}</image:loc>\n    </image:image>`;
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
		...pages.map(({ path, modified, image: card }) =>
			[
				'  <url>',
				`    <loc>${root}${path}</loc>`,
				...(modified ? [`    <lastmod>${modified}</lastmod>`] : []),
				...(card ? [image(card)] : []),
				'  </url>',
			].join('\n'),
		),
		'</urlset>',
		'',
	].join('\n');
}
