import type { CardId } from "./card";
import type { UserId } from "./user";

export type ReactionId = string;
export type Emoji = string;

export interface Reaction {
  id: ReactionId;
  cardId: CardId;
  emoji: Emoji;
  userIds: UserId[];
  createdAt: Date;
  updatedAt: Date;
}

// DTO for frontend (includes count and hasReacted for current user)
export interface ReactionDTO {
  id: ReactionId;
  cardId: CardId;
  emoji: Emoji;
  count: number;
  hasReacted: boolean;
}

export function toReactionDTO(reaction: Reaction, userId: UserId): ReactionDTO {
  return {
    id: reaction.id,
    cardId: reaction.cardId,
    emoji: reaction.emoji,
    count: reaction.userIds.length,
    hasReacted: reaction.userIds.includes(userId),
  };
}
