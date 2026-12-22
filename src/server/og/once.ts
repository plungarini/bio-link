/** Runs `make` on the first call and keeps its promise. A failure is forgotten, so the next call tries again. */
export function once<T>(make: () => Promise<T>): () => Promise<T> {
	let kept: Promise<T> | undefined;
	return () =>
		(kept ??= make().catch((error: unknown) => {
			kept = undefined;
			throw error;
		}));
}
