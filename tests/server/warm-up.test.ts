import { afterEach, describe, expect, it, vi } from 'vitest';
import { primeBeforeListening } from '../../src/server/node/warm-up.mjs';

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

	it('stops at its budget when a page hangs, and never rejects', async () => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const started = performance.now();
		await expect(primeBeforeListening(() => {}, 50)).resolves.toBeUndefined();
		expect(performance.now() - started).toBeLessThan(2000);
	});
});
