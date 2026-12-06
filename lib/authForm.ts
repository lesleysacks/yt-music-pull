export type AuthMode = "login" | "signup";

export const MIN_PASSWORD_LENGTH = 8;

/** Returns an error message for the form, or null when it can be sent. */
export function validateAuthForm(
  mode: AuthMode,
  email: string,
  password: string,
  confirm: string
): string | null {
  if (!email.trim()) return "Enter your email.";
  if (!password) return "Enter your password.";
  if (mode === "login") return null;
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
  }
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}

/** Turns Supabase auth errors into plain sentences. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match an account.";
  if (m.includes("email not confirmed")) return "Confirm your email first: click the link we sent you, then log in.";
  if (m.includes("already registered") || m.includes("already been registered")) {
    return "There's already an account with that email. Log in instead.";
  }
  return message;
}
