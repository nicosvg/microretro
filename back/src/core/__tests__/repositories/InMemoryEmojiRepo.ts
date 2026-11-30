import type { EmojiRepository } from "../../ports/EmojiRepository";
import type { Emoji } from "@domain/reaction";
import type { EmojiUsageRow } from "@domain/emoji";

export class InMemoryEmojiRepo implements EmojiRepository {
  private rotating: Emoji[] = [];
  private usage = new Map<string, number>();

  async getRotatingEmojis(): Promise<Emoji[]> {
    return [...this.rotating];
  }

  async setRotatingEmojis(emojis: Emoji[]): Promise<void> {
    this.rotating = [...emojis];
  }

  async incrementUsage(emoji: Emoji, month: string): Promise<void> {
    const key = `${emoji}|${month}`;
    this.usage.set(key, (this.usage.get(key) ?? 0) + 1);
  }

  async getAllUsage(): Promise<EmojiUsageRow[]> {
    return Array.from(this.usage.entries()).map(([key, count]) => {
      const [emoji, month] = key.split("|");
      return { emoji, month, count };
    });
  }

  // Test helper
  setUsage(emoji: Emoji, month: string, count: number): void {
    this.usage.set(`${emoji}|${month}`, count);
  }
}
