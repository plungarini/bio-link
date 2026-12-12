import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildCatalog } from '../../src/core/apps';
import { clearIconCache, renderAppCard, renderAppsCard } from '../../src/server/og';
import { snapshot, statsApp } from '../core/fixtures';

const ICON_URL = 'https://cdn-pub.evenhub.evenrealities.com/prod/com.x/icons/d6/abc.svg';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="currentColor"/></svg>';
const HUB = 'https://hub.evenrealities.com/catalogue/';

const catalog = (...extras: Parameters<typeof statsApp>[2][]) =>
	buildCatalog(snapshot(...extras.map((extra, i) => statsApp(`p${i}`, `App ${i}`, extra))), [], HUB).apps;

beforeEach(() => clearIconCache());
afterEach(() => vi.unstubAllGlobals());

describe('cards from the live icon URL', () => {
	it('draws an app card with its remote icon, and differently from the letter tile', async () => {
		const fetchMock = vi.fn(() => Promise.resolve(new Response(SVG)));
		vi.stubGlobal('fetch', fetchMock);
		const [withIcon] = catalog({ iconUrl: ICON_URL });
		const jpeg = await renderAppCard(withIcon!);
		expect((await sharp(jpeg).metadata()).width).toBe(1200);
		expect(fetchMock).toHaveBeenCalledOnce();

		vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('down'))));
		clearIconCache();
		const letter = await renderAppCard(withIcon!);
		expect((await sharp(letter).metadata()).height).toBe(630);
		expect(letter.equals(jpeg)).toBe(false);
	});

	it('draws the apps list when one icon fails and the others load', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn((url: string) => (url.endsWith('bad.svg') ? Promise.reject(new Error('down')) : Promise.resolve(new Response(SVG)))),
		);
		const apps = catalog({ iconUrl: ICON_URL }, { iconUrl: ICON_URL.replace('abc', 'bad') }, {});
		const jpeg = await renderAppsCard(apps);
		expect((await sharp(jpeg).metadata()).height).toBe(630);
	});
});
