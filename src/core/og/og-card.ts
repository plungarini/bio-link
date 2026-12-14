import { APP_OG, OG_LAYOUT as L } from '../../config/og';
import { ogBackdrop, ogGrain } from './og-backdrop';
import { fitSize, monoWidth, titleWidth } from './og-fit';
import { el, textLine } from './og-node';
import { bigTileNode, type BigTile } from './og-tiles';
import type { OgNode } from './types';

/** The room left for the text beside the tile once both safe margins and the gap are taken off. */
const ROOM = APP_OG.width - L.padding * 2 - L.tile - L.gap;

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
	/** A row of small tiles between the sub line and the address. */
	row?: OgNode;
	/** The row's width in pixels, which the card needs to size the text stack. */
	rowWidth?: number;
	address: string;
	/** The link icon before the address, when there is one. */
	linkIcon?: string;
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

/** The address in the link colour, with the link icon before it when the card has one. */
function addressLine(address: string, size: number, marginTop: number, width: number, icon?: string): OgNode {
	const text = textLine(mono(APP_OG.link, size, 0), address, width - (icon ? L.link.icon + L.link.gap : 0));
	if (!icon) return el('div', { display: 'flex', marginTop }, [text]);
	const mark = el('img', { width: L.link.icon, height: L.link.icon, marginRight: L.link.gap }, undefined, {
		src: icon,
		width: L.link.icon,
		height: L.link.icon,
	});
	return el('div', { display: 'flex', alignItems: 'center', marginTop }, [mark, text]);
}

function stack({ title, sub, row, rowWidth = 0, address, linkIcon }: OgCardParts): OgNode {
	const titleSize = fitSize((size) => titleWidth(title, size), L.titleSize, L.minTitleSize, ROOM);
	const subSize = fitSize((size) => monoWidth(sub, size), L.monoSize, L.minMonoSize, ROOM);
	const iconRoom = linkIcon ? L.link.icon + L.link.gap : 0;
	const addressSize = fitSize((size) => monoWidth(address, size), L.addressSize, L.minMonoSize, ROOM - iconRoom);
	const subStyle = mono(APP_OG.mono, subSize, L.gapTitleSub - TITLE_SUB_LEAD);
	// Satori does not size a column of nowrap text by its widest line, so the stack is given that width.
	const width = Math.min(
		ROOM,
		Math.ceil(
			Math.max(titleWidth(title, titleSize), monoWidth(sub, subSize), monoWidth(address, addressSize) + iconRoom, rowWidth),
		),
	);
	return el(
		'div',
		{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', width, flexShrink: 0, position: 'relative', top: INK_SHIFT },
		[
			textLine(
				{
					fontFamily: 'Playfair Display',
					fontWeight: 700,
					fontSize: titleSize,
					lineHeight: TITLE_LINE,
					color: APP_OG.title,
				},
				title,
				width,
			),
			textLine(subStyle, sub, width),
			...(row ? [el('div', { display: 'flex', marginTop: L.gapSubNext - SUB_TRAIL }, [row])] : []),
			addressLine(address, addressSize, row ? L.gapRowAddress - ADDRESS_LEAD : L.gapSubAddress - SUB_TRAIL - ADDRESS_LEAD, width, linkIcon),
		],
	);
}

/**
 * The one layout all three share cards use: a big tile, then the text stack, as one group centred on the card, over a
 * fixed backdrop (shade and dots) and under the page's grain. Every line takes the size it needs and shrinks to fit the room.
 */
export function ogCard(parts: OgCardParts): OgNode {
	return el(
		'div',
		{
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			gap: L.gap,
			position: 'relative',
			width: APP_OG.width,
			height: APP_OG.height,
			background: APP_OG.background,
		},
		[
			el('img', { position: 'absolute', left: 0, top: 0, width: APP_OG.width, height: APP_OG.height }, undefined, {
				src: ogBackdrop(L.backdropAnchor),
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
