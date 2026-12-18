import { describe, expect, it } from 'vitest';
import { UMAMI, UMAMI_BEACON, UMAMI_LOADER, UMAMI_RELEASE } from '../../src/config/umami-loader.mjs';

/** Runs the loader against a stub window and document, and returns what it set up. Nothing is sent. */
function run() {
	const attrs: Record<string, string> = {};
	const win: Record<string, unknown> = {};
	const el = {
		setAttribute: (key: string, value: string) => (attrs[key] = value),
		src: '',
		async: false,
	};
	const appended: unknown[] = [];
	const doc = { createElement: () => el, head: { appendChild: (node: unknown) => appended.push(node) } };
	new Function('window', 'document', UMAMI_LOADER)(win, doc);
	return { attrs, win, el, appended };
}

describe('analytics loader, run on a stub page', () => {
	it('starts the tracker with the documented config object and the host', () => {
		expect(run().win['umamiConfig']).toEqual({ websiteId: UMAMI.websiteId, hostUrl: UMAMI_BEACON });
	});

	it('tags the site, so one shared website can be filtered per site', () => {
		expect(run().attrs['data-tag']).toBe('bio-link');
	});

	it('turns on the free options and keeps the old ones', () => {
		expect(run().attrs).toMatchObject({
			'data-website-id': UMAMI.websiteId,
			'data-domains': UMAMI.domains,
			'data-do-not-track': 'true',
			'data-performance': 'true',
			'data-exclude-hash': 'true',
			'data-errors': 'true',
			'data-environment': 'production',
			'data-release': UMAMI_RELEASE,
		});
		expect(UMAMI_RELEASE).toMatch(/^\d{4}-\d{2}-\d{2}-[0-9a-f]{8}$/);
	});

	it('appends exactly one script with the fixed address', () => {
		const { el, appended } = run();
		expect(appended).toHaveLength(1);
		expect(el.src).toBe(UMAMI.src);
	});
});
