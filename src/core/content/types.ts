import type { z } from 'zod';
import type {
	PASTEL_COLORS,
	SOCIAL_ICONS,
	appOverrideSchema,
	homeLinkSchema,
	socialLinkSchema,
} from './schema';

export type HomeLink = z.output<typeof homeLinkSchema>;
export type LinkKind = HomeLink['kind'];
export type SocialLink = z.output<typeof socialLinkSchema>;
export type SocialIcon = (typeof SOCIAL_ICONS)[number];
export type AppOverride = z.output<typeof appOverrideSchema>;
export type PastelColor = (typeof PASTEL_COLORS)[number];

export interface SiteContent {
	homeLinks: HomeLink[];
	socialLinks: SocialLink[];
	appOverrides: AppOverride[];
	/** When the published content last changed; the committed defaults have no such date. */
	updatedAt?: string;
}
