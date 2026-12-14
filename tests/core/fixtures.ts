import { PERSON } from '../../src/config/person';
import type { StatsApp, StatsSnapshot } from '../../src/core/apps';
import type { PageFacts, SiteFacts } from '../../src/core/seo';

export const HUB = 'https://hub.evenrealities.com/catalogue/';

export function statsApp(id: string, name: string, extra: Partial<StatsApp> = {}): StatsApp {
	return {
		packageId: id,
		name,
		tagline: `${name} tagline.`,
		category: [],
		tags: [],
		createdAt: '2026-05-01T00:00:00Z',
		stats: {},
		...extra,
	};
}

export function snapshot(...apps: StatsApp[]): StatsSnapshot {
	return { takenAt: '2026-12-12T05:17:52Z', apps };
}

export const FACTS: SiteFacts = {
	url: 'https://bio.pietro.lungarini.it',
	language: 'en',
	title: 'Pietro Lungarini',
	description: 'Site description.',
	email: 'pietro@lungarini.it',
	portfolioUrl: 'https://pietro.lungarini.it',
	ogImageUrl: 'https://bio.pietro.lungarini.it/assets/og/og-preview.jpg',
	ogImageSize: { width: 1200, height: 630 },
	appsPath: '/evenhub-apps/',
	avatarUrl: 'https://bio.pietro.lungarini.it/assets/avatar.jpeg',
	person: PERSON,
};

export const PAGE: PageFacts = {
	path: '/evenhub-apps/',
	title: 'Apps title',
	description: 'Apps description.',
};
