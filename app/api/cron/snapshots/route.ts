import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runWatches, type Watch } from "@/lib/snapshots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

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

  const results = await runWatches(db, (data ?? []) as Watch[]);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`daily snapshots (cron): ${results.length - failed} ok, ${failed} failed`);
  return NextResponse.json({ ran: results.length, failed, results });
}
