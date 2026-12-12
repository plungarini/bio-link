export interface ShareImage {
	url: string;
	width: number;
	height: number;
	alt: string;
	type: string;
}

/** Open Graph image properties in emit order; `secure_url` only for an https URL. */
export function ogImageTags({ url, width, height, alt, type }: ShareImage): [property: string, content: string][] {
	return [
		['og:image', url],
		...(url.startsWith('https://') ? [['og:image:secure_url', url] as [string, string]] : []),
		['og:image:type', type],
		['og:image:width', String(width)],
		['og:image:height', String(height)],
		['og:image:alt', alt],
	];
}
