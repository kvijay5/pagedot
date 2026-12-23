import { describe, expect, it } from "vitest";
import {
  buildScriptTag,
  evaluatePaywall,
  formatPinMarkdown,
  parseBrowserAndOs,
  validatePinComment,
} from "./pin-utils";

describe("validatePinComment", () => {
  it("rejects empty or whitespace-only comments", () => {
    expect(validatePinComment("").valid).toBe(false);
    expect(validatePinComment("   \n  ").valid).toBe(false);
  });

  it("trims and accepts valid comments", () => {
    const res = validatePinComment("  Headline wraps awkwardly on 390px  ");
    expect(res.valid).toBe(true);
    expect(res.value).toBe("Headline wraps awkwardly on 390px");
  });

  it("rejects comments over 2000 characters", () => {
    expect(validatePinComment("a".repeat(2001)).valid).toBe(false);
  });
});

describe("parseBrowserAndOs", () => {
  it("detects Chrome on macOS", () => {
    const res = parseBrowserAndOs(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    );
    expect(res).toEqual({ browser: "Chrome 131", os: "macOS" });
  });

  it("detects Safari on iOS", () => {
    const res = parseBrowserAndOs(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
    );
    expect(res).toEqual({ browser: "Safari 18", os: "iOS" });
  });
});

describe("buildScriptTag", () => {
  it("strips trailing slashes and produces a clean single script tag", () => {
    expect(buildScriptTag("https://pagedot.app/", "pd_abc123")).toBe(
      '<script src="https://pagedot.app/widget.js" data-project="pd_abc123"></script>'
    );
  });
});

describe("formatPinMarkdown", () => {
  it("formats a structured Cursor / Linear Markdown block", () => {
    const md = formatPinMarkdown({
      pinNumber: 2,
      comment: "CTA button clips on mobile width",
      authorName: "Maya",
      pageUrl: "https://staging.acme.co/pricing",
      viewportW: 390,
      viewportH: 844,
      browser: "Safari 18",
      os: "iOS",
      cssSelector: 'button[data-cta="book-call"]',
      clickXPct: 54.2,
      clickYPct: 31.8,
    });

    expect(md).toContain("### Pagedot Pin #2");
    expect(md).toContain("> CTA button clips on mobile width");
    expect(md).toContain("`button[data-cta=\"book-call\"]`");
    expect(md).toContain("`390x844`");
    expect(md).toContain("Reported by:** Maya");
  });
});

describe("evaluatePaywall", () => {
  it("enforces free preview caps (1 project, 3 pins, 1 export, no Slack, branding shown)", () => {
    expect(
      evaluatePaywall({
        plan: "free",
        activeProjectCount: 1,
        pinNumber: 4,
        freeExportsUsed: 1,
      })
    ).toEqual({
      canCreateProject: false,
      isPinLocked: true,
      canExportMarkdown: false,
      canUseSlackWebhook: false,
      showWidgetBranding: true,
    });

    expect(
      evaluatePaywall({
        plan: "free",
        activeProjectCount: 0,
        pinNumber: 3,
        freeExportsUsed: 0,
      })
    ).toEqual({
      canCreateProject: true,
      isPinLocked: false,
      canExportMarkdown: true,
      canUseSlackWebhook: false,
      showWidgetBranding: true,
    });
  });

  it("unlocks all gates for solo_lifetime and pro_monthly", () => {
    for (const plan of ["solo_lifetime", "pro_monthly"] as const) {
      expect(
        evaluatePaywall({
          plan,
          activeProjectCount: 12,
          pinNumber: 99,
          freeExportsUsed: 50,
        })
      ).toEqual({
        canCreateProject: true,
        isPinLocked: false,
        canExportMarkdown: true,
        canUseSlackWebhook: true,
        showWidgetBranding: false,
      });
    }
  });
});
