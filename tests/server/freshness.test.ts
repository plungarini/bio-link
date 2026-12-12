import { describe, expect, it } from 'vitest';
import contentVersion from '../../src/config/content-version.json';
import { buildCatalog } from '../../src/core/apps';
import { HUB, snapshot, statsApp } from '../core/fixtures';
import { pageDates } from '../../src/server/freshness';

const NOW = new Date('2099-01-01T00:00:00Z');
const { apps } = buildCatalog(
	snapshot(
		statsApp('a', 'Ay', { createdAt: '2026-01-01T00:00:00Z', updatedAt: '2098-06-01T10:00:00Z' }),
		statsApp('b', 'Bee', { createdAt: '2026-01-01T00:00:00Z' }),
	),
	[],
	HUB,
);

describe('pageDates', () => {
	it('dates every page from the content version, the Remote Config edit and the apps', () => {
		const dates = pageDates({ homeLinks: [], socialLinks: [], appOverrides: [], updatedAt: '2098-01-01T00:00:00Z' }, apps, false, NOW);
		expect(dates.home).toBe('2098-01-01T00:00:00Z');
		expect(dates.apps).toBe('2098-06-01T10:00:00Z');
		expect(dates.app?.('ay')).toBe('2098-06-01T10:00:00Z');
		expect(dates.app?.('bee')).toBe('2098-01-01T00:00:00Z');
		expect(dates.app?.('nope')).toBeUndefined();
	});

	it('falls back to the day the pages last changed', () => {
		const dates = pageDates({ homeLinks: [], socialLinks: [], appOverrides: [] }, [], false, NOW);
		expect(dates.home).toBe(`${contentVersion.date}T00:00:00Z`);
	});

	it('gives no date while a source is on its stand-in, rather than one that steps back', () => {
		expect(pageDates({ homeLinks: [], socialLinks: [], appOverrides: [] }, apps, true, NOW)).toEqual({});
	});
});
