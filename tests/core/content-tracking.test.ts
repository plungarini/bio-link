import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import homeLinks from '../../src/config/defaults/home-links.json';
import socialLinks from '../../src/config/defaults/social-links.json';
import {
	EVENT_REGISTRY,
	MAX_EVENT_NAME_LENGTH,
	MAX_EVENT_PROPERTIES,
	appTracking,
	homeLinkSchema,
	homeLinkTracking,
	isKnownEvent,
	socialLinkSchema,
	socialTracking,
	unknownProperties,
} from '../../src/core/content';
import { buildCatalog } from '../../src/core/apps';
import { HUB, snapshot, statsApp } from './fixtures';

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		return statSync(path).isDirectory() ? files(path) : [path];
	});
}

const sources = ['src/components', 'src/client', 'src/pages'].flatMap(files);

/** Every `{ name, keys }` an element or script in the source can send. */
function declared(): { file: string; name: string; keys: string[] }[] {
	const found: { file: string; name: string; keys: string[] }[] = [];
	for (const file of sources) {
		const text = readFileSync(file, 'utf8');
		for (const m of text.matchAll(/'?data-umami-event'?[:=]\s*["']([\w-]+)["']/g)) {
			// Keys on the same element: from this match to the closing of the tag or object.
			const rest = text.slice(m.index, m.index + 600).split(/>|\n\t*\}/)[0] ?? '';
			const keys = [...rest.matchAll(/data-umami-event-([\w-]+)/g)].map((k) => k[1]!);
			found.push({ file, name: m[1]!, keys });
		}
		for (const m of text.matchAll(/umami\??\.track\(\s*'(\w+)'(?:,\s*\{([^}]*)\})?/g)) {
			const keys = [...(m[2] ?? '').matchAll(/(\w+)\s*:/g)].map((k) => k[1]!);
			found.push({ file, name: m[1]!, keys });
		}
	}
	return found;
}

describe('event registry', () => {
	it('names are snake_case and short, and an event has at most three properties', () => {
		for (const [name, keys] of Object.entries(EVENT_REGISTRY)) {
			expect(name).toMatch(/^[a-z]+(_[a-z]+)*$/);
			expect(name.length).toBeLessThanOrEqual(MAX_EVENT_NAME_LENGTH);
			expect(keys.length).toBeLessThanOrEqual(MAX_EVENT_PROPERTIES);
			expect(new Set(keys).size).toBe(keys.length);
			expect(keys).not.toContain('position');
		}
	});

	it('knows its events and rejects other names and keys', () => {
		expect(isKnownEvent('link_click')).toBe(true);
		expect(isKnownEvent('toString')).toBe(false);
		expect(unknownProperties('link_click', ['link', 'position'])).toEqual(['position']);
		expect(unknownProperties('nope', ['a'])).toEqual(['a']);
	});

	it('every event written in a component, page or client script is registered with registered keys', () => {
		const all = declared();
		expect(all.length).toBeGreaterThan(5);
		for (const { file, name, keys } of all) {
			expect(isKnownEvent(name), `${file}: unknown event ${name}`).toBe(true);
			expect(unknownProperties(name, keys), `${file}: ${name} has unknown keys`).toEqual([]);
			expect(keys.length, `${file}: ${name} has too many keys`).toBeLessThanOrEqual(MAX_EVENT_PROPERTIES);
		}
	});

	it('every attribute set built from the default content uses a registered event and keys', () => {
		const [app] = buildCatalog(snapshot(statsApp('a', 'The Void')), [], HUB).apps;
		const sets = [
			...homeLinks.map((link) => homeLinkTracking(homeLinkSchema.parse(link), 'main_links')),
			...socialLinks.map((link) => socialTracking(socialLinkSchema.parse(link))),
			appTracking(app!),
		];
		for (const set of sets) {
			const name = set['data-umami-event']!;
			const keys = Object.keys(set)
				.filter((key) => key !== 'data-umami-event')
				.map((key) => key.replace('data-umami-event-', ''));
			expect(isKnownEvent(name)).toBe(true);
			expect(unknownProperties(name, keys)).toEqual([]);
			expect(keys.length).toBeLessThanOrEqual(MAX_EVENT_PROPERTIES);
			expect(Object.values(set).every((value) => value !== '')).toBe(true);
		}
	});
});
