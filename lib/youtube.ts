// Server-only helpers for the YouTube Data API v3.
// The API key is read from process.env.YOUTUBE_API_KEY and never sent to the browser.

const API = "https://www.googleapis.com/youtube/v3";

export type LinkKind = "video" | "playlist" | "handle";

export type VideoRow = {
  n: number;
  video_id: string;
  url: string;
  title: string;
  thumbnail: string | null;
  guess_artist: string;
  guess_track: string;
  channel: string | null;
  published_at: string | null;
  added_to_playlist: string | null;
  duration_seconds: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  tags: string;
  description: string;
};

export class YouTubeError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function parseLink(input: string): { kind: LinkKind; value: string } {
  let raw = input.trim();
  if (!raw) throw new YouTubeError("Paste a YouTube link first.");
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new YouTubeError("That doesn't look like a valid link.");
  }

  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" && parts[0]) return { kind: "video", value: parts[0] };

  if (host === "youtube.com" || host === "music.youtube.com") {
    const list = url.searchParams.get("list");
    if (list) return { kind: "playlist", value: list };
    const v = url.searchParams.get("v");
    if (v) return { kind: "video", value: v };
    if (parts[0] === "shorts" && parts[1]) return { kind: "video", value: parts[1] };
    if (parts[0]?.startsWith("@")) return { kind: "handle", value: parts[0].slice(1) };
  }

  throw new YouTubeError(
    "Not a YouTube video, playlist, Shorts or @channel link."
  );
}

async function apiGet<T>(endpoint: string, params: Record<string, string | number | undefined>): Promise<T> {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new YouTubeError("Server is missing YOUTUBE_API_KEY.", 500);

  const qs = new URLSearchParams({ key });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) qs.set(k, String(v));
  }

  const res = await fetch(`${API}/${endpoint}?${qs.toString()}`, { cache: "no-store" });
  if (!res.ok) {
    const body = await res.text();
    throw new YouTubeError(
      `YouTube API error ${res.status} on ${endpoint}: ${body.slice(0, 300)}`,
      res.status === 403 ? 403 : 502
    );
  }
  return (await res.json()) as T;
}

const DUR_RE = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/;

export function isoToSeconds(duration?: string): number | null {
  const m = DUR_RE.exec(duration ?? "");
  if (!m) return null;
  const [h, mi, s] = [m[1], m[2], m[3]].map((x) => (x ? Number(x) : 0));
  return h * 3600 + mi * 60 + s;
}

const NOISE =
  /[([][^)\]]*?(official|video|audio|lyrics?|visuali[sz]er|hd|4k|mv|full (?:song|album)|music video)[^)\]]*[)\]]/gi;

export function cleanTitle(title: string): string {
  return title.replace(NOISE, "").replace(/\s+/g, " ").replace(/^[\s\-|]+|[\s\-|]+$/g, "");
}

export function guessArtistTrack(title: string): { artist: string; track: string } {
  const cleaned = cleanTitle(title);
  const parts = cleaned.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    return { artist: parts[0].trim(), track: parts.slice(1).join(" - ").trim() };
  }
  return { artist: "", track: cleaned };
}

type Thumb = { url: string };
type Snippet = {
  title?: string;
  channelTitle?: string;
  publishedAt?: string;
  description?: string;
  tags?: string[];
  thumbnails?: Record<string, Thumb>;
};

function bestThumb(thumbs?: Record<string, Thumb>): string | null {
  if (!thumbs) return null;
  return (thumbs.medium ?? thumbs.high ?? thumbs.default)?.url ?? null;
}

async function channelUploadsPlaylist(handle: string): Promise<string> {
  const data = await apiGet<{
    items?: { contentDetails: { relatedPlaylists: { uploads: string } } }[];
  }>("channels", { part: "contentDetails", forHandle: "@" + handle });
  const uploads = data.items?.[0]?.contentDetails.relatedPlaylists.uploads;
  if (!uploads) throw new YouTubeError(`No channel found for @${handle}.`, 404);
  return uploads;
}

async function playlistVideoIds(
  playlistId: string,
  limit: number
): Promise<{ video_id: string; added_to_playlist: string | null }[]> {
  const out: { video_id: string; added_to_playlist: string | null }[] = [];
  let token: string | undefined;
  do {
    const data = await apiGet<{
      nextPageToken?: string;
      items?: {
        snippet?: { publishedAt?: string };
        contentDetails?: { videoId?: string };
      }[];
    }>("playlistItems", {
      part: "snippet,contentDetails",
      playlistId,
      maxResults: 50,
      pageToken: token,
    });
    for (const it of data.items ?? []) {
      const vid = it.contentDetails?.videoId;
      if (vid) {
        out.push({ video_id: vid, added_to_playlist: it.snippet?.publishedAt ?? null });
        if (out.length >= limit) return out;
      }
    }
    token = data.nextPageToken;
  } while (token);
  return out;
}

type VideoItem = {
  id: string;
  snippet?: Snippet;
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
};

