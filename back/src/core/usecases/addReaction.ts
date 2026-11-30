import type { ReactionRepository } from "../ports/ReactionRepository";
import type { PubSubGateway } from "../ports/PubSubGateway";
import type { EmojiRepository } from "../ports/EmojiRepository";
import type { CardId } from "@domain/card";
import type { UserId } from "@domain/user";
import type { BoardId } from "@domain/board";
import type { Emoji, Reaction } from "@domain/reaction";
import { Events } from "@domain/event";
import { monthKey } from "@domain/emoji";

export function addReaction(
  reactionRepo: ReactionRepository,
  pubSub: PubSubGateway,
  emojiRepo?: EmojiRepository,
) {
  return async function (
    boardId: BoardId,
    cardId: CardId,
    emoji: Emoji,
    userId: UserId
  ): Promise<Reaction> {
    const before = await reactionRepo.getReaction(cardId, emoji);
    const isNewReaction = !before?.userIds.includes(userId);

    // Add the reaction (this handles upsert logic)
    const reaction = await reactionRepo.addReaction(cardId, emoji, userId);

    // Count usage (append-only, survives board deletion). Never fail the reaction because of stats.
    if (emojiRepo && isNewReaction) {
      try {
        await emojiRepo.incrementUsage(emoji, monthKey(new Date()));
      } catch (error) {
        console.error("Failed to record emoji usage:", error);
      }
    }

    // Get all reactions for this card to publish
    const allReactions = await reactionRepo.getReactionsByCard(cardId);

    // Publish REACTION_UPDATED event
    pubSub.publish(boardId, {
      event: Events.REACTION_UPDATED,
      payload: {
        cardId,
        reactions: allReactions,
      },
    });

    return reaction;
  };
}
