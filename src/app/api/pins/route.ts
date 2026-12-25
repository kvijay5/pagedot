import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getRuntimeEnv } from "@/lib/env";
import { sendNewPinNotifications } from "@/lib/notifications";
import { validateScreenshotDataUrl } from "@/lib/screenshot";
import { getStore } from "@/lib/store";
import { StoreError, type PinStatus } from "@/lib/types";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId")?.trim();
  const statusParam = searchParams.get("status");
  const statusFilter: PinStatus | undefined =
    statusParam === "open" || statusParam === "resolved" ? statusParam : undefined;

  if (!projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }

  try {
    const store = getStore();
    const result = await store.listPins(user.id, projectId, statusFilter);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Failed to load pins" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const projectKey =
    typeof body.projectKey === "string"
      ? body.projectKey.trim()
      : typeof body.project_key === "string"
        ? body.project_key.trim()
        : "";

  if (!projectKey) {
    return NextResponse.json(
      { error: "Missing project key" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Server-side screenshot hardening: image/webp data URL + RIFF/WEBP magic + <=150KB.
  // null/undefined/empty keeps the metadata-only fallback.
  const rawScreenshot =
    body.screenshotDataUrl !== undefined
      ? body.screenshotDataUrl
      : body.screenshot_data_url !== undefined
        ? body.screenshot_data_url
        : null;
  const screenshot = validateScreenshotDataUrl(rawScreenshot);
  if (!screenshot.ok) {
    return NextResponse.json(
      { error: screenshot.error, code: "INVALID_SCREENSHOT" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  try {
    const store = getStore();
    const { pin, project, owner } = await store.createPin(projectKey, {
      comment: typeof body.comment === "string" ? body.comment : "",
      authorName:
        typeof body.authorName === "string"
          ? body.authorName
          : typeof body.author_name === "string"
            ? body.author_name
            : null,
      pageUrl:
        typeof body.pageUrl === "string"
          ? body.pageUrl
          : typeof body.page_url === "string"
            ? body.page_url
            : "",
      viewportW: Number(body.viewportW ?? body.viewport_w ?? 1440),
      viewportH: Number(body.viewportH ?? body.viewport_h ?? 900),
      browser: typeof body.browser === "string" ? body.browser : "Unknown Browser",
      os: typeof body.os === "string" ? body.os : "Unknown OS",
      cssSelector:
        typeof body.cssSelector === "string"
          ? body.cssSelector
          : typeof body.css_selector === "string"
            ? body.css_selector
            : "body",
      clickXPct: Number(body.clickXPct ?? body.click_x_pct ?? 50),
      clickYPct: Number(body.clickYPct ?? body.click_y_pct ?? 50),
      screenshotDataUrl:
        screenshot.present && typeof rawScreenshot === "string"
          ? rawScreenshot.trim()
          : null,
    });

    const appUrl =
      getRuntimeEnv("NEXT_PUBLIC_APP_URL") || new URL(request.url).origin;

    // Trigger owner email (Free + Paid) and Slack (Paid only) without failing client submission
    await sendNewPinNotifications({ pin, project, owner, appUrl }).catch(() => undefined);

    return NextResponse.json(
      {
        ok: true,
        id: pin.id,
        pinNumber: pin.pinNumber,
      },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status, headers: CORS_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Failed to save pin" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
