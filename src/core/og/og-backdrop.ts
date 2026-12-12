import { APP_OG, OG_GRAIN, OG_LAYOUT } from '../../config/og';

const { grid, pitch, radius, color, x, y, bottomGap } = OG_LAYOUT.dots;

/** A grid of dots whose first one is centred at (x, y); the tile is painted over the ones it hides. */
function cluster(x: number, y: number): string {
	let dots = '';
	for (let row = 0; row < grid; row++) {
		for (let col = 0; col < grid; col++)
			dots += `<circle cx="${x + col * pitch}" cy="${y + row * pitch}" r="${radius}"/>`;
	}
	return dots;
}

/** The two dot clusters behind the tile, as one full-card SVG data URI. `left` and `top` are the tile box's. */
export function ogBackdrop({ left, top }: { left: number; top: number }): string {
	const size = OG_LAYOUT.tile;
	const span = (grid - 1) * pitch;
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${APP_OG.width}" height="${APP_OG.height}">` +
		`<g fill="${color}">` +
		cluster(left + x, top + y) +
		cluster(left + size - span, top + size - bottomGap) +
		'</g></svg>';
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** The page's grain over the whole card: the noise tile repeated across it at the page's opacity, as one SVG data URI. */
export function ogGrain(tile: string): string {
	const { tile: edge, opacity } = OG_GRAIN;
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${APP_OG.width}" height="${APP_OG.height}">` +
		`<defs><pattern id="n" width="${edge}" height="${edge}" patternUnits="userSpaceOnUse">` +
		`<image href="${tile}" width="${edge}" height="${edge}"/></pattern></defs>` +
		`<rect width="100%" height="100%" fill="url(#n)" opacity="${opacity}"/></svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
