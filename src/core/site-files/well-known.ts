const DAY = 86_400_000;
/** RFC 9116 wants an expiry no more than a year out; this one rolls with every request. */
const EXPIRES_IN_DAYS = 360;

export interface SecurityFacts {
	email: string;
	/** Absolute URL of the site, no trailing slash. */
	siteUrl: string;
	now: Date;
}

/** /.well-known/security.txt, RFC 9116. */
export function buildSecurityTxt({ email, siteUrl, now }: SecurityFacts): string {
	const expires = new Date(now.getTime() + EXPIRES_IN_DAYS * DAY).toISOString();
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
