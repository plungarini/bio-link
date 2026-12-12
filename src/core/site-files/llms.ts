import { appPagePath, plainDescription, type AppCatalog, type AppListing } from '../apps';

/** Fixed text around the generated app list. */
export interface ListDocument {
	before: string;
	after: string;
	noApps: string;
	/** Absolute URL of the apps page; each app has its own page under it. */
	appsUrl: string;
}

export function buildLlmsTxt(prose: ListDocument, catalog: AppCatalog): string {
	return withAppList(prose, catalog, summaryLine);
}

export function buildLlmsFull(prose: ListDocument, catalog: AppCatalog): string {
	return withAppList(prose, catalog, fullLine);
}

function withAppList(
	prose: ListDocument,
	{ apps }: AppCatalog,
	line: (app: AppListing, pageUrl: string) => string,
): string {
	const lines = apps.map((app) => line(app, appPagePath(prose.appsUrl, app.slug)));
	const list = lines.length > 0 ? lines.join('\n') : prose.noApps;
	return `${prose.before}\n${list}\n\n${prose.after}`;
}

/** API text must not be able to start new Markdown lines. */
const inline = (text: string): string => text.replace(/\s+/g, ' ').trim();

function summaryLine(app: AppListing, pageUrl: string): string {
	return `- [${inline(app.name)}](${app.url}): ${inline(app.tagline)} [Details](${pageUrl})`;
}

function fullLine(app: AppListing, pageUrl: string): string {
	const tagline = inline(app.tagline);
	const about = inline(plainDescription(app.about ?? ''));
	// Some "about" texts already open with the tagline.
	const text = about.startsWith(tagline) ? about : `${tagline} ${about}`.trim();
	return `- **${inline(app.name)}** (\`${app.packageId}\`): ${text} Listing: ${app.url} Page: ${pageUrl}`;
}
