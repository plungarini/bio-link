import { appPagePath, type AppCatalog, type AppListing } from '../apps';
import { appParagraph, categoryText, inline, markdownUrl, safeLine, tagsText, topics } from './app-text';

/** Fixed text around the generated app list. */
export interface ListDocument {
	before: string;
	after: string;
	noApps: string;
	/** Absolute URL of the apps page; each app has its own page under it. */
	appsUrl: string;
}

/** A live social profile, listed as a contact. */
export interface SocialContact {
	label: string;
	url: string;
}

/** Where the live social profiles go in the fixed text. */
export const SOCIAL_SLOT = '{{social}}';

export function buildLlmsTxt(prose: ListDocument, catalog: AppCatalog, social: SocialContact[] = []): string {
	return fillSocial(withAppList(prose, catalog, '\n', summaryLine), social);
}

export function buildLlmsFull(prose: ListDocument, catalog: AppCatalog, social: SocialContact[] = []): string {
	return fillSocial(withAppList(prose, catalog, '\n\n', fullSection), social);
}

function fillSocial(text: string, social: SocialContact[]): string {
	const profiles = social.filter(({ url }) => /^https?:/.test(url));
	const lines = profiles.map(({ label, url }) => `- [${inline(label)}](${url})`).join('\n');
	return text.split(`\n${SOCIAL_SLOT}`).join(lines && `\n${lines}`).split(SOCIAL_SLOT).join('');
}

function withAppList(
	prose: ListDocument,
	{ apps }: AppCatalog,
	separator: string,
	entry: (app: AppListing, pageUrl: string) => string,
): string {
	const entries = apps.map((app) => entry(app, appPagePath(prose.appsUrl, app.slug)));
	const list = entries.length > 0 ? entries.join(separator) : prose.noApps;
	return `${prose.before}\n${list}\n\n${prose.after}`;
}

/** The app's own page is the primary link; the hub listing and the Markdown twin follow. */
function summaryLine(app: AppListing, pageUrl: string): string {
	const extra = topics(app);
	const tagline = inline(app.tagline);
	return `- [${inline(app.name)}](${pageUrl}): ${tagline}${extra && ` ${extra}`} Listing: ${app.url}${app.website ? ` Website: ${app.website}` : ''} [Markdown](${markdownUrl(pageUrl)})`;
}

function fullSection(app: AppListing, pageUrl: string): string {
	const facts = [
		`- Page: ${pageUrl}`,
		`- Markdown: ${markdownUrl(pageUrl)}`,
		`- Listing: ${app.url}`,
		app.website && `- Website: ${app.website}`,
		`- Package: ${inline(app.packageId)}`,
		categoryText(app) && `- ${categoryText(app).replace(/\.$/, '')}`,
		tagsText(app) && `- ${tagsText(app).replace(/\.$/, '')}`,
	].filter(Boolean);
	return [`### ${inline(app.name)}`, safeLine(appParagraph(app)), facts.join('\n')]
		.filter(Boolean)
		.join('\n\n');
}
