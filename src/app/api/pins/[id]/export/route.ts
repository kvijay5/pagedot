import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { FREE_LIMITS } from "@/lib/brand";
import { formatPinMarkdown } from "@/lib/pin-utils";
import { getStore } from "@/lib/store";
import { isPaidPlan, StoreError } from "@/lib/types";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const store = getStore();
  const pin = await store.getPinById(user.id, id);
  if (!pin) {
    return NextResponse.json({ error: "Pin not found" }, { status: 404 });
  }

  if (!isPaidPlan(user.plan) && pin.pinNumber > FREE_LIMITS.maxVisiblePins) {
    return NextResponse.json(
      {
        error: "Upgrade to unlock Pin #4+ before exporting.",
        code: "PAYWALL_PIN_LOCKED",
      },
      { status: 402 }
    );
  }

  try {
    const updatedUser = await store.consumeExportCredit(user.id);
    const markdown = formatPinMarkdown({
      pinNumber: pin.pinNumber,
      comment: pin.comment,
      authorName: pin.authorName || undefined,
      pageUrl: pin.pageUrl,
      viewportW: pin.viewportW,
      viewportH: pin.viewportH,
      browser: pin.browser,
      os: pin.os,
      cssSelector: pin.cssSelector,
      clickXPct: pin.clickXPct,
      clickYPct: pin.clickYPct,
    });

    return NextResponse.json({
      markdown,
      freeExportsUsed: updatedUser.freeExportsUsed,
    });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
