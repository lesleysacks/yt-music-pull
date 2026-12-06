"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Watch = {
  id: string;
  region: string;
  genre: string | null;
  days: number;
  last_run_at: string | null;
  last_error: string | null;
};

function when(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" }) : "not yet";
}

export default function DailyWatches() {
  const [watches, setWatches] = useState<Watch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runNote, setRunNote] = useState<string | null>(null);
  const router = useRouter();

  function load() {
    createClient()
      .from("snapshot_watches")
      .select("id, region, genre, days, last_run_at, last_error")
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        setWatches((data ?? []) as Watch[]);
      });
  }

  useEffect(load, []);

  async function runNow() {
    setRunning(true);
    setError(null);
    setRunNote(null);
    try {
      const res = await fetch("/api/snapshots/run", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Run failed.");
      const ok = json.ran - json.failed;
      setRunNote(
        `Saved ${ok} of ${json.ran} snapshot${json.ran === 1 ? "" : "s"}${json.failed ? ` (${json.failed} failed, see below)` : ""}.`
      );
      load();
      router.refresh(); // reload the history table so the new Daily rows appear
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed.");
    } finally {
      setRunning(false);
    }
  }

  async function remove(id: string) {
    const { error } = await createClient().from("snapshot_watches").delete().eq("id", id);
    if (error) return setError(error.message);
    setWatches((w) => (w ?? []).filter((x) => x.id !== id));
  }

  if (watches === null) return null;

  return (
    <section className="watches">
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <h2>Daily snapshots</h2>
        {watches.length > 0 && (
          <button type="button" className="secondary" onClick={runNow} disabled={running}>
            {running ? "Running..." : "Run now"}
          </button>
        )}
      </div>
      <p className="small muted">
        Captured automatically every morning (around 06:00–07:00 SA time) and saved below as &quot;Daily&quot;.
      </p>
      {error && <p className="error">{error}</p>}
      {runNote && <p className="info">{runNote}</p>}
      {watches.length === 0 ? (
        <p className="small muted">
          None yet. On <Link href="/trending">Trending</Link>, load a country or genre and click &quot;Snapshot this
          daily&quot;.
        </p>
      ) : (
        <ul className="watch-list">
          {watches.map((w) => (
            <li key={w.id}>
              <strong>{w.genre ? `${w.genre} (${w.days}d)` : "Music chart"}</strong> · {w.region}
              <span className="small muted"> · last run: {when(w.last_run_at)}</span>
              {w.last_error && <span className="small error-text"> · {w.last_error}</span>}
              <button type="button" className="link small" onClick={() => remove(w.id)}>
                stop
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
