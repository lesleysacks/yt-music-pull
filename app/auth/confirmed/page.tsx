import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import ContinueToApp from "./ContinueToApp";

export const metadata: Metadata = { title: "Email confirmed · YouTube Music Pull" };

export default async function ConfirmedPage() {
  let signedIn = false;
  try {
    const {
      data: { user },
    } = await (await createClient()).auth.getUser();
    signedIn = !!user;
  } catch {
    signedIn = false;
  }

  return (
    <main className="confirm-shell">
      <div className="auth-card confirm-card">
        <svg className="confirm-check" viewBox="0 0 52 52" aria-hidden="true">
          <circle className="confirm-check-ring" cx="26" cy="26" r="24" fill="none" />
          <path className="confirm-check-tick" fill="none" d="M15 27l7 7 15-16" />
        </svg>
        <h1>Email confirmed</h1>
        {signedIn ? (
          <>
            <p className="muted">You&apos;re all set. Taking you into the app...</p>
            <ContinueToApp href="/" seconds={3} label="Open the app" />
          </>
        ) : (
          <>
            <p className="muted">Your account is ready. Log in with your email and password to continue.</p>
            <ContinueToApp href="/login?confirmed=1" label="Log in" />
          </>
        )}
      </div>
    </main>
  );
}
