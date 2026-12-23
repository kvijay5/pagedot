import { NextRequest, NextResponse } from "next/server";
import { createSupabaseRouteClient } from "@/lib/auth";
import { getStore, isSupabaseConfigured } from "@/lib/store";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (code && isSupabaseConfigured()) {
    const supabase = await createSupabaseRouteClient();
    const { data } = await supabase.auth.exchangeCodeForSession(code);
    if (data.user && data.user.email) {
      const store = getStore();
      await store.getOrCreateUser(data.user.id, data.user.email);
    }
  }

  return NextResponse.redirect(new URL("/app", url.origin));
}
