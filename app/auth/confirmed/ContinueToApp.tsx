"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Props = { href: string; label: string; seconds?: number };

/** Button that continues on click, or by itself after `seconds` when given. */
export default function ContinueToApp({ href, label, seconds }: Props) {
  const router = useRouter();
  const [left, setLeft] = useState(seconds ?? 0);

  useEffect(() => {
    if (!seconds) return;
    if (left <= 0) {
      router.replace(href);
      return;
    }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left, seconds, href, router]);

  return (
    <button type="button" className="auth-submit confirm-continue" onClick={() => router.replace(href)}>
      {label}
      {seconds ? <span className="confirm-count">{left > 0 ? ` (${left})` : ""}</span> : null}
    </button>
  );
}
