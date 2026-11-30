import type { EmojiRepository } from "../ports/EmojiRepository";
import {
  EMOJI_POOL,
  PINNED_EMOJIS,
  lastMonths,
  type EmojiStats,
  type EmojiStatus,
} from "@domain/emoji";
import { getActiveEmojis } from "./getActiveEmojis";

const STATS_MONTHS = 6;

export function getEmojiStats(
  emojiRepo: EmojiRepository,
  now: () => Date = () => new Date(),
) {
  return async function (): Promise<EmojiStats> {
    const months = lastMonths(now(), STATS_MONTHS);
    const active = await getActiveEmojis(emojiRepo)();
    const usage = await emojiRepo.getAllUsage();

    const rows = EMOJI_POOL.map(({ emoji, label }) => {
      const own = usage.filter((u) => u.emoji === emoji);
      const status: EmojiStatus = PINNED_EMOJIS.includes(emoji)
        ? "pinned"
        : active.includes(emoji)
          ? "rotating"
          : "bench";
      return {
        emoji,
        label,
        status,
        monthlyCounts: months.map(
          (m) => own.find((u) => u.month === m)?.count ?? 0,
        ),
        total: own.reduce((sum, u) => sum + u.count, 0),
      };
    });

    return { months, rows };
  };
}
