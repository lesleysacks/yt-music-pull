import type { SupabaseClient } from "@supabase/supabase-js";
import { genreTop, trendingMusic, type VideoRow } from "@/lib/youtube";

// Genre searches cost ~101 YouTube quota units each; keep a run well under 10,000.
export const MAX_GENRE_RUNS = 40;

export type Watch = { id: string; user_id: string; region: string; genre: string | null; days: number };
export type RunResult = { id: string; label: string; ok: boolean; count?: number; error?: string };

// Runs each watch once and saves a "daily" pull for it.
// Works with the admin client (cron, all users) or a signed-in client (Run now, own rows via RLS).
export async function runWatches(db: SupabaseClient, watches: Watch[]): Promise<RunResult[]> {
  const results: RunResult[] = [];
  const chartCache = new Map<string, VideoRow[]>();
  let genreRuns = 0;

  for (const w of watches) {
    const label = `${w.genre ? `${w.genre} (${w.days}d)` : "Music chart"} · ${w.region}`;
    try {
      let rows: VideoRow[];
      if (w.genre) {
        if (genreRuns >= MAX_GENRE_RUNS) throw new Error("Skipped: daily genre limit reached.");
        genreRuns++;
        rows = await genreTop(w.region, w.genre, w.days, 25);
      } else {
        rows = chartCache.get(w.region) ?? (await trendingMusic(w.region, 50));
        chartCache.set(w.region, rows);
      }

      const { error: insertError } = await db.from("pulls").insert({
        user_id: w.user_id,
        source: "daily",
        kind: w.genre ? `genre: ${w.genre} (${w.days}d)` : "trending",
        region: w.region,
        video_count: rows.length,
        rows,
      });
      if (insertError) throw new Error(insertError.message);

      await db
        .from("snapshot_watches")
        .update({ last_run_at: new Date().toISOString(), last_error: null })
        .eq("id", w.id);
      results.push({ id: w.id, label, ok: true, count: rows.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      await db
        .from("snapshot_watches")
        .update({ last_run_at: new Date().toISOString(), last_error: message.slice(0, 500) })
        .eq("id", w.id);
      results.push({ id: w.id, label, ok: false, error: message });
    }
  }
  return results;
}
