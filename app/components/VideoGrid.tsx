"use client";

import { useMemo, useState } from "react";
import type { VideoRow } from "@/lib/youtube";
import { csvLines, download, fileStamp, toCsv, type ExportContext } from "@/lib/csv";
import AppendToCsv from "@/app/components/AppendToCsv";

function fmtDuration(s: number | null): string {
  if (s === null) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  const ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// Legal places to get the track: stream or buy from the rights holder.
function trackLinks(r: VideoRow) {
  const q = encodeURIComponent([r.guess_artist, r.guess_track].filter(Boolean).join(" ") || r.title);
  return [
    { label: "Spotify", href: `https://open.spotify.com/search/${q}` },
    { label: "Apple Music", href: `https://music.apple.com/search?term=${q}` },
    { label: "Beatport", href: `https://www.beatport.com/search?q=${q}` },
  ];
}

function fmtNumber(n: number | null): string {
  return n === null ? "" : n.toLocaleString();
}

function fmtDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : "";
}

type SortKey = "original" | "views" | "likes" | "newest" | "oldest" | "longest" | "shortest" | "title";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "original", label: "Original order" },
  { key: "views", label: "Most views" },
  { key: "likes", label: "Most likes" },
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "longest", label: "Longest" },
  { key: "shortest", label: "Shortest" },
  { key: "title", label: "Title A–Z" },
];

function sortRows(rows: VideoRow[], key: SortKey): VideoRow[] {
  const time = (r: VideoRow) => (r.published_at ? Date.parse(r.published_at) : 0);
  const out = [...rows];
  switch (key) {
    case "views":
      return out.sort((a, b) => (b.views ?? -1) - (a.views ?? -1));
    case "likes":
      return out.sort((a, b) => (b.likes ?? -1) - (a.likes ?? -1));
    case "newest":
      return out.sort((a, b) => time(b) - time(a));
    case "oldest":
      return out.sort((a, b) => time(a) - time(b));
    case "longest":
      return out.sort((a, b) => (b.duration_seconds ?? -1) - (a.duration_seconds ?? -1));
    case "shortest":
      return out.sort((a, b) => (a.duration_seconds ?? Infinity) - (b.duration_seconds ?? Infinity));
    case "title":
      return out.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return out;
  }
}

export default function VideoGrid({
  rows: allRows,
  summary,
  context,
  filePrefix = "yt-pull",
}: {
  rows: VideoRow[];
  summary: string;
  context: ExportContext;
  filePrefix?: string;
}) {
  // Every download gets its own name (date + time), so nothing is overwritten.
  const name = (ext: string) => `${filePrefix}_${fileStamp(new Date(context.pulledAt))}.${ext}`;

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("original");
  const [minutesMax, setMinutesMax] = useState(0); // 0 = any length

  const rows = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = allRows.filter((r) => {
      if (minutesMax && (r.duration_seconds ?? 0) > minutesMax * 60) return false;
      if (terms.length === 0) return true;
      const hay = [r.title, r.guess_artist, r.guess_track, r.channel, r.tags].join(" ").toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
    return sortRows(filtered, sort);
  }, [allRows, query, sort, minutesMax]);

  const filteredNote = rows.length === allRows.length ? "" : ` · showing ${rows.length} of ${allRows.length}`;

  return (
    <section>
      <div className="toolbar">
        <p className="muted">
          {summary}
          {filteredNote}
        </p>
        <div className="exports">
          <button
            type="button"
            className="secondary"
            onClick={() => download(name("csv"), "﻿" + toCsv(rows, context), "text/csv;charset=utf-8")}
          >
            {rows.length === allRows.length ? "Export CSV" : `Export CSV (${rows.length})`}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              download(
                name("json"),
                JSON.stringify(rows.map((r) => ({ pulled_at: context.pulledAt, source: context.source, ...r })), null, 2),
                "application/json"
              )
            }
          >
            Export JSON
          </button>
          <AppendToCsv getLines={() => csvLines(rows, context)} />
        </div>
      </div>

      <div className="filters">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title, artist, channel or tags"
          aria-label="Search results"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort by">
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <select value={minutesMax} onChange={(e) => setMinutesMax(Number(e.target.value))} aria-label="Length">
          <option value={0}>Any length</option>
          <option value={1}>Up to 1 min (Shorts)</option>
          <option value={5}>Up to 5 min</option>
          <option value={10}>Up to 10 min</option>
          <option value={30}>Up to 30 min</option>
        </select>
        {(query || sort !== "original" || minutesMax) ? (
          <button
            type="button"
            className="link small"
            onClick={() => {
              setQuery("");
              setSort("original");
              setMinutesMax(0);
            }}
          >
            clear
          </button>
        ) : null}
      </div>

      {rows.length === 0 && <p className="muted">No videos match. Try a different search.</p>}

      <ul className="cards">
        {rows.map((r) => (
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
              <p className="small get-track">
                Get it:{" "}
                {trackLinks(r).map((l, i) => (
                  <span key={l.label}>
                    {i > 0 && " · "}
                    <a href={l.href} target="_blank" rel="noreferrer">
                      {l.label}
                    </a>
                  </span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
