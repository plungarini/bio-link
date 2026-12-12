import { buildCatalog } from '../../core/apps';
import type { AppCatalog } from '../../core/apps';
import type { SocialLink } from '../../core/content';
import type { ContentRepository } from '../../data/content';
import type { StatsRepository } from '../../data/stats';
import type { PageDates } from '../../core/site-files';
import { pageDates } from '../freshness';

export interface CatalogSources {
	content: ContentRepository;
	stats: StatsRepository;
	hubUrl: string;
}

export interface CatalogData {
	catalog: AppCatalog;
	socialLinks: SocialLink[];
	degraded: boolean;
	dates: PageDates;
}

export function createCatalogLoader({ content, stats, hubUrl }: CatalogSources) {
	return async (): Promise<CatalogData> => {
		const [site, snapshot] = await Promise.all([content.getContent(), stats.getSnapshot()]);
		const catalog = buildCatalog(snapshot, site.appOverrides, hubUrl);
		const degraded = content.isFallback(site) || stats.isFallback(snapshot);
		return {
			catalog,
			socialLinks: site.socialLinks.filter((link) => link.enabled),
			degraded,
			dates: pageDates(site, catalog.apps, degraded),
		};
	};
}
