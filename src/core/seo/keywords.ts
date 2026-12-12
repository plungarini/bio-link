import type { AppListing } from '../apps';

/** Even Hub categories first, then the tags: lower case, no repeats. Empty when the app has none. */
export function appKeywords({ category, tags }: Pick<AppListing, 'category' | 'tags'>): string[] {
	const seen = new Set<string>();
	for (const word of [...category, ...tags]) {
		const keyword = word.trim().toLowerCase();
		if (keyword) seen.add(keyword);
	}
	return [...seen];
}
