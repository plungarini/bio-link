import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function cssFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return cssFiles(path);
		return path.endsWith('.css') ? [path] : [];
	});
}

const css = cssFiles('src').map((path) => readFileSync(path, 'utf8')).join('\n');

describe('stylesheets', () => {
	it.each(['.display-xl', '.eyebrow', '.glass', '.sunken', '.repo-skeleton', '.theme-light', '.theme-dark'])(
		'no longer define %s',
		(selector) => {
			expect(css).not.toContain(`${selector} `);
			expect(css).not.toContain(`${selector},`);
		},
	);

	it('keeps raw radii out of the repo card', () => {
		const repo = readFileSync('src/components/github/repo-card.css', 'utf8');
		expect(repo).not.toMatch(/border-radius:\s*(50%|\d+px)/);
	});
});
