import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getLocalScreenshotsDir } from "@/lib/store/local-store";

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!/^[a-zA-Z0-9-]+\.(webp|png|jpg)$/.test(filename)) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const fullPath = path.join(/*turbopackIgnore: true*/ getLocalScreenshotsDir(), filename);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });
  }

  const bytes = fs.readFileSync(fullPath);
  const ext = path.extname(filename);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": MIME_MAP[ext] || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
