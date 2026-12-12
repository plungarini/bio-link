import { describe, expect, it } from 'vitest';
import { SPECULATION_RULES } from '../../src/config/speculation-rules.mjs';

describe('speculation rules', () => {
	it('only prefetch: a prerendered page would run its analytics for a visit that never happens', () => {
		expect(Object.keys(SPECULATION_RULES)).toEqual(['prefetch']);
	});

	it('cover pages of this site only, not links that open a new tab or download', () => {
		const [rule] = SPECULATION_RULES.prefetch as { where: { and: unknown[] } }[];
		expect(rule?.where.and).toContainEqual({ href_matches: '/*' });
		expect(rule?.where.and).toContainEqual({
			not: { selector_matches: '[target=_blank], [download]' },
		});
	});

	it('start early, since the site is a handful of small pages', () => {
		expect(SPECULATION_RULES.prefetch[0]?.eagerness).toBe('eager');
	});
});
