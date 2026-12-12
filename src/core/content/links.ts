/** `me` marks a link to another profile of the site owner. */
export function linkAttributes(
	url: string,
	sponsored = false,
	me = false,
): { target?: '_blank'; rel?: string } {
	if (!/^https?:\/\//i.test(url)) return me ? { rel: 'me' } : {};
	const rel = [me && 'me', sponsored && 'sponsored', 'noopener'].filter(Boolean).join(' ');
	return { target: '_blank', rel };
}

const comparable = (url: string): string => url.toLowerCase().replace(/\/+$/, '');

export function isOwnProfile(url: string, profiles: string[]): boolean {
	return profiles.some((profile) => comparable(profile) === comparable(url));
}
