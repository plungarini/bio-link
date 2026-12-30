import { appKeywords } from './keywords';
import { leadParagraph, type AppListing, type AppStats } from '../apps';

/** Even Hub category (lower case) to schema.org applicationCategory. */
const APPLICATION_CATEGORIES = new Map([
	['education', 'EducationalApplication'],
	['entertainment', 'EntertainmentApplication'],
	['finance', 'FinanceApplication'],
	['games', 'GameApplication'],
	['health', 'HealthApplication'],
	['lifestyle', 'LifestyleApplication'],
	['productivity', 'UtilitiesApplication'],
	['reference', 'ReferenceApplication'],
	['social', 'SocialNetworkingApplication'],
	['sports', 'SportsApplication'],
	['travel', 'TravelApplication'],
	['utilities', 'UtilitiesApplication'],
]);

export function appNode(app: AppListing, author: { '@id': string }, language: string) {
	const counters = interactionCounters(app.stats);
	const keywords = appKeywords(app);
	return {
		'@type': 'SoftwareApplication',
		name: app.name,
		description: (app.about && leadParagraph(app.about)) || app.tagline,
		applicationCategory: applicationCategory(app.category),
		operatingSystem: 'Even Realities G2',
		url: app.url,
		// The listing on the Even Hub is where the app is installed from.
		installUrl: app.url,
		...(app.website && { sameAs: [app.website] }),
		inLanguage: language,
		identifier: app.packageId,
		...(app.createdAt && { datePublished: app.createdAt }),
		...(app.iconUrl && { image: app.iconUrl }),
		...(app.screenshots?.length && { screenshot: app.screenshots }),
		...(keywords.length > 0 && { keywords: keywords.join(', ') }),
		author,
		...(counters.length > 0 && { interactionStatistic: counters }),
	};
}

function applicationCategory(categories: string[]): string {
	for (const category of categories) {
		const known = APPLICATION_CATEGORIES.get(category.toLowerCase());
		if (known) return known;
	}
	return 'UtilitiesApplication';
}

function interactionCounters({ likes, installs }: AppStats) {
	const actions = [
		['LikeAction', likes],
		['InstallAction', installs],
	] as const;
	return actions.flatMap(([action, count]) =>
		count
			? [
					{
						'@type': 'InteractionCounter',
						interactionType: `https://schema.org/${action}`,
						userInteractionCount: count,
					},
				]
			: [],
	);
}
