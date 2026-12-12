import type { Loose } from './env';
import { statsOf } from './metrics';

const CDN = 'https://cdn-pub.evenhub.evenrealities.com/';
const cdn = (path: string | null | undefined) => (path ? CDN + path : null);

/** What the public feed shows of one stored app: the listing and its numbers, never the raw answer. */
export function publicApp(app: Loose): Loose {
	const data: Loose = app.raw?.apps_get?.data || {};
	const summary: Loose = app.summary || {};
	return {
		package_id: app.package_id,
		name: data.name ?? summary.name ?? null,
		description: data.description ?? null,
		tagline: data.tagline ?? null,
		category: data.category ?? null,
		tags: data.tags ?? null,
		created_at: data.created_at ?? null,
		updated_at: data.updated_at ?? null,
		assets: {
			icon: cdn(data.icon),
			background: cdn(data.background),
			foreground: Array.isArray(data.foreground) ? data.foreground.map(cdn) : null,
		},
		stats: statsOf(app),
	};
}
