"use client";

import { useMemo, useState } from "react";
import type { VideoRow } from "@/lib/youtube";

type PullResponse = { kind: string; count: number; rows: VideoRow[] };

function fmtDuration(s: number | null): string {
  if (s === null) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  const ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function fmtNumber(n: number | null): string {
  return n === null ? "" : n.toLocaleString();
}

function fmtDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : "";
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function toCsv(rows: VideoRow[]): string {
  if (rows.length === 0) return "";
  const fields = Object.keys(rows[0]) as (keyof VideoRow)[];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [fields.join(","), ...rows.map((r) => fields.map((f) => esc(r[f])).join(","))].join("\n");
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [max, setMax] = useState(200);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PullResponse | null>(null);

  const stamp = useMemo(() => new Date().toISOString().slice(0, 10), [data]);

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
      setData(json as PullResponse);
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
        <h1>YouTube Music Pull</h1>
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
        <section>
          <div className="toolbar">
            <p className="muted">
              {data.count} videos from a {data.kind} link
            </p>
            <div className="exports">
              <button
                type="button"
                onClick={() => download(`yt-pull-${stamp}.csv`, toCsv(data.rows), "text/csv")}
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  download(`yt-pull-${stamp}.json`, JSON.stringify(data.rows, null, 2), "application/json")
                }
              >
                Export JSON
              </button>
            </div>
          </div>

          <ul className="cards">
            {data.rows.map((r) => (
              <li key={r.video_id + r.n} className="card">
                <a href={r.url} target="_blank" rel="noreferrer" className="thumb">
                  {r.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.thumbnail} alt="" loading="lazy" />
                  ) : (
                    <div className="thumb-empty">No thumbnail</div>
                  )}
                  {r.duration_seconds !== null && <span className="dur">{fmtDuration(r.duration_seconds)}</span>}
                </a>
                <div className="meta">
                  <span className="num">#{r.n}</span>
                  <h3 title={r.title}>{r.title}</h3>
                  {r.guess_artist && (
                    <p className="guess">
                      <strong>{r.guess_artist}</strong>
                      {r.guess_track ? ` — ${r.guess_track}` : ""}
                    </p>
                  )}
                  <p className="small muted">
                    {[r.channel, fmtDate(r.published_at)].filter(Boolean).join(" · ")}
                  </p>
                  <p className="small muted">
                    {[
                      r.views !== null ? `${fmtNumber(r.views)} views` : null,
                      r.likes !== null ? `${fmtNumber(r.likes)} likes` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
