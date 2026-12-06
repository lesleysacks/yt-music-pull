"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendlyAuthError, MIN_PASSWORD_LENGTH, validateAuthForm, type AuthMode } from "@/lib/authForm";
import PasswordField from "./PasswordField";
import { AUTH_PHOTOS, UNSPLASH_HOME, photoSrcSet, photoUrl } from "./photos";

const COPY: Record<AuthMode, { title: string; lead: string; submit: string; tagline: string }> = {
  login: {
    title: "Welcome back",
    lead: "Log in to pick up where you left off.",
    submit: "Log in",
    tagline: "Back to the charts.",
  },
  signup: {
    title: "Create your account",
    lead: "Set up a login with your email and a password.",
    submit: "Create account",
    tagline: "Spot what's trending first.",
  },
};

const NOT_ALLOWED_MESSAGE =
  "This account can't use the app yet. It's private for now, so ask the owner to add your email.";

function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(params.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(
    params.get("confirmed") ? "Your email is confirmed. Log in to continue." : null
  );
  const [shake, setShake] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  // The proxy sends signed-in accounts that aren't on the allowlist back here
  // with ?error=not-allowed. Sign them out so they aren't left half logged in,
  // and say why. This runs on every visit with that flag, including right after
  // a successful log in, when the page is already mounted.
  const notAllowed = params.get("error") === "not-allowed";
  useEffect(() => {
    if (!notAllowed) return;
    let cancelled = false;
    createClient()
      .auth.signOut()
      .finally(() => {
        if (cancelled) return;
        setInfo(null);
        setError(NOT_ALLOWED_MESSAGE);
        setShake((n) => n + 1);
        setPassword("");
        router.replace("/login");
        router.refresh();
      });
    return () => {
      cancelled = true;
    };
  }, [notAllowed, router]);

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setInfo(null);
    setConfirm("");
  }

  function fail(message: string) {
    setError(message);
    setShake((n) => n + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const invalid = validateAuthForm(mode, email, password, confirm);
    if (invalid) return fail(invalid);

    setBusy(true);
    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setBusy(false);
      if (error) return fail(friendlyAuthError(error.message));
      router.replace("/");
      router.refresh();
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) return fail(friendlyAuthError(error.message));
    if (data.session) {
      router.replace("/");
      router.refresh();
    } else {
      setMode("login");
      setConfirm("");
      setInfo("Account created. Check your email and click the confirmation link, then log in here.");
    }
  }

  const copy = COPY[mode];
  const photo = AUTH_PHOTOS[mode];
  const isSignup = mode === "signup";

  return (
    <main className="auth-shell" data-mode={mode}>
      <section className="auth-visual">
        {(Object.keys(AUTH_PHOTOS) as AuthMode[]).map((m) => {
          const p = AUTH_PHOTOS[m];
          return (
            // Hotlinked from Unsplash's CDN, which already resizes and compresses.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={m}
              className={`auth-photo${m === mode ? " is-active" : ""}`}
              src={photoUrl(p, 1280)}
              srcSet={photoSrcSet(p)}
              sizes="(min-width: 900px) 55vw, 100vw"
              alt={m === mode ? p.alt : ""}
              fetchPriority={m === "login" ? "high" : "low"}
              decoding="async"
            />
          );
        })}
        <div className="auth-visual-overlay" />
        <div className="auth-visual-text">
          <span className="auth-brand">YT Music Pull</span>
          <p key={mode} className="auth-tagline">
            {copy.tagline}
          </p>
        </div>
        <p className="auth-credit">
          Photo by{" "}
          <a href={photo.profile} target="_blank" rel="noopener noreferrer">
            {photo.photographer}
          </a>{" "}
          on{" "}
          <a href={UNSPLASH_HOME} target="_blank" rel="noopener noreferrer">
            Unsplash
          </a>
        </p>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Log in or create an account">
            <span className="auth-tab-indicator" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              id="tab-login"
              aria-selected={!isSignup}
              aria-controls="auth-form"
              className="auth-tab"
              onClick={() => switchMode("login")}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              id="tab-signup"
              aria-selected={isSignup}
              aria-controls="auth-form"
              className="auth-tab"
              onClick={() => switchMode("signup")}
            >
              Create account
            </button>
          </div>

          <div key={mode} className="auth-heading">
            <h1>{copy.title}</h1>
            <p className="muted">{copy.lead}</p>
          </div>

          <form
            id="auth-form"
            role="tabpanel"
            aria-labelledby={isSignup ? "tab-signup" : "tab-login"}
            onSubmit={submit}
            noValidate
            className="auth-form"
          >
            <div className="auth-field">
              <label htmlFor="auth-email">Email</label>
              <input
                ref={emailRef}
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                disabled={busy}
              />
            </div>

            <PasswordField
              id="auth-password"
              label="Password"
              value={password}
              onChange={setPassword}
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              disabled={busy}
              hint={isSignup ? `At least ${MIN_PASSWORD_LENGTH} characters.` : undefined}
            />

            <div className={`auth-collapse${isSignup ? " is-open" : ""}`} inert={!isSignup}>
              <div className="auth-collapse-inner">
                <PasswordField
                  id="auth-confirm"
                  label="Confirm password"
                  value={confirm}
                  onChange={setConfirm}
                  autoComplete="new-password"
                  required={isSignup}
                  disabled={busy}
                />
              </div>
            </div>

            <button type="submit" className="auth-submit" disabled={busy}>
              <span className={busy ? "auth-spinner" : "auth-spinner is-hidden"} aria-hidden="true" />
              <span key={mode} className="auth-submit-label">
                {busy ? "Please wait..." : copy.submit}
              </span>
            </button>
          </form>

          <div aria-live="polite">
            {error && (
              <p key={shake} className="error auth-message auth-shake">
                {error}
              </p>
            )}
            {info && <p className="info auth-message">{info}</p>}
          </div>

          <p className="small muted auth-switch">
            {isSignup ? "Already have an account? " : "New here? "}
            <button type="button" className="link" onClick={() => switchMode(isSignup ? "login" : "signup")}>
              {isSignup ? "Log in" : "Create an account"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
