import type { PastelColor } from '../content';

/** A missing number means "do not show it": the API sends 0 and null for unpublished apps. */
export interface AppStats {
	likes?: number;
	installs?: number;
	views?: number;
	weeklyUsers?: number;
}

export interface StatsApp {
	packageId: string;
	name: string;
	tagline: string;
	category: string[];
	createdAt: string;
	iconUrl?: string;
	/** The store text as the API sends it, with \n line breaks. */
	description?: string;
	/** When the listing last changed (not its counters), if the API says. */
	updatedAt?: string;
	stats: AppStats;
}

export interface StatsSnapshot {
	takenAt: string;
	apps: StatsApp[];
}

export interface AppListing extends StatsApp {
	/** Kebab-case name, used as the analytics project id. */
	slug: string;
	url: string;
	color: PastelColor;
	/** The override's text, else the API description. */
	about?: string;
}

export interface AppCatalog {
	apps: AppListing[];
}
