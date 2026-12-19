import { describe, expect, it } from 'vitest';
import { APPS_PAGE, SITE } from '../../src/config/site';
import { appImageAlt, ogImageTags } from '../../src/core/seo';

const image = { url: 'https://a.test/og.jpg', width: 1200, height: 630, alt: 'Alt', type: 'image/jpeg' };

describe('ogImageTags', () => {
	it('emits the image, secure url, type, size and alt', () => {
		expect(ogImageTags(image)).toEqual([
			['og:image', 'https://a.test/og.jpg'],
			['og:image:secure_url', 'https://a.test/og.jpg'],
			['og:image:type', 'image/jpeg'],
			['og:image:width', '1200'],
			['og:image:height', '630'],
			['og:image:alt', 'Alt'],
		]);
	});

	it('leaves out secure_url for a non-https url', () => {
		const names = ogImageTags({ ...image, url: 'http://localhost/og.jpg' }).map(([name]) => name);
		expect(names).not.toContain('og:image:secure_url');
		expect(names).toContain('og:image:type');
	});

	it('is configured as jpeg for every share image', () => {
		expect(SITE.ogImage.type).toBe('image/jpeg');
		expect(APPS_PAGE.ogImage.type).toBe('image/jpeg');
	});
});

describe('appImageAlt', () => {
	it('names the app, its tagline and what the card shows', () => {
		const alt = appImageAlt({ name: 'Birdie', tagline: 'Golf scores on your glasses.' });
		expect(alt).toContain('Birdie');
		expect(alt).toContain(': Golf scores on your glasses.');
		expect(alt).toContain('icon, name and tagline');
	});

	it('works without a tagline', () => {
		expect(appImageAlt({ name: 'Birdie' })).not.toContain(': ');
	});
});
