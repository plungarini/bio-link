export interface GithubProfile {
	login: string;
	name: string;
	bio: string;
	avatarUrl?: string;
	repos?: number;
	followers?: number;
	following?: number;
	stars?: number;
}

export interface GithubRepo {
	owner: string;
	name: string;
	description: string;
	language: string;
	url: string;
	avatarUrl?: string;
	stars?: number;
	forks?: number;
	issues?: number;
}
