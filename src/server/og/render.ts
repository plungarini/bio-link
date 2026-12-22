import { createHash } from 'node:crypto';
import { APP_OG, buildAppOgTree, type AppOgInput, type OgNode } from '../../core/og';
import { loadOgFonts } from './fonts';
import { loadSatori, loadSharp } from './libraries';

/** Room for the home card, the apps list and every app with a margin; a JPEG is about 120 KB, so ~16 MB at most. */
const MAX_CARDS = 128;
const cards = new Map<string, Buffer>();
/** Cards being drawn right now: a burst of crawlers asking for one card shares a single render. */
const pending = new Map<string, Promise<Buffer>>();

/** The same card is asked for by every crawler and every share; draw it once while the app is unchanged. */
export const renderAppOg = (input: AppOgInput): Promise<Buffer> => renderOgTree(buildAppOgTree(input));

/** Any card: the JPEG of a tree, kept by what the tree says. Full colour, so the pastels and the grain stay smooth. */
export function renderOgTree(tree: OgNode): Promise<Buffer> {
	const key = createHash('sha256').update(JSON.stringify(tree)).digest('hex');
	const cached = cards.get(key);
	if (cached) return Promise.resolve(cached);
	const running = pending.get(key);
	if (running) return running;

	const job = draw(tree)
		.then((jpeg) => {
			if (cards.size >= MAX_CARDS) cards.delete(cards.keys().next().value!);
			cards.set(key, jpeg);
			return jpeg;
		})
		.finally(() => pending.delete(key));
	pending.set(key, job);
	return job;
}

async function draw(tree: OgNode): Promise<Buffer> {
	const [satori, sharp] = await Promise.all([loadSatori(), loadSharp()]);
	const svg = await satori(tree as Parameters<typeof satori>[0], {
		width: APP_OG.width,
		height: APP_OG.height,
		fonts: await loadOgFonts(),
	});
	return sharp(Buffer.from(svg)).jpeg({ quality: 95, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
}
