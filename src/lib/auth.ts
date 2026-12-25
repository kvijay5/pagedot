import crypto from "crypto";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getRuntimeEnv } from "./env";
import { getStore, isSupabaseConfigured } from "./store";
import type { UserRecord } from "./types";

const LOCAL_COOKIE_NAME = "pagedot_session";

function getCookieSecret(): string {
  return getRuntimeEnv("BILLING_WEBHOOK_SECRET") || "pagedot-local-dev-session-secret";
}

function signSessionPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getCookieSecret())
    .update(payload)
    .digest("base64url");
}

export function encodeLocalSession(data: { userId: string; email: string }): string {
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = signSessionPayload(encoded);
  return `${encoded}.${sig}`;
}

export function decodeLocalSession(
  token: string | undefined
): { userId: string; email: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = signSessionPayload(encoded);
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      userId?: string;
      email?: string;
    };
    if (typeof parsed.userId === "string" && typeof parsed.email === "string") {
      return { userId: parsed.userId, email: parsed.email };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createSupabaseRouteClient() {
  const cookieStore = await cookies();
  return createServerClient(
    getRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL") ?? "",
    getRuntimeEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") ?? "",
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            try {
              cookieStore.set(name, value, options);
            } catch {
              // ignore when called from Server Component read context
            }
          }
        },
      },
    }
  );
}

export async function getSessionUser(): Promise<UserRecord | null> {
  const store = getStore();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseRouteClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) return null;
    return store.getOrCreateUser(user.id, user.email);
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCAL_COOKIE_NAME)?.value;
  const decoded = decodeLocalSession(raw);
  if (!decoded) return null;

  const existing = await store.getUserById(decoded.userId);
  if (existing) return existing;
  return store.getOrCreateUser(decoded.userId, decoded.email);
}

export async function setLocalSessionCookie(user: UserRecord): Promise<void> {
  const cookieStore = await cookies();
  const token = encodeLocalSession({ userId: user.id, email: user.email });
  cookieStore.set(LOCAL_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(LOCAL_COOKIE_NAME);
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseRouteClient();
    await supabase.auth.signOut();
  }
}
