import { describe, expect, it } from 'vitest';
import { setFileCache, setPageCache } from '../../src/server/cache-headers';

const value = (set: typeof setPageCache, degraded: boolean) => {
	const headers = new Headers();
	set(headers, degraded);
	return headers.get('Cache-Control');
};

describe('cache headers', () => {
	it('allows a day of stale-while-revalidate', () => {
		expect(value(setPageCache, false)).toBe(
			'public, max-age=60, stale-while-revalidate=86400',
		);
		expect(value(setFileCache, false)).toBe(
			'public, max-age=300, stale-while-revalidate=86400',
		);
	});

	it('keeps degraded answers short', () => {
		expect(value(setPageCache, true)).toBe('public, max-age=30, stale-while-revalidate=300');
		expect(value(setFileCache, true)).toBe('public, max-age=30, stale-while-revalidate=300');
	});
});
