import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { OG_ICONS } from '../../src/config/og-icons';
import { buildHomeOgTree } from '../../src/core/og';
import { avatar, renderOgTree } from '../../src/server/og';
import { textNodes, texts, walk } from './og-helpers';

const uri = (id: string) =>
	`data:image/svg+xml;base64,${Buffer.from(OG_ICONS[id]!.replaceAll('currentColor', '#f5eddc')).toString('base64')}`;

const INPUT = {
	name: 'Pietro Lungarini',
	role: '// full stack web developer',
	address: 'bio.pietro.lungarini.it',
	socials: ['x', 'mail', 'instagram', 'github', 'linkedin'].map((id) => ({ id, icon: uri(id) })),
};

describe('home share card', () => {
	const tree = buildHomeOgTree(INPUT);

	it('says the name, the role and the host, and no place', () => {
		expect(texts(tree)).toEqual([INPUT.name, INPUT.role, INPUT.address]);
	});

	it('shows icons only, with no label', () => {
		const all = texts(tree);
		for (const label of ['X', 'Email', 'Instagram', 'GitHub', 'LinkedIn']) expect(all).not.toContain(label);
		const social = walk(tree).filter(
			(node) => node.type === 'img' && INPUT.socials.some((s) => s.icon === node.props.src),
		);
		expect(social).toHaveLength(5);
	});

	it('keeps every text line on one line', () => {
		const lines = textNodes(tree);
		expect(lines).toHaveLength(3);
		for (const node of lines) {
			expect(node.props.style).toMatchObject({ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });
		}
	});

	it('draws the avatar like the big app tile (radius 52, border 5.5), with a pink ring', () => {
		const tile = walk(tree).find((node) => node.props.style?.background === '#E46898');
		expect(tile!.props.style).toMatchObject({ background: '#E46898', border: '5.5px solid #EE9AB5', borderRadius: 52 });
		const picture = walk(buildHomeOgTree({ ...INPUT, avatar: 'data:image/png;base64,AA' })).find(
			(node) => node.type === 'img' && node.props.src === 'data:image/png;base64,AA',
		);
		expect(picture!.props.style).toMatchObject({ width: 229, height: 229, borderRadius: 46.5 });
	});

	it('adds the grain only when it is given, over everything else', () => {
		const grained = buildHomeOgTree({ ...INPUT, grain: 'data:image/png;base64,AA' });
		const last = walk(grained).filter((node) => node.type === 'img').at(-1)!;
		expect(decodeURIComponent(String(last.props.src))).toContain('<pattern');
		expect(walk(tree).some((node) => String(node.props.src).includes('pattern'))).toBe(false);
	});

	it('renders a 1200x630 jpeg', async () => {
		const png = await renderOgTree(buildHomeOgTree({ ...INPUT, avatar: await avatar() }));
		const meta = await sharp(png).metadata();
		expect([meta.width, meta.height, meta.format]).toEqual([1200, 630, 'jpeg']);
	});
});
