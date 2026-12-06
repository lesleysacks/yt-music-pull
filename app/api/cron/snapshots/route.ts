import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { genreTop, trendingMusic, YouTubeError } from "@/lib/youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Genre searches cost ~101 YouTube quota units each; keep the daily job well under 10,000.
const MAX_GENRE_RUNS = 40;

type Watch = { id: string; user_id: string; region: string; genre: string | null; days: number };

// Called once a day by Vercel Cron (see vercel.json). Vercel sends
// "Authorization: Bearer <CRON_SECRET>" automatically when CRON_SECRET is set.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let db: ReturnType<typeof createAdminClient>;
  try {
    db = createAdminClient();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Admin client failed.";
    console.error("daily snapshots:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
  const { data, error } = await db
    .from("snapshot_watches")
    .select("id, user_id, region, genre, days")
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const watches = (data ?? []) as Watch[];
  const results: { id: string; ok: boolean; count?: number; error?: string }[] = [];
  let genreRuns = 0;

  // Charts are shared per country: fetch each once even if several watches use it.
  const chartCache = new Map<string, Awaited<ReturnType<typeof trendingMusic>>>();

  for (const w of watches) {
    try {
      let rows;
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
      results.push({ id: w.id, ok: true, count: rows.length });
    } catch (err) {
      const message = err instanceof YouTubeError || err instanceof Error ? err.message : "Unknown error";
      await db
        .from("snapshot_watches")
        .update({ last_run_at: new Date().toISOString(), last_error: message.slice(0, 500) })
        .eq("id", w.id);
      results.push({ id: w.id, ok: false, error: message });
    }
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(`daily snapshots: ${results.length - failed} ok, ${failed} failed`);
  return NextResponse.json({ ran: results.length, failed, results });
}
