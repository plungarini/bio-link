import { z } from 'zod';

export const PASTEL_COLORS = [
	'peach',
	'sage',
	'lilac',
	'clay',
	'sky',
	'mint',
	'rose',
	'butter',
] as const;

export const SOCIAL_ICONS = ['x', 'mail', 'instagram', 'github', 'linkedin', 'link'] as const;

/** Rejects `javascript:` and friends: these values are edited remotely and end up in hrefs. */
const safeUrl = z.string().regex(/^(https?:\/\/|mailto:|\/(?![\/\\]))\S*$/i, 'Unsupported URL');

const webUrl = z.string().regex(/^https:\/\/\S+$/i, 'Unsupported URL');

export const homeLinkSchema = z.object({
	id: z.string().min(1),
	kind: z.enum(['card', 'referral', 'highlight', 'birdie']),
	title: z.string().min(1),
	description: z.string().default(''),
	note: z.string().optional(),
	/** The words on the button, for a kind that has one. */
	action: z.string().optional(),
	url: safeUrl,
	enabled: z.boolean().default(true),
	tracking: z.object({
		event: z.enum(['link_click', 'project_click']),
		category: z.string().optional(),
		destinationType: z.string().optional(),
	}),
});

export const socialLinkSchema = z.object({
	id: z.string().min(1),
	icon: z.enum(SOCIAL_ICONS),
	label: z.string().min(1),
	url: safeUrl,
	enabled: z.boolean().default(true),
});

export const appOverrideSchema = z.object({
	packageId: z.string().min(1),
	color: z.enum(PASTEL_COLORS).optional(),
	name: z.string().optional(),
	tagline: z.string().optional(),
	/** Longer description used by llms-full.txt. */
	about: z.string().optional(),
	url: safeUrl.optional(),
	/** The app's own site, linked next to the store listing. */
	website: webUrl.optional(),
	hidden: z.boolean().optional(),
});
