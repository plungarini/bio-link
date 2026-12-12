import type { OgChild, OgNode } from '../../src/core/og';

export const kids = (node: OgNode): OgChild[] =>
	Array.isArray(node.props.children)
		? node.props.children
		: node.props.children === undefined
			? []
			: [node.props.children];

export function walk(node: OgChild): OgNode[] {
	return typeof node === 'string' ? [] : [node, ...kids(node).flatMap(walk)];
}

export function texts(node: OgChild): string[] {
	return typeof node === 'string' ? [node] : kids(node).flatMap(texts);
}

/** Every div that holds a string and nothing else. */
export const textNodes = (tree: OgNode) => walk(tree).filter((node) => typeof node.props.children === 'string');
