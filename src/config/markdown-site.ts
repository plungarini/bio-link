import type { MarkdownSite } from '../core/site-files';
import { ABOUT, SUMMARY } from './llms-prose';
import { APPS_PAGE, SITE } from './site';

/** What the Markdown twins of the pages say about the site; the app list is never written here. */
export const MARKDOWN_SITE: MarkdownSite = {
	name: SITE.name,
	summary: SUMMARY,
	about: ABOUT,
	role: SITE.role,
	location: SITE.location,
	email: SITE.email,
	homeUrl: `${SITE.url}/`,
	portfolioUrl: SITE.portfolioUrl,
	appsUrl: new URL(APPS_PAGE.path, SITE.url).href,
	appsHeading: APPS_PAGE.heading,
	appsIntro: APPS_PAGE.intro,
};
