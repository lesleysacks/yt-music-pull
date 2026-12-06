"use client";

import type { VideoRow } from "@/lib/youtube";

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

export default function VideoGrid({
  rows,
  summary,
  filePrefix = "yt-pull",
}: {
  rows: VideoRow[];
  summary: string;
  filePrefix?: string;
}) {
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <section>
      <div className="toolbar">
        <p className="muted">{summary}</p>
        <div className="exports">
          <button
            type="button"
            className="secondary"
            onClick={() => download(`${filePrefix}-${stamp}.csv`, toCsv(rows), "text/csv")}
          >
            Export CSV
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              download(`${filePrefix}-${stamp}.json`, JSON.stringify(rows, null, 2), "application/json")
            }
          >
            Export JSON
          </button>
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
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
