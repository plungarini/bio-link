import { appPagePath, parseDescription, type AppCatalog, type AppListing } from '../apps';
import { categoryText, inline, markdownUrl, safeLine, tagsText } from './app-text';

/** What the Markdown pages say about the site. */
export interface MarkdownSite {
	name: string;
	summary: string;
	/** Plain answer to who, what, where and how to reach: one short paragraph. */
	about: string;
	role: string;
	location: string;
	email: string;
	/** Absolute URL of the home page, with a trailing slash. */
	homeUrl: string;
	portfolioUrl: string;
	/** Absolute URL of the apps page, with a trailing slash. */
	appsUrl: string;
	appsHeading: string;
	appsIntro: string;
}

export interface MarkdownLink {
	label: string;
	url: string;
}

const join = (blocks: Array<string | false | undefined>): string =>
	`${blocks.filter(Boolean).join('\n\n')}\n`;

const bullets = (lines: Array<string | false | undefined>): string =>
	lines.filter(Boolean).map((line) => `- ${line}`).join('\n');

function appItem(site: MarkdownSite, app: AppListing): string {
	const page = appPagePath(site.appsUrl, app.slug);
	return `- [${inline(app.name)}](${markdownUrl(page)}): ${inline(app.tagline)}`;
}

function appList(site: MarkdownSite, { apps }: AppCatalog): string {
	return apps.length > 0 ? apps.map((app) => appItem(site, app)).join('\n') : `- [Even Hub apps](${site.appsUrl})`;
}

/** /index.md */
export function buildHomeMarkdown(site: MarkdownSite, catalog: AppCatalog, links: MarkdownLink[]): string {
	return join([
		`# ${inline(site.name)}`,
		`> ${inline(site.summary)}`,
		inline(site.about),
		bullets([
			`Role: ${inline(site.role.replace(/^\/+\s*/, ''))}`,
			`Location: ${inline(site.location)}`,
			`Page: ${site.homeUrl}`,
			`Portfolio: ${site.portfolioUrl}`,
		]),
		`## ${inline(site.appsHeading)}`,
		`[All apps](${markdownUrl(site.appsUrl)})`,
		appList(site, catalog),
		'## Contact',
		bullets([
			`[Email](mailto:${site.email})`,
			// The address is listed once, above; a mailto social link would repeat it.
			...links.filter((link) => !link.url.startsWith('mailto:')).map((link) => `[${inline(link.label)}](${link.url})`),
		]),
	]);
}

/** /evenhub-apps/index.md */
export function buildAppsMarkdown(site: MarkdownSite, catalog: AppCatalog): string {
	return join([
		`# ${inline(site.appsHeading)}`,
		`> ${inline(site.appsIntro)}`,
		`Page: ${site.appsUrl}`,
		appList(site, catalog),
	]);
}

/** One block of the store text; a heading is one line the builder writes itself. */
function descriptionBlocks(app: AppListing): string[] {
	return parseDescription(app.about ?? '').flatMap(({ heading, paragraphs }) => [
		...(heading ? [`## ${inline(heading)}`] : []),
		...paragraphs.map(safeLine).filter(Boolean),
	]);
}

function statLines({ stats }: AppListing): string[] {
	const counts = [
		['Likes', stats.likes],
		['Installs', stats.installs],
		['Weekly users', stats.weeklyUsers],
	] as const;
	return counts.flatMap(([label, count]) => (count ? [`${label}: ${count}`] : []));
}

/** /evenhub-apps/<slug>/index.md */
export function buildAppMarkdown(site: MarkdownSite, app: AppListing): string {
	const page = appPagePath(site.appsUrl, app.slug);
	const about = descriptionBlocks(app);
	return join([
		`# ${inline(app.name)}`,
		`> ${inline(app.tagline)}`,
		...about,
		'## Details',
		bullets([
			`Page: ${page}`,
			`Listing: ${app.url}`,
			app.website && `Website: ${app.website}`,
			`Package: ${inline(app.packageId)}`,
			categoryText(app).replace(/\.$/, ''),
			tagsText(app).replace(/\.$/, ''),
			...statLines(app),
			app.updatedAt && `Updated: ${inline(app.updatedAt)}`,
			`All apps: ${markdownUrl(site.appsUrl)}`,
		]),
	]);
}

/** Body of the Markdown page of a slug the catalog does not have. */
export const NOT_FOUND_MARKDOWN = '# Not found\n\nThis page does not exist.\n';
export const UNAVAILABLE_MARKDOWN = '# Temporarily unavailable\n\nTry again in a few minutes.\n';
