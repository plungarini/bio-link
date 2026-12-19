/** Search and AI crawlers that get a group of their own, so their allowance does not depend on the wildcard. */
export const NAMED_CRAWLERS = [
	'GPTBot',
	'OAI-SearchBot',
	'ChatGPT-User',
	'ClaudeBot',
	'Claude-SearchBot',
	'Claude-User',
	'PerplexityBot',
	'Perplexity-User',
	'Google-Extended',
	'Google-CloudVertexBot',
	'Applebot-Extended',
	'Bingbot',
	'Googlebot',
	'CCBot',
	'Meta-ExternalAgent',
	'meta-externalfetcher',
	'Amazonbot',
	'Amzn-SearchBot',
	'Amzn-User',
	'Bytespider',
	'Applebot',
	'DuckAssistBot',
	'MistralAI-User',
	'cohere-ai',
	'YouBot',
	'Diffbot',
] as const;

export interface RobotsOptions {
	/** Absolute URL of the site, no trailing slash. */
	siteUrl: string;
	/** Content Signals line, without the name, when the site states one. */
	contentSignal?: string;
	/** Absolute URL of the ARD manifest; named in an `Agentmap:` line so agents find it. */
	agentmap?: string;
}

export function buildRobotsTxt({ siteUrl, contentSignal, agentmap }: RobotsOptions): string {
	const group = (agent: string, signal = false) =>
		[`User-agent: ${agent}`, ...(signal && contentSignal ? [`Content-Signal: ${contentSignal}`] : []), 'Allow: /'].join('\n');
	const groups = [group('*', true), ...NAMED_CRAWLERS.map((agent) => group(agent))];
	const lines = [`Sitemap: ${siteUrl}/sitemap.xml`, ...(agentmap ? [`Agentmap: ${agentmap}`] : [])];
	return `${groups.join('\n\n')}\n\n${lines.join('\n')}\n`;
}
