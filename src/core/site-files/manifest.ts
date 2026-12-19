export interface ManifestFacts {
	name: string;
	shortName: string;
	description: string;
	/** Page background of each theme; theme and background colours are the same in both. */
	colors: { light: string; dark: string };
	icons: ReadonlyArray<{ src: string; sizes: string; type: string; purpose?: string }>;
}

/** The web app manifest, served as application/manifest+json. */
export function buildManifest(facts: ManifestFacts): Record<string, unknown> {
	return {
		id: '/',
		name: facts.name,
		short_name: facts.shortName,
		description: facts.description,
		lang: 'en',
		start_url: '/',
		display: 'standalone',
		theme_color: facts.colors.light,
		background_color: facts.colors.light,
		// Proposed W3C member (manifest PR 1207); browsers that do not know it ignore it.
		color_scheme_dark: { theme_color: facts.colors.dark, background_color: facts.colors.dark },
		icons: facts.icons,
	};
}
