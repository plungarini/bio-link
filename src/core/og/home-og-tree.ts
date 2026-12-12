import { el } from './og-node';
import { ogCard } from './og-card';
import { avatarTile, smallTile, tileRow } from './og-tiles';
import type { HomeOgInput, OgNode } from './types';

const social = ({ icon }: HomeOgInput['socials'][number]): OgNode =>
	smallTile([el('img', { width: 40, height: 40 }, undefined, { src: icon, width: 40, height: 40 })]);

/** The card of the home page: the avatar, then the name, the role and the social icons. */
export const buildHomeOgTree = ({ name, role, avatar, address, socials, grain }: HomeOgInput): OgNode =>
	ogCard({
		tile: avatarTile(avatar),
		title: name,
		sub: role,
		row: tileRow(socials.map(social)),
		address,
		grain,
	});
