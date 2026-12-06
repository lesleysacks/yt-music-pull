import { describe, expect, it } from "vitest";
import { cleanTitle, guessArtistTrack, isoToSeconds, parseLink, YouTubeError } from "@/lib/youtube";

describe("parseLink", () => {
  it.each([
    ["https://www.youtube.com/watch?v=abc123", { kind: "video", value: "abc123" }],
    ["youtu.be/abc123", { kind: "video", value: "abc123" }],
    ["https://m.youtube.com/shorts/xyz", { kind: "video", value: "xyz" }],
    ["https://music.youtube.com/watch?v=abc&list=PL1", { kind: "playlist", value: "PL1" }],
    ["https://www.youtube.com/playlist?list=PL2", { kind: "playlist", value: "PL2" }],
    ["https://www.youtube.com/@SomeDJ", { kind: "handle", value: "SomeDJ" }],
  ])("reads %s", (input, expected) => {
    expect(parseLink(input)).toEqual(expected);
  });

  it.each(["", "   ", "https://vimeo.com/123", "https://www.youtube.com/"])("rejects %j", (input) => {
    expect(() => parseLink(input)).toThrow(YouTubeError);
  });
});

describe("isoToSeconds", () => {
  it("converts ISO 8601 durations", () => {
    expect(isoToSeconds("PT3M45S")).toBe(225);
    expect(isoToSeconds("PT1H2M3S")).toBe(3723);
    expect(isoToSeconds("PT10S")).toBe(10);
  });
  it("returns null for missing or odd values", () => {
    expect(isoToSeconds(undefined)).toBeNull();
    expect(isoToSeconds("P1D")).toBeNull();
  });
});

describe("guessArtistTrack", () => {
  it("splits on a dash and drops noise like (Official Video)", () => {
    expect(guessArtistTrack("Kabza De Small - Sponono (Official Music Video)")).toEqual({
      artist: "Kabza De Small",
      track: "Sponono",
    });
  });
  it("keeps the whole title as the track when there is no dash", () => {
    expect(guessArtistTrack("Sponono [Lyrics]")).toEqual({ artist: "", track: "Sponono" });
  });
  it("cleanTitle removes noise in brackets", () => {
    expect(cleanTitle("Song (Official Audio) [4K]")).toBe("Song");
  });
});
