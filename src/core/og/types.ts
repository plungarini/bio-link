/** The element tree Satori lays out: plain objects, the shape JSX would produce. */
export interface OgNode {
	type: string;
	props: { style?: Record<string, string | number>; children?: OgChild | OgChild[]; [attribute: string]: unknown };
}

export type OgChild = OgNode | string;

export interface AppOgInput {
	name: string;
	tagline: string;
	/** Pastel hex of the app's colour. */
	color: string;
	/** The app's icon as an SVG or PNG data URI, when it has one. */
	icon?: string;
	/** The site host shown at the bottom, without the protocol. */
	address: string;
	/** The link icon drawn before the address, as an SVG data URI already in its colour. */
	linkIcon?: string;
	/** The noise tile as a PNG data URI; without it the card has no grain. */
	grain?: string;
}

export interface HomeOgInput {
	name: string;
	/** The small mono line above the name. */
	role: string;
	avatar?: string;
	/** The site host shown at the bottom, without the protocol. */
	address: string;
	/** The link icon drawn before the address, as an SVG data URI already in its colour. */
	linkIcon?: string;
	/** The noise tile as a PNG data URI; without it the card has no grain. */
	grain?: string;
	/** Icons only, no labels. Each icon is an SVG data URI already drawn in its colour. */
	socials: { id: string; icon: string }[];
}

export interface AppsOgInput {
	avatar?: string;
	/** The site host shown at the bottom, without the protocol. */
	address: string;
	/** The link icon drawn before the address, as an SVG data URI already in its colour. */
	linkIcon?: string;
	/** The noise tile as a PNG data URI; without it the card has no grain. */
	grain?: string;
	/** Every app in the order the apps page shows them (most popular first). The builder keeps only what fits. */
	apps: { name: string; icon?: string }[];
}
