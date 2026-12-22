import { SITE } from '../config/site';
import {
	createDefaultContentRepository,
	createRemoteContentRepository,
	readDefaultContent,
} from '../data/content';
import type { ContentRepository } from '../data/content';
import { createApiGithubRepository } from '../data/github';
import type { GithubRepository } from '../data/github';
import { createApiStatsRepository, readDefaultSnapshot } from '../data/stats';
import type { StatsRepository } from '../data/stats';
import { parseStartupSeed } from './startup-seed';

/** `K_SERVICE` is set by Cloud Run, which App Hosting runs on. */
function usesRemoteContent(): boolean {
	const source = process.env['CONTENT_SOURCE'];
	return source ? source === 'remote' : Boolean(process.env['K_SERVICE']);
}

export const contentRepository: ContentRepository = usesRemoteContent()
	? createRemoteContentRepository({ fallback: readDefaultContent() })
	: createDefaultContentRepository();

/** The file the build saved holds the data of that moment: it lets the first visitor skip the upstream wait. */
const bundledSeed =
	import.meta.env.PROD && process.env['STARTUP_SEED'] !== 'off'
		? Object.values(import.meta.glob('../config/generated/startup-data.json', { eager: true, import: 'default' }))[0]
		: undefined;
const seeds = parseStartupSeed(bundledSeed, { user: SITE.github.user, repo: SITE.github.appsRepo });

export const statsRepository: StatsRepository = createApiStatsRepository({
	url: SITE.statsUrl,
	fallback: readDefaultSnapshot(),
	...(seeds.stats ? { seed: seeds.stats } : {}),
});

export const githubRepository: GithubRepository = createApiGithubRepository({
	user: SITE.github.user,
	repo: SITE.github.appsRepo,
	token: process.env['GITHUB_TOKEN'],
	...(seeds.github ? { seed: seeds.github } : {}),
});
