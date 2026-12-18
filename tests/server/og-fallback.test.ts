import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { fallbackCard } from '../../src/server/og';

describe('share card fallback', () => {
	it.each(['home', 'apps'] as const)('answers 200 with the %s card bytes, not a redirect', async (kind) => {
		const res = fallbackCard(kind);
		expect(res.status).toBe(200);
		expect(res.headers.get('Location')).toBeNull();
		expect(res.headers.get('Content-Type')).toBe('image/jpeg');
		expect(res.headers.get('Cache-Control')).toContain('max-age');
		const { format, width, height } = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
		expect({ format, width, height }).toEqual({ format: 'jpeg', width: 1200, height: 630 });
	});
});
