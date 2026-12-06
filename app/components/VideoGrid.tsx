"use client";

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

export default function VideoGrid({
  rows,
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

  return (
    <section>
      <div className="toolbar">
        <p className="muted">{summary}</p>
        <div className="exports">
          <button
            type="button"
            className="secondary"
            onClick={() => download(name("csv"), "﻿" + toCsv(rows, context), "text/csv;charset=utf-8")}
          >
            Export CSV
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
