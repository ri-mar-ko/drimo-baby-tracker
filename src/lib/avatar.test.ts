import { describe, expect, it } from 'vitest';
import { avatarEmoji, dataUrlBytes, squareCrop } from './avatar';

describe('avatar', () => {
	it('crops the centred square of a portrait and a landscape photo', () => {
		expect(squareCrop(3000, 4000)).toEqual({ sx: 0, sy: 500, size: 3000 });
		expect(squareCrop(4000, 3000)).toEqual({ sx: 500, sy: 0, size: 3000 });
		expect(squareCrop(256, 256)).toEqual({ sx: 0, sy: 0, size: 256 });
	});

	it('measures the bytes behind a base64 data URL', () => {
		// "abc" → YWJj, "ab" → YWI=, "a" → YQ==
		expect(dataUrlBytes('data:image/jpeg;base64,YWJj')).toBe(3);
		expect(dataUrlBytes('data:image/jpeg;base64,YWI=')).toBe(2);
		expect(dataUrlBytes('data:image/jpeg;base64,YQ==')).toBe(1);
	});

	it('reads an emoji avatar and ignores photos', () => {
		expect(avatarEmoji('emoji:🐣')).toBe('🐣');
		expect(avatarEmoji('data:image/jpeg;base64,YWJj')).toBeNull();
		expect(avatarEmoji(undefined)).toBeNull();
	});
});
