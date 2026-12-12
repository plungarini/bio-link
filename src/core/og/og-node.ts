import type { OgChild, OgNode } from './types';

export type OgStyle = Record<string, string | number>;

export const el = (type: string, style: OgStyle, children?: OgChild | OgChild[], extra = {}): OgNode => ({
	type,
	props: { style, ...extra, ...(children === undefined ? {} : { children }) },
});

/** Satori wraps text only inside a box of known width, so one line is cut instead of wrapped. */
export const textLine = (style: OgStyle, text: string, width: number): OgNode =>
	el(
		'div',
		{ display: 'block', width, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...style },
		text,
	);

/** Text that may wrap onto `lines` lines and is cut with an ellipsis after that. */
export const textClamp = (style: OgStyle, text: string, width: number, lines: number): OgNode =>
	el(
		'div',
		{ display: 'block', width, overflow: 'hidden', textOverflow: 'ellipsis', lineClamp: lines, ...style },
		text,
	);
