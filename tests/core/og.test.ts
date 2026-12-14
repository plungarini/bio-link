import { describe, expect, it } from 'vitest';
import { buildAppOgTree } from '../../src/core/og';
import { OG_LAYOUT } from '../../src/config/og';
import { textNodes, texts, walk } from './og-helpers';

const INPUT = {
	name: 'Birdie',
	tagline: 'Hear a bird? Know it instantly.',
	color: '#a5c8ab',
	address: 'bio.pietro.lungarini.it',
};

describe('app share card', () => {
	it('says the name, the tagline and the host, and nothing else', () => {
		expect(texts(buildAppOgTree(INPUT))).toEqual([
			'B',
			'Birdie',
			'// Hear a bird? Know it instantly.',
			'bio.pietro.lungarini.it',
		]);
	});

	it('has no byline, avatar or location', () => {
		const tree = buildAppOgTree(INPUT);
		expect(texts(tree).join(' ')).not.toMatch(/by |Cesena/);
		expect(
			walk(tree).filter((node) => node.type === 'img' && !String(node.props.src).includes('svg+xml;utf8')),
		).toHaveLength(0);
	});

	it('paints the tile in the app colour', () => {
		expect(walk(buildAppOgTree(INPUT)).filter((node) => node.props.style?.background === '#a5c8ab')).toHaveLength(1);
	});

	it('shows the icon when there is one, the first letter when there is not', () => {
		const withIcon = buildAppOgTree({ ...INPUT, icon: 'data:image/svg+xml;base64,AAAA' });
		expect(walk(withIcon).filter((node) => node.props.src === 'data:image/svg+xml;base64,AAAA')).toHaveLength(1);
		expect(texts(buildAppOgTree(INPUT))).toContain('B');
	});

	it('sets the title at one size and the mono lines at theirs', () => {
		const [title, sub, address] = textNodes(buildAppOgTree(INPUT)).slice(-3);
		expect(title!.props.style).toMatchObject({ fontFamily: 'Playfair Display', fontSize: 88 });
		expect(sub!.props.style).toMatchObject({ fontFamily: 'JetBrains Mono', fontSize: 28 });
		expect(address!.props.style).toMatchObject({ fontFamily: 'JetBrains Mono', fontSize: 24 });
	});

	it('keeps every line on one line, with an ellipsis as the last resort', () => {
		for (const node of textNodes(buildAppOgTree(INPUT)).slice(-3)) {
			expect(node.props.style).toMatchObject({ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });
			expect(node.props.style).not.toHaveProperty('lineClamp');
		}
	});

	it('shrinks a line that does not fit the room beside the tile, never below its floor', () => {
		const sizes = (name: string, tagline: string) =>
			textNodes(buildAppOgTree({ ...INPUT, name, tagline })).slice(-3).map((node) => node.props.style?.fontSize);
		expect(sizes('Birdie', 'Short')).toEqual([88, 28, 24]);
		const [title, sub] = sizes('A name that is far too long to fit', 'x'.repeat(60));
		expect(title).toBeLessThan(88);
		expect(sub).toBeLessThan(28);
		expect(sizes('W'.repeat(60), 'x'.repeat(200))).toEqual([OG_LAYOUT.minTitleSize, OG_LAYOUT.minMonoSize, 24]);
	});

	it('centres the tile and the text as one group, inside the safe margin', () => {
		const card = buildAppOgTree(INPUT);
		expect(card.props.style).toMatchObject({ justifyContent: 'center' });
		expect(card.props.style).not.toHaveProperty('padding');
		const stack = walk(card).find((node) => node.props.style?.flexDirection === 'column')!;
		expect(Number(stack.props.style!.width)).toBeLessThanOrEqual(1200 - OG_LAYOUT.padding * 2 - OG_LAYOUT.tile - OG_LAYOUT.gap);
	});

	it('draws the dot clusters behind a tile with the shared size and shadow', () => {
		const tree = buildAppOgTree(INPUT);
		const backdrop = walk(tree).find((node) => String(node.props.src).startsWith('data:image/svg+xml;utf8,'));
		expect(decodeURIComponent(String(backdrop!.props.src)).match(/<circle/g)).toHaveLength(72);
		const tile = walk(tree).find((node) => node.props.style?.background === '#a5c8ab');
		expect(tile!.props.style).toMatchObject({ boxShadow: OG_LAYOUT.shadow });
	});

	it('keeps the title and the address on one line', () => {
		const [title, , address] = textNodes(buildAppOgTree(INPUT)).slice(-3);
		for (const node of [title!, address!]) {
			expect(node.props.style).toMatchObject({ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });
		}
	});
});
