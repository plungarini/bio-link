import { describe, expect, it } from 'vitest';
import { codeOf, filesUnder, matchesIn } from './source-files';

const files = filesUnder('src/core', /\.ts$/);

const IMPURE =
	/\bfetch\(|process\.env|import\.meta\.env|Date\.now\(|new Date\(\s*\)|Math\.random\(|\bsetTimeout\b|\bsetInterval\b|\bconsole\.|from\s+['"](node:|fs['"/])/;

describe('core purity', () => {
	it('scans the core', () => {
		expect(files.length).toBeGreaterThan(10);
	});

	it('takes time, randomness, network and environment as arguments', () => {
		expect(files.flatMap((file) => matchesIn(file, codeOf(file), IMPURE))).toEqual([]);
	});
});
