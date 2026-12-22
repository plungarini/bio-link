import { describe, expect, it } from 'vitest';
import { parseStartupSeed } from '../../src/server/startup-seed';

const context = { user: 'someone', repo: 'apps' };
const user = { login: 'someone', public_repos: 3, followers: 2, following: 1 };
const repo = { name: 'apps', stargazers_count: 5, forks_count: 1 };

describe('parseStartupSeed', () => {
	it('returns nothing for a missing or non-object file', () => {
		expect(parseStartupSeed(undefined, context)).toEqual({});
		expect(parseStartupSeed('nope', context)).toEqual({});
		expect(parseStartupSeed(null, context)).toEqual({});
	});

	it('parses the profile with the star sum and the repository', () => {
		const seeds = parseStartupSeed(
			{ githubUser: user, githubRepos: [{ stargazers_count: 2 }, { stargazers_count: 3 }], githubRepo: repo },
			context,
		);
		expect(seeds.github?.profile?.stars).toBe(5);
		expect(seeds.github?.profile?.repos).toBe(3);
		expect(seeds.github?.repo?.stars).toBe(5);
		expect(seeds.github?.repo?.owner).toBe('someone');
	});

	it('keeps the profile when the repository list is missing', () => {
		const seeds = parseStartupSeed({ githubUser: user }, context);
		expect(seeds.github?.profile?.login).toBe('someone');
		expect(seeds.github?.profile?.stars).toBeUndefined();
		expect(seeds.github?.repo).toBeUndefined();
	});

	it('drops an unusable part and keeps the others', () => {
		const seeds = parseStartupSeed({ stats: 42, githubUser: 'bad', githubRepo: repo }, context);
		expect(seeds.stats).toBeUndefined();
		expect(seeds.github?.profile).toBeUndefined();
		expect(seeds.github?.repo?.name).toBe('apps');
	});

	it('leaves github out when no part is usable', () => {
		expect(parseStartupSeed({ githubUser: 1, githubRepo: 2 }, context).github).toBeUndefined();
	});
});
