/**
 * Server-side screenshot validation for pin uploads.
 *
 * Only `image/webp` data URLs whose decoded bytes carry the RIFF/WEBP magic
 * header and whose decoded size is at most 150KB are accepted. `null`,
 * `undefined`, or an empty string means "no screenshot" (metadata-only pin).
 */

export const MAX_SCREENSHOT_BYTES = 150 * 1024;

const WEBP_DATA_URL_RE = /^data:image\/webp;base64,([A-Za-z0-9+/]+={0,2})$/;

export type ScreenshotValidation =
  | { ok: true; present: false }
  | { ok: true; present: true; bytes: Buffer }
  | { ok: false; error: string };

function hasWebpMagicBytes(bytes: Buffer): boolean {
  return (
    bytes.byteLength >= 12 &&
    bytes.toString("latin1", 0, 4) === "RIFF" &&
    bytes.toString("latin1", 8, 12) === "WEBP"
  );
}

export function validateScreenshotDataUrl(input: unknown): ScreenshotValidation {
  if (input === null || input === undefined) {
    return { ok: true, present: false };
  }
  if (typeof input !== "string") {
    return { ok: false, error: "Screenshot must be an image/webp data URL." };
  }

  const value = input.trim();
  if (value.length === 0) {
    return { ok: true, present: false };
  }

  const match = value.match(WEBP_DATA_URL_RE);
  if (!match) {
    return {
      ok: false,
      error:
        "Screenshot must be an image/webp data URL (data:image/webp;base64,...).",
    };
  }

  const base64 = match[1];
  if (base64.length % 4 !== 0) {
    return { ok: false, error: "Screenshot data is not valid base64." };
  }

  // Reject oversized payloads before decoding (base64 expands by 4/3).
  if (base64.length > Math.ceil((MAX_SCREENSHOT_BYTES + 2) / 3) * 4) {
    return { ok: false, error: "Screenshot exceeds the 150KB limit." };
  }

  const bytes = Buffer.from(base64, "base64");
  if (bytes.byteLength === 0) {
    return { ok: false, error: "Screenshot data is empty." };
  }
  if (bytes.byteLength > MAX_SCREENSHOT_BYTES) {
    return { ok: false, error: "Screenshot exceeds the 150KB limit." };
  }
  if (!hasWebpMagicBytes(bytes)) {
    return { ok: false, error: "Screenshot is not a valid WebP image." };
  }

  return { ok: true, present: true, bytes };
}

/**
 * Returns the decoded WebP bytes when the screenshot is valid, otherwise null.
 * Used by storage helpers as defense in depth so invalid images are never stored.
 */
export function decodeValidWebpScreenshot(
  input: string | null | undefined
): Buffer | null {
  const result = validateScreenshotDataUrl(input);
  return result.ok && result.present ? result.bytes : null;
}
