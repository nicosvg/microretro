import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { EmojiRepository } from "../../core/ports/EmojiRepository";
import type { Emoji } from "@domain/reaction";
import type { EmojiUsageRow } from "@domain/emoji";
import { emojiRotating, emojiUsage } from "./schema";
import { asc, sql } from "drizzle-orm";

export class DrizzleEmojiRepo implements EmojiRepository {
  constructor(private db: NodePgDatabase) {}

  async getRotatingEmojis(): Promise<Emoji[]> {
    const res = await this.db
      .select()
      .from(emojiRotating)
      .orderBy(asc(emojiRotating.position));
    return res.map((r) => r.emoji);
  }

  async setRotatingEmojis(emojis: Emoji[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(emojiRotating);
      if (emojis.length === 0) return;
      await tx
        .insert(emojiRotating)
        .values(emojis.map((emoji, position) => ({ emoji, position })));
    });
  }

  async incrementUsage(emoji: Emoji, month: string): Promise<void> {
    await this.db
      .insert(emojiUsage)
      .values({ emoji, month, count: 1 })
      .onConflictDoUpdate({
        target: [emojiUsage.emoji, emojiUsage.month],
        set: { count: sql`${emojiUsage.count} + 1` },
      });
  }

  async getAllUsage(): Promise<EmojiUsageRow[]> {
    return await this.db.select().from(emojiUsage);
  }
}
