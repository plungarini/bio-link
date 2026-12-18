import { describe, expect, it } from 'vitest';
import { filesUnder } from './source-files';

const source = filesUnder('src');
const files = [...source, ...filesUnder('tests'), ...filesUnder('scripts'), ...filesUnder('server/src')];

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PASCAL = /^[A-Z][A-Za-z0-9]*\.astro$/;

/** Folders and files are kebab-case; dots separate kinds; `[param]` names a route. */
const isKebab = (part: string) =>
	part === '.well-known' || part.split('.').every((piece) => KEBAB.test(piece) || /^\[\w+\]$/.test(piece));

function wellNamed(file: string): boolean {
	const parts = file.split('/').slice(1);
	const name = parts.pop()!;
	const isComponent = name.endsWith('.astro') && !file.startsWith('src/pages/');
	return parts.every(isKebab) && (isComponent ? PASCAL.test(name) : isKebab(name));
}

describe('naming', () => {
	it('scans the source and the tests', () => {
		expect(files.length).toBeGreaterThan(60);
	});

	it('has no grab-bag files', () => {
		expect(files.filter((file) => /(^|\/)(utils|helpers|common|misc)(\.|\/)/.test(file))).toEqual([]);
	});

	it('uses kebab-case, and PascalCase for components', () => {
		expect(source.filter((file) => !wellNamed(file))).toEqual([]);
	});
});
