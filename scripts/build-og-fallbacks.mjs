// Redraws the static share cards the site redirects to when it cannot draw one: run `npm run dev`, then
// `npm run og:fallbacks`. It saves what the dev server draws, as JPEG, so the fallbacks always match the live layout.
// The server's own JPEG bytes are saved as they are, so the fallback is never compressed twice.
import { writeFile } from 'node:fs/promises';

const base = process.argv[2] ?? 'http://localhost:4321';
const cards = [
	['/og.jpg', 'public/assets/og/og-preview.jpg'],
	['/evenhub-apps/og.jpg', 'public/assets/og/og-apps.jpg'],
];

for (const [path, file] of cards) {
	const response = await fetch(new URL(path, base));
	if (!response.ok || response.headers.get('content-type') !== 'image/jpeg') {
		throw new Error(`${path} did not return a JPEG (${response.status})`);
	}
	const jpeg = Buffer.from(await response.arrayBuffer());
	await writeFile(file, jpeg);
	console.log(`${file}: ${jpeg.length} bytes`);
}
