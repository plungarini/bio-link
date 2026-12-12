import type { Env } from './env';

async function sha256(text: string): Promise<Uint8Array> {
	return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/** Bearer token check that compares hashes, so the time taken does not reveal how much matched. */
export async function authorized(request: Request, env: Env): Promise<boolean> {
	if (!env.API_TOKEN) return false;
	const match = /^Bearer (.+)$/.exec(request.headers.get('authorization') || '');
	if (!match) return false;
	const [given, expected] = await Promise.all([sha256(match[1]!), sha256(env.API_TOKEN)]);
	let diff = 0;
	for (let i = 0; i < given.length; i++) diff |= given[i]! ^ expected[i]!;
	return diff === 0;
}
