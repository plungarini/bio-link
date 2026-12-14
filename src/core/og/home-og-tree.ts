import { OG_LAYOUT } from '../../config/og';
import { el } from './og-node';
import { ogCard } from './og-card';
import { avatarTile, smallTile, tileRow, tileRowWidth } from './og-tiles';
import type { HomeOgInput, OgNode } from './types';

const SIZE = OG_LAYOUT.smallTile.social;
const ICON = 34;

const social = ({ icon }: HomeOgInput['socials'][number]): OgNode =>
	smallTile([el('img', { width: ICON, height: ICON }, undefined, { src: icon, width: ICON, height: ICON })], SIZE);

/** The card of the home page: the avatar, then the name, the role and the social icons. */
export const buildHomeOgTree = ({ name, role, avatar, address, linkIcon, socials, grain }: HomeOgInput): OgNode =>
	ogCard({
		tile: avatarTile(avatar),
		title: name,
		sub: role,
		row: tileRow(socials.map(social)),
		rowWidth: tileRowWidth(socials.length, SIZE),
		address,
		linkIcon,
		grain,
	});
