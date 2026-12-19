import { describe, expect, it } from 'vitest';
import { filesUnder, matchesIn, read, withoutComments } from './source-files';

/** The token files, and the script that sets the theme-color meta, which takes no `var()`. */
const COLOUR_SOURCES = /^src\/(styles\/tokens[\w-]*\.css|components\/head\/ThemeScript\.astro|config\/theme-script\.mjs)$/;
const files = filesUnder('src', /\.(css|astro)$/).filter((file) => !COLOUR_SOURCES.test(file));

const RAW_COLOUR = /(?<![&\w])#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;

describe('css tokens', () => {
	it('scans the styles and components', () => {
		expect(files.length).toBeGreaterThan(30);
	});

	it('takes every colour from the token files', () => {
		expect(files.flatMap((file) => matchesIn(file, withoutComments(read(file)), RAW_COLOUR))).toEqual([]);
	});

	it('has no style attribute, which the CSP would block', () => {
		const markup = files.filter((file) => file.endsWith('.astro'));
		expect(markup.flatMap((file) => matchesIn(file, withoutComments(read(file)), /(^|\s)style=/))).toEqual([]);
	});

	it('never defines a custom property in terms of itself', () => {
		const selfReference = /(--[\w-]+)\s*:[^;{}]*var\(\s*\1\s*[,)]/;
		expect(files.flatMap((file) => matchesIn(file, withoutComments(read(file)), selfReference))).toEqual([]);
	});
});
