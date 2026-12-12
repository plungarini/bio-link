import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

interface FontFile {
	name: string;
	file: string;
	weight: 400 | 500 | 700;
}

/** Static WOFF files: Satori cannot read the variable WOFF2 ones the pages use. */
const FILES: FontFile[] = [
	{ name: 'Playfair Display', file: '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff', weight: 700 },
	{ name: 'Instrument Sans', file: '@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff', weight: 400 },
	{ name: 'JetBrains Mono', file: '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff', weight: 400 },
];

export interface OgFont {
	name: string;
	data: Buffer;
	weight: 400 | 500 | 700;
	style: 'normal';
}

let loaded: Promise<OgFont[]> | undefined;

/** Read once, on the first card. */
export function loadOgFonts(): Promise<OgFont[]> {
	loaded ??= Promise.all(
		FILES.map(async ({ name, file, weight }) => ({
			name,
			weight,
			style: 'normal' as const,
			data: await readFile(require.resolve(file)),
		})),
	).catch((error) => {
		loaded = undefined;
		throw error;
	});
	return loaded;
}
