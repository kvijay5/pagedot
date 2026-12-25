import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getRuntimeEnv } from "./env";
import { getSupabaseEnvCheck, isSupabaseConfigured } from "./store";

const CF_CONTEXT = Symbol.for("__cloudflare-context__");
const KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "PAGEDOT_TEST_RUNTIME_KEY",
] as const;

const saved: Record<string, string | undefined> = {};

function setCfEnv(env: Record<string, unknown> | undefined) {
  const g = globalThis as unknown as Record<symbol, unknown>;
  if (env === undefined) delete g[CF_CONTEXT];
  else g[CF_CONTEXT] = { env, cf: undefined, ctx: {} };
}

beforeEach(() => {
  for (const k of KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  setCfEnv(undefined);
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  setCfEnv(undefined);
});

describe("getRuntimeEnv", () => {
  it("reads NEXT_PUBLIC_* keys dynamically from process.env", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    expect(getRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL")).toBe("https://example.supabase.co");
  });

  it("trims whitespace", () => {
    process.env.PAGEDOT_TEST_RUNTIME_KEY = "  value  ";
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBe("value");
  });

  it("returns undefined for empty or whitespace-only values", () => {
    process.env.PAGEDOT_TEST_RUNTIME_KEY = "";
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBeUndefined();
    process.env.PAGEDOT_TEST_RUNTIME_KEY = "   ";
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBeUndefined();
  });

  it("returns undefined when missing and no Cloudflare context exists (no throw)", () => {
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBeUndefined();
  });

  it("falls back to the Cloudflare context env when process.env is empty", () => {
    setCfEnv({ PAGEDOT_TEST_RUNTIME_KEY: " from-worker " });
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBe("from-worker");
    process.env.PAGEDOT_TEST_RUNTIME_KEY = "";
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBe("from-worker");
  });

  it("prefers process.env over the Cloudflare context", () => {
    process.env.PAGEDOT_TEST_RUNTIME_KEY = "from-process";
    setCfEnv({ PAGEDOT_TEST_RUNTIME_KEY: "from-worker" });
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBe("from-process");
  });

  it("ignores non-string Cloudflare bindings", () => {
    setCfEnv({ PAGEDOT_TEST_RUNTIME_KEY: { fetch() {} } });
    expect(getRuntimeEnv("PAGEDOT_TEST_RUNTIME_KEY")).toBeUndefined();
  });
});

describe("isSupabaseConfigured / envCheck", () => {
  it("is false and all booleans false when nothing is set", () => {
    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseEnvCheck()).toEqual({ hasUrl: false, hasAnon: false, hasServiceRole: false });
  });

  it("detects Supabase config supplied only via the Cloudflare runtime env", () => {
    setCfEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-test",
      SUPABASE_SERVICE_ROLE_KEY: "service-test",
    });
    expect(getSupabaseEnvCheck()).toEqual({ hasUrl: true, hasAnon: true, hasServiceRole: true });
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("reports which key is missing", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-test";
    expect(getSupabaseEnvCheck()).toEqual({ hasUrl: true, hasAnon: false, hasServiceRole: true });
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("treats placeholder values as not configured", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-test";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-test";
    expect(isSupabaseConfigured()).toBe(false);
  });
});
