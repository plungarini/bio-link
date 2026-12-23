import { describe, expect, it } from 'vitest';
import { codeOf, filesUnder, matchesIn } from './source-files';

const files = filesUnder('src', /\.(ts|mjs|astro)$/);

/** `import ... from`, `export ... from` and bare `import` of a heavy library; `import type` is erased. */
const STATIC_IMPORT =
	/^[ \t]*(?:(?:import|export)(?!\s+type\b)\s[^'";()]*?from\s*|import\s*)['"](?:sharp|satori)(?:\/[^'"]*)?['"]/m;

/** An `await` that runs on import: an unindented statement or declaration, not inside a function. */
const TOP_LEVEL_AWAIT = /^(?:for\s+)?await\b|^(?:export\s+)?(?:default\s+|(?:const|let|var)\s(?:(?!=>|\bfunction\b).)*?)await\b/;

describe('lazy share cards', () => {
	it('loads sharp and satori only on demand', () => {
		expect(files.filter((file) => STATIC_IMPORT.test(codeOf(file)))).toEqual([]);
	});

	it('does no work on import under src/server/og', () => {
		const og = files.filter((file) => file.startsWith('src/server/og/'));
		expect(og.length).toBeGreaterThan(3);
		expect(og.flatMap((file) => matchesIn(file, codeOf(file), TOP_LEVEL_AWAIT))).toEqual([]);
	});
});
