import type { EmojiRepository } from "../ports/EmojiRepository";
import type { Emoji } from "@domain/reaction";
import {
  DEFAULT_ROTATING_EMOJIS,
  EMOJI_POOL,
  PINNED_EMOJIS,
  ROTATION_SWAP_COUNT,
  lastMonths,
} from "@domain/emoji";

export interface RotationResult {
  removed: Emoji[];
  added: Emoji[];
}

// Replace the least used rotating emoji of the previous month (UTC) by random bench emoji.
export function rotateEmojis(
  emojiRepo: EmojiRepository,
  now: () => Date = () => new Date(),
  random: () => number = Math.random,
) {
  return async function (): Promise<RotationResult> {
    const stored = await emojiRepo.getRotatingEmojis();
    const rotating = stored.length > 0 ? stored : [...DEFAULT_ROTATING_EMOJIS];

    const previousMonth = lastMonths(now(), 2)[0];
    const usage = new Map<Emoji, number>();
    for (const row of await emojiRepo.getAllUsage()) {
      if (row.month === previousMonth) usage.set(row.emoji, row.count);
    }

    const bench = EMOJI_POOL.map((e) => e.emoji).filter(
      (e) => !PINNED_EMOJIS.includes(e) && !rotating.includes(e),
    );

    const swapCount = Math.min(ROTATION_SWAP_COUNT, rotating.length, bench.length);
    const removed = [...rotating]
      .sort((a, b) => (usage.get(a) ?? 0) - (usage.get(b) ?? 0))
      .slice(0, swapCount);

    const added: Emoji[] = [];
    for (let i = 0; i < swapCount; i++) {
      const index = Math.floor(random() * bench.length);
      added.push(bench.splice(index, 1)[0]);
    }

    // New emoji take the place of the removed ones to keep the picker layout stable
    const next = rotating.map((e) => {
      const removedIndex = removed.indexOf(e);
      return removedIndex === -1 ? e : added[removedIndex];
    });
    await emojiRepo.setRotatingEmojis(next);

    return { removed, added };
  };
}
