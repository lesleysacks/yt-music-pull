"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeletePullButton({ id }: { id: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    const { error } = await createClient().from("pulls").delete().eq("id", id);
    setBusy(false);
    if (error) return setError(error.message);
    router.replace("/history");
    router.refresh();
  }

  if (!confirming) {
    return (
      <button type="button" className="secondary" onClick={() => setConfirming(true)}>
        Delete
      </button>
    );
  }

  return (
    <div className="exports">
      <span className="small muted">Delete this pull for good?</span>
      <button type="button" className="danger" onClick={remove} disabled={busy}>
        {busy ? "Deleting..." : "Yes, delete"}
      </button>
      <button type="button" className="secondary" onClick={() => setConfirming(false)} disabled={busy}>
        Cancel
      </button>
      {error && <span className="small error-text">{error}</span>}
    </div>
  );
}
