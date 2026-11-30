import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { getDrizzleDB } from "./persistance/drizzle/drizzle.config";
import { DrizzleBoardRepo } from "./persistance/drizzle/DrizzleBoardRepo";
import { DrizzleUserRepo } from "./persistance/drizzle/DrizzleUserRepo";
import { DrizzleCardRepo } from "./persistance/drizzle/DrizzleCardRepo";
import type { PubSubGateway } from "./core/ports/PubSubGateway";
import { initElysiaRouter } from "./api/elysiaRouter";
import PubSub from "pubsub-js";
import { DrizzleVoteRepo } from "./persistance/drizzle/DrizzleVoteRepo";
import { sql } from "drizzle-orm";
import { OllamaAiChat } from "./ai/ollamaVpsAIChat";
import { DrizzleGroupRepo } from "./persistance/drizzle/DrizzleGroupRepo";
import { DrizzleReactionRepo } from "./persistance/drizzle/DrizzleReactionRepo";
import { DrizzleEmojiRepo } from "./persistance/drizzle/DrizzleEmojiRepo";
import { rotateEmojis } from "./core/usecases/rotateEmojis";
import cron from "node-cron";
import { BoardCleanupService } from "./services/boardCleanupService";

console.log("Initialize DB");
let drizzleDB: NodePgDatabase;
try {
  drizzleDB = await getDrizzleDB();
  // Check DB connection
  const res = await drizzleDB.execute(sql`SELECT 1`);
  if (res.rowCount === 1) {
    console.log("Connection to database successful");
  }
} catch (error) {
  console.error("Failed to connect to database:", error);
  process.exit(1);
}

console.log("Create adapters");
const boardRepo = new DrizzleBoardRepo(drizzleDB);
const userRepo = new DrizzleUserRepo(drizzleDB);
const cardRepo = new DrizzleCardRepo(drizzleDB);
const voteRepo = new DrizzleVoteRepo(drizzleDB);
const groupRepo = new DrizzleGroupRepo(drizzleDB);
const reactionRepo = new DrizzleReactionRepo(drizzleDB);
const emojiRepo = new DrizzleEmojiRepo(drizzleDB);
const aiChat = new OllamaAiChat();

const pubSub: PubSubGateway = {
  publish: (channel, message) => {
    console.log("Publishing message", message, "to channel", channel);
    return PubSub.publish(channel || "board_updates", message);
  },
  subscribe: (channel, callback) =>
    PubSub.subscribe(channel || "board_updates", (_, data) => callback(data)),
};

console.log("Initialize router");
let server;
try {
  server = initElysiaRouter(
    boardRepo,
    userRepo,
    cardRepo,
    pubSub,
    voteRepo,
    groupRepo,
    reactionRepo,
    emojiRepo,
    aiChat,
  );
  console.log("Server started successfully!");
  console.log(`Listening on ${server.server?.hostname || "0.0.0.0"}:${server.server?.port || process.env.PORT || "3000"}`);
} catch (error) {
  console.error("Failed to start server:", error);
  process.exit(1);
}

// Initialize board cleanup service
console.log("Initialize board cleanup cron job");
const cleanupService = new BoardCleanupService(boardRepo);

// Schedule cleanup to run daily at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log("Running scheduled board cleanup...");
  await cleanupService.runCleanup();
});

console.log("Board cleanup cron job scheduled to run daily at 2 AM UTC");

// Rotate the least used emoji on the 1st of each month
cron.schedule('0 3 1 * *', async () => {
  console.log("Running monthly emoji rotation...");
  try {
    const { removed, added } = await rotateEmojis(emojiRepo)();
    console.log(`Emoji rotation done. Removed: ${removed.join(" ")} Added: ${added.join(" ")}`);
  } catch (error) {
    console.error("Emoji rotation failed:", error);
  }
}, { timezone: 'UTC' });

console.log("Emoji rotation cron job scheduled for the 1st of each month at 3 AM UTC");
