import { APP_OG } from '../../config/og';
import { OG_ICONS } from '../../config/og-icons';
import { SITE } from '../../config/site';
import { buildAppsOgTree, buildHomeOgTree } from '../../core/og';
import type { AppCatalog } from '../../core/apps';
import type { SocialLink } from '../../core/content';
import { avatar, grain } from './assets';
import { iconDataUri } from './remote-icon';
import { renderAppOg, renderOgTree } from './render';

const drawn = (svg: string, color: string = APP_OG.title) =>
	`data:image/svg+xml;base64,${Buffer.from(svg.replaceAll('currentColor', color)).toString('base64')}`;

const linkIcon = drawn(OG_ICONS.link!, APP_OG.link);

/** The home page card as a JPEG. */
export function renderHomeCard(socialLinks: SocialLink[]): Promise<Buffer> {
	const socials = socialLinks
		.filter((link) => link.enabled && OG_ICONS[link.icon])
		.map((link) => ({ id: link.id, icon: drawn(OG_ICONS[link.icon]!) }));
	return renderOgTree(
		buildHomeOgTree({ name: SITE.name, role: SITE.role, avatar, grain, address: SITE.host, linkIcon, socials }),
	);
}

/** The apps list card, one tile per app in the catalog. */
export async function renderAppsCard(apps: AppCatalog['apps']): Promise<Buffer> {
	const icons = await Promise.all(apps.map((app) => iconDataUri(app.iconUrl, APP_OG.title)));
	return renderOgTree(
		buildAppsOgTree({
			avatar,
			grain,
			address: SITE.host,
			linkIcon,
			apps: apps.map((app, index) => ({ name: app.name, icon: icons[index] })),
		}),
	);
}

/** The card of one app. */
export async function renderAppCard(app: AppCatalog['apps'][number]): Promise<Buffer> {
	return renderAppOg({
		name: app.name,
		tagline: app.tagline,
		color: APP_OG.pastel[app.color],
		icon: await iconDataUri(app.iconUrl, APP_OG.ink),
		address: SITE.host,
		linkIcon,
		grain,
	});
}
