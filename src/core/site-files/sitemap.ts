export function buildSitemap(siteUrl: string, appsPath: string, appsLastModified?: string): string {
	const root = siteUrl.replace(/\/+$/, '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		urlEntry(`${root}/`, '1.0'),
		urlEntry(`${root}${appsPath}`, '0.8', toDay(appsLastModified)),
		'</urlset>',
		'',
	].join('\n');
}

function urlEntry(location: string, priority: string, lastModified?: string): string {
	return [
		'  <url>',
		`    <loc>${location}</loc>`,
		...(lastModified ? [`    <lastmod>${lastModified}</lastmod>`] : []),
		`    <priority>${priority}</priority>`,
		'  </url>',
	].join('\n');
}

function toDay(iso: string | undefined): string | undefined {
	const date = new Date(iso ?? '');
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}
