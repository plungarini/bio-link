import type { HomeLink, SocialLink } from '../../core/content';
import type { GithubProfile } from '../../core/github';
import type { ContentRepository } from '../../data/content';
import type { GithubRepository } from '../../data/github';

export interface HomePageData {
	homeLinks: HomeLink[];
	socialLinks: SocialLink[];
	profile: GithubProfile;
	degraded: boolean;
}

export interface HomePageSources {
	content: ContentRepository;
	github: GithubRepository;
}

export function createHomePageLoader({ content, github }: HomePageSources) {
	return async (): Promise<HomePageData> => {
		const [site, profile] = await Promise.all([content.getContent(), github.getProfile()]);
		return {
			homeLinks: site.homeLinks.filter((link) => link.enabled),
			socialLinks: site.socialLinks.filter((link) => link.enabled),
			profile,
			// GitHub has committed fallbacks, so only missing remote content counts.
			degraded: content.isFallback(),
		};
	};
}
