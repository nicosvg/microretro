import { describe, test, expect, beforeEach } from "bun:test";
import { rotateEmojis } from "../../usecases/rotateEmojis";
import { getActiveEmojis } from "../../usecases/getActiveEmojis";
import { getEmojiStats } from "../../usecases/getEmojiStats";
import { addReaction } from "../../usecases/addReaction";
import { InMemoryEmojiRepo } from "../repositories/InMemoryEmojiRepo";
import { InMemoryReactionRepo } from "../repositories/InMemoryReactionRepo";
import {
  DEFAULT_ROTATING_EMOJIS,
  EMOJI_POOL,
  PINNED_EMOJIS,
} from "@domain/emoji";

const now = () => new Date(Date.UTC(2026, 11, 1, 3, 0, 0)); // 1st of December
const PREVIOUS_MONTH = "2026-11";

describe("rotateEmojis", () => {
  let emojiRepo: InMemoryEmojiRepo;

  beforeEach(async () => {
    emojiRepo = new InMemoryEmojiRepo();
    await emojiRepo.setRotatingEmojis([...DEFAULT_ROTATING_EMOJIS]);
  });

  test("replaces the 2 least used rotating emoji of the previous month", async () => {
    for (const emoji of DEFAULT_ROTATING_EMOJIS) {
      emojiRepo.setUsage(emoji, PREVIOUS_MONTH, 10);
    }
    emojiRepo.setUsage("😠", PREVIOUS_MONTH, 1);
    emojiRepo.setUsage("⚡", PREVIOUS_MONTH, 2);

    const { removed, added } = await rotateEmojis(emojiRepo, now)();

    expect(removed.sort()).toEqual(["⚡", "😠"].sort());
    expect(added.length).toBe(2);
    const rotating = await emojiRepo.getRotatingEmojis();
    expect(rotating.length).toBe(DEFAULT_ROTATING_EMOJIS.length);
    expect(rotating).not.toContain("😠");
    expect(rotating).not.toContain("⚡");
    for (const emoji of added) expect(rotating).toContain(emoji);
  });

  test("added emoji come from the bench and take the removed emoji's slot", async () => {
    emojiRepo.setUsage("😂", PREVIOUS_MONTH, 5);
    // everything else has 0 -> 😄 and 😍 are removed (stable order on ties)
    const { added } = await rotateEmojis(emojiRepo, now, () => 0)();

    const bench = EMOJI_POOL.map((e) => e.emoji).filter(
      (e) => !PINNED_EMOJIS.includes(e) && !DEFAULT_ROTATING_EMOJIS.includes(e),
    );
    for (const emoji of added) expect(bench).toContain(emoji);
    expect(new Set(added).size).toBe(2);

    const rotating = await emojiRepo.getRotatingEmojis();
    expect(rotating[0]).toBe("😂");
    expect(rotating[1]).toBe(added[0]);
    expect(rotating[2]).toBe(added[1]);
  });

  test("never touches pinned emoji, whatever their usage", async () => {
    for (const emoji of PINNED_EMOJIS) emojiRepo.setUsage(emoji, PREVIOUS_MONTH, 0);
    for (const emoji of DEFAULT_ROTATING_EMOJIS) {
      emojiRepo.setUsage(emoji, PREVIOUS_MONTH, 100);
    }

    const { removed, added } = await rotateEmojis(emojiRepo, now)();

    for (const emoji of [...removed, ...added]) {
      expect(PINNED_EMOJIS).not.toContain(emoji);
    }
    const active = await getActiveEmojis(emojiRepo)();
    for (const emoji of PINNED_EMOJIS) expect(active).toContain(emoji);
  });

  test("only the previous month counts", async () => {
    emojiRepo.setUsage("😂", "2026-10", 1000); // older month, ignored
    emojiRepo.setUsage("😂", "2026-12", 1000); // current month, ignored
    for (const emoji of DEFAULT_ROTATING_EMOJIS.filter((e) => e !== "😂")) {
      emojiRepo.setUsage(emoji, PREVIOUS_MONTH, 3);
    }
    emojiRepo.setUsage("😂", PREVIOUS_MONTH, 1);

    const { removed } = await rotateEmojis(emojiRepo, now)();
    expect(removed).toContain("😂");
  });

  test("falls back to the default rotating emoji when none are stored", async () => {
    const emptyRepo = new InMemoryEmojiRepo();
    const { removed } = await rotateEmojis(emptyRepo, now)();
    expect(removed.length).toBe(2);
    expect((await emptyRepo.getRotatingEmojis()).length).toBe(
      DEFAULT_ROTATING_EMOJIS.length,
    );
  });
});

describe("getActiveEmojis", () => {
  test("returns pinned then rotating emoji", async () => {
    const emojiRepo = new InMemoryEmojiRepo();
    await emojiRepo.setRotatingEmojis(["🙏", "👏"]);
    expect(await getActiveEmojis(emojiRepo)()).toEqual([
      ...PINNED_EMOJIS,
      "🙏",
      "👏",
    ]);
  });

  test("falls back to defaults when nothing is stored", async () => {
    const active = await getActiveEmojis(new InMemoryEmojiRepo())();
    expect(active).toEqual([...PINNED_EMOJIS, ...DEFAULT_ROTATING_EMOJIS]);
  });
});

describe("addReaction usage tracking", () => {
  const pubSub = { publish: () => {}, subscribe: () => "" } as any;

  test("counts a new reaction once, even if re-added, and removal does not decrement", async () => {
    const emojiRepo = new InMemoryEmojiRepo();
    const reactionRepo = new InMemoryReactionRepo();
    const add = addReaction(reactionRepo, pubSub, emojiRepo);

    await add("b", "c", "👍", "u1");
    await add("b", "c", "👍", "u1"); // same user again
    await add("b", "c", "👍", "u2");
    await reactionRepo.removeReaction("c", "👍", "u1");

    const usage = await emojiRepo.getAllUsage();
    expect(usage.length).toBe(1);
    expect(usage[0].count).toBe(2);
  });
});

describe("getEmojiStats", () => {
  test("returns every pool emoji with status, 6 months of counts and a total", async () => {
    const emojiRepo = new InMemoryEmojiRepo();
    await emojiRepo.setRotatingEmojis([...DEFAULT_ROTATING_EMOJIS]);
    emojiRepo.setUsage("👍", "2026-12", 4);
    emojiRepo.setUsage("👍", "2026-03", 6); // older than 6 months window, still in total

    const stats = await getEmojiStats(emojiRepo, now)();

    expect(stats.months).toEqual([
      "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12",
    ]);
    expect(stats.rows.length).toBe(EMOJI_POOL.length);
    const thumbs = stats.rows.find((r) => r.emoji === "👍")!;
    expect(thumbs.status).toBe("pinned");
    expect(thumbs.monthlyCounts).toEqual([0, 0, 0, 0, 0, 4]);
    expect(thumbs.total).toBe(10);
    expect(stats.rows.find((r) => r.emoji === "😂")!.status).toBe("rotating");
    expect(stats.rows.find((r) => r.emoji === "🙏")!.status).toBe("bench");
  });
});
