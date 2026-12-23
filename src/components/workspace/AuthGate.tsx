"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import type { UserRecord } from "@/lib/types";

interface AuthGateProps {
  authMode: "supabase" | "local";
  onSignedIn: (user: UserRecord) => void;
}

export function AuthGate({ authMode, onSignedIn }: AuthGateProps) {
  const [email, setEmail] = useState(
    authMode === "local" ? "founder@pagedot.dev" : ""
  );
  const [loading, setLoading] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: authMode === "supabase" ? "magic_link" : "local",
          email: trimmed,
        }),
      });
      const data = (await res.json()) as {
        user?: UserRecord;
        magicLinkSent?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        setLoading(false);
        return;
      }

      if (data.magicLinkSent) {
        setMagicLinkSent(true);
        setLoading(false);
        return;
      }

      if (data.user) {
        onSignedIn(data.user);
      }
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "oauth", provider: "google" }),
      });
      const data = (await res.json()) as { redirectUrl?: string; error?: string };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error || "Google sign-in is unavailable.");
        setLoading(false);
        return;
      }
      window.location.href = data.redirectUrl;
    } catch {
      setError("Could not start Google sign-in.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#FAFAFA] flex flex-col">
      <header className="border-b border-[#232329] h-14 flex items-center px-4 sm:px-6 justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF4D00]" />
          <span className="font-mono text-sm font-semibold tracking-tight">
            {BRAND_NAME}
          </span>
        </Link>
        <Link
          href="/"
          className="font-mono text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
        >
          Back to overview
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md border border-[#232329] bg-[#121215] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
              Project Workspace
            </p>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Sign in to {BRAND_NAME}
            </h1>
            <p className="text-sm text-[#A1A1AA]">
              No onboarding wizard. You land directly in your pin inbox with a
              starter project and 1-line script tag ready to copy.
            </p>
          </div>

          {magicLinkSent ? (
            <div className="border border-[#232329] bg-[#0A0A0B] p-4 space-y-2">
              <p className="text-sm font-medium text-[#FAFAFA]">
                Magic link sent to {email}
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Open the link in your email to enter your {BRAND_NAME} workspace.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {authMode === "supabase" && (
                <>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 border border-[#32323B] bg-[#0A0A0B] px-4 py-2.5 text-sm font-medium text-[#FAFAFA] hover:border-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <span>Continue with Google</span>
                  </button>
                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-[#232329]" />
                    <span className="font-mono text-[11px] text-[#71717A] uppercase">
                      or
                    </span>
                    <div className="h-px flex-1 bg-[#232329]" />
                  </div>
                </>
              )}

              <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]"
                  >
                    Work email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A]" />
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="you@studio.com"
                      className="w-full border border-[#232329] bg-[#0A0A0B] pl-9 pr-3 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs text-[#FF4D00]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#FF4D00] px-4 py-2.5 text-sm font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? "Signing in..."
                      : authMode === "supabase"
                        ? "Send Magic Link"
                        : "Enter Workspace"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          {authMode === "local" && (
            <p className="font-mono text-[11px] text-[#71717A] border-t border-[#232329] pt-4">
              Local workspace mode active (Supabase env vars not set). Session
              persists via HTTP-only cookie.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
