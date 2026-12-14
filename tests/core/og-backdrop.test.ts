import { describe, expect, it } from 'vitest';
import { ogBackdrop } from '../../src/core/og/og-backdrop';

const circles = (uri: string) =>
	[...decodeURIComponent(uri).matchAll(/cx="(\d+)" cy="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('share card backdrop', () => {
	const dots = circles(ogBackdrop({ left: 60, top: 195 }));

	it('draws two clusters of 36 dots', () => {
		expect(dots).toHaveLength(72);
	});

	it('puts the first dot of the top left cluster up and left of the tile, on a 25 pixel pitch', () => {
		expect(dots[0]).toEqual([17, 133]);
		expect(dots[1]).toEqual([42, 133]);
		expect(dots[6]).toEqual([17, 158]);
	});

	it('paints the dots in the solid grey of the original card', () => {
		expect(decodeURIComponent(ogBackdrop({ left: 60, top: 195 }))).toContain('fill="#4a4d53"');
	});

	it('ends the bottom right cluster at the tile right edge, below the tile', () => {
		expect(dots[36]).toEqual([175, 402]);
		expect(dots[71]).toEqual([300, 527]);
	});
});

describe('share card shade', () => {
	it('darkens the card from the top to the bottom and a little towards the right', () => {
		const svg = decodeURIComponent(ogBackdrop({ left: 60, top: 195 }));
		expect(svg).toContain('stop-opacity="0.22"');
		expect(svg).toContain('stop-opacity="0.045"');
		expect(svg.indexOf('<rect')).toBeLessThan(svg.indexOf('<circle'));
	});
});
