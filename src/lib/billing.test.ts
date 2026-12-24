import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  extractProductId,
  parseBillingEvent,
  resolvePlanFromProductId,
  checkWebhookTimestamp,
  verifyBillingSignature,
} from "./billing";

describe("Dodo Payments webhook product_id isolation", () => {
  const env = {
    DODO_SOLO_PRODUCT_ID: "pdt_pagedot_solo_39",
    DODO_PRO_PRODUCT_ID: "pdt_pagedot_pro_19",
  };

  it("maps DODO_SOLO_PRODUCT_ID to solo_lifetime", () => {
    const payload = {
      type: "payment.succeeded",
      data: {
        product_id: "pdt_pagedot_solo_39",
        metadata: { user_id: "usr_123" },
        customer: { email: "dev@studio.com", customer_id: "cus_1" },
      },
    };
    const event = parseBillingEvent(payload);
    expect(event.productId).toBe("pdt_pagedot_solo_39");
    expect(event.isSuccessEvent).toBe(true);
    expect(event.userId).toBe("usr_123");
    expect(resolvePlanFromProductId(event.productId, env)).toBe("solo_lifetime");
  });

  it("maps DODO_PRO_PRODUCT_ID from product_cart to pro_monthly", () => {
    const payload = {
      type: "subscription.active",
      data: {
        product_cart: [{ product_id: "pdt_pagedot_pro_19", quantity: 1 }],
        customer_email: "agency@studio.com",
      },
    };
    expect(extractProductId(payload)).toBe("pdt_pagedot_pro_19");
    expect(resolvePlanFromProductId(extractProductId(payload), env)).toBe("pro_monthly");
  });

  it("returns null for any unrelated product_id so webhook handler no-ops with 200 OK", () => {
    const payload = {
      type: "payment.succeeded",
      data: {
        product_id: "pdt_some_other_saas_product",
        metadata: { user_id: "usr_123" },
      },
    };
    expect(resolvePlanFromProductId(extractProductId(payload), env)).toBeNull();
  });

  it("verifies Standard Webhooks (Dodo) HMAC-SHA256 signature", () => {
    const rawSecret = Buffer.from("super_secret_key_bytes_1234").toString("base64");
    const secret = `whsec_${rawSecret}`;
    const body = JSON.stringify({ type: "payment.succeeded" });
    const id = "msg_12345";
    const ts = "1700000000";
    const sig = crypto
      .createHmac("sha256", Buffer.from(rawSecret, "base64"))
      .update(`${id}.${ts}.${body}`)
      .digest("base64");

    const validHeaders = new Headers({
      "webhook-id": id,
      "webhook-timestamp": ts,
      "webhook-signature": `v1,${sig}`,
    });
    expect(verifyBillingSignature(body, validHeaders, secret)).toBe(true);

    const badHeaders = new Headers({
      "webhook-id": id,
      "webhook-timestamp": ts,
      "webhook-signature": "v1,invalid_signature",
    });
    expect(verifyBillingSignature(body, badHeaders, secret)).toBe(false);
  });
});

describe("billing webhook replay protection (5 minute tolerance)", () => {
  const now = Date.UTC(2026, 11, 24, 8, 0, 0);
  const nowSec = Math.floor(now / 1000);
  const headersWith = (ts?: string) =>
    new Headers(ts === undefined ? {} : { "webhook-timestamp": ts });

  it("accepts a fresh webhook-timestamp within 5 minutes", () => {
    expect(checkWebhookTimestamp(headersWith(String(nowSec)), {}, now)).toEqual({
      ok: true,
      checked: true,
    });
    expect(
      checkWebhookTimestamp(headersWith(String(nowSec - 4 * 60)), {}, now).ok
    ).toBe(true);
  });

  it("rejects a webhook-timestamp older than 5 minutes", () => {
    expect(
      checkWebhookTimestamp(headersWith(String(nowSec - 6 * 60)), {}, now).ok
    ).toBe(false);
    expect(checkWebhookTimestamp(headersWith("1000000000"), {}, now).ok).toBe(false);
  });

  it("rejects a webhook-timestamp more than 5 minutes in the future", () => {
    expect(
      checkWebhookTimestamp(headersWith(String(nowSec + 6 * 60)), {}, now).ok
    ).toBe(false);
    expect(
      checkWebhookTimestamp(headersWith(String(nowSec + 4 * 60)), {}, now).ok
    ).toBe(true);
  });

  it("checks payload timestamps (ISO strings) when present", () => {
    const old = new Date(now - 10 * 60 * 1000).toISOString();
    const fresh = new Date(now - 30 * 1000).toISOString();
    expect(checkWebhookTimestamp(headersWith(), { timestamp: old }, now).ok).toBe(false);
    expect(checkWebhookTimestamp(headersWith(), { data: { timestamp: fresh } }, now).ok).toBe(true);
  });

  it("rejects an unparseable timestamp and skips when no timestamp is present", () => {
    expect(checkWebhookTimestamp(headersWith("not-a-time"), {}, now).ok).toBe(false);
    expect(checkWebhookTimestamp(headersWith(), { type: "payment.succeeded" }, now)).toEqual({
      ok: true,
      checked: false,
    });
  });
});
