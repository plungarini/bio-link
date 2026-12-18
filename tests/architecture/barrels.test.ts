import { describe, expect, it } from 'vitest';
import { codeOf, filesUnder, importsOf } from './source-files';

const files = filesUnder('src', /\.(ts|mjs|astro)$/);
const barrels = files.filter((file) => /^src\/(core|data|server)\/(.*\/)?index\.ts$/.test(file));

const RE_EXPORT = /export\s+(type\s+)?(\*(\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"][^'"]+['"];?/g;

/** The logic module a path belongs to: `src/core/x`, `src/data/x` or `src/server`. */
const moduleOf = (path: string) => /^src\/(?:(?:core|data)\/[^/.]+(?=\/|$)|server(?=\/|$))/.exec(path)?.[0];

describe('barrels', () => {
	it('scans the barrels', () => {
		expect(barrels.length).toBeGreaterThan(5);
	});

	it('gives every logic module one', () => {
		const modules = new Set(files.filter((file) => file.endsWith('.ts')).flatMap((file) => moduleOf(file) ?? []));
		expect([...modules].filter((name) => !barrels.includes(`${name}/index.ts`))).toEqual([]);
	});

	it('only re-exports', () => {
		expect(barrels.filter((file) => codeOf(file).replace(RE_EXPORT, '').trim() !== '')).toEqual([]);
	});

	it('is the only way into a module from outside', () => {
		const deep = files.flatMap((file) =>
			importsOf(file)
				.filter(({ target }) => {
					const name = target && moduleOf(target);
					if (!name || moduleOf(file) === name) return false;
					return target !== name && target !== `${name}/index` && target !== `${name}/index.ts`;
				})
				.map(({ specifier }) => `${file} reaches past a barrel: ${specifier}`),
		);
		expect(deep).toEqual([]);
	});
});
