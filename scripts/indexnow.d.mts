export const INDEXNOW_KEY: string;
export interface SitemapPage {
	url: string;
	modified?: string;
}
export function waitForVersion(options: {
	site: string;
	version: string;
	fetcher?: () => Promise<Response>;
	sleep?: (ms: number) => Promise<void>;
	attempts?: number;
	intervalMs?: number;
}): Promise<void>;
export function parseSitemap(xml: string): SitemapPage[];
export function selectUrls(pages: SitemapPage[], host: string, since?: Date): string[];
export function buildPayload(
	host: string,
	urlList: string[],
): { host: string; key: string; keyLocation: string; urlList: string[] };
