import { describe, expect, it } from 'vitest';
import { isProbePath } from '../../src/server/node/probe-path.mjs';

describe('isProbePath', () => {
	it.each(['/.env', '/.env.staging', '/qa/.env', '/.git/config', '/info.php', '/phpinfo.php?x=1', '/a/b.ASPX', '/dump.sql', '/.aws/credentials'])(
		'treats %s as a scanner probe',
		(url) => expect(isProbePath(url)).toBe(true),
	);

	it.each(['/', '/faq/', '/.well-known/security.txt', '/.well-known/ard.json', '/robots.txt', '/og.jpg', '/_astro/a.b.css', '/nope/', '/index.md', '/site.webmanifest', '/feed.json'])(
		'leaves %s to the site',
		(url) => expect(isProbePath(url)).toBe(false),
	);
});
