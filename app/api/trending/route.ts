import { NextResponse } from "next/server";
import { genreTop, trendingMusic, YouTubeError } from "@/lib/youtube";
import { savePull } from "@/lib/history";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/trending?region=ZA                 -> YouTube's Music chart for the country (1 quota unit)
// GET /api/trending?region=NG&genre=afrobeats&days=30 -> most-viewed recent genre videos (~101 units)
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const region = (searchParams.get("region") ?? "ZA").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "ZA";
  const genre = (searchParams.get("genre") ?? "").trim().slice(0, 60);
  const days = Number(searchParams.get("days") ?? 30) || 30;
  // Loads are not saved to History unless asked (?save=1); the page has a "Save to History" button.
  const save = searchParams.get("save") === "1";

  try {
    const rows = genre ? await genreTop(region, genre, days, 25) : await trendingMusic(region, 50);
    const kind = genre ? `genre: ${genre} (${days}d)` : "trending";
    const historyId = save ? await savePull({ source: "trending", kind, region, rows }) : null;
    return NextResponse.json({ kind, region, genre: genre || null, days, count: rows.length, rows, historyId });
  } catch (err) {
    if (err instanceof YouTubeError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not load trending music." }, { status: 500 });
  }
}
