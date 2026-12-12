/** Wraps a loader so every failed attempt leaves one short line in the logs. */
export function warnOnFailure<T>(source: string, load: () => Promise<T>): () => Promise<T> {
	return async () => {
		try {
			return await load();
		} catch (error) {
			const reason = error instanceof Error ? error.message : 'unknown error';
			console.warn(`[${source}] load failed: ${reason.slice(0, 160)}`);
			throw error;
		}
	};
}
