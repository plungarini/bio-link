import { describe, expect, it } from 'vitest';
import { MAX_APP_TILES, buildAppsOgTree, tileSlots } from '../../src/core/og/apps-og-tree';
import { textNodes, texts, walk } from './og-helpers';

const make = (n: number) =>
	Array.from({ length: n }, (_, i) => ({ name: `App ${i + 1}`, icon: `data:image/svg+xml;base64,${i}` }));
const input = (apps: { name: string; icon?: string }[]) => ({
	address: 'bio.pietro.lungarini.it',
	apps,
});

const tiles = (apps: { name: string; icon?: string }[]) =>
	walk(buildAppsOgTree(input(apps))).filter((n) => n.props.style?.width === 72);
const dots = (apps: { name: string; icon?: string }[]) =>
	walk(buildAppsOgTree(input(apps))).filter((n) => n.props.style?.width === 8);

describe('apps share card', () => {
	it('says the title, the sub line and the host, with no byline', () => {
		expect(texts(buildAppsOgTree(input([])))).toEqual([
			'Even Hub Apps',
			'// built for smart glasses',
			'bio.pietro.lungarini.it',
		]);
	});

	it('keeps the title, sub line and address on one line', () => {
		for (const node of textNodes(buildAppsOgTree(input(make(3))))) {
			expect(node.props.style).toMatchObject({ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' });
		}
	});

	it('shows every app up to the max, without dots', () => {
		expect(tiles(make(5))).toHaveLength(5);
		expect(dots(make(5))).toHaveLength(0);
		expect(tiles(make(6))).toHaveLength(6);
		expect(dots(make(6))).toHaveLength(0);
	});

	it('replaces the last tile with dots past the max, keeping the first apps in order', () => {
		const apps = make(12);
		expect(tiles(apps)).toHaveLength(MAX_APP_TILES);
		expect(dots(apps)).toHaveLength(3);
		const slots = tileSlots(apps);
		expect(slots.slice(0, 5).map((s) => (s.kind === 'app' ? s.app.name : ''))).toEqual(
			apps.slice(0, 5).map((a) => a.name),
		);
		expect(slots[5]).toEqual({ kind: 'more' });
	});

	it('shows the first letter for an app without an icon', () => {
		const letters = walk(buildAppsOgTree(input([{ name: 'birdie' }]))).filter((n) => n.props.children === 'B');
		expect(letters).toHaveLength(1);
	});
});
