import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  createSupabaseRouteClient,
  getSessionUser,
  setLocalSessionCookie,
} from "@/lib/auth";
import { getRuntimeEnv } from "@/lib/env";
import { getStore, getSupabaseEnvCheck, isSupabaseConfigured } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    authMode: isSupabaseConfigured() ? "supabase" : "local",
    // Temporary safe debug (booleans only, no values) for Cloudflare runtime env checks.
    envCheck: getSupabaseEnvCheck(),
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const origin =
    getRuntimeEnv("NEXT_PUBLIC_APP_URL") || new URL(request.url).origin;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseRouteClient();
    const mode = typeof body.mode === "string" ? body.mode : "magic_link";

    if (mode === "oauth") {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback`,
        },
      });
      if (error || !data.url) {
        return NextResponse.json(
          { error: error?.message || "Could not start Google sign-in." },
          { status: 400 }
        );
      }
      return NextResponse.json({ redirectUrl: data.url });
    }

    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ magicLinkSent: true, email });
  }

  // Local mode: 1-click email sign-in with HTTP-only cookie
  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const email = rawEmail || "founder@pagedot.dev";
  if (!email.includes("@")) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const store = getStore();
  const user = await store.getOrCreateUser(null, email);
  await setLocalSessionCookie(user);

  return NextResponse.json({ user, authMode: "local" });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
