import type { GithubProfile, GithubRepo } from '../../core/github';

export interface GithubRepository {
	getProfile(): Promise<GithubProfile>;
	getRepo(): Promise<GithubRepo>;
}
