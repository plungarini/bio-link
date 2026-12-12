import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearIconCache, iconDataUri } from '../../src/server/og';

const URL_OK = 'https://cdn-pub.evenhub.evenrealities.com/prod/com.x/icons/d6/abc.svg';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M0 0h24v24H0z"/></svg>';
const decode = (uri: string) => Buffer.from(uri.split(',')[1]!, 'base64').toString();

const reply = (body: string, init: ResponseInit = {}) => Promise.resolve(new Response(body, init));
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
	clearIconCache();
	fetchMock = vi.fn(() => reply(SVG));
	vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('iconDataUri', () => {
	it('fetches the icon, recolours currentColor and returns a base64 data URI', async () => {
		const uri = await iconDataUri(URL_OK, '#112233');
		expect(uri).toMatch(/^data:image\/svg\+xml;base64,/);
		expect(decode(uri!)).toContain('fill="#112233"');
		expect(decode(uri!)).not.toContain('currentColor');
		expect(fetchMock.mock.calls[0]![1]).toMatchObject({ redirect: 'error' });
	});

	it('refuses hosts and schemes outside the allow-list without fetching', async () => {
		for (const url of ['https://evil.example.com/a.svg', 'http://cdn-pub.evenhub.evenrealities.com/a.svg', 'nonsense', undefined]) {
			expect(await iconDataUri(url, '#000')).toBeUndefined();
		}
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('gives undefined for an oversize body, a non-svg, active content, an error status or a failure', async () => {
		const bad = [
			SVG + ' '.repeat(70 * 1024),
			'<html>not an svg</html>',
			SVG.replace('<path', '<script>x</script><path'),
			SVG.replace('<path', '<foreignObject/><path'),
			SVG.replace('<path', '<image href="https://evil.example.com/x.png"/><path'),
			SVG.replace('<path', '<use xlink:href="https://evil.example.com/x.svg#a"/><path'),
		];
		for (const body of bad) {
			clearIconCache();
			fetchMock.mockImplementationOnce(() => reply(body));
			expect(await iconDataUri(URL_OK, '#000')).toBeUndefined();
		}
		clearIconCache();
		fetchMock.mockImplementationOnce(() => reply('x', { status: 500 }));
		expect(await iconDataUri(URL_OK, '#000')).toBeUndefined();
		clearIconCache();
		fetchMock.mockRejectedValueOnce(new DOMException('timed out', 'TimeoutError'));
		expect(await iconDataUri(URL_OK, '#000')).toBeUndefined();
	});

	it('serves a repeat from memory, per colour', async () => {
		await iconDataUri(URL_OK, '#000');
		await iconDataUri(URL_OK, '#000');
		expect(fetchMock).toHaveBeenCalledTimes(1);
		await iconDataUri(URL_OK, '#fff');
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('remembers a failure for a minute at most, so a transient error heals', async () => {
		vi.useFakeTimers();
		try {
			fetchMock.mockRejectedValueOnce(new Error('down'));
			expect(await iconDataUri(URL_OK, '#000')).toBeUndefined();
			expect(await iconDataUri(URL_OK, '#000')).toBeUndefined();
			expect(fetchMock).toHaveBeenCalledTimes(1);
			vi.advanceTimersByTime(61_000);
			expect(await iconDataUri(URL_OK, '#000')).toMatch(/^data:image\/svg\+xml/);
			expect(fetchMock).toHaveBeenCalledTimes(2);
		} finally {
			vi.useRealTimers();
		}
	});
});
