import { describe, expect, it } from 'vitest';
import { applySecurityHeaders, isPlatformOnlyHost } from '../../src/server/security-headers';

const hidden = (headers: Record<string, string>) => isPlatformOnlyHost(new Headers(headers));

describe('isPlatformOnlyHost', () => {
	it('hides the platform domains', () => {
		expect(hidden({ host: 'bio--x.europe-west4.hosted.app' })).toBe(true);
		expect(hidden({ host: 'internal', 'x-forwarded-host': 'bio-abc.a.run.app:443' })).toBe(true);
	});

	it('never hides the canonical host, whatever else is claimed', () => {
		const canonical = 'bio.pietro.lungarini.it';
		expect(hidden({ host: canonical, 'x-forwarded-host': 'evil.run.app' })).toBe(false);
		expect(hidden({ host: 'a.run.app', 'x-forwarded-host': `evil.run.app, ${canonical}` })).toBe(
			false,
		);
		expect(hidden({ host: 'a.run.app', 'x-forwarded-host': 'BIO.pietro.lungarini.it:443' })).toBe(
			false,
		);
	});

	it('leaves unknown hosts indexable', () => {
		expect(hidden({ host: 'example.com' })).toBe(false);
		expect(hidden({})).toBe(false);
	});
});

describe('applySecurityHeaders', () => {
	it('keeps the policy a page already has and fills in the other headers', () => {
		const headers = new Headers({ 'Content-Security-Policy': "default-src 'none'" });
		applySecurityHeaders(headers);
		expect(headers.get('Content-Security-Policy')).toBe("default-src 'none'");
		expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
	});

	it('gives a response without a policy the baseline', () => {
		const headers = new Headers();
		applySecurityHeaders(headers);
		expect(headers.get('Strict-Transport-Security')).toBe('max-age=63072000; includeSubDomains');
		expect(headers.get('Content-Security-Policy')).toBe(
			"frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
		);
		expect(headers.get('Permissions-Policy')).toContain('camera=()');
		expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
		expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
	});
});
