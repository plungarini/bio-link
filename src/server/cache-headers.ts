/** Short, so a recovery shows quickly, but visitors still never wait for the refresh. */
const DEGRADED = 'public, max-age=30, stale-while-revalidate=300';
/** A day of serving the old copy while revalidating hides cold starts from visitors. */
const STALE = 'stale-while-revalidate=86400';

export function setPageCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : `public, max-age=60, ${STALE}`);
}

/** Hours, not a day, of stale text: these files list the live catalog, and crawlers read them rarely. */
const FILE_STALE = 'stale-while-revalidate=3600';

/** Sitemap, llms, Markdown and other generated files. */
export function setFileCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : `public, max-age=300, ${FILE_STALE}`);
}

/** Share cards only change with the catalog and are fetched by crawlers in bursts, so they keep for an hour. */
export function setImageCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : `public, max-age=3600, ${STALE}`);
}
