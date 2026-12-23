import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { isPaidPlan } from "@/lib/types";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const projectKey = searchParams.get("project")?.trim();

  if (!projectKey) {
    return NextResponse.json(
      { valid: false, error: "Missing project key" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const store = getStore();
  const found = await store.getActiveProjectByPublicKey(projectKey);
  if (!found) {
    return NextResponse.json(
      { valid: false, error: "Project not found" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      valid: true,
      projectName: found.project.name,
      showBranding: !isPaidPlan(found.owner.plan),
    },
    { status: 200, headers: CORS_HEADERS }
  );
}
