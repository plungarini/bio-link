import { APP_OG, OG_LAYOUT } from '../../config/og';
import { el } from './og-node';
import { ogCard } from './og-card';
import { appTile } from './og-tiles';
import type { AppOgInput, OgNode } from './types';

/** The icon, or the first letter of the name when the app has none. */
function tileContent({ icon, name }: Pick<AppOgInput, 'icon' | 'name'>): OgNode {
	const size = OG_LAYOUT.appTile.icon;
	if (icon) return el('img', { width: size, height: size }, undefined, { src: icon, width: size, height: size });
	const letter = (name.trim()[0] ?? '?').toUpperCase();
	return el(
		'div',
		{
			display: 'flex',
			fontFamily: 'Playfair Display',
			fontSize: size,
			fontWeight: 700,
			color: APP_OG.ink,
			whiteSpace: 'nowrap',
			overflow: 'hidden',
			textOverflow: 'ellipsis',
		},
		letter,
	);
}

/** The card of one app page: its tile, the name, the tagline and the address. */
export const buildAppOgTree = (input: AppOgInput): OgNode =>
	ogCard({
		tile: appTile(input.color, tileContent(input)),
		title: input.name,
		sub: `// ${input.tagline}`,
		address: input.address,
		linkIcon: input.linkIcon,
		grain: input.grain,
	});
