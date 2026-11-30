import type { Emoji } from "@domain/reaction";
import type { EmojiUsageRow } from "@domain/emoji";

export interface EmojiRepository {
  // Rotating emoji currently offered, in picker order
  getRotatingEmojis(): Promise<Emoji[]>;

  // Replace the rotating emoji (order is kept)
  setRotatingEmojis(emojis: Emoji[]): Promise<void>;

  // Add 1 to the usage count of an emoji for a month (YYYY-MM, UTC)
  incrementUsage(emoji: Emoji, month: string): Promise<void>;

  // All usage rows, every month
  getAllUsage(): Promise<EmojiUsageRow[]>;
}
