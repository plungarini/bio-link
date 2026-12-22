import { afterEach, describe, expect, it, vi } from 'vitest';
import { primeBeforeListening } from '../../src/server/node/warm-up.mjs';

const STARTING = Symbol.for('site.starting');
const starting = () => (globalThis as Record<symbol, unknown>)[STARTING];

afterEach(() => vi.restoreAllMocks());

describe('primeBeforeListening', () => {
	it('renders both pages through the listener on a private port', async () => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const paths: string[] = [];
		await primeBeforeListening((req, res) => {
			paths.push(req.url ?? '');
			res.end('ok');
		});
		expect(paths.sort()).toEqual(['/', '/evenhub-apps/']);
	});

	it('tells the data cache the server is starting while it runs, and no longer after', async () => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const seen: unknown[] = [];
		await primeBeforeListening((_req, res) => {
			seen.push(starting());
			res.end('ok');
		});
		expect(seen).toEqual([true, true]);
		expect(starting()).toBeUndefined();
	});

	it('logs how long each page took', async () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		await primeBeforeListening((_req, res) => res.end('ok'));
		expect(log).toHaveBeenCalledWith(expect.stringMatching(/^\[warm-up\] done in \d+ ms \(.*\/evenhub-apps\/ \d+.*\), up \d+ ms$/));
	});

	it('logs the process uptime at the end of the warm-up', async () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(process, 'uptime').mockReturnValue(12.345);
		await primeBeforeListening((_req, res) => res.end('ok'));
		expect(log).toHaveBeenCalledWith(expect.stringMatching(/, up 12345 ms$/));
	});

	it('gives up on a page that never answers, warns, and never rejects', async () => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		await expect(primeBeforeListening(() => {}, 30)).resolves.toBeUndefined();
		expect(warn).toHaveBeenCalledWith('[warm-up] / did not answer');
		expect(starting()).toBeUndefined();
	});
});
