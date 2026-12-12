/** Search and AI crawlers that get a group of their own, so their allowance does not depend on the wildcard. */
export const NAMED_CRAWLERS = [
	'GPTBot',
	'OAI-SearchBot',
	'ChatGPT-User',
	'ClaudeBot',
	'Claude-SearchBot',
	'Claude-User',
	'PerplexityBot',
	'Google-Extended',
	'Applebot-Extended',
	'Bingbot',
	'Googlebot',
	'CCBot',
] as const;

export interface RobotsOptions {
	/** Absolute URL of the site, no trailing slash. */
	siteUrl: string;
	/** Content Signals line, without the name, when the site states one. */
	contentSignal?: string;
}

export function buildRobotsTxt({ siteUrl, contentSignal }: RobotsOptions): string {
	const group = (agent: string, signal = false) =>
		[`User-agent: ${agent}`, ...(signal && contentSignal ? [`Content-Signal: ${contentSignal}`] : []), 'Allow: /'].join('\n');
	const groups = [group('*', true), ...NAMED_CRAWLERS.map((agent) => group(agent))];
	return `${groups.join('\n\n')}\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}
