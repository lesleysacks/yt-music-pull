import { describe, expect, it } from "vitest";
import { friendlyAuthError, validateAuthForm } from "@/lib/authForm";

describe("validateAuthForm", () => {
  it("needs an email and password in both modes", () => {
    expect(validateAuthForm("login", "", "x", "")).toMatch(/email/);
    expect(validateAuthForm("signup", "a@b.co", "", "")).toMatch(/password/);
  });

  it("does not check length or confirmation when logging in", () => {
    expect(validateAuthForm("login", "a@b.co", "short", "")).toBeNull();
  });

  it("needs 8+ characters and a matching confirmation to sign up", () => {
    expect(validateAuthForm("signup", "a@b.co", "short", "short")).toMatch(/8 characters/);
    expect(validateAuthForm("signup", "a@b.co", "longenough", "different")).toMatch(/match/);
    expect(validateAuthForm("signup", "a@b.co", "longenough", "longenough")).toBeNull();
  });
});

describe("friendlyAuthError", () => {
  it("rewrites known Supabase messages and passes others through", () => {
    expect(friendlyAuthError("Invalid login credentials")).toMatch(/don't match/);
    expect(friendlyAuthError("User already registered")).toMatch(/Log in instead/);
    expect(friendlyAuthError("Something else")).toBe("Something else");
  });
});
