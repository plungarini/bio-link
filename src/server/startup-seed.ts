import type { StatsSnapshot } from '../core/apps';
import type { GithubProfile, GithubRepo } from '../core/github';
import { fallbackProfile, fallbackRepo, parseProfile, parseRepo } from '../data/github';
import { parseSnapshot } from '../data/stats';

export interface StartupSeeds {
	stats?: StatsSnapshot;
	github?: { profile?: GithubProfile; repo?: GithubRepo };
}

export interface StartupSeedContext {
	user: string;
	repo: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Turns the file the build saved into parsed seeds. A part that is missing or unusable is dropped; never throws. */
export function parseStartupSeed(file: unknown, context: StartupSeedContext): StartupSeeds {
	if (!isRecord(file)) return {};
	const seeds: StartupSeeds = {};
	try {
		if (file['stats'] !== undefined) seeds.stats = parseSnapshot(file['stats']);
	} catch {
		// unusable stats: that source loads live
	}
	const github: NonNullable<StartupSeeds['github']> = {};
	try {
		if (file['githubUser'] !== undefined) {
			github.profile = parseProfile(file['githubUser'], file['githubRepos'], fallbackProfile(context.user));
		}
	} catch {
		// unusable profile: it loads live
	}
	try {
		if (file['githubRepo'] !== undefined) {
			github.repo = parseRepo(file['githubRepo'], fallbackRepo(context.user, context.repo));
		}
	} catch {
		// unusable repository: it loads live
	}
	if (github.profile || github.repo) seeds.github = github;
	return seeds;
}
