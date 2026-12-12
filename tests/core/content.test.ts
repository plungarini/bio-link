import { describe, expect, it, vi } from 'vitest';
import homeLinks from '../../src/config/defaults/home-links.json';
import socialLinks from '../../src/config/defaults/social-links.json';
import { buildCatalog } from '../../src/core/apps';
import {
	appTracking,
	homeLinkSchema,
	homeLinkTracking,
	linkAttributes,
	parseSiteContent,
	socialLinkSchema,
	socialTracking,
	type SiteContent,
} from '../../src/core/content';
import { HUB, snapshot, statsApp } from './fixtures';

const home = homeLinks.map((link) => homeLinkSchema.parse(link));
const social = socialLinks.map((link) => socialLinkSchema.parse(link));
const fallback: SiteContent = { homeLinks: home, socialLinks: social, appOverrides: [{ packageId: 'x' }] };

describe('parseSiteContent', () => {
	it('keeps the fallback for missing keys without reporting them', () => {
		const onInvalid = vi.fn();
		expect(parseSiteContent({}, fallback, onInvalid)).toEqual(fallback);
		expect(onInvalid).not.toHaveBeenCalled();
	});

	it('falls back key by key and reports the reason', () => {
		const onInvalid = vi.fn();
		const result = parseSiteContent(
			{ homeLinks: 'not json', socialLinks: '{}', appOverrides: '[]' },
			fallback,
			onInvalid,
		);
		expect(result).toEqual({ ...fallback, appOverrides: [] });
		expect(onInvalid.mock.calls.map(([key]) => key)).toEqual(['homeLinks', 'socialLinks']);
	});

	it('rejects a whole list when one item has an unsafe url', () => {
		const items = [social[0], { ...social[1], url: 'javascript:alert(1)' }];
		const result = parseSiteContent({ socialLinks: JSON.stringify(items) }, fallback);
		expect(result.socialLinks).toBe(fallback.socialLinks);
	});
});

describe('linkAttributes', () => {
	it('opens web links in a new tab', () => {
		expect(linkAttributes('https://a.it')).toEqual({ target: '_blank', rel: 'noopener' });
		expect(linkAttributes('http://a.it', true)).toEqual({ target: '_blank', rel: 'sponsored noopener' });
	});

	it('leaves mail and site links alone', () => {
		expect(linkAttributes('mailto:a@b.it')).toEqual({});
		expect(linkAttributes('/evenhub-apps/')).toEqual({});
	});
});

describe('tracking attributes', () => {
	it('matches the old home link markup', () => {
		expect(home.map((link, i) => homeLinkTracking(link, i + 1, 'main_links')).slice(0, 2)).toEqual([
			{
				'data-umami-event': 'link_click',
				'data-umami-event-link': 'github',
				'data-umami-event-category': 'code',
				'data-umami-event-position': '1',
				'data-umami-event-location': 'main_links',
			},
			{
				'data-umami-event': 'project_click',
				'data-umami-event-project': 'portfolio',
				'data-umami-event-position': '2',
				'data-umami-event-location': 'main_links',
				'data-umami-event-destination-type': 'demo',
			},
		]);
	});

	it('tracks the mail link as a contact', () => {
		expect(social.map((link, i) => socialTracking(link, i + 1)).slice(0, 2)).toEqual([
			{
				'data-umami-event': 'link_click',
				'data-umami-event-link': 'twitter',
				'data-umami-event-category': 'social',
				'data-umami-event-position': '1',
				'data-umami-event-location': 'social',
			},
			{
				'data-umami-event': 'contact_click',
				'data-umami-event-method': 'email',
				'data-umami-event-position': '2',
				'data-umami-event-location': 'social',
			},
		]);
	});

	it('tracks an app by its slug', () => {
		const [app] = buildCatalog(snapshot(statsApp('a', 'The Void')), [], HUB).apps;
		expect(appTracking(app!, 7)).toEqual({
			'data-umami-event': 'project_click',
			'data-umami-event-project': 'the-void',
			'data-umami-event-position': '7',
			'data-umami-event-location': 'apps_grid',
			'data-umami-event-destination-type': 'product',
		});
	});
});

describe('remote URLs', () => {
	it.each(['javascript:alert(1)', '//evil.com', '/\\evil.com'])('rejects %s', (url) => {
		const link = { id: 'a', icon: 'link', label: 'A', url };
		expect(socialLinkSchema.safeParse(link).success).toBe(false);
	});
});
