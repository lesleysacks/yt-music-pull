import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { VideoRow } from "@/lib/youtube";
import VideoGrid from "@/app/components/VideoGrid";
import DeletePullButton from "./DeletePullButton";

export const dynamic = "force-dynamic";

export default async function HistoryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pulls")
    .select("id, source, url, kind, region, video_count, rows, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return (
      <main className="wrap">
        <p className="error">Couldn&apos;t load this pull: {error.message}</p>
      </main>
    );
  }
  if (!data) notFound();

  const when = new Date(data.created_at).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" });
  const title =
    data.source !== "link"
      ? data.kind === "trending"
        ? `Trending in ${data.region}`
        : `${data.kind} in ${data.region}`
      : `${data.kind} pull`;

  return (
    <main className="wrap">
      <p className="small">
        <Link href="/history">← History</Link>
      </p>
      <header className="toolbar">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {when}
            {data.url ? (
              <>
                {" · "}
                <a href={data.url} target="_blank" rel="noreferrer">
                  original link
                </a>
              </>
            ) : null}
          </p>
        </div>
        <DeletePullButton id={data.id} />
      </header>

      <VideoGrid
        rows={data.rows as VideoRow[]}
        context={{
          pulledAt: data.created_at,
          source:
            data.source !== "link"
              ? `${data.kind} ${data.region}`
              : `${data.kind}: ${data.url ?? ""}`,
        }}
        summary={`${data.video_count} videos, as they were at the time of this pull`}
        filePrefix={data.source !== "link" ? `trending-${data.region}` : "yt-pull"}
      />
    </main>
  );
}
