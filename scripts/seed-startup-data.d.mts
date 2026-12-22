export interface SeedUser {
	login?: unknown;
	name?: unknown;
	bio?: unknown;
	avatar_url?: unknown;
	public_repos?: unknown;
	followers?: unknown;
	following?: unknown;
}
export interface SeedOwnedRepo {
	stargazers_count?: unknown;
}
export interface SeedRepo {
	name?: unknown;
	description?: unknown;
	language?: unknown;
	html_url?: unknown;
	owner: { avatar_url?: unknown };
	stargazers_count?: unknown;
	forks_count?: unknown;
	open_issues_count?: unknown;
	created_at?: unknown;
	pushed_at?: unknown;
}
export interface StartupSeed {
	takenAt: string;
	stats?: unknown;
	githubUser?: SeedUser;
	githubRepos?: SeedOwnedRepo[];
	githubRepo?: SeedRepo;
}
export type SeedFetcher = (url: string, init?: RequestInit) => Promise<Response>;
export function seedSourcesFrom(source: string): { statsUrl: string; user: string; repo: string };
export function trimUser(user: unknown): SeedUser | undefined;
export function trimRepos(repos: unknown): SeedOwnedRepo[] | undefined;
export function trimRepo(repo: unknown): SeedRepo | undefined;
export function buildSeed(options: {
	statsUrl: string;
	user: string;
	repo: string;
	token?: string;
	fetcher?: SeedFetcher;
	now?: () => Date;
}): Promise<StartupSeed>;
export function seedStartupData(options?: {
	readSource?: () => string;
	write?: (text: string) => void;
	fetcher?: SeedFetcher;
	now?: () => Date;
	token?: string;
}): Promise<StartupSeed>;
