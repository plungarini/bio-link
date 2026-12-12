import type { AppCatalog, AppListing } from '../apps';

/** Fixed text around the generated app list. */
export interface ListDocument {
	before: string;
	after: string;
	noApps: string;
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
	line: (app: AppListing) => string,
): string {
	const list = apps.length > 0 ? apps.map(line).join('\n') : prose.noApps;
	return `${prose.before}\n${list}\n\n${prose.after}`;
}

/** API text must not be able to start new Markdown lines. */
const inline = (text: string): string => text.replace(/\s+/g, ' ').trim();

function summaryLine(app: AppListing): string {
	return `- [${inline(app.name)}](${app.url}): ${inline(app.tagline)}`;
}

function fullLine(app: AppListing): string {
	const tagline = inline(app.tagline);
	const about = inline(app.about ?? '');
	// Some "about" texts already open with the tagline.
	const text = about.startsWith(tagline) ? about : `${tagline} ${about}`.trim();
	return `- **${inline(app.name)}** (\`${app.packageId}\`): ${text} Listing: ${app.url}`;
}
