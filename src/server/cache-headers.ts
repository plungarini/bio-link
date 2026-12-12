/** Short, so a recovery shows quickly, but visitors still never wait for the refresh. */
const DEGRADED = 'public, max-age=30, stale-while-revalidate=300';
/** A day of serving the old copy while revalidating hides cold starts from visitors. */
const STALE = 'stale-while-revalidate=86400';

export function setPageCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : `public, max-age=60, ${STALE}`);
}

/** Sitemap and llms files change far less often than the pages. */
export function setFileCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : `public, max-age=300, ${STALE}`);
}
