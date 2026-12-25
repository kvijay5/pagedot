import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Lazy runtime environment lookup for server code.
 *
 * Why this exists: Next.js/webpack statically replaces literal
 * `process.env.NEXT_PUBLIC_*` member expressions with the value present at
 * BUILD time. On Cloudflare Workers Builds, `.env.local` is not present and
 * NEXT_PUBLIC_* values are often only configured as Runtime Variables, so the
 * literal reads compile to `undefined` in the server bundle. A dynamic bracket
 * lookup (`env[key]`) cannot be statically replaced, so it sees the runtime
 * values that OpenNext copies from the Worker bindings into `process.env`.
 *
 * Order:
 *  1. `process.env[key]` (dynamic, never inlined).
 *  2. `getCloudflareContext().env[key]` (inside try/catch so Node `next start`,
 *     Vitest, and static generation — where no Cloudflare context exists — work).
 *
 * Returns the trimmed value, or `undefined` when missing/blank.
 * Server-only: do not import from "use client" modules (pulls in the adapter).
 */
function normalize(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readProcessEnv(key: string): string | undefined {
  try {
    const env = process.env as Record<string, string | undefined>;
    return normalize(env[key]);
  } catch {
    return undefined;
  }
}

function readCloudflareEnv(key: string): string | undefined {
  try {
    const ctx = getCloudflareContext();
    const env = ctx?.env as unknown as Record<string, unknown> | undefined;
    return normalize(env?.[key]);
  } catch {
    // No Cloudflare request context (Node, Vitest, build-time prerender).
    return undefined;
  }
}

export function getRuntimeEnv(key: string): string | undefined {
  return readProcessEnv(key) ?? readCloudflareEnv(key);
}
