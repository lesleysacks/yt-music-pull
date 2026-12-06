"use client";

import { useState } from "react";
import type { VideoRow } from "@/lib/youtube";
import VideoGrid from "@/app/components/VideoGrid";

type PullResponse = {
  kind: string;
  count: number;
  rows: VideoRow[];
  historyId: string | null;
  pulledAt: string;
  link: string;
};

export default function Home() {
  const [url, setUrl] = useState("");
  const [max, setMax] = useState(200);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PullResponse | null>(null);

  async function pull(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, max }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed.");
      setData({ ...(json as PullResponse), pulledAt: new Date().toISOString(), link: url.trim() });
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="wrap">
      <header>
        <h1>Pull a link</h1>
        <p className="muted">Paste a video, playlist, Shorts or @channel link.</p>
      </header>

      <form onSubmit={pull} className="bar">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/playlist?list=..."
          aria-label="YouTube link"
        />
        <select value={max} onChange={(e) => setMax(Number(e.target.value))} aria-label="Max videos">
          <option value={50}>50</option>
          <option value={200}>200</option>
          <option value={500}>500</option>
        </select>
        <button type="submit" disabled={loading || !url.trim()}>
          {loading ? "Pulling..." : "Pull"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {data && (
        <VideoGrid
          rows={data.rows}
          context={{ pulledAt: data.pulledAt, source: `${data.kind}: ${data.link}` }}
          summary={`${data.count} videos from a ${data.kind} link${
            data.historyId ? " · saved to history" : " · not saved to history"
          }`}
        />
      )}
    </main>
  );
}
