const DEGRADED = 'public, max-age=30';

export function setPageCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : 'public, max-age=60, stale-while-revalidate=600');
}

/** Sitemap and llms files change far less often than the pages. */
export function setFileCache(headers: Headers, degraded: boolean): void {
	headers.set('Cache-Control', degraded ? DEGRADED : 'public, max-age=300, stale-while-revalidate=3600');
}
