import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { StoreError } from "@/lib/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const store = getStore();
    const project = await store.updateProject(user.id, id, {
      name: typeof body.name === "string" ? body.name : undefined,
      domain: typeof body.domain === "string" ? body.domain : undefined,
      notifyEmail:
        body.notifyEmail === null || typeof body.notifyEmail === "string"
          ? (body.notifyEmail as string | null)
          : undefined,
      slackWebhookUrl:
        body.slackWebhookUrl === null || typeof body.slackWebhookUrl === "string"
          ? (body.slackWebhookUrl as string | null)
          : undefined,
      archive: body.archive === true ? true : undefined,
    });
    return NextResponse.json({ project });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const store = getStore();
    await store.deleteProject(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
  }
}
