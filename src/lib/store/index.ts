import { localStore } from "./local-store";
import { supabaseStore } from "./supabase-store";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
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
