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

/** The two dot clusters behind the tile and the card's shade, as one full-card SVG data URI. `left` and `top` are where the tile used to sit; the dots stay there. */
export function ogBackdrop({ left, top }: { left: number; top: number }): string {
	const size = OG_LAYOUT.tile;
	const span = (grid - 1) * pitch;
	const { top: shadeTop, bottom: shadeBottom, side, color: shade } = OG_LAYOUT.shade;
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${APP_OG.width}" height="${APP_OG.height}">` +
		'<defs>' +
		`<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade}" stop-opacity="${shadeTop}"/><stop offset="1" stop-color="${shade}" stop-opacity="${shadeBottom}"/></linearGradient>` +
		`<linearGradient id="h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade}" stop-opacity="0"/><stop offset="1" stop-color="${shade}" stop-opacity="${side}"/></linearGradient>` +
		'</defs>' +
		'<rect width="100%" height="100%" fill="url(#v)"/><rect width="100%" height="100%" fill="url(#h)"/>' +
		`<g fill="${color}">` +
		cluster(left + x, top + y) +
		cluster(left + size - span, top + size - bottomGap) +
		'</g></svg>';
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * The grain over the whole card: the noise tile repeated at its own size, strongest at the top left and fading towards
 * the bottom and the right, as one SVG data URI. Two nested masks multiply the two fades.
 */
export function ogGrain(tile: string): string {
	const { tile: edge, opacity, bottom, right } = OG_GRAIN;
	const fade = (id: string, x2: number, y2: number, end: number) =>
		`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${end}"/></linearGradient>`;
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${APP_OG.width}" height="${APP_OG.height}">` +
		`<defs><pattern id="n" width="${edge}" height="${edge}" patternUnits="userSpaceOnUse">` +
		`<image href="${tile}" width="${edge}" height="${edge}"/></pattern>` +
		fade('v', 0, 1, bottom) +
		fade('h', 1, 0, right) +
		'<mask id="mv"><rect width="100%" height="100%" fill="url(#v)"/></mask>' +
		'<mask id="mh"><rect width="100%" height="100%" fill="url(#h)"/></mask></defs>' +
		'<g mask="url(#mh)"><g mask="url(#mv)">' +
		`<rect width="100%" height="100%" fill="url(#n)" opacity="${opacity}"/></g></g></svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
