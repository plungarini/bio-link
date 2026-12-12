// Records the day the pages last changed. Sitemap dates come from it, so run it after any change to
// what the pages show; `npm test` fails until you do.
import { readFile, writeFile } from 'node:fs/promises';
import { hashRenderedSources } from './content-hash.mjs';

const file = new URL('../src/config/content-version.json', import.meta.url);
const hash = await hashRenderedSources();
const current = JSON.parse(await readFile(file, 'utf8').catch(() => '{}'));

if (current.hash === hash) {
	console.log(`Content version unchanged (${current.date}).`);
} else {
	const date = new Date().toISOString().slice(0, 10);
	await writeFile(file, `${JSON.stringify({ date, hash }, null, '\t')}\n`);
	console.log(`Content version is now ${date}.`);
}
