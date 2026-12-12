/** When the site's own content last changed. */
export interface SiteFreshness {
	/** The day the committed pages changed (`content-version.json`). */
	committed: string;
	/** When the published Remote Config content changed, if it says. */
	remote?: string | undefined;
}

interface Dated {
	createdAt: string;
	updatedAt?: string | undefined;
}

/**
 * The latest of the dates that are real, as UTC to the second. A date that does not parse is skipped
 * and one that has not come yet is held at `now`: a sitemap date must never be a guess or a promise.
 */
export function newestDate(now: Date, ...dates: (string | undefined)[]): string | undefined {
	const times = dates.flatMap((date) => {
		const time = date ? Date.parse(date) : Number.NaN;
		return Number.isNaN(time) ? [] : [Math.min(time, now.getTime())];
	});
	if (times.length === 0) return undefined;
	return new Date(Math.max(...times)).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** The home page changes with the site's own content (committed pages, Remote Config), never with app numbers. */
export const homeModified = (site: SiteFreshness, now: Date): string | undefined =>
	newestDate(now, site.committed, site.remote);

/** An app page changes when its listing does: its own update date, else the day it was published. */
export const appModified = (app: Dated, now: Date): string | undefined =>
	newestDate(now, app.updatedAt || app.createdAt);

/** The apps list changes when its newest app does. */
export const appsModified = (apps: Dated[], now: Date): string | undefined =>
	newestDate(now, ...apps.map((app) => app.updatedAt || app.createdAt));
