import { z } from 'zod';
import type { GithubProfile, GithubRepo } from '../../core/github';

const text = z.string().min(1).nullish().catch(undefined);
const count = z.number().int().nonnegative().nullish().catch(undefined);
const isoDate = z.iso.datetime().nullish().catch(undefined);
const httpsUrl = z.url({ protocol: /^https$/ }).nullish().catch(undefined);

const userSchema = z.object({
	login: z.string(),
	name: text,
	bio: text,
	avatar_url: httpsUrl,
	public_repos: count,
	followers: count,
	following: count,
});

const ownedReposSchema = z.array(z.object({ stargazers_count: count }));

const repoSchema = z.object({
	name: z.string(),
	description: text,
	language: text,
	html_url: httpsUrl,
	owner: z.object({ avatar_url: httpsUrl }).nullish().catch(undefined),
	stargazers_count: count,
	forks_count: count,
	open_issues_count: count,
	created_at: isoDate,
	pushed_at: isoDate,
});

export function parseProfile(user: unknown, repos: unknown, fallback: GithubProfile): GithubProfile {
	const data = userSchema.parse(user);
	const owned = ownedReposSchema.safeParse(repos);
	const stars = owned.data?.reduce((sum, repo) => sum + (repo.stargazers_count ?? 0), 0);
	return {
		login: data.login,
		name: data.name ?? fallback.name,
		bio: data.bio ?? fallback.bio,
		avatarUrl: data.avatar_url ?? undefined,
		repos: data.public_repos ?? undefined,
		followers: data.followers ?? undefined,
		following: data.following ?? undefined,
		stars,
	};
}

export function parseRepo(payload: unknown, fallback: GithubRepo): GithubRepo {
	const data = repoSchema.parse(payload);
	return {
		owner: fallback.owner,
		name: data.name,
		description: data.description ?? fallback.description,
		language: data.language ?? fallback.language,
		url: data.html_url ?? fallback.url,
		avatarUrl: data.owner?.avatar_url ?? undefined,
		stars: data.stargazers_count ?? undefined,
		forks: data.forks_count ?? undefined,
		issues: data.open_issues_count ?? undefined,
		createdAt: data.created_at ?? undefined,
		pushedAt: data.pushed_at ?? undefined,
	};
}
