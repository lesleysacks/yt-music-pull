import { describe, expect, it } from "vitest";
import { CSV_COLUMNS, csvHeader, fileStamp, toCsv } from "@/lib/csv";
import type { VideoRow } from "@/lib/youtube";

const row: VideoRow = {
  n: 1,
  video_id: "abc",
  url: "https://www.youtube.com/watch?v=abc",
  title: 'He said "hi", then left',
  thumbnail: null,
  guess_artist: "",
  guess_track: "He said",
  channel: "Chan",
  published_at: null,
  added_to_playlist: null,
  duration_seconds: 200,
  views: 1000,
  likes: null,
  comments: 5,
  tags: "a; b",
  description: "line one\nline two",
};

describe("CSV export", () => {
  it("has a fixed header", () => {
    expect(csvHeader()).toBe(CSV_COLUMNS.join(","));
  });

  it("escapes quotes, commas and newlines, and leaves missing values blank", () => {
    const csv = toCsv([row], { pulledAt: "2026-12-06T08:00:00Z", source: "trending ZA" });
    const [header, line] = csv.split("\r\n");
    expect(header).toBe(csvHeader());
    expect(line.startsWith("2026-12-06T08:00:00Z,trending ZA,1,abc,")).toBe(true);
    expect(csv).toContain('"He said ""hi"", then left"');
    expect(csv).toContain('"line one\nline two"');
    expect(line).toContain(",1000,,5,");
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("stamps file names in South African time", () => {
    expect(fileStamp(new Date("2026-12-06T22:30:05Z"))).toBe("2026-12-07_003005");
  });
});
