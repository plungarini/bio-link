export interface LinkEntryProps {
	title: string;
	description: string;
	note?: string;
	url: string;
	/** `data-umami-*` attributes for the anchor. */
	tracking: Record<string, string>;
}
