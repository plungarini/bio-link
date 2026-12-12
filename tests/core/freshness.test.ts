import { describe, expect, it } from 'vitest';
import { appModified, appsModified, homeModified, newestDate } from '../../src/core/freshness';

const NOW = new Date('2026-12-12T12:00:00Z');
const site = { committed: '2026-12-01', remote: '2026-12-05T08:30:00Z' };
const app = (createdAt: string, updatedAt?: string) => ({ createdAt, ...(updatedAt && { updatedAt }) });

describe('newestDate', () => {
	it('answers the latest date as UTC to the second, reading a bare day as midnight', () => {
		expect(newestDate(NOW, '2026-12-01', '2026-12-05T08:30:00.123Z')).toBe('2026-12-05T08:30:00Z');
		expect(newestDate(NOW, '2026-12-01')).toBe('2026-12-01T00:00:00Z');
	});

	it('skips what is missing or not a date', () => {
		expect(newestDate(NOW, undefined, '', 'soon', '2026-12-01')).toBe('2026-12-01T00:00:00Z');
		expect(newestDate(NOW, undefined, 'nope')).toBeUndefined();
		expect(newestDate(NOW)).toBeUndefined();
	});

	it('never answers a time that has not come yet', () => {
		expect(newestDate(NOW, '2027-01-01T00:00:00Z', '2026-12-01')).toBe('2026-12-12T12:00:00Z');
	});
});

describe('page dates', () => {
	it('dates the home page by the committed content and the Remote Config edit', () => {
		expect(homeModified(site, NOW)).toBe('2026-12-05T08:30:00Z');
		expect(homeModified({ committed: '2026-12-01' }, NOW)).toBe('2026-12-01T00:00:00Z');
	});

	it('dates an app page by its own update, else its publication, not by the site', () => {
		expect(appModified(app('2026-04-01T00:00:00Z'), NOW)).toBe('2026-04-01T00:00:00Z');
		expect(appModified(app('2026-04-01T00:00:00Z', '2026-12-09T10:00:00Z'), NOW)).toBe('2026-12-09T10:00:00Z');
		expect(appModified(app('', ''), NOW)).toBeUndefined();
	});

	it('never dates an app in the future', () => {
		expect(appModified(app('2026-04-01T00:00:00Z', '2027-01-01T00:00:00Z'), NOW)).toBe('2026-12-12T12:00:00Z');
	});

	it('dates the apps page by its newest app', () => {
		const apps = [app('2026-04-01T00:00:00Z', '2026-12-02T00:00:00Z'), app('2026-12-11T09:00:00Z')];
		expect(appsModified(apps, NOW)).toBe('2026-12-11T09:00:00Z');
		expect(appsModified([], NOW)).toBeUndefined();
	});
});
