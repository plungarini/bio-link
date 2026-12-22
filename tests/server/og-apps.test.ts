import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { buildAppsOgTree } from '../../src/core/og';
import { avatar, renderOgTree } from '../../src/server/og';

const ICON = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#f5eddc"/></svg>').toString('base64')}`;

describe('apps share card image', () => {
	it('is a 1200 by 630 JPEG', async () => {
		const apps = Array.from({ length: 12 }, (_, i) => ({ name: i % 3 ? `Birdie${i}` : 'Birdie', icon: ICON }));
		const jpeg = await renderOgTree(
			buildAppsOgTree({
				avatar: await avatar(),
				address: 'bio.pietro.lungarini.it',
				apps,
			}),
		);
		const { format, width, height } = await sharp(jpeg).metadata();
		expect({ format, width, height }).toEqual({ format: 'jpeg', width: 1200, height: 630 });
	});
});
