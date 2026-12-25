import { NextRequest, NextResponse } from "next/server";
import {
  checkWebhookTimestamp,
  parseBillingEvent,
  resolvePlanFromProductId,
  verifyBillingSignature,
} from "@/lib/billing";
import { getRuntimeEnv } from "@/lib/env";
import { getStore } from "@/lib/store";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  const signatureValid = verifyBillingSignature(
    rawBody,
    request.headers,
    getRuntimeEnv("BILLING_WEBHOOK_SECRET")
  );
  if (!signatureValid) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  // Replay protection: reject signed webhooks whose timestamp is older than
  // 5 minutes (or more than 5 minutes in the future) before any plan change.
  const timestampCheck = checkWebhookTimestamp(request.headers, payload);
  if (!timestampCheck.ok) {
    return NextResponse.json({ error: "Webhook timestamp expired" }, { status: 401 });
  }

  const event = parseBillingEvent(payload);
  const plan = resolvePlanFromProductId(event.productId, {
    DODO_SOLO_PRODUCT_ID: getRuntimeEnv("DODO_SOLO_PRODUCT_ID"),
    DODO_PRO_PRODUCT_ID: getRuntimeEnv("DODO_PRO_PRODUCT_ID"),
  });

  // CRITICAL: Webhook isolation for shared Dodo Payments accounts.
  // Any unmatched or unrelated product_id immediately returns 200 OK no-op.
  if (!plan) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "unmatched_product_id" },
      { status: 200 }
    );
  }

  if (!event.isSuccessEvent) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "non_success_event", eventType: event.eventType },
      { status: 200 }
    );
  }

  if (!event.userId && !event.email) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "missing_user_attribution" },
      { status: 200 }
    );
  }

  const store = getStore();
  const updated = await store.updateUserPlan(
    { userId: event.userId, email: event.email },
    plan,
    event.billingCustomerId
  );

  if (!updated) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "user_not_found" },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      upgraded: true,
      plan: updated.plan,
      userId: updated.id,
    },
    { status: 200 }
  );
}
