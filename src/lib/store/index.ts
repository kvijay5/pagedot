import { getRuntimeEnv } from "../env";
import { localStore } from "./local-store";
import { supabaseStore } from "./supabase-store";

export interface SupabaseEnvCheck {
  hasUrl: boolean;
  hasAnon: boolean;
  hasServiceRole: boolean;
}

/** Safe booleans only — never exposes secret values. */
export function getSupabaseEnvCheck(): SupabaseEnvCheck {
  return {
    hasUrl: Boolean(getRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL")),
    hasAnon: Boolean(getRuntimeEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")),
    hasServiceRole: Boolean(getRuntimeEnv("SUPABASE_SERVICE_ROLE_KEY")),
  };
}

export function isSupabaseConfigured(): boolean {
  const url = getRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anon = getRuntimeEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const service = getRuntimeEnv("SUPABASE_SERVICE_ROLE_KEY");
  return Boolean(
    url &&
      anon &&
      service &&
      !url.includes("your-project.supabase.co") &&
      !anon.includes("your-supabase-anon-key") &&
      !service.includes("your-supabase-service-role-key")
  );
}

export function getStore() {
  return isSupabaseConfigured() ? supabaseStore : localStore;
}
