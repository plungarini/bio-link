import { describe, expect, it } from 'vitest';
import { setFileCache, setImageCache, setPageCache } from '../../src/server/cache-headers';

const value = (set: typeof setPageCache, degraded: boolean) => {
	const headers = new Headers();
	set(headers, degraded);
	return headers.get('Cache-Control');
};

describe('cache headers', () => {
	it('allows a day of stale-while-revalidate for pages', () => {
		expect(value(setPageCache, false)).toBe(
			'public, max-age=60, stale-while-revalidate=86400',
		);
	});

	it('keeps generated files fresher, with an hour of stale-while-revalidate', () => {
		expect(value(setFileCache, false)).toBe('public, max-age=300, stale-while-revalidate=3600');
	});

	it('keeps degraded answers short', () => {
		expect(value(setPageCache, true)).toBe('public, max-age=30, stale-while-revalidate=300');
		expect(value(setFileCache, true)).toBe('public, max-age=30, stale-while-revalidate=300');
	});
});

describe('image cache header', () => {
	it('keeps share cards for an hour', () => {
		expect(value(setImageCache, false)).toBe('public, max-age=3600, stale-while-revalidate=86400');
	});

	it('keeps a degraded card as short as the other degraded answers', () => {
		expect(value(setImageCache, true)).toBe('public, max-age=30, stale-while-revalidate=300');
	});
});
