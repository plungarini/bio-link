/**
 * Every analytics event this site may send, with the property keys it may carry. The same registry lives in
 * the portfolio, because both sites feed one Umami website (told apart by `data-tag`).
 *
 * Quota: the free plan counts every pageview, every event and every event property as one event, so an event
 * carries at most three properties and only ones a report uses. No personal data, no free text.
 */
export const MAX_EVENT_PROPERTIES = 3;
export const MAX_EVENT_NAME_LENGTH = 50;

export const EVENT_REGISTRY = {
	/** A link to a page or site that is not a project or a contact: `category` says which kind. */
	link_click: ['link', 'category', 'location'],
	/** A link to a project, app or repository. */
	project_click: ['project', 'location', 'destination-type'],
	/** A mail link or an email copy: `method` is `email`. */
	contact_click: ['method', 'location'],
	/** An outbound link that has no other event: `host` is the destination host only. */
	outbound_click: ['host'],
	/** The theme button: `theme` is the one now shown (`light` or `dark`). */
	theme_toggle: ['theme'],
	/** The 404 page was shown: `path` is the requested path without the query. */
	not_found_view: ['path'],
	/** The pitch form opened the mail app. */
	pitch_mailto_open: [],
	/** The menu opened (portfolio). */
	menu_open: [],
	/** A terminal command ran (portfolio): `command` is the command name only, never what was typed after it. */
	terminal_command: ['command'],
	/** A lightbox opened (portfolio). */
	lightbox_open: ['project'],
	/** The email address was copied (portfolio). */
	email_copy: ['location'],
	/** A file was downloaded: `file` is its name. */
	file_download: ['file'],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENT_REGISTRY;

export function isKnownEvent(name: string): name is EventName {
	return Object.hasOwn(EVENT_REGISTRY, name);
}

/** The keys of `keys` that the event may not carry, or all of them when the event is unknown. */
export function unknownProperties(name: string, keys: readonly string[]): string[] {
	if (!isKnownEvent(name)) return [...keys];
	const allowed: readonly string[] = EVENT_REGISTRY[name];
	return keys.filter((key) => !allowed.includes(key));
}
