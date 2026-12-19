/** Where the manifest is served; the robots.txt `Agentmap:` line and the `rel="ard"` link point here. */
export const ARD_PATH = '/.well-known/ard.json';

export interface ArdFacts {
	/** Absolute URL of the site, no trailing slash. */
	siteUrl: string;
	/** The site's host name: the publisher part of every identifier. */
	host: string;
	name: string;
}

interface ArdEntry {
	identifier: string;
	type: string;
	url: string;
	displayName: string;
	description: string;
	representativeQueries: string[];
}

/** ARD manifest version these entries follow (Agentic Resource Discovery 0.91). */
const SPEC_VERSION = '0.91';

/**
 * /.well-known/ard.json: lists the machine-readable files the site already serves. The site has no MCP server,
 * agent card or API, so only plain files are named, each with its real media type.
 */
export function buildArdManifest({ siteUrl, host, name }: ArdFacts): { specVersion: string; entries: ArdEntry[] } {
	const entry = (slug: string, path: string, type: string, displayName: string, description: string, queries: string[]): ArdEntry => ({
		identifier: `urn:air:${host.toLowerCase()}:${slug}`,
		type,
		url: `${siteUrl}${path}`,
		displayName,
		description,
		representativeQueries: queries,
	});
	return {
		specVersion: SPEC_VERSION,
		entries: [
			entry('llms-txt', '/llms.txt', 'text/plain', `${name}: summary for language models`, `Short profile of ${name} with links to every page.`, [
				`Who is ${name}?`,
				`What does ${name} build?`,
			]),
			entry('llms-full-txt', '/llms-full.txt', 'text/plain', `${name}: full profile for language models`, `Full profile of ${name}: role, apps, links and contact.`, [
				`Tell me everything about ${name}`,
				`How can I contact ${name}?`,
			]),
			entry('profile-md', '/index.md', 'text/markdown', `${name}: profile as Markdown`, `The home page of ${name} as Markdown.`, [
				`Who is ${name}?`,
				`Where can I find ${name} online?`,
			]),
			entry('apps-md', '/evenhub-apps/index.md', 'text/markdown', `Even Realities G2 apps by ${name}`, `The Even Hub apps by ${name} as Markdown, with live numbers.`, [
				`Which Even Realities G2 apps did ${name} build?`,
				`What Even Hub apps are available from ${name}?`,
			]),
			entry('sitemap', '/sitemap.xml', 'application/xml', `${name}: sitemap`, 'Every indexable page with its last change date.', [
				`Which pages does the site of ${name} have?`,
				'Which pages changed recently?',
			]),
		],
	};
}
