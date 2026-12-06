"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { VideoRow } from "@/lib/youtube";
import { csvHeader, csvLines, download, fileStamp } from "@/lib/csv";

type PullRow = {
  source: string;
  kind: string;
  url: string | null;
  region: string | null;
  created_at: string;
  rows: VideoRow[];
};

// One CSV with every saved pull, oldest first. Works in every browser.
export default function ExportAllHistory() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function exportAll() {
    setBusy(true);
    setError(null);
    try {
      const { data, error } = await createClient()
        .from("pulls")
        .select("source, kind, url, region, created_at, rows")
        .order("created_at", { ascending: true })
        .limit(1000);
      if (error) throw new Error(error.message);
      const pulls = (data ?? []) as PullRow[];
      if (pulls.length === 0) throw new Error("No saved pulls yet.");

      const lines = pulls.flatMap((p) =>
        csvLines(p.rows, {
          pulledAt: p.created_at,
          source: p.source === "trending" ? `${p.kind} ${p.region}` : `${p.kind}: ${p.url ?? ""}`,
        })
      );
      const csv = "﻿" + [csvHeader(), ...lines].join("\r\n") + "\r\n";
      download(`yt-music-pull-all-history_${fileStamp()}.csv`, csv, "text/csv;charset=utf-8");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="exports">
      <button type="button" className="secondary" onClick={exportAll} disabled={busy}>
        {busy ? "Preparing..." : "Export all history (one CSV)"}
      </button>
      {error && <span className="small error-text">{error}</span>}
    </span>
  );
}
