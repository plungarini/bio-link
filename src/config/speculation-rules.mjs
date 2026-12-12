/**
 * Pages the browser may fetch ahead, so a click is answered from its cache. Prefetch only: a
 * prerendered page would count a visit in the analytics that never happened.
 */
export const SPECULATION_RULES = {
	prefetch: [
		{
			where: {
				and: [{ href_matches: '/*' }, { not: { selector_matches: '[target=_blank], [download]' } }],
			},
			eagerness: 'eager',
		},
	],
};

/** The exact text of the page's block: the CSP allows it by hash (see astro.config.mjs). */
export const SPECULATION_JSON = JSON.stringify(SPECULATION_RULES);
