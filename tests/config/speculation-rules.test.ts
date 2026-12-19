import { describe, expect, it } from 'vitest';
import { SPECULATION_RULES } from '../../src/config/speculation-rules.mjs';

const SAME_TAB = { not: { selector_matches: '[target=_blank], [download]' } };
const [apps, others] = SPECULATION_RULES.prefetch;

describe('speculation rules', () => {
	it('only prefetch: a prerendered page would run its analytics for a visit that never happens', () => {
		expect(Object.keys(SPECULATION_RULES)).toEqual(['prefetch']);
	});

	it('cover pages of this site only, not links that open a new tab or download', () => {
		expect(apps?.where.and).toContainEqual(SAME_TAB);
		expect(others?.where.and).toContainEqual({ href_matches: '/*' });
		expect(others?.where.and).toContainEqual(SAME_TAB);
	});

	it('fetch the apps list at once, since it is the main next step from the home page', () => {
		expect(apps?.where.and).toContainEqual({ href_matches: '/evenhub-apps/' });
		expect(apps?.eagerness).toBe('eager');
	});

	it('wait for the pointer on every other page, so the app pages are not all fetched on arrival', () => {
		expect(others?.where.and).toContainEqual({ not: { href_matches: '/evenhub-apps/' } });
		expect(others?.eagerness).toBe('moderate');
	});
});
