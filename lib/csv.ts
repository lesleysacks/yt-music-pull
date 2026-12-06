// Browser-safe CSV helpers shared by every export button.
import type { VideoRow } from "@/lib/youtube";

// Fixed column order for every CSV, so appended files always line up.
export const CSV_COLUMNS = [
  "pulled_at",
  "source",
  "n",
  "video_id",
  "url",
  "title",
  "guess_artist",
  "guess_track",
  "channel",
  "published_at",
  "added_to_playlist",
  "duration_seconds",
  "views",
  "likes",
  "comments",
  "tags",
  "description",
  "thumbnail",
] as const;

export type ExportContext = {
  pulledAt: string; // ISO time of the pull
  source: string; // e.g. "playlist: https://...", "trending ZA"
};

function esc(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvHeader(): string {
  return CSV_COLUMNS.join(",");
}

export function csvLines(rows: VideoRow[], ctx: ExportContext): string[] {
  return rows.map((r) => {
    const rec: Record<string, unknown> = { ...r, pulled_at: ctx.pulledAt, source: ctx.source };
    return CSV_COLUMNS.map((c) => esc(rec[c])).join(",");
  });
}

export function toCsv(rows: VideoRow[], ctx: ExportContext): string {
  return [csvHeader(), ...csvLines(rows, ctx)].join("\r\n") + "\r\n";
}

// "2026-12-06_0938" in South African time, so every export gets its own file name.
export function fileStamp(d = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}_${get("hour")}${get("minute")}${get("second")}`;
}

export function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
