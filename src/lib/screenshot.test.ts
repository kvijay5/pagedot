import { describe, expect, it } from "vitest";
import {
  MAX_SCREENSHOT_BYTES,
  decodeValidWebpScreenshot,
  validateScreenshotDataUrl,
} from "./screenshot";

function webpBytes(totalBytes: number): Buffer {
  const buf = Buffer.alloc(Math.max(totalBytes, 16), 0);
  buf.write("RIFF", 0, "latin1");
  buf.writeUInt32LE(Math.max(totalBytes, 16) - 8, 4);
  buf.write("WEBP", 8, "latin1");
  buf.write("VP8 ", 12, "latin1");
  return buf.subarray(0, Math.max(totalBytes, 16));
}

function webpDataUrl(totalBytes: number): string {
  return "data:image/webp;base64," + webpBytes(totalBytes).toString("base64");
}

describe("server-side screenshot validation", () => {
  it("accepts a valid image/webp data URL under 150KB", () => {
    const result = validateScreenshotDataUrl(webpDataUrl(28 * 1024));
    expect(result.ok).toBe(true);
    expect(result.ok && result.present).toBe(true);
    expect(decodeValidWebpScreenshot(webpDataUrl(28 * 1024))).not.toBeNull();
  });

  it("accepts a WebP of exactly 150KB", () => {
    expect(validateScreenshotDataUrl(webpDataUrl(MAX_SCREENSHOT_BYTES)).ok).toBe(true);
  });

  it("treats null, undefined, and empty string as metadata-only (no screenshot)", () => {
    for (const value of [null, undefined, ""]) {
      const result = validateScreenshotDataUrl(value);
      expect(result).toEqual({ ok: true, present: false });
    }
  });

  it("rejects non-WebP MIME types (image/png, image/jpeg, text/html)", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]);
    const cases = [
      "data:image/png;base64," + png.toString("base64"),
      "data:image/jpeg;base64," + webpBytes(64).toString("base64"),
      "data:text/html;base64," + Buffer.from("<script>alert(1)</script>").toString("base64"),
      "https://example.com/shot.webp",
    ];
    for (const value of cases) {
      expect(validateScreenshotDataUrl(value).ok).toBe(false);
      expect(decodeValidWebpScreenshot(value)).toBeNull();
    }
  });

  it("rejects an image/webp data URL whose bytes lack the RIFF/WEBP magic", () => {
    const bogus = "data:image/webp;base64," + Buffer.alloc(1024, 1).toString("base64");
    const riffOnly = Buffer.alloc(64, 0);
    riffOnly.write("RIFF", 0, "latin1");
    riffOnly.write("WAVE", 8, "latin1");
    expect(validateScreenshotDataUrl(bogus).ok).toBe(false);
    expect(
      validateScreenshotDataUrl("data:image/webp;base64," + riffOnly.toString("base64")).ok
    ).toBe(false);
  });

  it("rejects a WebP larger than 150KB", () => {
    const big = webpDataUrl(MAX_SCREENSHOT_BYTES + 1);
    const result = validateScreenshotDataUrl(big);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/150KB/);
    expect(validateScreenshotDataUrl(webpDataUrl(180 * 1024)).ok).toBe(false);
  });

  it("rejects non-string screenshot payloads", () => {
    expect(validateScreenshotDataUrl(42).ok).toBe(false);
    expect(validateScreenshotDataUrl({ url: "x" }).ok).toBe(false);
  });
});
