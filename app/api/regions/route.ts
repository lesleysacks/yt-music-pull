import { NextResponse } from "next/server";
import { listRegions, YouTubeError } from "@/lib/youtube";

export const runtime = "nodejs";
// The country list barely changes; cache the response for a day.
export const revalidate = 86400;

export async function GET() {
  try {
    const regions = await listRegions();
    return NextResponse.json(
      { regions },
      { headers: { "Cache-Control": "private, max-age=86400" } }
    );
  } catch (err) {
    if (err instanceof YouTubeError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not load countries." }, { status: 500 });
  }
}
