import { APP_OG, OG_LAYOUT } from '../../config/og';
import { el } from './og-node';
import type { OgChild, OgNode } from './types';

const { gap: GAP } = OG_LAYOUT.smallTile;
const SMALL_RADIUS = 14;

/** One small square of a tile row: the apps list and the home card draw theirs the same. */
export function smallTile(children: OgChild[], size: number = OG_LAYOUT.smallTile.apps): OgNode {
	return el(
		'div',
		{
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			gap: 5,
			width: size,
			height: size,
			flexShrink: 0,
			borderRadius: SMALL_RADIUS,
			background: APP_OG.tile,
			border: `2px solid ${APP_OG.border}`,
		},
		children,
	);
}

export const tileRow = (tiles: OgNode[]): OgNode => el('div', { display: 'flex', gap: GAP }, tiles);

/** The width of a row of `count` tiles, so the card can size the group around it. */
export const tileRowWidth = (count: number, size: number = OG_LAYOUT.smallTile.apps): number =>
	count > 0 ? count * size + (count - 1) * GAP : 0;

export interface BigTile {
	background: string;
	borderColor: string;
	borderWidth: number;
	radius: number;
	content?: OgNode;
}

/** The avatar tile: the same size, radius, border and shadow as the big app tile, with a light ring around the pink fill and the picture inside. */
export function avatarTile(src?: string): BigTile {
	const { border, radius } = OG_LAYOUT.appTile;
	const inner = OG_LAYOUT.tile - border * 2;
	const image = el('img', { width: inner, height: inner, borderRadius: radius - border }, undefined, {
		src,
		width: inner,
		height: inner,
	});
	return {
		background: OG_LAYOUT.ring.fill,
		borderColor: OG_LAYOUT.ring.color,
		borderWidth: border,
		radius,
		content: src ? image : undefined,
	};
}

/** The rounded square of an app page, in the app's colour. */
export const appTile = (background: string, content?: OgNode): BigTile => ({
	background,
	borderColor: APP_OG.border,
	borderWidth: OG_LAYOUT.appTile.border,
	radius: OG_LAYOUT.appTile.radius,
	content,
});

export const bigTileNode = (tile: BigTile): OgNode =>
	el(
		'div',
		{
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			position: 'relative',
			// Satori sizes the content box, so the border is taken off to keep the outer box at the tile size.
			width: OG_LAYOUT.tile - tile.borderWidth * 2,
			height: OG_LAYOUT.tile - tile.borderWidth * 2,
			flexShrink: 0,
			borderRadius: tile.radius,
			background: tile.background,
			border: `${tile.borderWidth}px solid ${tile.borderColor}`,
			boxShadow: OG_LAYOUT.shadow,
		},
		tile.content ? [tile.content] : [],
	);
