import appOverrides from '../../config/defaults/app-overrides.json';
import homeLinks from '../../config/defaults/home-links.json';
import socialLinks from '../../config/defaults/social-links.json';
import { appOverrideSchema, homeLinkSchema, socialLinkSchema } from '../../core/content';
import type { SiteContent } from '../../core/content';
import type { ContentRepository } from './repository';

export function readDefaultContent(): SiteContent {
	return {
		homeLinks: homeLinks.map((link) => homeLinkSchema.parse(link)),
		socialLinks: socialLinks.map((link) => socialLinkSchema.parse(link)),
		appOverrides: appOverrides.map((override) => appOverrideSchema.parse(override)),
	};
}

export function createDefaultContentRepository(): ContentRepository {
	const content = readDefaultContent();
	return { getContent: async () => content, isFallback: () => false };
}
