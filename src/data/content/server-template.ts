import { createDirectTemplate } from './direct-template';
import type { DirectTemplateOptions } from './direct-template';

/** The part of firebase-admin's `ServerTemplate` in use, so tests can fake it. */
export interface TemplateLike {
	load(): Promise<void>;
	evaluate(): { getString(key: string): string };
}

export interface ServerTemplateOptions extends DirectTemplateOptions {
	openSdk?: () => Promise<TemplateLike>;
}

/** Imported lazily: local runs must not need the SDK to find credentials. */
async function openSdkTemplate(): Promise<TemplateLike> {
	const { getApps, initializeApp } = await import('firebase-admin/app');
	const { getRemoteConfig } = await import('firebase-admin/remote-config');
	const app = getApps()[0] ?? initializeApp();
	return getRemoteConfig(app).initServerTemplate();
}

/** Reads directly until that fails once, then stays on the SDK. */
function withSdkFallback(direct: TemplateLike, openSdk: () => Promise<TemplateLike>): TemplateLike {
	let active = direct;
	let sdk: TemplateLike | null = null;
	let failed = false;

	return {
		load: async () => {
			if (!failed) {
				try {
					return await direct.load();
				} catch (error) {
					if (!failed) {
						const reason = error instanceof Error ? error.message : 'unknown error';
						console.warn(`[remote-config] direct read failed, using the SDK: ${reason.slice(0, 160)}`);
					}
					failed = true;
				}
			}
			sdk ??= await openSdk();
			await sdk.load();
			active = sdk;
		},
		evaluate: () => active.evaluate(),
	};
}

/** Cloud Run (`K_SERVICE`) skips the SDK, which is slow to load on a cold start. */
export async function openServerTemplate(options: ServerTemplateOptions = {}): Promise<TemplateLike> {
	const { env = process.env, openSdk = openSdkTemplate } = options;
	if (!env['K_SERVICE']) return openSdk();
	return withSdkFallback(createDirectTemplate({ ...options, env }), openSdk);
}
