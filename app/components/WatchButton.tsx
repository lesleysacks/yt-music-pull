"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// "Snapshot daily" toggle for a country (+ optional genre) on the Trending page.
// The page keys it by region, genre and days, so a new choice starts with fresh state.
export default function WatchButton({ region, genre, days }: { region: string; genre: string | null; days: number }) {
  const [watchId, setWatchId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const q = createClient().from("snapshot_watches").select("id").eq("region", region);
    (genre ? q.ilike("genre", genre) : q.is("genre", null))
      .limit(1)
      .then(({ data }) => {
        if (!cancelled) setWatchId(data?.[0]?.id ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [region, genre]);

  async function toggle() {
    setBusy(true);
    setError(null);
    const db = createClient();
    if (watchId) {
      const { error } = await db.from("snapshot_watches").delete().eq("id", watchId);
      if (error) setError(error.message);
      else setWatchId(null);
    } else {
      const { count } = await db.from("snapshot_watches").select("id", { count: "exact", head: true });
      if ((count ?? 0) >= 15) {
        setError("You already have 15 daily snapshots. Remove one on the History page first.");
      } else {
        const { data, error } = await db
          .from("snapshot_watches")
          .insert({ region, genre, days })
          .select("id")
          .single();
        if (error) setError(error.code === "23505" ? "Already captured daily." : error.message);
        else setWatchId(data.id);
      }
    }
    setBusy(false);
  }

  return (
    <span className="append">
      <button type="button" className="secondary" onClick={toggle} disabled={busy}>
        {busy ? "Saving..." : watchId ? "✓ Snapshotting daily (stop)" : "Snapshot this daily"}
      </button>
      {error && <span className="small error-text">{error}</span>}
    </span>
  );
}
