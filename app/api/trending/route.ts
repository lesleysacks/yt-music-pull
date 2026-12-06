import { NextResponse } from "next/server";
import { trendingMusic, YouTubeError } from "@/lib/youtube";
import { savePull } from "@/lib/history";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const region = (searchParams.get("region") ?? "ZA").toUpperCase().slice(0, 2);
  const save = searchParams.get("save") !== "0";

  try {
    const rows = await trendingMusic(region, 50);
    const historyId = save
      ? await savePull({ source: "trending", kind: "trending", region, rows })
      : null;
    return NextResponse.json({ kind: "trending", region, count: rows.length, rows, historyId });
  } catch (err) {
    if (err instanceof YouTubeError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not load trending music." }, { status: 500 });
  }
}
