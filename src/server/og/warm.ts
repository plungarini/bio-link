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
		await renderHomeCard(socialLinks);
		await renderAppsCard(catalog.apps);
		for (const app of catalog.apps) await renderAppCard(app);
	})().catch(() => console.warn('[warm-up] share cards failed'));
}
