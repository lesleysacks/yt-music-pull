import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The sign-up confirmation email links here. Supabase has already confirmed the
// email by the time the browser arrives; this swaps the one-time code for a
// session so the person is logged in. If the code can't be used (for example the
// link was opened in a different browser), they are sent to log in instead.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/", url.origin));
  }

  return NextResponse.redirect(new URL("/login?confirmed=1", url.origin));
}
