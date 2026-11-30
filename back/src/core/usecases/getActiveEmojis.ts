import type { EmojiRepository } from "../ports/EmojiRepository";
import type { Emoji } from "@domain/reaction";
import {
  DEFAULT_ROTATING_EMOJIS,
  PINNED_EMOJIS,
  isAllowedEmoji,
} from "@domain/emoji";

// Pinned emoji first, then the rotating ones.
export function getActiveEmojis(emojiRepo: EmojiRepository) {
  return async function (): Promise<Emoji[]> {
    const stored = (await emojiRepo.getRotatingEmojis()).filter(
      (e) => isAllowedEmoji(e) && !PINNED_EMOJIS.includes(e),
    );
    const rotating = stored.length > 0 ? stored : DEFAULT_ROTATING_EMOJIS;
    return [...PINNED_EMOJIS, ...rotating];
  };
}
