import { SITE } from '../config/site';
import { createAppPageLoader } from './pages/app';
import { createAppsPageLoader } from './pages/apps';
import { createCatalogLoader } from './pages/catalog';
import { createHomePageLoader } from './pages/home';
import { contentRepository, githubRepository, statsRepository } from './services';

const sources = {
	content: contentRepository,
	stats: statsRepository,
	github: githubRepository,
	hubUrl: SITE.hubCatalogueUrl,
};

export const loadHomePage = createHomePageLoader(sources);
export const loadAppPage = createAppPageLoader(sources);
export const loadAppsPage = createAppsPageLoader(sources);
export const loadCatalog = createCatalogLoader(sources);
