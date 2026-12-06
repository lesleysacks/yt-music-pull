import type { Metadata } from "next";
import Link from "next/link";
import { createClient, isAllowedEmail } from "@/lib/supabase/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "YouTube Music Pull",
  description: "Paste a YouTube link and pull titles and metadata.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let email: string | null = null;
  try {
    const {
      data: { user },
    } = await (await createClient()).auth.getUser();
    // Only show the app's nav to accounts on the allowlist.
    email = user?.email && isAllowedEmail(user.email) ? user.email : null;
  } catch {
    email = null;
  }

  return (
    <html lang="en">
      <body>
        {email && (
          <nav className="nav">
            <div className="nav-inner">
              <span className="brand">YT Music Pull</span>
              <Link href="/">Pull</Link>
              <Link href="/trending">Trending</Link>
              <Link href="/history">History</Link>
              <span className="spacer" />
              <span className="small muted">{email}</span>
              <form action="/auth/signout" method="post">
                <button type="submit" className="secondary small-btn">
                  Sign out
                </button>
              </form>
            </div>
          </nav>
        )}
        {children}
      </body>
    </html>
  );
}
