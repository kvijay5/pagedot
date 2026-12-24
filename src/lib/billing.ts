import crypto from "crypto";

export type PaidPlanTier = "solo_lifetime" | "pro_monthly";

export interface BillingWebhookEnv {
  DODO_SOLO_PRODUCT_ID?: string;
  DODO_PRO_PRODUCT_ID?: string;
  BILLING_WEBHOOK_SECRET?: string;
  [key: string]: string | undefined;
}

export interface ParsedBillingEvent {
  productId: string | null;
  eventType: string;
  isSuccessEvent: boolean;
  userId: string | null;
  email: string | null;
  billingCustomerId: string | null;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asString(val: unknown): string | null {
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

export function extractProductId(payload: unknown): string | null {
  const root = asRecord(payload);
  if (!root) return null;

  const data = asRecord(root.data);
  if (data) {
    const direct = asString(data.product_id);
    if (direct) return direct;

    if (Array.isArray(data.product_cart) && data.product_cart.length > 0) {
      const first = asRecord(data.product_cart[0]);
      const cartId = first ? asString(first.product_id) : null;
      if (cartId) return cartId;
    }

    if (Array.isArray(data.items) && data.items.length > 0) {
      const first = asRecord(data.items[0]);
      const itemId = first ? asString(first.product_id) : null;
      if (itemId) return itemId;
    }
  }

  return asString(root.product_id);
}

export function resolvePlanFromProductId(
  productId: string | null,
  env: BillingWebhookEnv = process.env
): PaidPlanTier | null {
  if (!productId) return null;
  const soloId = asString(env.DODO_SOLO_PRODUCT_ID);
  const proId = asString(env.DODO_PRO_PRODUCT_ID);

  if (soloId && productId === soloId) return "solo_lifetime";
  if (proId && productId === proId) return "pro_monthly";
  return null;
}

const SUCCESS_EVENTS = new Set([
  "payment.succeeded",
  "subscription.active",
  "subscription.renewed",
  "checkout.session.completed",
  "order.paid",
]);

export function parseBillingEvent(payload: unknown): ParsedBillingEvent {
  const root = asRecord(payload) ?? {};
  const data = asRecord(root.data) ?? {};
  const metadata = asRecord(data.metadata) ?? asRecord(root.metadata) ?? {};
  const customer = asRecord(data.customer) ?? asRecord(root.customer) ?? {};

  const eventType =
    asString(root.type) ??
    asString(root.event) ??
    asString(data.status) ??
    "unknown";

  const statusField = asString(data.status)?.toLowerCase();
  const isSuccessEvent =
    SUCCESS_EVENTS.has(eventType.toLowerCase()) ||
    statusField === "succeeded" ||
    statusField === "active" ||
    statusField === "paid";

  const userId =
    asString(metadata.user_id) ??
    asString(metadata.userId) ??
    asString(data.client_reference_id) ??
    asString(root.client_reference_id) ??
    asString(data.user_id) ??
    asString(root.user_id);

  const email =
    asString(customer.email) ??
    asString(data.customer_email) ??
    asString(metadata.email) ??
    asString(root.email);

  const billingCustomerId =
    asString(customer.customer_id) ??
    asString(customer.id) ??
    asString(data.customer_id) ??
    asString(root.customer_id);

  return {
    productId: extractProductId(payload),
    eventType,
    isSuccessEvent,
    userId,
    email,
    billingCustomerId,
  };
}

export const WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = 5 * 60;

export type WebhookTimestampCheck =
  | { ok: true; checked: boolean }
  | { ok: false; reason: "expired" | "invalid" };

function parseTimestampSeconds(raw: unknown): number | null {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    // Milliseconds epoch values are normalized to seconds.
    return raw > 1e12 ? raw / 1000 : raw;
  }
  const value = asString(raw);
  if (!value) return null;
  if (/^\d+(\.\d+)?$/.test(value)) {
    const num = Number(value);
    return num > 1e12 ? num / 1000 : num;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed / 1000;
}

/**
 * Replay protection: when a webhook timestamp is present (the Standard Webhooks
 * `webhook-timestamp` header and/or a `timestamp` field in the payload), reject it
 * if it is more than 5 minutes in the past or future, or if it cannot be parsed.
 * When no timestamp is present at all, the check is skipped.
 */
export function checkWebhookTimestamp(
  headers: Headers,
  payload: unknown,
  nowMs: number = Date.now(),
  toleranceSeconds: number = WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS
): WebhookTimestampCheck {
  const candidates: unknown[] = [];
  const headerTs = headers.get("webhook-timestamp");
  if (headerTs !== null && headerTs.trim() !== "") candidates.push(headerTs);

  const root = asRecord(payload);
  if (root) {
    if (root.timestamp !== undefined && root.timestamp !== null) {
      candidates.push(root.timestamp);
    }
    const data = asRecord(root.data);
    if (data && data.timestamp !== undefined && data.timestamp !== null) {
      candidates.push(data.timestamp);
    }
  }

  if (candidates.length === 0) return { ok: true, checked: false };

  const nowSeconds = nowMs / 1000;
  for (const candidate of candidates) {
    const seconds = parseTimestampSeconds(candidate);
    if (seconds === null) return { ok: false, reason: "invalid" };
    if (Math.abs(nowSeconds - seconds) > toleranceSeconds) {
      return { ok: false, reason: "expired" };
    }
  }
  return { ok: true, checked: true };
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies Dodo Payments (Standard Webhooks) or generic HMAC-SHA256 signatures.
 * When secret is empty/unconfigured, returns true (test-mode without secret).
 */
export function verifyBillingSignature(
  rawBody: string,
  headers: Headers,
  secret: string | undefined
): boolean {
  const trimmedSecret = asString(secret);
  if (!trimmedSecret) {
    return true;
  }

  // 1. Standard Webhooks (used by Dodo Payments): webhook-id, webhook-timestamp, webhook-signature
  const webhookId = headers.get("webhook-id");
  const webhookTimestamp = headers.get("webhook-timestamp");
  const webhookSig = headers.get("webhook-signature");

  if (webhookId && webhookTimestamp && webhookSig) {
    const keyBytes = trimmedSecret.startsWith("whsec_")
      ? Buffer.from(trimmedSecret.slice(6), "base64")
      : Buffer.from(trimmedSecret, "utf8");
    const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
    const expectedBase64 = crypto
      .createHmac("sha256", keyBytes)
      .update(signedPayload)
      .digest("base64");

    const candidates = webhookSig.split(/\s+/).map((entry) => {
      const idx = entry.indexOf(",");
      return idx >= 0 ? entry.slice(idx + 1) : entry;
    });

    if (candidates.some((c) => timingSafeCompare(c, expectedBase64))) {
      return true;
    }
  }

  // 2. Generic HMAC-SHA256 hex or base64 header
  const genericSig =
    headers.get("x-dodo-signature") ??
    headers.get("x-webhook-signature") ??
    headers.get("x-signature") ??
    webhookSig;

  if (!genericSig) {
    return false;
  }

  const normalized = genericSig.replace(/^(sha256=|v1,)/i, "").trim();
  const expectedHex = crypto
    .createHmac("sha256", trimmedSecret)
    .update(rawBody)
    .digest("hex");
  const expectedB64 = crypto
    .createHmac("sha256", trimmedSecret)
    .update(rawBody)
    .digest("base64");

  return (
    timingSafeCompare(normalized, expectedHex) ||
    timingSafeCompare(normalized, expectedB64)
  );
}