async function videoDetails(ids: string[]): Promise<Map<string, VideoItem>> {
  const map = new Map<string, VideoItem>();
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const data = await apiGet<{ items?: VideoItem[] }>("videos", {
      part: "snippet,contentDetails,statistics",
      id: chunk.join(","),
    });
    for (const v of data.items ?? []) map.set(v.id, v);
  }
  return map;
}

export async function pullVideos(
  kind: LinkKind,
  value: string,
  limit = 200
): Promise<VideoRow[]> {
  const cap = Math.min(Math.max(limit, 1), 500);

  let ids: { video_id: string; added_to_playlist: string | null }[];
  if (kind === "video") {
    ids = [{ video_id: value, added_to_playlist: null }];
  } else if (kind === "handle") {
    ids = await playlistVideoIds(await channelUploadsPlaylist(value), cap);
  } else {
    ids = await playlistVideoIds(value, cap);
  }

  if (ids.length === 0) throw new YouTubeError("No videos found for that link.", 404);

  const details = await videoDetails(ids.map((i) => i.video_id));
  return buildRows(ids, details);
}

// Most-popular music videos (category 10) for a region, e.g. "ZA" for South Africa.
export async function trendingMusic(regionCode = "ZA", limit = 50): Promise<VideoRow[]> {
  const cap = Math.min(Math.max(limit, 1), 50);
  const data = await apiGet<{ items?: VideoItem[] }>("videos", {
    part: "snippet,contentDetails,statistics",
    chart: "mostPopular",
    regionCode,
    videoCategoryId: 10,
    maxResults: cap,
  });
  const items = data.items ?? [];
  if (items.length === 0) {
    throw new YouTubeError(`YouTube returned no trending music for region ${regionCode}.`, 404);
  }
  const details = new Map(items.map((v) => [v.id, v]));
  return buildRows(
    items.map((v) => ({ video_id: v.id, added_to_playlist: null })),
    details
  );
}

// Every country YouTube supports, e.g. { code: "ZA", name: "South Africa" }.
export async function listRegions(): Promise<{ code: string; name: string }[]> {
  const data = await apiGet<{ items?: { id: string; snippet?: { gl?: string; name?: string } }[] }>(
    "i18nRegions",
    { part: "snippet", hl: "en" }
  );
  return (data.items ?? [])
    .map((r) => ({ code: r.snippet?.gl ?? r.id, name: r.snippet?.name ?? r.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Most-viewed recent music videos for a genre in a country.
// Uses search.list, which costs 100 quota units per call (vs 1 for the chart), so use it on demand.
export async function genreTop(
  regionCode: string,
  genre: string,
  days = 30,
  limit = 25
): Promise<VideoRow[]> {
  const q = genre.trim().slice(0, 60);
  if (!q) throw new YouTubeError("Choose or type a genre.");
  const publishedAfter = new Date(Date.now() - Math.min(Math.max(days, 1), 365) * 86400000).toISOString();

  const data = await apiGet<{ items?: { id?: { videoId?: string } }[] }>("search", {
    part: "snippet",
    type: "video",
    videoCategoryId: 10,
    q: `${q} music`,
    regionCode,
    order: "viewCount",
    publishedAfter,
    maxResults: Math.min(Math.max(limit, 1), 50),
  });
  const ids = (data.items ?? []).map((i) => i.id?.videoId).filter((v): v is string => !!v);
  if (ids.length === 0) {
    throw new YouTubeError(`No ${q} music found for ${regionCode} in the last ${days} days.`, 404);
  }
  const details = await videoDetails(ids);
  const rows = buildRows(
    ids.map((id) => ({ video_id: id, added_to_playlist: null })),
    details
  );
  // Search results are ordered by views at search time; re-sort with fresh counts.
  return rows
    .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
    .map((r, i) => ({ ...r, n: i + 1 }));
}

function buildRows(
  ids: { video_id: string; added_to_playlist: string | null }[],
  details: Map<string, VideoItem>
): VideoRow[] {
  return ids.map((item, idx) => {
    const v = details.get(item.video_id);
    const title = v?.snippet?.title ?? "(unavailable: private, deleted or region-blocked)";
    const { artist, track } = guessArtistTrack(title);
    const stats = v?.statistics ?? {};
    return {
      n: idx + 1,
      video_id: item.video_id,
      url: `https://www.youtube.com/watch?v=${item.video_id}`,
      title,
      thumbnail: bestThumb(v?.snippet?.thumbnails),
      guess_artist: artist,
      guess_track: track,
      channel: v?.snippet?.channelTitle ?? null,
      published_at: v?.snippet?.publishedAt ?? null,
      added_to_playlist: item.added_to_playlist,
      duration_seconds: isoToSeconds(v?.contentDetails?.duration),
      views: stats.viewCount !== undefined ? Number(stats.viewCount) : null,
      likes: stats.likeCount !== undefined ? Number(stats.likeCount) : null,
      comments: stats.commentCount !== undefined ? Number(stats.commentCount) : null,
      tags: (v?.snippet?.tags ?? []).join("; "),
      description: (v?.snippet?.description ?? "").slice(0, 300).replace(/\n/g, " "),
    };
  });
}
