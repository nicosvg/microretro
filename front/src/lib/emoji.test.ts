import { describe, expect, test } from 'vitest';
import {
	DEFAULT_ACTIVE_EMOJIS,
	EMOJI_POOL,
	PINNED_EMOJIS,
	emojiPoolIndex,
	isAllowedEmoji,
	lastMonths
} from '@domain/emoji';

describe('emoji pool', () => {
	test('has no duplicates', () => {
		const emojis = EMOJI_POOL.map((e) => e.emoji);
		expect(new Set(emojis).size).toBe(emojis.length);
	});

	test('default active set is 20 emoji, all in the pool, pinned included', () => {
		expect(DEFAULT_ACTIVE_EMOJIS.length).toBe(20);
		for (const emoji of DEFAULT_ACTIVE_EMOJIS) expect(isAllowedEmoji(emoji)).toBe(true);
		for (const emoji of PINNED_EMOJIS) expect(DEFAULT_ACTIVE_EMOJIS).toContain(emoji);
	});

	test('unknown emoji is rejected and sorts last', () => {
		expect(isAllowedEmoji('🦄')).toBe(false);
		expect(emojiPoolIndex('🦄')).toBe(EMOJI_POOL.length);
	});
});

describe('lastMonths', () => {
	test('returns months oldest first across a year boundary', () => {
		expect(lastMonths(new Date(Date.UTC(2026, 1, 15)), 3)).toEqual([
			'2025-12',
			'2026-01',
			'2026-02'
		]);
	});
});
