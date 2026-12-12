export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface FetchJsonOptions {
	timeoutMs: number;
	headers?: Record<string, string>;
	fetcher?: FetchLike;
}

export async function fetchJson(url: string, options: FetchJsonOptions): Promise<unknown> {
	const { timeoutMs, headers = {}, fetcher = fetch } = options;
	const response = await fetcher(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
	// The URL stays out of the message so nothing sensitive can reach the logs through it.
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	return response.json();
}
