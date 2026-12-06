import { NextResponse } from "next/server";
import { parseLink, pullVideos, YouTubeError } from "@/lib/youtube";
import { savePull } from "@/lib/history";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { url?: unknown; max?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with a url field." }, { status: 400 });
  }

  const url = typeof body.url === "string" ? body.url : "";
  const max = typeof body.max === "number" ? body.max : 200;

  try {
    const { kind, value } = parseLink(url);
    const rows = await pullVideos(kind, value, max);
    const historyId = await savePull({ source: "link", url: url.trim(), kind, rows });
    return NextResponse.json({ kind, count: rows.length, rows, historyId });
  } catch (err) {
    if (err instanceof YouTubeError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Something went wrong pulling those videos." }, { status: 500 });
  }
}
