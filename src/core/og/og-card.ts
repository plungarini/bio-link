import { APP_OG, OG_LAYOUT as L } from '../../config/og';
import { ogBackdrop, ogGrain } from './og-backdrop';
import { el, textClamp, textLine } from './og-node';
import { bigTileNode, type BigTile } from './og-tiles';
import type { OgNode } from './types';

/** The measured distance from the layout box's centre to the ink's, so the stack's ink sits level with the tile. */
const INK_SHIFT = -11;
const TITLE_LINE = 1.25;
const MONO_LINE = 1.25;
/**
 * Empty pixels between a line box's edge and its ink (measured on the rendered card): the leading under the
 * title's descender plus above the sub line, under the sub line, and above the address.
 */
const TITLE_SUB_LEAD = 6;
const SUB_TRAIL = 2;
const ADDRESS_LEAD = 4;

export interface OgCardParts {
	tile: BigTile;
	title: string;
	/** The '// ...' line under the title, always mono. */
	sub: string;
	/** Lets the sub line take two lines instead of one; only the app cards need it. */
	wrapSub?: boolean;
	/** A row of small tiles between the sub line and the address. */
	row?: OgNode;
	address: string;
	/** The page's noise tile as a PNG data URI; the card is drawn without grain when it is absent. */
	grain?: string;
}

const mono = (color: string, size: number, marginTop: number) => ({
	fontFamily: 'JetBrains Mono',
	fontSize: size,
	lineHeight: MONO_LINE,
	color,
	marginTop,
});

/**
 * Whether the sub line may wrap. A word wider than the column (or one that cannot sit after the '// ' on the first
 * line) would leave the '//' alone on line 1, so that line stays a single one and the ellipsis cuts it.
 */
function canWrap(sub: string): boolean {
	const chars = Math.floor(L.column / (L.monoSize * L.monoAdvance));
	const words = sub.split(' ');
	return words.every((word, i) => word.length + (i === 1 ? words[0]!.length + 1 : 0) <= chars);
}

function stack({ title, sub, wrapSub, row, address }: OgCardParts): OgNode {
	const subStyle = mono(APP_OG.mono, L.monoSize, L.gapTitleSub - TITLE_SUB_LEAD);
	return el(
		'div',
		{ display: 'flex', flexDirection: 'column', width: L.column, position: 'relative', top: INK_SHIFT },
		[
			textLine(
				{
					fontFamily: 'Playfair Display',
					fontWeight: 700,
					fontSize: L.titleSize,
					lineHeight: TITLE_LINE,
					color: APP_OG.title,
				},
				title,
				L.column,
			),
			wrapSub && canWrap(sub) ? textClamp(subStyle, sub, L.column, L.subLines) : textLine(subStyle, sub, L.column),
			...(row ? [el('div', { display: 'flex', marginTop: L.gapSubNext - SUB_TRAIL }, [row])] : []),
			textLine(
				mono(
					APP_OG.link,
					L.addressSize,
					row ? L.gapRowAddress - ADDRESS_LEAD : L.gapSubAddress - SUB_TRAIL - ADDRESS_LEAD,
				),
				address,
				L.column,
			),
		],
	);
}

/** The one layout all three share cards use: dots and a big tile on the left, then the text stack, with the page's grain over all of it. */
export function ogCard(parts: OgCardParts): OgNode {
	const top = (APP_OG.height - L.tile) / 2;
	return el(
		'div',
		{
			display: 'flex',
			alignItems: 'center',
			gap: L.gap,
			position: 'relative',
			width: APP_OG.width,
			height: APP_OG.height,
			padding: `0 ${L.padding}px`,
			background: APP_OG.background,
		},
		[
			el('img', { position: 'absolute', left: 0, top: 0, width: APP_OG.width, height: APP_OG.height }, undefined, {
				src: ogBackdrop({ left: L.padding, top }),
				width: APP_OG.width,
				height: APP_OG.height,
			}),
			bigTileNode(parts.tile),
			stack(parts),
			...(parts.grain
				? [
						el('img', { position: 'absolute', left: 0, top: 0, width: APP_OG.width, height: APP_OG.height }, undefined, {
							src: ogGrain(parts.grain),
							width: APP_OG.width,
							height: APP_OG.height,
						}),
					]
				: []),
		],
	);
}
