/** The part of firebase-admin's `ServerTemplate` in use, so tests can fake it. */
export interface TemplateLike {
	load(): Promise<void>;
	evaluate(): { getString(key: string): string };
}

/** Imported lazily: local runs must not need the SDK to find credentials. */
export async function openServerTemplate(): Promise<TemplateLike> {
	const { getApps, initializeApp } = await import('firebase-admin/app');
	const { getRemoteConfig } = await import('firebase-admin/remote-config');
	const app = getApps()[0] ?? initializeApp();
	return getRemoteConfig(app).initServerTemplate();
}
