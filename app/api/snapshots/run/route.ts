import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runWatches, type Watch } from "@/lib/snapshots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// "Run now" on the History page: runs the signed-in user's daily snapshots immediately.
// Uses the user's own session, so Row Level Security limits it to their rows.
export async function POST() {
  const db = await createClient();
  const { data, error } = await db
    .from("snapshot_watches")
    .select("id, user_id, region, genre, days")
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const watches = (data ?? []) as Watch[];
  if (watches.length === 0) {
    return NextResponse.json({ error: "You have no daily snapshots yet." }, { status: 400 });
  }

  const results = await runWatches(db, watches);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`daily snapshots (run now): ${results.length - failed} ok, ${failed} failed`);
  return NextResponse.json({ ran: results.length, failed, results });
}
