export const BRAND_NAME = "Pagedot";
export const BRAND_TAGLINE =
  "Runs on your real staging site — no proxy viewer, no client login, no seats.";
export const BRAND_ACCENT = "#FF4D00";

export type PlanTier = "free" | "solo_lifetime" | "pro_monthly";

export const FREE_LIMITS = {
  maxActiveProjects: 1,
  maxVisiblePins: 3,
  maxFreeExports: 1,
} as const;

export const PRICING = {
  solo: {
    id: "solo_lifetime" as const,
    name: "Solo License",
    priceLabel: "$39",
    cadence: "one-time",
    summary: "Pay once. Unlimited projects, pins, and client reviewers.",
  },
  pro: {
    id: "pro_monthly" as const,
    name: "Agency Flat",
    priceLabel: "$19",
    cadence: "/mo flat",
    summary: "Predictable flat monthly rate for active client rosters. No seats.",
  },
} as const;

export interface CompetitorRow {
  name: string;
  startingPrice: string;
  billingModel: string;
  freeAccess: string;
  aiExport: string;
  highlight?: boolean;
}

export const COMPETITOR_MATRIX: CompetitorRow[] = [
  {
    name: "Marker.io",
    startingPrice: "$59/mo ($39/mo yearly)",
    billingModel: "Recurring",
    freeAccess: "15-day trial",
    aiExport: "No",
  },
  {
    name: "BugHerd",
    startingPrice: "$50/mo ($42/mo yearly)",
    billingModel: "Recurring",
    freeAccess: "7-day trial",
    aiExport: "No",
  },
  {
    name: "Pastel",
    startingPrice: "$35/mo ($350/yr)",
    billingModel: "Recurring",
    freeAccess: "1 user, 1 canvas",
    aiExport: "No",
  },
  {
    name: BRAND_NAME,
    startingPrice: "$39 one-time (Solo) / $19/mo (Pro)",
    billingModel: "Pay once or monthly",
    freeAccess: "Live sandbox + Free preview",
    aiExport: "Yes (1-click Markdown)",
    highlight: true,
  },
];

/**
 * Reads a NEXT_PUBLIC_* value without letting webpack inline it to `undefined`
 * on the server. `baked` is the literal `process.env.NEXT_PUBLIC_*` expression,
 * which the browser bundle still needs (client code has no runtime env), and is
 * used as a fallback when the dynamic lookup finds nothing.
 */
function readPublicEnv(key: string, baked: string | undefined): string | undefined {
  try {
    const env = process.env as Record<string, string | undefined>;
    const dynamic = env[key];
    if (typeof dynamic === "string" && dynamic.trim()) return dynamic.trim();
  } catch {
    // ignore
  }
  if (typeof window === "undefined") {
    try {
      // Same global the OpenNext worker sets for getCloudflareContext().
      const ctx = (globalThis as unknown as Record<symbol, { env?: Record<string, unknown> } | undefined>)[
        Symbol.for("__cloudflare-context__")
      ];
      const value = ctx?.env?.[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    } catch {
      // ignore
    }
  }
  return typeof baked === "string" && baked.trim() ? baked.trim() : undefined;
}

export function getHostedCheckoutUrl(
  plan: "solo_lifetime" | "pro_monthly",
  opts?: { userId?: string; email?: string }
): string {
  const baseUrl =
    plan === "solo_lifetime"
      ? readPublicEnv("NEXT_PUBLIC_CHECKOUT_SOLO_URL", process.env.NEXT_PUBLIC_CHECKOUT_SOLO_URL) ||
        "/app?upgrade=solo_lifetime"
      : readPublicEnv("NEXT_PUBLIC_CHECKOUT_PRO_URL", process.env.NEXT_PUBLIC_CHECKOUT_PRO_URL) ||
        "/app?upgrade=pro_monthly";

  if (baseUrl.startsWith("/")) {
    return baseUrl;
  }

  try {
    const url = new URL(baseUrl);
    if (opts?.userId) {
      url.searchParams.set("client_reference_id", opts.userId);
      url.searchParams.set("metadata_user_id", opts.userId);
    }
    if (opts?.email) {
      url.searchParams.set("prefilled_email", opts.email);
      url.searchParams.set("email", opts.email);
    }
    return url.toString();
  } catch {
    return baseUrl;
  }
}
