import type { AppListing } from '../apps';
import type { HomeLink, SocialLink } from './types';

/** Names and values feed existing analytics reports: change them only on purpose. */
export function homeLinkTracking(
	link: HomeLink,
	position: number,
	location: string,
): Record<string, string> {
	const { event, category, destinationType } = link.tracking;
	const subject = event === 'project_click' ? 'project' : 'link';
	return {
		'data-umami-event': event,
		[`data-umami-event-${subject}`]: link.id,
		...(category && { 'data-umami-event-category': category }),
		'data-umami-event-position': String(position),
		'data-umami-event-location': location,
		...(destinationType && { 'data-umami-event-destination-type': destinationType }),
	};
}

export function socialTracking(link: SocialLink, position: number): Record<string, string> {
	const identity: Record<string, string> =
		link.icon === 'mail'
			? { 'data-umami-event': 'contact_click', 'data-umami-event-method': 'email' }
			: {
					'data-umami-event': 'link_click',
					'data-umami-event-link': link.id,
					'data-umami-event-category': 'social',
				};
	return {
		...identity,
		'data-umami-event-position': String(position),
		'data-umami-event-location': 'social',
	};
}

export function appTracking(
	app: AppListing,
	position: number,
	location = 'apps_grid',
): Record<string, string> {
	return {
		'data-umami-event': 'project_click',
		'data-umami-event-project': app.slug,
		'data-umami-event-position': String(position),
		'data-umami-event-location': location,
		'data-umami-event-destination-type': 'product',
	};
}
