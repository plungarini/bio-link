import type { OgChild, OgNode } from './types';

export type OgStyle = Record<string, string | number>;

export const el = (type: string, style: OgStyle, children?: OgChild | OgChild[], extra = {}): OgNode => ({
	type,
	props: { style, ...extra, ...(children === undefined ? {} : { children }) },
});

/**
 * One line that is as wide as its text and never wraps. `maxWidth` is the last line of defence: a line the font size
 * could not shrink enough is cut with an ellipsis instead of running into the margin.
 */
export const textLine = (style: OgStyle, text: string, maxWidth: number): OgNode =>
	el(
		'div',
		{ display: 'block', maxWidth, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...style },
		text,
	);
