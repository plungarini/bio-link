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

/** `K_SERVICE` is set by Cloud Run, which App Hosting runs on. */
function usesRemoteContent(): boolean {
	const source = process.env['CONTENT_SOURCE'];
	return source ? source === 'remote' : Boolean(process.env['K_SERVICE']);
}

export const contentRepository: ContentRepository = usesRemoteContent()
	? createRemoteContentRepository({ fallback: readDefaultContent() })
	: createDefaultContentRepository();

export const statsRepository: StatsRepository = createApiStatsRepository({
	url: SITE.statsUrl,
	fallback: readDefaultSnapshot(),
});

export const githubRepository: GithubRepository = createApiGithubRepository({
	user: SITE.github.user,
	repo: SITE.github.appsRepo,
	token: process.env['GITHUB_TOKEN'],
});
