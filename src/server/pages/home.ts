import type { HomeLink, SocialLink } from '../../core/content';
import type { GithubProfile } from '../../core/github';
import type { ContentRepository } from '../../data/content';
import type { GithubRepository } from '../../data/github';
import { pageDates } from '../freshness';

export interface HomePageData {
	homeLinks: HomeLink[];
	socialLinks: SocialLink[];
	profile: GithubProfile;
	degraded: boolean;
	modified: string | undefined;
}

export interface HomePageSources {
	content: ContentRepository;
	github: GithubRepository;
}

export function createHomePageLoader({ content, github }: HomePageSources) {
	return async (): Promise<HomePageData> => {
		const [site, profile] = await Promise.all([content.getContent(), github.getProfile()]);
		const degraded = content.isFallback(site) || github.isFallback(profile);
		return {
			homeLinks: site.homeLinks.filter((link) => link.enabled),
			socialLinks: site.socialLinks.filter((link) => link.enabled),
			profile,
			degraded,
			modified: pageDates(site, [], degraded).home,
		};
	};
}
