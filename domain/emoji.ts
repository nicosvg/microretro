import type { Emoji } from "./reaction";

export interface PoolEmoji {
  emoji: Emoji;
  label: string;
}

// Every emoji the picker may ever offer. Order is also the display order of reactions on a card.
export const EMOJI_POOL: readonly PoolEmoji[] = [
  { emoji: '👍', label: 'thumbs up' },
  { emoji: '👎', label: 'thumbs down' },
  { emoji: '❤️', label: 'heart' },
  { emoji: '😂', label: 'laughing' },
  { emoji: '😄', label: 'smiling' },
  { emoji: '😍', label: 'love' },
  { emoji: '😢', label: 'sad' },
  { emoji: '😭', label: 'crying' },
  { emoji: '😡', label: 'angry' },
  { emoji: '😠', label: 'mad' },
  { emoji: '🤔', label: 'thinking' },
  { emoji: '😮', label: 'surprised' },
  { emoji: '💡', label: 'idea' },
  { emoji: '🎉', label: 'celebration' },
  { emoji: '🔥', label: 'fire' },
  { emoji: '⚡', label: 'lightning' },
  { emoji: '✨', label: 'sparkles' },
  { emoji: '💯', label: 'hundred' },
  { emoji: '🚀', label: 'rocket' },
  { emoji: '✅', label: 'check' },
  // Bench candidates
  { emoji: '🙏', label: 'thanks' },
  { emoji: '👏', label: 'clap' },
  { emoji: '🙌', label: 'raised hands' },
  { emoji: '💪', label: 'strong' },
  { emoji: '😅', label: 'sweat smile' },
  { emoji: '🤣', label: 'rolling on the floor' },
  { emoji: '🥳', label: 'party' },
  { emoji: '😎', label: 'cool' },
  { emoji: '🤯', label: 'mind blown' },
  { emoji: '😬', label: 'grimace' },
  { emoji: '🙄', label: 'eye roll' },
  { emoji: '😴', label: 'sleepy' },
  { emoji: '🤝', label: 'handshake' },
  { emoji: '👀', label: 'eyes' },
  { emoji: '💀', label: 'skull' },
  { emoji: '🫡', label: 'salute' },
  { emoji: '🧠', label: 'brain' },
  { emoji: '🐛', label: 'bug' },
  { emoji: '🎯', label: 'target' },
  { emoji: '🌟', label: 'star' },
];

// Always offered, never rotated out (keeps sad/angry reactions available during a good stretch).
export const PINNED_EMOJIS: readonly Emoji[] = [
  '👍', '👎', '❤️', '😢', '😭', '😡', '🤔', '😮', '🎉', '✅', '💯', '🚀', '🔥',
];

// Rotating emoji at the time the feature was introduced (also the fallback when none are stored).
export const DEFAULT_ROTATING_EMOJIS: readonly Emoji[] = [
  '😂', '😄', '😍', '😠', '💡', '⚡', '✨',
];

// Number of rotating emoji replaced by each monthly rotation.
export const ROTATION_SWAP_COUNT = 2;

export const DEFAULT_ACTIVE_EMOJIS: readonly Emoji[] = [
  ...PINNED_EMOJIS,
  ...DEFAULT_ROTATING_EMOJIS,
];

export type EmojiStatus = "pinned" | "rotating" | "bench";

export interface EmojiUsageRow {
  emoji: Emoji;
  month: string; // YYYY-MM (UTC)
  count: number;
}

export interface EmojiStatsRow {
  emoji: Emoji;
  label: string;
  status: EmojiStatus;
  monthlyCounts: number[]; // aligned with EmojiStats.months
  total: number; // all-time
}

export interface EmojiStats {
  months: string[];
  rows: EmojiStatsRow[];
}

export function isAllowedEmoji(emoji: string): boolean {
  return EMOJI_POOL.some((e) => e.emoji === emoji);
}

export function emojiLabel(emoji: Emoji): string {
  return EMOJI_POOL.find((e) => e.emoji === emoji)?.label ?? emoji;
}

// Index in the pool, unknown emoji sort last.
export function emojiPoolIndex(emoji: Emoji): number {
  const index = EMOJI_POOL.findIndex((e) => e.emoji === emoji);
  return index === -1 ? EMOJI_POOL.length : index;
}

export function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

// The `count` months ending with the month of `now`, oldest first.
export function lastMonths(now: Date, count: number): string[] {
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    months.push(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))));
  }
  return months;
}
