import { createClient } from "@/lib/supabase/server";
import type { VideoRow } from "@/lib/youtube";

export type PullRecord = {
  id: string;
  source: "link" | "trending" | "daily";
  url: string | null;
  kind: string;
  region: string | null;
  video_count: number;
  created_at: string;
};

// Saves a pull to the signed-in user's history. Returns the new id, or null if saving failed.
// A failed save never blocks the pull itself.
export async function savePull(entry: {
  source: "link" | "trending" | "daily";
  url?: string | null;
  kind: string;
  region?: string | null;
  rows: VideoRow[];
}): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("pulls")
      .insert({
        source: entry.source,
        url: entry.url ?? null,
        kind: entry.kind,
        region: entry.region ?? null,
        video_count: entry.rows.length,
        rows: entry.rows,
      })
      .select("id")
      .single();
    if (error) {
      console.error("savePull failed:", error.message);
      return null;
    }
    return data.id as string;
  } catch (err) {
    console.error("savePull failed:", err);
    return null;
  }
}
