import contentVersion from '../config/content-version.json';
import type { AppListing } from '../core/apps';
import type { SiteContent } from '../core/content';
import { appModified, appsModified, homeModified } from '../core/freshness';
import type { PageDates } from '../core/site-files';

/**
 * When each page last changed. While any source runs on its committed stand-in the dates would
 * only look older than they are, so none is given: a missing date beats a step back in time.
 */
export function pageDates(
	site: SiteContent,
	apps: AppListing[],
	degraded: boolean,
	now: Date = new Date(),
): PageDates {
	if (degraded) return {};
	const fresh = { committed: contentVersion.date, remote: site.updatedAt };
	return {
		home: homeModified(fresh, now),
		apps: appsModified(fresh, apps, now),
		app: (slug) => {
			const app = apps.find((entry) => entry.slug === slug);
			return app && appModified(fresh, app, now);
		},
	};
}
