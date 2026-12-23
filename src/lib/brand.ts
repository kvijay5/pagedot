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
  entryPrice: string;
  viewerMode: string;
  clientLogin: string;
  seatTax: string;
  highlight?: boolean;
}

export const COMPETITOR_MATRIX: CompetitorRow[] = [
  {
    name: "BugHerd",
    entryPrice: "$50/mo",
    viewerMode: "Extension or script",
    clientLogin: "Name + email prompt",
    seatTax: "Per member",
  },
  {
    name: "Marker.io",
    entryPrice: "$59/mo",
    viewerMode: "Widget + PM sync",
    clientLogin: "No login",
    seatTax: "Per seat",
  },
  {
    name: "MarkUp.io",
    entryPrice: "$79/mo",
    viewerMode: "Proxy viewer (breaks auth)",
    clientLogin: "No login",
    seatTax: "50-review cap",
  },
  {
    name: "Pastel",
    entryPrice: "$35/mo",
    viewerMode: "Proxy canvas",
    clientLogin: "No login",
    seatTax: "Per team seat",
  },
  {
    name: "Usersnap",
    entryPrice: "€49/mo",
    viewerMode: "Widget",
    clientLogin: "No login",
    seatTax: "Per dashboard seat",
  },
  {
    name: BRAND_NAME,
    entryPrice: "$39 once or $19/mo",
    viewerMode: "1-line script on live DOM",
    clientLogin: "Zero login",
    seatTax: "No seats, ever",
    highlight: true,
  },
];

export function getHostedCheckoutUrl(
  plan: "solo_lifetime" | "pro_monthly",
  opts?: { userId?: string; email?: string }
): string {
  const baseUrl =
    plan === "solo_lifetime"
      ? process.env.NEXT_PUBLIC_CHECKOUT_SOLO_URL || "/app?upgrade=solo_lifetime"
      : process.env.NEXT_PUBLIC_CHECKOUT_PRO_URL || "/app?upgrade=pro_monthly";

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
