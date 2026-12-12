import type { GithubProfile, GithubRepo } from '../../core/github';

export interface GithubRepository {
	getProfile(): Promise<GithubProfile>;
	getRepo(): Promise<GithubRepo>;
	/** True for a committed stand-in, which must not be cached for long. */
	isFallback(value: GithubProfile | GithubRepo): boolean;
}
