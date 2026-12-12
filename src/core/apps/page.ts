import type { AppListing } from './types';

export function appPagePath(appsPath: string, slug: string): string {
	return `${appsPath}${slug}/`;
}

/** The about text without the tagline that sometimes opens it, so a page does not say it twice. */
export function aboutBody({ tagline, about }: Pick<AppListing, 'tagline' | 'about'>): string | undefined {
	if (!about) return undefined;
	const body = about.startsWith(tagline) ? about.slice(tagline.length) : about;
	return body.trim() || undefined;
}
