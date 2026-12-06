"use client";

import { useState } from "react";
import type { VideoRow } from "@/lib/youtube";
import VideoGrid from "@/app/components/VideoGrid";

const REGIONS: { code: string; name: string }[] = [
  { code: "ZA", name: "South Africa" },
  { code: "NG", name: "Nigeria" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
];

type TrendingResponse = { region: string; count: number; rows: VideoRow[]; historyId: string | null };

export default function TrendingPage() {
  const [region, setRegion] = useState("ZA");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TrendingResponse | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/trending?region=${region}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed.");
      setData(json as TrendingResponse);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  const regionName = REGIONS.find((r) => r.code === data?.region)?.name ?? data?.region;

  return (
    <main className="wrap">
      <header>
        <h1>Trending music</h1>
        <p className="muted">YouTube&apos;s most popular music videos right now, by country.</p>
      </header>

      <div className="bar">
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Country">
          {REGIONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={load} disabled={loading}>
          {loading ? "Loading..." : "Load trending"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {data && (
        <VideoGrid
          rows={data.rows}
          filePrefix={`trending-${data.region}`}
          summary={`Top ${data.count} music videos in ${regionName}${
            data.historyId ? " · snapshot saved to history" : ""
          }`}
        />
      )}
    </main>
  );
}
