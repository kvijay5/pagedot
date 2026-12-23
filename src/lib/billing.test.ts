import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  extractProductId,
  parseBillingEvent,
  resolvePlanFromProductId,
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
