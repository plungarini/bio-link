import { plainDescription, type AppListing } from '../apps';

/** API text must not be able to start new Markdown lines. */
export const inline = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** A text that opens with Markdown syntax would start a heading, list or quote of its own. */
export function safeLine(text: string): string {
	const line = inline(text);
	return /^([#>*+\-=|`~_!]|\d+[.)]\s)/.test(line) ? `\\${line}` : line;
}

/** Each app has a Markdown twin of its page at the same path plus index.md. */
export const markdownUrl = (pageUrl: string): string => `${pageUrl}index.md`;

const words = (list: string[]): string[] => list.map(inline).filter(Boolean);

/** "Category: X, Y." for what the app has; empty when it has none. */
export function categoryText({ category }: Pick<AppListing, 'category'>): string {
	const items = words(category);
	return items.length > 0 ? `Category: ${items.join(', ')}.` : '';
}

export function tagsText({ tags }: Pick<AppListing, 'tags'>): string {
	const items = words(tags);
	return items.length > 0 ? `Tags: ${items.join(', ')}.` : '';
}

/** "Category: X. Tags: a, b." for what the app has; empty when it has neither. */
export function topics(app: AppListing): string {
	return [categoryText(app), tagsText(app)].filter(Boolean).join(' ');
}

/** The description once as one line; some "about" texts already open with the tagline. */
export function appParagraph(app: AppListing): string {
	const tagline = inline(app.tagline);
	const about = inline(plainDescription(app.about ?? ''));
	return about.startsWith(tagline) ? about : `${tagline} ${about}`.trim();
}
