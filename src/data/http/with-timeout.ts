/** For SDK calls that accept no abort signal. */
export function withTimeout<T>(work: Promise<T>, timeoutMs: number): Promise<T> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(`Timed out after ${timeoutMs} ms`)), timeoutMs);
		work.then(resolve, reject).finally(() => clearTimeout(timer));
	});
}
