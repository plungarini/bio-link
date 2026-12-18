export interface SecurityFacts {
	email: string;
	/** Absolute URL of the site, no trailing slash. */
	siteUrl: string;
	/** ISO 8601 date after which the file is stale; RFC 9116 wants it no more than a year out. */
	expires: string;
}

/** /.well-known/security.txt, RFC 9116. */
export function buildSecurityTxt({ email, siteUrl, expires }: SecurityFacts): string {
	return [
		`Contact: mailto:${email}`,
		`Expires: ${expires}`,
		'Preferred-Languages: en',
		`Canonical: ${siteUrl}/.well-known/security.txt`,
		'',
	].join('\n');
}

export interface HumansFacts {
	name: string;
	role: string;
	location: string;
	email: string;
	siteUrl: string;
	portfolioUrl: string;
	/** What the site is made with, from the project's own config. */
	tools: string[];
}

/** /humans.txt: only facts the site config already states. */
export function buildHumansTxt(facts: HumansFacts): string {
	const role = facts.role.replace(/^\/+\s*/, '');
	return [
		'/* TEAM */',
		`Name: ${facts.name}`,
		`Role: ${role}`,
		`Contact: ${facts.email}`,
		`Location: ${facts.location}`,
		`Site: ${facts.portfolioUrl}`,
		'',
		'/* SITE */',
		`URL: ${facts.siteUrl}/`,
		...(facts.tools.length > 0 ? [`Tools: ${facts.tools.join(', ')}`] : []),
		'',
	].join('\n');
}
