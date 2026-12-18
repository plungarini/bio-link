import { describe, expect, it } from 'vitest';
import { markdownTwin, varyOnAccept } from '../../src/server/negotiate';

const twin = (path: string, accept: string | null, method = 'GET') => markdownTwin(method, path, accept);

describe('markdownTwin', () => {
	it('answers an agent that asks for Markdown with the twin of the page', () => {
		expect(twin('/', 'text/markdown')).toBe('/index.md');
		expect(twin('/evenhub-apps/', 'text/markdown, text/html;q=0.8')).toBe('/evenhub-apps/index.md');
		expect(twin('/evenhub-apps/birdie/', 'text/markdown;q=0.9, */*;q=0.1')).toBe('/evenhub-apps/birdie/index.md');
	});

	it('keeps browsers on the page: HTML first, wildcards, or no Accept header', () => {
		expect(twin('/', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8')).toBeUndefined();
		expect(twin('/', '*/*')).toBeUndefined();
		expect(twin('/', 'text/html, text/markdown;q=0.5')).toBeUndefined();
		expect(twin('/', 'text/markdown;q=0')).toBeUndefined();
		expect(twin('/', null)).toBeUndefined();
	});

	it('only changes pages that have a twin, and only for GET and HEAD', () => {
		expect(twin('/robots.txt', 'text/markdown')).toBeUndefined();
		expect(twin('/evenhub-apps/birdie/index.md', 'text/markdown')).toBeUndefined();
		expect(twin('/', 'text/markdown', 'POST')).toBeUndefined();
		expect(twin('/', 'text/markdown', 'HEAD')).toBe('/index.md');
	});
});

describe('varyOnAccept', () => {
	it('marks pages with a twin and leaves other answers alone', () => {
		const page = new Headers({ Vary: 'Accept-Encoding' });
		varyOnAccept(page, '/');
		expect(page.get('Vary')).toBe('Accept-Encoding, Accept');
		const file = new Headers();
		varyOnAccept(file, '/sitemap.xml');
		expect(file.has('Vary')).toBe(false);
	});
});
