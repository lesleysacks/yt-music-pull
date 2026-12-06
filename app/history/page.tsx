import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { PullRecord } from "@/lib/history";
import ExportAllHistory from "./ExportAllHistory";
import DailyWatches from "./DailyWatches";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pulls")
    .select("id, source, url, kind, region, video_count, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const pulls = (data ?? []) as PullRecord[];

  return (
    <main className="wrap">
      <header className="toolbar">
        <div>
          <h1>History</h1>
          <p className="muted">Your last 100 pulls and trending snapshots.</p>
        </div>
        {pulls.length > 0 && <ExportAllHistory />}
      </header>

      <DailyWatches />

      {error && <p className="error">Couldn&apos;t load history: {error.message}</p>}

      {!error && pulls.length === 0 && (
        <p className="muted" style={{ marginTop: 20 }}>
          Nothing yet. <Link href="/">Pull a link</Link> or <Link href="/trending">load trending</Link>.
        </p>
      )}

      {pulls.length > 0 && (
        <table className="history">
          <thead>
            <tr>
              <th>When</th>
              <th>Type</th>
              <th>Source</th>
              <th className="right">Videos</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {pulls.map((p) => (
              <tr key={p.id}>
                <td>{new Date(p.created_at).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" })}</td>
                <td>
                  {p.source === "daily" && <span className="badge">Daily</span>}
                  {p.source === "link"
                    ? p.kind
                    : p.kind === "trending"
                      ? `Trending (${p.region})`
                      : `${p.kind} · ${p.region}`}
                </td>
                <td className="truncate" title={p.url ?? ""}>
                  {p.source === "link" ? p.url : "—"}
                </td>
                <td className="right">{p.video_count}</td>
                <td className="right">
                  <Link href={`/history/${p.id}`}>Open</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
