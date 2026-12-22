import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

/** Everything that decides what a page shows. Tests, data adapters and the server do not. */
const SOURCES = [
	'src/components',
	'src/layouts',
	'src/pages',
	'src/styles',
	'src/assets',
	'src/config',
	'src/core/apps',
	'src/core/content',
	'src/core/seo',
	'public',
];
/** The file that stores the hash cannot be part of it; the startup data is rewritten by every build and never committed. */
const SKIPPED = new Set(['src/config/content-version.json', 'src/config/generated/startup-data.json']);
/** The IndexNow key file is for search engines, not a page. */
const KEY_FILE = /^public\/[a-f0-9]{32}\.txt$/;
/** The email signature images are served from here, but no page shows them. */
const SIGNATURE_DIR = 'public/sig/';
const TEXT = /\.(astro|ts|mjs|css|json|svg|txt|webmanifest)$/;
const BINARY = /\.(webp|png|jpe?g|ico|woff2)$/;

async function* walk(dir) {
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) yield* walk(path);
		else yield path;
	}
}

/** A stable fingerprint of those files, the same on Windows and Linux (line endings do not count). */
export async function hashRenderedSources() {
	const files = [];
	for (const source of SOURCES) {
		for await (const path of walk(join(root, source))) {
			const name = relative(root, path).split(sep).join(posix.sep);
			if (!SKIPPED.has(name) && !KEY_FILE.test(name) && !name.startsWith(SIGNATURE_DIR) && (TEXT.test(name) || BINARY.test(name))) files.push([name, path]);
		}
	}
	files.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
	const hash = createHash('sha256');
	for (const [name, path] of files) {
		const bytes = await readFile(path);
		const content = TEXT.test(name) ? Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n')) : bytes;
		hash.update(`${name}\0`).update(content).update('\0');
	}
	return hash.digest('hex');
}
