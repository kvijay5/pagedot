import { BRAND_NAME, FREE_LIMITS, type PlanTier } from "./brand";

export interface PinMetadata {
  pinNumber: number;
  comment: string;
  authorName?: string | null;
  pageUrl: string;
  viewportW: number;
  viewportH: number;
  browser: string;
  os: string;
  cssSelector: string;
  clickXPct: number;
  clickYPct: number;
  createdAt?: string;
}

export function validatePinComment(raw: string): {
  valid: boolean;
  value: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      value: "",
      error: "Add a short note describing what needs to change.",
    };
  }
  if (trimmed.length > 2000) {
    return {
      valid: false,
      value: trimmed,
      error: "Comment must be 2,000 characters or fewer.",
    };
  }
  return { valid: true, value: trimmed };
}

export function parseBrowserAndOs(userAgent: string): {
  browser: string;
  os: string;
} {
  const ua = userAgent || "";

  let browser = "Unknown Browser";
  const edg = ua.match(/Edg\/([\d.]+)/);
  const chrome = ua.match(/Chrome\/([\d.]+)/);
  const firefox = ua.match(/Firefox\/([\d.]+)/);
  const safari = ua.match(/Version\/([\d.]+).*Safari/);

  if (edg) {
    browser = `Edge ${edg[1].split(".")[0]}`;
  } else if (chrome && !ua.includes("Chromium")) {
    browser = `Chrome ${chrome[1].split(".")[0]}`;
  } else if (firefox) {
    browser = `Firefox ${firefox[1].split(".")[0]}`;
  } else if (safari) {
    browser = `Safari ${safari[1].split(".")[0]}`;
  }

  let os = "Unknown OS";
  if (/iPhone|iPad|iPod/i.test(ua)) {
    os = "iOS";
  } else if (/Android/i.test(ua)) {
    os = "Android";
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/Windows/i.test(ua)) {
    os = "Windows";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  return { browser, os };
}

export function buildScriptTag(host: string, publicKey: string): string {
  const cleanHost = host.replace(/\/+$/, "");
  return `<script src="${cleanHost}/widget.js" data-project="${publicKey}"></script>`;
}

export function formatPinMarkdown(pin: PinMetadata): string {
  const author = pin.authorName?.trim() || "Client (no login)";
  const lines = [
    `### ${BRAND_NAME} Pin #${pin.pinNumber}`,
    "",
    `> ${pin.comment.replace(/\n/g, "\n> ")}`,
    "",
    `- **Page:** ${pin.pageUrl}`,
    `- **Selector:** \`${pin.cssSelector}\``,
    `- **Viewport:** \`${pin.viewportW}x${pin.viewportH}\` (${pin.clickXPct.toFixed(1)}%, ${pin.clickYPct.toFixed(1)}%)`,
    `- **Environment:** ${pin.browser} · ${pin.os}`,
    `- **Reported by:** ${author}`,
  ];
  return lines.join("\n");
}

export function isPaidPlan(plan: PlanTier): boolean {
  return plan === "solo_lifetime" || plan === "pro_monthly";
}

export function evaluatePaywall(params: {
  plan: PlanTier;
  activeProjectCount: number;
  pinNumber?: number;
  freeExportsUsed: number;
}) {
  const paid = isPaidPlan(params.plan);
  return {
    canCreateProject:
      paid || params.activeProjectCount < FREE_LIMITS.maxActiveProjects,
    isPinLocked:
      !paid &&
      typeof params.pinNumber === "number" &&
      params.pinNumber > FREE_LIMITS.maxVisiblePins,
    canExportMarkdown:
      paid || params.freeExportsUsed < FREE_LIMITS.maxFreeExports,
    canUseSlackWebhook: paid,
    showWidgetBranding: !paid,
  };
}

export function getShortestCssSelector(el: Element): string {
  if (el.id) {
    return `#${CSS.escape ? CSS.escape(el.id) : el.id}`;
  }

  const dataAttr =
    el.getAttribute("data-testid") ||
    el.getAttribute("data-cta") ||
    el.getAttribute("data-section");
  if (dataAttr) {
    const attrName = el.hasAttribute("data-testid")
      ? "data-testid"
      : el.hasAttribute("data-cta")
        ? "data-cta"
        : "data-section";
    return `${el.tagName.toLowerCase()}[${attrName}="${dataAttr}"]`;
  }

  const parts: string[] = [];
  let current: Element | null = el;
  let depth = 0;

  while (current && current.nodeType === 1 && depth < 4) {
    const tag = current.tagName.toLowerCase();
    if (tag === "html" || tag === "body") break;

    if (current.id) {
      parts.unshift(`#${current.id}`);
      break;
    }

    let segment = tag;
    const classList = Array.from(current.classList)
      .filter((c) => c && !c.includes(":") && !c.includes("[") && c.length <= 24)
      .slice(0, 2);

    if (classList.length > 0) {
      segment += `.${classList.join(".")}`;
    } else if (current.parentElement) {
      const siblings = Array.from(current.parentElement.children).filter(
        (child) => child.tagName === current?.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        segment += `:nth-of-type(${index})`;
      }
    }

    parts.unshift(segment);
    current = current.parentElement;
    depth += 1;
  }

  return parts.join(" > ") || el.tagName.toLowerCase();
}
