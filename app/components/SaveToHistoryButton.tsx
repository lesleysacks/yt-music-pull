"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { VideoRow } from "@/lib/youtube";

// Saves one Trending result to History on request, instead of saving every load.
// The page gives it a new key for each load, so a new result starts unsaved.
export default function SaveToHistoryButton({
  kind,
  region,
  rows,
}: {
  kind: string;
  region: string;
  rows: VideoRow[];
}) {
  const [savedId, setSavedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    const { data, error } = await createClient()
      .from("pulls")
      .insert({ source: "trending", kind, region, video_count: rows.length, rows })
      .select("id")
      .single();
    if (error) setError(error.message);
    else setSavedId(data.id as string);
    setBusy(false);
  }

  if (savedId) {
    return (
      <span className="append small ok-text">
        Saved. <Link href={`/history/${savedId}`}>Open in History</Link>
      </span>
    );
  }

  return (
    <span className="append">
      <button type="button" className="secondary" onClick={save} disabled={busy}>
        {busy ? "Saving..." : "Save to History"}
      </button>
      {error && <span className="small error-text">{error}</span>}
    </span>
  );
}
