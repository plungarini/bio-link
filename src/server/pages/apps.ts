import { buildCatalog } from '../../core/apps';
import type { AppCatalog } from '../../core/apps';
import type { HomeLink, SocialLink } from '../../core/content';
import type { GithubRepo } from '../../core/github';
import type { ContentRepository } from '../../data/content';
import type { GithubRepository } from '../../data/github';
import type { StatsRepository } from '../../data/stats';

export interface AppsPageData {
	socialLinks: SocialLink[];
	referrals: HomeLink[];
	highlights: HomeLink[];
	catalog: AppCatalog;
	repo: GithubRepo;
	degraded: boolean;
}

export interface AppsPageSources {
	content: ContentRepository;
	stats: StatsRepository;
	github: GithubRepository;
	hubUrl: string;
}

export function createAppsPageLoader({ content, stats, github, hubUrl }: AppsPageSources) {
	return async (): Promise<AppsPageData> => {
		const [site, snapshot, repo] = await Promise.all([
			content.getContent(),
			stats.getSnapshot(),
			github.getRepo(),
		]);
		const links = site.homeLinks.filter((link) => link.enabled);
		return {
			socialLinks: site.socialLinks.filter((link) => link.enabled),
			referrals: links.filter((link) => link.kind === 'referral'),
			highlights: links.filter((link) => link.kind === 'highlight'),
			catalog: buildCatalog(snapshot, site.appOverrides, hubUrl),
			repo,
			degraded: snapshot === null || content.isFallback(),
		};
	};
}
