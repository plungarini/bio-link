import { appPagePath } from '../apps';

/**
 * Site path of an app's share card: the file the apps list's card has, inside the app's own folder.
 * The one rule for the page's image tags, the card route and the sitemap.
 */
export function appImagePath(appsPath: string, slug: string, listImagePath: string): string {
	return `${appPagePath(appsPath, slug)}${listImagePath.split('/').pop() ?? ''}`;
}
