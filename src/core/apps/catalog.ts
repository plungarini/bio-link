import { PASTEL_COLORS, type AppOverride, type PastelColor } from '../content';
import { byPopularity } from './order';
import { toSlug } from './slug';
import type { AppCatalog, AppListing, StatsApp, StatsSnapshot } from './types';

interface Entry {
	app: StatsApp;
	override?: AppOverride;
}

export function buildCatalog(
	snapshot: StatsSnapshot | null,
	overrides: AppOverride[],
	hubUrl: string,
): AppCatalog {
	if (!snapshot) return { apps: [] };
	const listed = listedEntries(snapshot.apps, overrides);
	const listedIds = new Set(listed.map(({ app }) => app.packageId));
	const unlisted = snapshot.apps
		.filter((app) => !listedIds.has(app.packageId))
		.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

	const apps = [
		// A listed app without a colour takes the one of its card position.
		...listed.flatMap((entry, index) =>
			entry.override?.hidden ? [] : [{ ...entry, position: index }],
		),
		...unlisted.map((app, index) => ({ app, override: undefined, position: index })),
	].map(({ app, override, position }) => toListing(app, override, colorAt(position), hubUrl));

	// Sorted after colouring, so an app keeps its colour as the numbers move. Ties keep this order.
	return { apps: apps.sort(byPopularity) };
}

/** Apps named by an override, in override order. The first override of a package wins. */
function listedEntries(apps: StatsApp[], overrides: AppOverride[]): Entry[] {
	const byId = new Map(apps.map((app) => [app.packageId, app]));
	const entries: Entry[] = [];
	for (const override of overrides) {
		const app = byId.get(override.packageId);
		if (!app) continue;
		byId.delete(override.packageId);
		entries.push({ app, override });
	}
	return entries;
}

function colorAt(position: number): PastelColor {
	return PASTEL_COLORS[position % PASTEL_COLORS.length] ?? PASTEL_COLORS[0];
}

function toListing(
	app: StatsApp,
	override: AppOverride | undefined,
	fallbackColor: PastelColor,
	hubUrl: string,
): AppListing {
	const name = override?.name || app.name;
	const listing: AppListing = {
		...app,
		name,
		tagline: override?.tagline || app.tagline,
		slug: toSlug(name) || toSlug(app.packageId),
		url: override?.url ?? `${hubUrl}${app.packageId}`,
		color: override?.color ?? fallbackColor,
	};
	if (override?.website) listing.website = override.website;
	const about = override?.about || app.description;
	if (about) listing.about = about;
	return listing;
}
