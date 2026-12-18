import { describe, expect, it } from 'vitest';
import { GET as getArd } from '../../src/pages/.well-known/ard.json';
import { GET as getRobots } from '../../src/pages/robots.txt';
import { SITE } from '../../src/config/site';
import { ARD_PATH } from '../../src/core/site-files';
import { applySecurityHeaders, isPlatformOnlyHost, markdownTwin } from '../../src/server';
import securityHeaders from '../../src/server/security-headers.json';

const run = async (route: typeof getRobots) => (route as unknown as () => Response)();
const robots = await (await run(getRobots)).text();

/** Search, answer and user-fetch crawlers that must stay explicitly allowed (G1). */
const SEARCH_AND_ANSWER = [
	'OAI-SearchBot',
	'ChatGPT-User',
	'Claude-SearchBot',
	'Claude-User',
	'PerplexityBot',
	'Googlebot',
	'Bingbot',
	'Applebot',
	'DuckAssistBot',
	'MistralAI-User',
	'meta-externalfetcher',
];
/** Training controls: the file states an open policy (Content-Signal ai-train=yes), so none may be disallowed. */
const TRAINING = ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'Amazonbot'];

describe('crawler access in robots.txt (G1)', () => {
	it.each([...SEARCH_AND_ANSWER, ...TRAINING])('gives %s a group of its own that allows everything', (bot) => {
		expect(robots).toContain(`User-agent: ${bot}\nAllow: /`);
	});

	it('never disallows anything and states the open content signal', () => {
		expect(robots).not.toMatch(/^Disallow:\s*\S/im);
		expect(robots).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes');
	});

	it('links the sitemap and the ARD manifest', () => {
		expect(robots).toContain(`Sitemap: ${SITE.url}/sitemap.xml`);
		expect(robots).toContain(`Agentmap: ${SITE.url}${ARD_PATH}`);
	});

	it('serves robots.txt as plain text', async () => {
		expect((await run(getRobots)).headers.get('content-type')).toMatch(/^text\/plain/);
	});
});

describe('nothing blocks the crawlers (G1)', () => {
	it('sets no X-Robots-Tag and no restrictive CSP directive by default', () => {
		const headers = new Headers();
		applySecurityHeaders(headers);
		expect(headers.has('X-Robots-Tag')).toBe(false);
		expect(Object.keys(securityHeaders).map((name) => name.toLowerCase())).not.toContain('x-robots-tag');
		const csp = headers.get('Content-Security-Policy') ?? '';
		expect(csp).not.toMatch(/default-src|script-src|sandbox/);
	});

	it('hides only the platform hosts, never the real domain, even with a forged forwarded host', () => {
		const real = new Headers({ host: SITE.host });
		const forged = new Headers({ host: 'x.hosted.app', 'x-forwarded-host': SITE.host });
		expect(isPlatformOnlyHost(real)).toBe(false);
		expect(isPlatformOnlyHost(forged)).toBe(false);
		expect(isPlatformOnlyHost(new Headers({ host: 'bio-link--p.us-central1.hosted.app' }))).toBe(true);
	});
});

describe('discovery files and Markdown negotiation (G6)', () => {
	it('serves the ARD manifest with a JSON type', async () => {
		const res = await run(getArd as typeof getRobots);
		expect(res.headers.get('content-type')).toMatch(/json/);
		expect((await res.json()).entries.length).toBeGreaterThan(0);
	});

	it('answers Accept: text/markdown with the twin, as AI agents send it', () => {
		expect(markdownTwin('GET', '/', 'text/markdown')).toBe('/index.md');
		expect(markdownTwin('GET', '/', 'text/markdown, text/html;q=0.5')).toBe('/index.md');
		expect(markdownTwin('GET', '/', 'text/html,*/*;q=0.8')).toBeUndefined();
	});
});
