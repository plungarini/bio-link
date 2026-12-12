import { buildCatalog } from '../../core/apps';
import type { AppCatalog } from '../../core/apps';
import type { ContentRepository } from '../../data/content';
import type { StatsRepository } from '../../data/stats';

export interface CatalogSources {
	content: ContentRepository;
	stats: StatsRepository;
	hubUrl: string;
}

export function createCatalogLoader({ content, stats, hubUrl }: CatalogSources) {
	return async (): Promise<{ catalog: AppCatalog; degraded: boolean }> => {
		const [site, snapshot] = await Promise.all([content.getContent(), stats.getSnapshot()]);
		return {
			catalog: buildCatalog(snapshot, site.appOverrides, hubUrl),
			degraded: snapshot === null || content.isFallback(),
		};
	};
}
