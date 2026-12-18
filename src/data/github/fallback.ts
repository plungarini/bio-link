import type { GithubProfile, GithubRepo } from '../../core/github';

/** The text the old pages showed before GitHub answered. Counts stay unknown. */
export function fallbackProfile(user: string): GithubProfile {
	return { login: user, name: 'Pietro Lungarini', bio: 'Full stack web developer.' };
}

export function fallbackRepo(user: string, repo: string): GithubRepo {
	return {
		owner: user,
		name: repo,
		description: 'Apps built for Even Realities smart glasses.',
		language: 'TypeScript',
		url: `https://github.com/${user}/${repo}`,
	};
}
