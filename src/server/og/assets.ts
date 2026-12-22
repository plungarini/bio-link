import { OG_GRAIN, OG_LAYOUT } from '../../core/og';
import noiseUri from '../../assets/noise.webp?inline';
import avatarUri from '../../../public/assets/avatar.jpeg?inline';
import { loadSharp } from './libraries';
import { once } from './once';

const AVATAR_SIZE = (OG_LAYOUT.tile - OG_LAYOUT.appTile.border * 2) * 2;

/**
 * The avatar is tagged Display P3 and stores the pink as (213, 111, 151), which a colour-managed viewer shows as
 * sRGB #E46898. The SVG renderer ignores the tag and would paint those numbers as they are, a darker pink, so the
 * picture is converted to sRGB once here (sharp applies the profile and drops it) at twice the size it is drawn.
 */
async function toSrgb(uri: string): Promise<string> {
	const sharp = await loadSharp();
	const source = Buffer.from(uri.split(',')[1]!, 'base64');
	const png = await sharp(source).resize(AVATAR_SIZE, AVATAR_SIZE).png().toBuffer();
	return `data:image/png;base64,${png.toString('base64')}`;
}

export const avatar = once(() => toSrgb(avatarUri));

/**
 * The noise tile as a plain PNG: the tile's grey noise swung by `gain` around the card's own mean colour, so the grain
 * keeps the original card's cool cast. Satori and the SVG renderer know no CSS filters and no webp.
 */
async function toGrain(uri: string): Promise<string> {
	const sharp = await loadSharp();
	const source = Buffer.from(uri.split(',')[1]!, 'base64');
	const { data, info } = await sharp(source)
		.resize(OG_GRAIN.tile, OG_GRAIN.tile)
		.greyscale()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const out = Buffer.alloc(data.length * 3);
	for (let i = 0; i < data.length; i++) {
		for (let c = 0; c < 3; c++) {
			out[i * 3 + c] = Math.max(0, Math.min(255, OG_GRAIN.mean[c]! + (data[i]! - 127) * OG_GRAIN.gain));
		}
	}
	const png = await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer();
	return `data:image/png;base64,${png.toString('base64')}`;
}

export const grain = once(() => toGrain(noiseUri));
