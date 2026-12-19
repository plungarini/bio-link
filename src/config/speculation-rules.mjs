/**
 * Pages the browser may fetch ahead, so a click is answered from its cache. Prefetch only: a
 * prerendered page would count a visit in the analytics that never happened.
 */
const APPS_PATH = '/evenhub-apps/';
const SAME_TAB = { not: { selector_matches: '[target=_blank], [download]' } };

export const SPECULATION_RULES = {
	prefetch: [
		// The apps list is the main next step from the home page, so it is fetched as soon as the link shows.
		{ where: { and: [{ href_matches: APPS_PATH }, SAME_TAB] }, eagerness: 'eager' },
		// Every other page, such as each app, waits until the pointer is about to use the link.
		{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: APPS_PATH } }, SAME_TAB] }, eagerness: 'moderate' },
	],
};

/** The exact text of the page's block: the CSP allows it by hash (see astro.config.mjs). */
export const SPECULATION_JSON = JSON.stringify(SPECULATION_RULES);
