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
		expect(repositoryFor(template).isFallback(content)).toBe(false);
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
		expect(repository.isFallback(await repository.getContent())).toBe(true);
	});

	it('lets a slow first load finish behind the fallback', async () => {
		// The first call also pays for credentials and TLS, which took 3.5 s from a laptop.
		vi.useFakeTimers();
		const link = { id: 'site', icon: 'link', label: 'Site', url: 'https://example.com' };
		const slow = () => new Promise<void>((done) => setTimeout(done, 5000));
		const repository = repositoryFor(fakeTemplate({ social_links: JSON.stringify([link]) }, slow));
		const first = repository.getContent();
		await vi.advanceTimersByTimeAsync(800);
		expect(await first).toEqual(fallback);
		await vi.advanceTimersByTimeAsync(5000);
		expect((await repository.getContent()).socialLinks).toEqual([{ ...link, enabled: true }]);
	});

	it('gives up on a load that hangs', async () => {
		vi.useFakeTimers();
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const repository = repositoryFor(fakeTemplate({}, () => new Promise<void>(() => {})));
		const content = repository.getContent();
		await vi.advanceTimersByTimeAsync(800);
		expect(await content).toEqual(fallback);
	});
});
