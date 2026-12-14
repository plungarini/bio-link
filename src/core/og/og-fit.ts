import { JETBRAINS_MONO_ADVANCE, PLAYFAIR_700_ADVANCE, PLAYFAIR_700_FALLBACK } from '../../config/og-metrics';

/** The width of a line of Playfair Display 700 at `size`, from the font's advances. */
export function titleWidth(text: string, size: number): number {
	let units = 0;
	for (const char of text) units += PLAYFAIR_700_ADVANCE[char] ?? PLAYFAIR_700_FALLBACK;
	return (units / 1000) * size;
}

/** The width of a line of JetBrains Mono at `size`. */
export const monoWidth = (text: string, size: number): number => [...text].length * JETBRAINS_MONO_ADVANCE * size;

/**
 * The largest whole font size, up to `base`, at which the line is no wider than `max`. It never goes under `min`: a
 * line that still does not fit there is cut with an ellipsis by its box instead.
 */
export function fitSize(width: (size: number) => number, base: number, min: number, max: number): number {
	const natural = width(base);
	if (natural <= max) return base;
	return Math.max(min, Math.floor((base * max) / natural));
}
