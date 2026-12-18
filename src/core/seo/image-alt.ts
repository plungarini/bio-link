/** Alt text of an app's share card: the app name, then what the card shows (its tile, name and tagline). */
export function appImageAlt({ name, tagline }: { name: string; tagline?: string }): string {
	const line = tagline?.trim().replace(/[.\s]+$/, '');
	return `${name}, an Even Hub app for Even Realities G2 smart glasses${line ? `: ${line}` : ''}. Share card with the app icon, name and tagline.`;
}
