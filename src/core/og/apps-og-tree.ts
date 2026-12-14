import { APP_OG } from '../../config/og';
import { ogCard } from './og-card';
import { el } from './og-node';
import { avatarTile, smallTile, tileRow, tileRowWidth } from './og-tiles';
import type { AppsOgInput, OgNode } from './types';

/** How many tiles the row holds; with more apps the last one stands for "and more". */
export const MAX_APP_TILES = 6;

type AppItem = AppsOgInput['apps'][number];
export type TileSlot = { kind: 'app'; app: AppItem } | { kind: 'more' };

/** The apps keep their order; past the max, the last slot becomes the "and more" tile. */
export function tileSlots(apps: AppItem[], max: number = MAX_APP_TILES): TileSlot[] {
	if (apps.length <= max) return apps.map((app) => ({ kind: 'app', app }));
	return [...apps.slice(0, max - 1).map((app): TileSlot => ({ kind: 'app', app })), { kind: 'more' }];
}

function tile(slot: TileSlot): OgNode {
	if (slot.kind === 'more') {
		const dot = () => el('div', { width: 8, height: 8, borderRadius: 4, background: APP_OG.title });
		return smallTile([dot(), dot(), dot()]);
	}
	const { icon, name } = slot.app;
	if (icon) return smallTile([el('img', { width: 44, height: 44 }, undefined, { src: icon, width: 44, height: 44 })]);
	const letter = (name.trim()[0] ?? '?').toUpperCase();
	return smallTile([
		el(
			'div',
			{
				display: 'flex',
				fontFamily: 'Playfair Display',
				fontWeight: 700,
				fontSize: 40,
				color: APP_OG.title,
				whiteSpace: 'nowrap',
				overflow: 'hidden',
				textOverflow: 'ellipsis',
			},
			letter,
		),
	]);
}

/** The card of the apps list: the avatar, then the title, the sub line and a row of app tiles. */
export const buildAppsOgTree = ({ avatar, address, linkIcon, apps, grain }: AppsOgInput): OgNode =>
	ogCard({
		tile: avatarTile(avatar),
		title: 'Even Hub Apps',
		sub: '// built for smart glasses',
		row: tileRow(tileSlots(apps).map(tile)),
		rowWidth: tileRowWidth(tileSlots(apps).length),
		address,
		linkIcon,
		grain,
	});
