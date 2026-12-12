import { PERSON } from '../config/person';
import { APPS_PAGE, SITE } from '../config/site';
import type { SiteFacts } from '../core/seo';

const absolute = (path: string) => new URL(path, SITE.url).href;

export const siteFacts: SiteFacts = {
	url: SITE.url,
	language: SITE.language,
	title: SITE.title,
	description: SITE.description,
	email: SITE.email,
	portfolioUrl: SITE.portfolioUrl,
	ogImageUrl: absolute(SITE.ogImage.path),
	ogImageSize: { width: SITE.ogImage.width, height: SITE.ogImage.height },
	appsPath: APPS_PAGE.path,
	avatarUrl: absolute(SITE.avatarPath),
	person: PERSON,
};
