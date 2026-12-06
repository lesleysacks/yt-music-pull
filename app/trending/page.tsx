"use client";

import { useEffect, useState } from "react";
import type { VideoRow } from "@/lib/youtube";
import VideoGrid from "@/app/components/VideoGrid";
import WatchButton from "@/app/components/WatchButton";
import SaveToHistoryButton from "@/app/components/SaveToHistoryButton";

const GENRES = [
  "Amapiano",
  "Afrobeats",
  "Afro house",
  "Deep house",
  "House",
  "Gqom",
  "Kwaito",
  "Maskandi",
  "Hip hop",
  "R&B",
  "Pop",
  "Gospel",
  "Reggae",
  "Dancehall",
  "Latin",
  "Reggaeton",
  "K-pop",
  "EDM",
  "Techno",
  "Drum and bass",
  "Rock",
  "Jazz",
  "Country",
  "Bongo flava",
];

const FALLBACK_REGIONS = [
  { code: "ZA", name: "South Africa" },
  { code: "NG", name: "Nigeria" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
];

type TrendingResponse = {
  kind: string;
  region: string;
  genre: string | null;
  days: number;
  count: number;
  rows: VideoRow[];
  historyId: string | null;
  pulledAt: string;
};

export default function TrendingPage() {
  const [regions, setRegions] = useState(FALLBACK_REGIONS);
  const [region, setRegion] = useState("ZA");
  const [genreChoice, setGenreChoice] = useState(""); // "" = all music chart, "__custom" = typed
  const [customGenre, setCustomGenre] = useState("");
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TrendingResponse | null>(null);

  useEffect(() => {
    fetch("/api/regions")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.regions?.length) setRegions(j.regions);
      })
      .catch(() => {});
  }, []);

  const genre = genreChoice === "__custom" ? customGenre.trim() : genreChoice;
  const isGenre = genre !== "";

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ region });
      if (isGenre) {
        qs.set("genre", genre);
        qs.set("days", String(days));
      }
      const res = await fetch(`/api/trending?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed.");
      setData({ ...(json as TrendingResponse), pulledAt: new Date().toISOString() });
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  const regionName = (code?: string) => regions.find((r) => r.code === code)?.name ?? code;

  return (
    <main className="wrap">
      <header>
        <h1>Trending music</h1>
        <p className="muted">Any country, any genre. &quot;All music&quot; is YouTube&apos;s official music chart.</p>
      </header>

      <div className="bar">
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Country">
          {regions.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>

        <select value={genreChoice} onChange={(e) => setGenreChoice(e.target.value)} aria-label="Genre">
          <option value="">All music (chart)</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
          <option value="__custom">Other genre…</option>
        </select>

        {genreChoice === "__custom" && (
          <input
            type="text"
            value={customGenre}
            onChange={(e) => setCustomGenre(e.target.value)}
            placeholder="Type a genre, e.g. 3 step"
            aria-label="Custom genre"
            style={{ flex: "0 1 220px" }}
          />
        )}

        {isGenre && (
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Released within">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        )}

        <button type="button" onClick={load} disabled={loading || (genreChoice === "__custom" && !customGenre.trim())}>
          {loading ? "Loading..." : "Load"}
        </button>
      </div>

      {isGenre && (
        <p className="small muted">
          Genre results are the most-viewed {genre} videos released in that window. Each genre load uses about 100 of
          your 10,000 daily YouTube quota units; the chart uses 1.
        </p>
      )}

      {error && <p className="error">{error}</p>}

      {data && (
        <div className="watch-row">
          <WatchButton
            key={`${data.region}|${data.genre ?? ""}|${data.days}`}
            region={data.region}
            genre={data.genre}
            days={data.days}
          />
          <SaveToHistoryButton key={data.pulledAt} kind={data.kind} region={data.region} rows={data.rows} />
        </div>
      )}

      {data && (
        <VideoGrid
          rows={data.rows}
          context={{
            pulledAt: data.pulledAt,
            source: data.genre ? `${data.genre} ${data.region} ${data.days}d` : `trending ${data.region}`,
          }}
          filePrefix={data.genre ? `${data.genre.replace(/[^a-z0-9]+/gi, "-")}-${data.region}` : `trending-${data.region}`}
          summary={`${data.genre ? `Top ${data.count} ${data.genre} videos (last ${data.days} days)` : `Top ${data.count} music videos`} in ${regionName(
            data.region
          )}`}
        />
      )}
    </main>
  );
}
