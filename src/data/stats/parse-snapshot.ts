import { z } from 'zod';
import type { StatsApp, StatsSnapshot } from '../../core/apps';

const text = z.string().nullish().catch(undefined);
const date = z
	.string()
	.refine((value) => !Number.isNaN(Date.parse(value)))
	.nullish()
	.catch(undefined);
const count = z.number().positive().nullish().catch(undefined);

const appSchema = z.object({
	// Ends up in a URL, so only package-name characters pass.
	package_id: z.string().regex(/^[\w.-]+$/),
	name: z.string().min(1),
	tagline: text,
	description: text,
	category: z.array(z.string()).nullish().catch(undefined),
	created_at: text,
	updated_at: date,
	assets: z.object({ icon: text }).nullish().catch(undefined),
	stats: z
		.object({ install_count: count, like_count: count, page_view_count: count, wau: count })
		.nullish()
		.catch(undefined),
});

const snapshotSchema = z.object({ taken_at: text, apps: z.array(z.unknown()) });

function toStatsApp(app: z.output<typeof appSchema>): StatsApp {
	const icon = app.assets?.icon;
	const description = app.description?.replace(/\r\n?/g, '\n').trim();
	return {
		packageId: app.package_id,
		name: app.name,
		tagline: app.tagline ?? '',
		category: app.category ?? [],
		createdAt: app.created_at ?? '',
		...(icon?.startsWith('https://') && { iconUrl: icon }),
		...(description && { description }),
		...(app.updated_at && { updatedAt: app.updated_at }),
		stats: {
			installs: app.stats?.install_count ?? undefined,
			likes: app.stats?.like_count ?? undefined,
			views: app.stats?.page_view_count ?? undefined,
			weeklyUsers: app.stats?.wau ?? undefined,
		},
	};
}

/** Throws when the payload is unusable, so the cache keeps the last good snapshot. */
export function parseSnapshot(payload: unknown): StatsSnapshot {
	const snapshot = snapshotSchema.parse(payload);
	const apps = snapshot.apps.flatMap((raw) => {
		const app = appSchema.safeParse(raw);
		return app.success ? [toStatsApp(app.data)] : [];
	});
	// An empty list is an upstream fault: the site always has apps to show.
	if (apps.length === 0) throw new Error('No readable app');
	return { takenAt: snapshot.taken_at ?? '', apps };
}
