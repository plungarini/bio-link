import { describe, expect, it } from 'vitest';
import { sizedAvatar } from '../../../src/components/github/avatar-url';

describe('sizedAvatar', () => {
	it('adds the size and keeps existing params', () => {
		expect(sizedAvatar('https://avatars.githubusercontent.com/u/1?v=4', 192)).toBe(
			'https://avatars.githubusercontent.com/u/1?v=4&s=192',
		);
	});

	it('replaces an existing size', () => {
		expect(sizedAvatar('https://avatars.githubusercontent.com/u/1?s=40&v=4', 168)).toBe(
			'https://avatars.githubusercontent.com/u/1?s=168&v=4',
		);
	});
});
