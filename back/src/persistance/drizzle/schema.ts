import { BoardStep, DEFAULT_COLUMN_NAMES } from "@domain/board";
import { relations } from "drizzle-orm";
import {
  timestamp,
  pgTable,
  uuid,
  text,
  smallint,
  varchar,
  primaryKey,
  integer,
  unique,
} from "drizzle-orm/pg-core";

export const boards = pgTable("board", {
  id: uuid("id").notNull().primaryKey(),
  createdAt: timestamp("created_at").notNull(),
  step: varchar("step").notNull().default(BoardStep.WRITE),
  readyUsers: uuid("ready_users").array().notNull().default([]),
  columnNames: text("column_names").array().notNull().default(DEFAULT_COLUMN_NAMES),
});

export const boardsRelations = relations(boards, ({ many }) => ({
  users: many(users),
  cards: many(cards),
}));

export const users = pgTable("users", {
  id: uuid("id").notNull().primaryKey(),
  name: varchar("name").notNull(),
  createdAt: timestamp("created_at").notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  boards: many(boards),
  cards: many(cards),
}));

export const cards = pgTable("cards", {
  id: uuid("id").primaryKey(),
  text: text("text"),
  boardId: uuid("board_id")
    .notNull()
    .references(() => boards.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  column: smallint("column"),
  groupId: uuid("group_id").references(() => groups.id),
  createdAt: timestamp("created_at").notNull(),
});

export const cardsRelations = relations(cards, ({ one }) => ({
  board: one(boards, {
    fields: [cards.boardId],
    references: [boards.id],
  }),
  user: one(users, {
    fields: [cards.userId],
    references: [users.id],
  }),
}));

// Association table between users and boards
export const members = pgTable(
  "members",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    boardId: uuid("board_id")
      .notNull()
      .references(() => boards.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.boardId] }),
  }),
);

export const membersRelations = relations(members, ({ one }) => ({
  board: one(boards, {
    fields: [members.boardId],
    references: [boards.id],
  }),
  user: one(users, {
    fields: [members.userId],
    references: [users.id],
  }),
}));

export const votes = pgTable(
  "votes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    votes: integer("votes").notNull().default(0),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.cardId] }),
  }),
);

export const votesRelations = relations(votes, ({ one }) => ({
  board: one(cards, {
    fields: [votes.cardId],
    references: [cards.id],
  }),
  user: one(users, {
    fields: [votes.userId],
    references: [users.id],
  }),
}));

export const groups = pgTable("groups", {
  id: uuid("id").notNull().primaryKey(),
  title: text("title").notNull(),
  boardId: uuid("board_id")
    .notNull()
    .references(() => boards.id, { onDelete: "cascade" }),
  column: smallint("column").notNull(),
  createdAt: timestamp("created_at").notNull(),
});

export const groupsRelations = relations(groups, ({ one, many }) => ({
  board: one(boards, {
    fields: [groups.boardId],
    references: [boards.id],
  }),
  cards: many(cards),
}));

export const reactions = pgTable(
  "reactions",
  {
    id: uuid("id").notNull().primaryKey(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    emoji: varchar("emoji", { length: 10 }).notNull(),
    userIds: uuid("user_ids").array().notNull().default([]),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => ({
    // Unique constraint: one row per card per emoji
    uniqueCardEmoji: unique().on(t.cardId, t.emoji),
  }),
);

export const reactionsRelations = relations(reactions, ({ one }) => ({
  card: one(cards, {
    fields: [reactions.cardId],
    references: [cards.id],
  }),
}));

// Append-only monthly count of emoji added as reactions (survives board deletion).
export const emojiUsage = pgTable(
  "emoji_usage",
  {
    emoji: varchar("emoji", { length: 10 }).notNull(),
    month: varchar("month", { length: 7 }).notNull(), // YYYY-MM (UTC)
    count: integer("count").notNull().default(0),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.emoji, t.month] }),
  }),
);

// Currently rotating emoji (pinned emoji are defined in code).
export const emojiRotating = pgTable("emoji_rotating", {
  emoji: varchar("emoji", { length: 10 }).primaryKey(),
  position: smallint("position").notNull(),
});
