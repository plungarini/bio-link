import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { buildHomeOgTree } from '../../src/core/og';
import { renderAppOg, renderOgTree } from '../../src/server/og';

const INPUT = {
	name: 'Birdie',
	tagline: 'Hear a bird? Know it instantly.',
	color: '#a5c8ab',
	address: 'bio.pietro.lungarini.it',
};

describe('app share card image', () => {
	it('is a 1200 by 630 JPEG', async () => {
		const jpeg = await renderAppOg(INPUT);
		const { format, width, height } = await sharp(jpeg).metadata();
		expect({ format, width, height }).toEqual({ format: 'jpeg', width: 1200, height: 630 });
	});

	it('paints the avatar tile in the original pink and the dots in grey', async () => {
		const { avatar } = await import('../../src/server/og');
		const tree = buildHomeOgTree({ name: 'P', role: 'r', avatar: await avatar(), address: 'a', socials: [] });
		const { data, info } = await sharp(await renderOgTree(tree)).raw().toBuffer({ resolveWithObject: true });
		const at = (x: number, y: number) => [...data.subarray((y * info.width + x) * info.channels).subarray(0, 3)];
		const near = (got: number[], want: number[], tolerance = 3) =>
			got.forEach((c, i) => expect(Math.abs(c - want[i]!)).toBeLessThanOrEqual(tolerance));
		// The group is centred, so a one letter name puts the tile at about x 430: pink inside it, plain card outside.
		near(at(460, 315), [0xe4, 0x68, 0x98], 6);
		near(at(240, 140), [0x1f, 0x21, 0x25], 6);
		const greys = [];
		for (let x = 12; x < 22; x++) for (let y = 128; y < 138; y++) greys.push(at(x, y));
		// The dots stay where they always were, and the shade over the card dims them a little.
		expect(greys.some((c) => c.every((v, i) => Math.abs(v - [0x4a, 0x4d, 0x53][i]!) <= 8))).toBe(true);
	});

	it('draws a very long name and tagline without failing', async () => {
		const jpeg = await renderAppOg({
			...INPUT,
			name: 'An app with a name that goes on and on and on',
			tagline: 'A tagline that is far longer than a card has room for, so the second line has to be cut. '.repeat(3),
		});
		expect((await sharp(jpeg).metadata()).height).toBe(630);
	});

	it('reuses a card it already drew', async () => {
		expect(await renderAppOg(INPUT)).toBe(await renderAppOg(INPUT));
	});
});

describe('share card cache', () => {
	it('draws one card once for concurrent and repeated requests', async () => {
		const input = { ...INPUT, name: 'Concurrent card' };
		const [a, b] = await Promise.all([renderAppOg(input), renderAppOg(input)]);
		expect(a).toBe(b);
		expect(await renderAppOg(input)).toBe(a);
	});
});
