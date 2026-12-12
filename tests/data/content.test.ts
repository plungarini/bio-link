import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRemoteContentRepository, readDefaultContent } from '../../src/data/content';
import type { TemplateLike } from '../../src/data/content';

const fallback = readDefaultContent();

function fakeTemplate(values: Record<string, string>, load = async () => {}): TemplateLike {
	return { load, evaluate: () => ({ getString: (key) => values[key] ?? '' }) };
}

function repositoryFor(template: TemplateLike) {
	return createRemoteContentRepository({ fallback, openTemplate: async () => template });
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

describe('remote content', () => {
	it('uses the published parameters and defaults for the rest', async () => {
		const link = { id: 'site', icon: 'link', label: 'Site', url: 'https://example.com' };
		const template = fakeTemplate({ social_links: JSON.stringify([link]) });
		const content = await repositoryFor(template).getContent();
		expect(content.socialLinks).toEqual([{ ...link, enabled: true }]);
		expect(content.homeLinks).toEqual(fallback.homeLinks);
		expect(content.appOverrides).toEqual(fallback.appOverrides);
	});

	it('falls back per parameter when a value is invalid', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const template = fakeTemplate({ home_links: 'not json', app_overrides: '[]' });
		const content = await repositoryFor(template).getContent();
		expect(content.homeLinks).toEqual(fallback.homeLinks);
		expect(content.appOverrides).toEqual([]);
	});

	it('serves the defaults and warns once when the load fails', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = repositoryFor(
			fakeTemplate({}, async () => Promise.reject(new Error('denied'))),
		);
		expect(await repository.getContent()).toEqual(fallback);
		expect(await repository.getContent()).toEqual(fallback);
		expect(warn).toHaveBeenCalledTimes(1);
		expect(repository.isFallback()).toBe(true);
	});

	it('gives up on a load that hangs', async () => {
		vi.useFakeTimers();
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = repositoryFor(fakeTemplate({}, () => new Promise<void>(() => {})));
		const content = repository.getContent();
		await vi.advanceTimersByTimeAsync(3000);
		expect(await content).toEqual(fallback);
	});
});
