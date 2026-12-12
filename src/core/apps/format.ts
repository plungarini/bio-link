export function formatCount(n: number): string {
	if (n < 1000) return String(n);
	const thousands = compact(n / 1000);
	// 999 600 rounds to "1000k", which reads as a million.
	if (Number(thousands) < 1000) return `${thousands}k`;
	return `${compact(n / 1_000_000)}M`;
}

/** Every digit, grouped (12,453), for places with room. A million and over is compacted. */
export function formatFull(n: number): string {
	return n < 1_000_000 ? n.toLocaleString('en-US') : formatCount(n);
}

/** One decimal below ten, none above. */
function compact(value: number): string {
	const oneDecimal = value.toFixed(1);
	return Number(oneDecimal) < 10 ? oneDecimal.replace(/\.0$/, '') : String(Math.round(value));
}
