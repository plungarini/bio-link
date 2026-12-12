import { describe, expect, it } from 'vitest';
import {
	buildHumansTxt,
	buildManifest,
	buildRobotsTxt,
	buildSecurityTxt,
	NAMED_CRAWLERS,
} from '../../src/core/site-files';

describe('robots.txt', () => {
	const text = buildRobotsTxt({ siteUrl: 'https://a.it', contentSignal: 'search=yes' });

	it('keeps the wildcard group and the sitemap from the given URL', () => {
		expect(text).toContain('User-agent: *\nContent-Signal: search=yes\nAllow: /');
		expect(text).toContain('Sitemap: https://a.it/sitemap.xml');
	});

	it('allows each named crawler explicitly', () => {
		for (const bot of NAMED_CRAWLERS) expect(text).toContain(`User-agent: ${bot}\nAllow: /`);
		expect(NAMED_CRAWLERS).toHaveLength(12);
	});

	it('leaves the signal out when none is given', () => {
		expect(buildRobotsTxt({ siteUrl: 'https://a.it' })).not.toContain('Content-Signal');
	});
});

describe('security.txt', () => {
	it('expires within a year of the request, rolling with it', () => {
		const now = new Date('2026-12-12T00:00:00Z');
		const text = buildSecurityTxt({ email: 'a@b.it', siteUrl: 'https://a.it', now });
		const expires = new Date(/Expires: (.+)/.exec(text)![1]!);
		expect(expires.getTime() - now.getTime()).toBeLessThanOrEqual(365 * 86_400_000);
		expect(text).toContain('Contact: mailto:a@b.it');
		expect(text).toContain('Preferred-Languages: en');
		expect(text).toContain('Canonical: https://a.it/.well-known/security.txt');
		const later = buildSecurityTxt({ email: 'a@b.it', siteUrl: 'https://a.it', now: new Date('2027-03-01T00:00:00Z') });
		expect(later).not.toBe(text);
	});
});

describe('humans.txt', () => {
	it('states the config facts and drops the role comment marker', () => {
		const text = buildHumansTxt({
			name: 'N',
			role: '// dev',
			location: 'Here',
			email: 'a@b.it',
			siteUrl: 'https://a.it',
			portfolioUrl: 'https://p.it',
			tools: ['Astro'],
		});
		expect(text).toContain('Name: N\nRole: dev\nContact: a@b.it\nLocation: Here');
		expect(text).toContain('Tools: Astro');
	});
});

describe('manifest', () => {
	it('carries start_url, id, lang, description and the colours', () => {
		const manifest = buildManifest({
			name: 'N',
			shortName: 'n',
			description: 'D',
			colors: { light: '#fff', dark: '#000' },
			icons: [],
		});
		expect(manifest).toMatchObject({
			id: '/',
			start_url: '/',
			lang: 'en',
			description: 'D',
			theme_color: '#fff',
			background_color: '#fff',
			color_scheme_dark: { theme_color: '#000', background_color: '#000' },
		});
	});
});
