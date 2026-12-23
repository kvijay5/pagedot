import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { StoreError } from "@/lib/types";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const projects = await store.listProjects(user.id);
  return NextResponse.json({ projects, user });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { name?: unknown; domain?: unknown } = {};
  try {
    body = (await request.json()) as { name?: unknown; domain?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name : "";
  const domain = typeof body.domain === "string" ? body.domain : "";

  try {
    const store = getStore();
    const project = await store.createProject(user.id, { name, domain });
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
