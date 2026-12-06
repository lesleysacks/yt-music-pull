import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/youtube", () => ({
  trendingMusic: vi.fn(),
  genreTop: vi.fn(),
}));

import { genreTop, trendingMusic } from "@/lib/youtube";
import { MAX_GENRE_RUNS, runWatches, type Watch } from "@/lib/snapshots";

type Insert = Record<string, unknown>;

// Minimal stand-in for the Supabase client: records inserts and watch updates.
function fakeDb(insertError: string | null = null) {
  const inserts: Insert[] = [];
  const updates: { id: string; values: Insert }[] = [];
  const db = {
    from(table: string) {
      return {
        insert: async (values: Insert) => {
          if (table === "pulls") inserts.push(values);
          return { error: insertError ? { message: insertError } : null };
        },
        update: (values: Insert) => ({
          eq: async (_col: string, id: string) => {
            updates.push({ id, values });
            return { error: null };
          },
        }),
      };
    },
  };
  return { db: db as never, inserts, updates };
}

const watch = (id: string, region: string, genre: string | null = null): Watch => ({
  id,
  user_id: "u1",
  region,
  genre,
  days: 30,
});

beforeEach(() => {
  vi.mocked(trendingMusic).mockReset().mockResolvedValue([{ video_id: "a" }] as never);
  vi.mocked(genreTop).mockReset().mockResolvedValue([{ video_id: "b" }, { video_id: "c" }] as never);
});

describe("runWatches", () => {
  it("saves a daily pull per watch and clears last_error", async () => {
    const { db, inserts, updates } = fakeDb();
    const results = await runWatches(db, [watch("w1", "ZA"), watch("w2", "NG", "Afrobeats")]);

    expect(results.map((r) => r.ok)).toEqual([true, true]);
    expect(inserts).toHaveLength(2);
    expect(inserts[0]).toMatchObject({ source: "daily", kind: "trending", region: "ZA", video_count: 1 });
    expect(inserts[1]).toMatchObject({ source: "daily", kind: "genre: Afrobeats (30d)", video_count: 2 });
    expect(updates.every((u) => u.values.last_error === null)).toBe(true);
  });

  it("fetches each country's chart once even when several users watch it", async () => {
    const { db } = fakeDb();
    await runWatches(db, [watch("w1", "ZA"), { ...watch("w2", "ZA"), user_id: "u2" }]);
    expect(trendingMusic).toHaveBeenCalledTimes(1);
  });

  it("records the error on the watch when YouTube fails, and carries on", async () => {
    vi.mocked(trendingMusic).mockRejectedValueOnce(new Error("quota exceeded"));
    const { db, updates } = fakeDb();
    const results = await runWatches(db, [watch("w1", "ZA"), watch("w2", "US")]);

    expect(results[0]).toMatchObject({ ok: false, error: "quota exceeded" });
    expect(results[1].ok).toBe(true);
    expect(updates.find((u) => u.id === "w1")?.values.last_error).toBe("quota exceeded");
  });

  it("records a failed database insert as an error", async () => {
    const { db } = fakeDb("permission denied");
    const [r] = await runWatches(db, [watch("w1", "ZA")]);
    expect(r).toMatchObject({ ok: false, error: "permission denied" });
  });

  it("stops genre searches at the daily cap", async () => {
    const { db } = fakeDb();
    const watches = Array.from({ length: MAX_GENRE_RUNS + 2 }, (_, i) => watch(`g${i}`, "ZA", `Genre ${i}`));
    const results = await runWatches(db, watches);
    expect(genreTop).toHaveBeenCalledTimes(MAX_GENRE_RUNS);
    expect(results.filter((r) => !r.ok)).toHaveLength(2);
  });
});
