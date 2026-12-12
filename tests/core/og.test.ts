import { describe, expect, it } from 'vitest';
import * as og from '../../src/core/og';
import * as appTree from '../../src/core/og/app-og-tree';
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

	it('never sizes text by length', () => {
		expect(Object.keys(og)).not.toContain('titleSize');
		expect(Object.keys(appTree)).not.toContain('taglineSize');
		const sizes = (name: string, tagline: string) =>
			textNodes(buildAppOgTree({ ...INPUT, name, tagline })).map((node) => node.props.style?.fontSize);
		expect(sizes('Birdie', 'Short')).toEqual(sizes('A name that is far too long to fit', 'x'.repeat(120)));
	});

	it('sets the title at one size and the mono lines at theirs', () => {
		const [title, sub, address] = textNodes(buildAppOgTree(INPUT)).slice(-3);
		expect(title!.props.style).toMatchObject({ fontFamily: 'Playfair Display', fontSize: 88 });
		expect(sub!.props.style).toMatchObject({ fontFamily: 'JetBrains Mono', fontSize: 28 });
		expect(address!.props.style).toMatchObject({ fontFamily: 'JetBrains Mono', fontSize: 24 });
	});

	it('lets only the tagline wrap, onto at most two lines', () => {
		const [title, sub, address] = textNodes(buildAppOgTree(INPUT)).slice(-3);
		expect(sub!.props.style).toMatchObject({ lineClamp: OG_LAYOUT.subLines, textOverflow: 'ellipsis' });
		expect(sub!.props.style).not.toHaveProperty('whiteSpace');
		for (const node of [title!, address!]) expect(node.props.style).toMatchObject({ whiteSpace: 'nowrap' });
	});

	it('keeps a tagline with a word wider than the column on one line, so the // is never left alone', () => {
		const sub = (tagline: string) => textNodes(buildAppOgTree({ ...INPUT, tagline })).slice(-2)[0]!;
		expect(sub('x'.repeat(90)).props.style).toMatchObject({ whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
		expect(sub('x'.repeat(46)).props.style).toMatchObject({ whiteSpace: 'nowrap' });
		expect(sub('Hear a bird? Know it instantly. '.repeat(3)).props.style).toMatchObject({ lineClamp: 2 });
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
