/** Escaping "<" keeps remote text from closing the surrounding script element. */
export function serializeJsonLd(data: object): string {
	return JSON.stringify(data).replace(/</g, '\\u003c');
}
