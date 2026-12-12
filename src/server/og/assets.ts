import sharp from 'sharp';
import { OG_GRAIN, OG_LAYOUT } from '../../config/og';
import noiseUri from '../../assets/noise.webp?inline';
import avatarUri from '../../../public/assets/avatar.jpeg?inline';

const AVATAR_SIZE = (OG_LAYOUT.tile - OG_LAYOUT.appTile.border * 2) * 2;

/**
 * The avatar is tagged Display P3 and stores the pink as (213, 111, 151), which a colour-managed viewer shows as
 * sRGB #E46898. The SVG renderer ignores the tag and would paint those numbers as they are, a darker pink, so the
 * picture is converted to sRGB once here (sharp applies the profile and drops it) at twice the size it is drawn.
 */
async function toSrgb(uri: string): Promise<string> {
	const source = Buffer.from(uri.split(',')[1]!, 'base64');
	const png = await sharp(source).resize(AVATAR_SIZE, AVATAR_SIZE).png().toBuffer();
	return `data:image/png;base64,${png.toString('base64')}`;
}

export const avatar: string = await toSrgb(avatarUri);

/**
 * The page's grain filter (brightness 120%, then sepia 40%) baked into the noise tile once, so the card only has
 * to repeat a plain PNG: Satori and the SVG renderer know neither CSS filters nor webp.
 */
async function toGrain(uri: string): Promise<string> {
	const source = Buffer.from(uri.split(',')[1]!, 'base64');
	const { data, info } = await sharp(source)
		.resize(OG_GRAIN.tile, OG_GRAIN.tile)
		.removeAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const out = Buffer.alloc(data.length);
	for (let i = 0; i < data.length; i += 3) {
		const r = Math.min(255, data[i]! * 1.2);
		const g = Math.min(255, data[i + 1]! * 1.2);
		const b = Math.min(255, data[i + 2]! * 1.2);
		out[i] = Math.min(255, 0.6 * r + 0.4 * (0.393 * r + 0.769 * g + 0.189 * b));
		out[i + 1] = Math.min(255, 0.6 * g + 0.4 * (0.349 * r + 0.686 * g + 0.168 * b));
		out[i + 2] = Math.min(255, 0.6 * b + 0.4 * (0.272 * r + 0.534 * g + 0.131 * b));
	}
	const png = await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer();
	return `data:image/png;base64,${png.toString('base64')}`;
}

export const grain: string = await toGrain(noiseUri);
