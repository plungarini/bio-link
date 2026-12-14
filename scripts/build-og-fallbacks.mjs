// Redraws the static share cards the site redirects to when it cannot draw one: run `npm run dev`, then
// `npm run og:fallbacks`. It saves what the dev server draws, as PNG, so the fallbacks always match the live layout.
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://localhost:4321';
const cards = [
	['/og.jpg', 'public/assets/og/og-preview.png'],
	['/evenhub-apps/og.jpg', 'public/assets/og/og-apps.png'],
];

for (const [path, file] of cards) {
	const response = await fetch(new URL(path, base));
	if (!response.ok || response.headers.get('content-type') !== 'image/jpeg') {
		throw new Error(`${path} did not return a JPEG (${response.status})`);
	}
	const png = await sharp(Buffer.from(await response.arrayBuffer())).png({ compressionLevel: 9 }).toBuffer();
	await writeFile(file, png);
	console.log(`${file}: ${png.length} bytes`);
}
