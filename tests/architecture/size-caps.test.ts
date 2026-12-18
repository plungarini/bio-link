import { describe, expect, it } from 'vitest';
import { codeOf, filesUnder, read } from './source-files';

/** Data files hold no logic. */
const DATA = /\.json$|\.d\.m?ts$|^src\/config\/defaults\/|og-icons\.ts$/;
const files = [
	...filesUnder('src', /\.(ts|mjs|astro|css)$/),
	...filesUnder('tests', /\.ts$/),
	...filesUnder('scripts', /\.mjs$/),
	...filesUnder('server/src', /\.ts$/),
	'server.mjs',
].filter((file) => !DATA.test(file));

const lines = (text: string) => text.replace(/\r?\n$/, '').split('\n').length;

/** [target, hard cap] of a whole file, by kind. */
function fileLimits(file: string): [number, number] {
	if (file.startsWith('tests/')) return [200, 300];
	if (file.endsWith('.astro') && !file.startsWith('src/pages/')) return [100, 150];
	return [150, 250];
}

const DECLARATION =
	/^(export\s+)?(default\s+)?(async\s+)?function\b|^(export\s+)?const\s+\w+[^=]*=\s*(async\s+)?(function\b|(\([^)]*\)|\w+)\s*(:[^=]+)?=>\s*\{)/;
const STRINGS = /'(\\.|[^'\\\n])*'|"(\\.|[^"\\\n])*"|`(\\.|[^`\\])*`/g;

/** Length of each top-level function, counting braces outside strings. */
function functionLengths(code: string): { line: number; length: number }[] {
	const rows = code.replace(STRINGS, (text) => text.replace(/[^\n]/g, '')).split('\n');
	return rows.flatMap((row, start) => {
		if (!DECLARATION.test(row)) return [];
		let depth = 0;
		let opened = false;
		for (let end = start; end < rows.length; end++) {
			for (const char of rows[end]!) {
				if (char === '{') [depth, opened] = [depth + 1, true];
				if (char === '}') depth--;
			}
			if (opened && depth <= 0) return [{ line: start + 1, length: end - start + 1 }];
		}
		return [];
	});
}

describe('size caps', () => {
	it('scans the source, the tests and the scripts', () => {
		expect(files.length).toBeGreaterThan(60);
	});

	it('keeps files under the hard cap', () => {
		const sizes = files.map((file) => ({ file, length: lines(read(file)), limits: fileLimits(file) }));
		const over = sizes.filter(({ length, limits }) => length > limits[1]);
		expect(over.map(({ file, length, limits }) => `${file}: ${length} > ${limits[1]} lines`)).toEqual([]);
	});

	it('keeps functions under 60 lines', () => {
		const over = files
			.filter((file) => /^(src|scripts|server\/src)\/.*\.(ts|mjs|astro)$|^server\.mjs$/.test(file))
			.flatMap((file) =>
				functionLengths(codeOf(file))
					.filter(({ length }) => length > 60)
					.map(({ line, length }) => `${file}:${line}: ${length} lines`),
			);
		expect(over).toEqual([]);
	});
});
