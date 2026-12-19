import { loadCatalog } from '../loaders';
import { renderAppCard, renderAppsCard, renderHomeCard } from './cards';

let started = false;

/**
 * Draws every share card once, so the first crawler to ask is answered from memory. Fire and forget: it runs
 * once per process, never throws and never delays a request.
 */
export function warmShareCards(): void {
	if (started) return;
	started = true;
	void (async () => {
		const { catalog, socialLinks } = await loadCatalog();
		const jobs: (() => Promise<unknown>)[] = [
			() => renderHomeCard(socialLinks),
			() => renderAppsCard(catalog.apps),
			...catalog.apps.map((app) => () => renderAppCard(app)),
		];
		let failed = 0;
		for (const job of jobs) {
			// Let queued requests run between two cards, and keep going when one card fails.
			await new Promise<void>((resolve) => setImmediate(resolve));
			await job().catch(() => failed++);
		}
		if (failed) console.warn(`[warm-up] ${failed} share cards failed`);
	})().catch(() => console.warn('[warm-up] share cards failed'));
}
