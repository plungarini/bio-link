import type { AppListing } from '../../core/apps';
import type { SocialLink } from '../../core/content';
import { createCatalogLoader } from './catalog';
import type { CatalogSources } from './catalog';

export interface AppPageData {
	app: AppListing | undefined;
	socialLinks: SocialLink[];
	degraded: boolean;
	/** When the page last changed, if known. */
	modified: string | undefined;
}

export function createAppPageLoader(sources: CatalogSources) {
	const loadCatalog = createCatalogLoader(sources);
	return async (slug: string): Promise<AppPageData> => {
		const { catalog, socialLinks, degraded, dates } = await loadCatalog();
		return {
			app: catalog.apps.find((app) => app.slug === slug),
			socialLinks,
			degraded,
			modified: dates.app?.(slug),
		};
	};
}
