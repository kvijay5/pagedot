"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  MessageSquarePlus,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import {
  getShortestCssSelector,
  parseBrowserAndOs,
  validatePinComment,
} from "@/lib/pin-utils";

export type ScenarioId = "freelance" | "agency" | "founder";

export interface SandboxPin {
  id: string;
  pinNumber: number;
  comment: string;
  authorName: string;
  pageUrl: string;
  viewportW: number;
  viewportH: number;
  browser: string;
  os: string;
  cssSelector: string;
  targetTag: string;
  targetText: string;
  clickXPct: number;
  clickYPct: number;
  webpSizeKb: number;
  createdAtLabel: string;
  inPreviewFrame: boolean;
}

interface PendingPin {
  clientX: number;
  clientY: number;
  clickXPct: number;
  clickYPct: number;
  cssSelector: string;
  targetTag: string;
  targetText: string;
  pageUrl: string;
  inPreviewFrame: boolean;
}

interface ScenarioConfig {
  id: ScenarioId;
  tabLabel: string;
  exportLabel: string;
  previewUrl: string;
  widgetStatusLabel: string;
  defaultAuthor: string;
  initialPins: SandboxPin[];
}

const QUICK_FILL_CHIPS = [
  "Fix mobile button wrap",
  "Tighten header spacing",
  "Increase contrast here",
] as const;

const SCENARIOS: readonly ScenarioConfig[] = [
  {
    id: "freelance",
    tabLabel: "Freelance + Client",
    exportLabel: "Client sign-off note",
    previewUrl: "https://staging.kestrel-arch.com/projects",
    widgetStatusLabel: "widget.js active",
    defaultAuthor: "Client (no login)",
    initialPins: [
      {
        id: "freelance-pin-1",
        pinNumber: 1,
        comment:
          "Primary CTA wraps onto two lines at 390px and clips against the border. Tighten horizontal padding to 16px.",
        authorName: "Hannah (Client)",
        pageUrl: "https://staging.kestrel-arch.com/projects",
        viewportW: 1440,
        viewportH: 900,
        browser: "Chrome 131",
        os: "macOS",
        cssSelector: 'button[data-cta="schedule-walkthrough"]',
        targetTag: "button",
        targetText: "Schedule site walkthrough",
        clickXPct: 28.4,
        clickYPct: 68.5,
        webpSizeKb: 84,
        createdAtLabel: "Sample pin",
        inPreviewFrame: true,
      },
    ],
  },
  {
    id: "agency",
    tabLabel: "Agency QA",
    exportLabel: "Linear ticket",
    previewUrl: "https://qa.meridianpay.io/checkout/pro",
    widgetStatusLabel: "390×844 QA frame",
    defaultAuthor: "QA Reviewer (no login)",
    initialPins: [
      {
        id: "agency-pin-1",
        pinNumber: 1,
        comment:
          "Savings badge and annual total push the card row 20px past the right border on 390px mobile. Stack price and badge vertically below 420px.",
        authorName: "Devon (QA Lead)",
        pageUrl: "https://qa.meridianpay.io/checkout/pro",
        viewportW: 390,
        viewportH: 844,
        browser: "Safari 18",
        os: "iOS",
        cssSelector: 'div[data-testid="pricing-overflow-row"]',
        targetTag: "div",
        targetText: "$49/mo · SAVE 20% ANNUAL",
        clickXPct: 73.5,
        clickYPct: 56.0,
        webpSizeKb: 96,
        createdAtLabel: "Sample pin",
        inPreviewFrame: true,
      },
    ],
  },
  {
    id: "founder",
    tabLabel: "Solo Founder + Cursor",
    exportLabel: "Cursor AI fix prompt",
    previewUrl: "https://app.pulseboard.dev/settings/api",
    widgetStatusLabel: "dev staging · 1280×720",
    defaultAuthor: "Founder (no login)",
    initialPins: [
      {
        id: "founder-pin-1",
        pinNumber: 1,
        comment:
          "Broken API status badge collides with the endpoint row and the latency metrics below lack vertical breathing room. Add shrink-0 and gap-3.",
        authorName: "Rohan (Founder)",
        pageUrl: "https://app.pulseboard.dev/settings/api",
        viewportW: 1280,
        viewportH: 720,
        browser: "Chrome 132",
        os: "macOS",
        cssSelector: 'span[data-testid="api-status-badge"]',
        targetTag: "span",
        targetText: "401 ERR · RATE_LIMIT",
        clickXPct: 66.0,
        clickYPct: 36.0,
        webpSizeKb: 68,
        createdAtLabel: "Sample pin",
        inPreviewFrame: true,
      },
    ],
  },
] as const;

const SCENARIO_MAP: Record<ScenarioId, ScenarioConfig> = {
  freelance: SCENARIOS[0],
  agency: SCENARIOS[1],
  founder: SCENARIOS[2],
};

function createInitialPinsByScenario(): Record<ScenarioId, SandboxPin[]> {
  return {
    freelance: [...SCENARIO_MAP.freelance.initialPins],
    agency: [...SCENARIO_MAP.agency.initialPins],
    founder: [...SCENARIO_MAP.founder.initialPins],
  };
}

function estimateSimulatedWebpKb(
  viewportW: number,
  viewportH: number,
  targetTag: string
): number {
  const areaScore = Math.round((viewportW * viewportH) / 52000);
  const tagOffset = (targetTag.length % 7) * 5;
  return Math.min(138, Math.max(46, 52 + areaScore + tagOffset));
}

function formatScenarioMarkdown(scenarioId: ScenarioId, pin: SandboxPin): string {
  const quotedComment = pin.comment.replace(/\n/g, "\n> ");
  const captureLine = `${pin.webpSizeKb} KB WebP (<150 KB cap)`;

  if (scenarioId === "agency") {
    return [
      `## [QA] UI defect on ${new URL(pin.pageUrl).pathname} — Pin #${pin.pinNumber}`,
      "",
      `**Labels:** \`ui-bug\`, \`mobile-qa\`, \`pagedot\``,
      `**Priority:** High`,
      `**Reported by:** ${pin.authorName}`,
      "",
      "### Observed Issue",
      `> ${quotedComment}`,
      "",
      "### Context",
      `- **Page:** ${pin.pageUrl}`,
      `- **Selector:** \`${pin.cssSelector}\``,
      `- **Viewport:** \`${pin.viewportW}x${pin.viewportH}\` (${pin.clickXPct.toFixed(1)}%, ${pin.clickYPct.toFixed(1)}%)`,
      `- **Environment:** ${pin.browser} · ${pin.os}`,
      `- **Screenshot:** \`${captureLine}\``,
      "",
      "### Acceptance Criteria",
      "- [ ] Element aligns within viewport bounds with no horizontal overflow",
      `- [ ] Verified at \`${pin.viewportW}x${pin.viewportH}\` on ${pin.browser}`,
    ].join("\n");
  }

  if (scenarioId === "founder") {
    return [
      `Fix the UI issue at \`${pin.cssSelector}\` on \`${pin.pageUrl}\` (Pagedot Pin #${pin.pinNumber}).`,
      "",
      `> ${quotedComment}`,
      "",
      "### Pin Context",
      `- **Selector:** \`${pin.cssSelector}\``,
      `- **Viewport:** \`${pin.viewportW}x${pin.viewportH}\` (${pin.clickXPct.toFixed(1)}%, ${pin.clickYPct.toFixed(1)}%)`,
      `- **Environment:** ${pin.browser} · ${pin.os}`,
      `- **Screenshot:** \`${captureLine}\``,
      "",
      "### Instructions for Cursor",
      `1. Locate the component rendering \`${pin.cssSelector}\` (\`${pin.targetTag}\`).`,
      "2. Apply the smallest CSS/layout fix to resolve the clipping or spacing defect.",
      "3. Keep existing dark theme tokens unchanged and verify no overflow at this viewport.",
    ].join("\n");
  }

  return [
    `### Pagedot Client Sign-off — Pin #${pin.pinNumber}`,
    "",
    `> ${quotedComment}`,
    "",
    `- **Page:** ${pin.pageUrl}`,
    `- **Selector:** \`${pin.cssSelector}\``,
    `- **Viewport:** \`${pin.viewportW}x${pin.viewportH}\` (${pin.clickXPct.toFixed(1)}%, ${pin.clickYPct.toFixed(1)}%)`,
    `- **Environment:** ${pin.browser} · ${pin.os}`,
    `- **Screenshot:** \`${captureLine}\``,
    `- **Client:** ${pin.authorName}`,
    "",
    "**Sign-off status:**",
    "- [ ] Fix deployed to staging",
    "- [ ] Client approved before launch",
  ].join("\n");
}

function ScenarioPreviewCanvas({
  scenarioId,
  pinMode,
  onTriggerPinMode,
}: {
  scenarioId: ScenarioId;
  pinMode: boolean;
  onTriggerPinMode: () => void;
}) {
  if (scenarioId === "agency") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-4 sm:py-6">
        <div className="mb-3 flex w-full max-w-[304px] items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#71717A] sm:max-w-[336px]">
          <span>Mobile frame · 390px</span>
          <span className="text-[#FF4D00]">Overflow bug staged</span>
        </div>

        {/* Intentional overflow stays visually inside the outer preview padding */}
        <div
          data-section="checkout-mobile-card"
          className="relative w-full max-w-[304px] border border-[#232329] bg-[#121215] p-4 sm:max-w-[336px] sm:p-5"
        >
          <div
            data-section="checkout-header"
            className="flex items-center justify-between border-b border-[#232329] pb-3"
          >
            <span className="text-xs font-semibold tracking-tight text-[#FAFAFA]">
              MERIDIAN PAY
            </span>
            <span className="font-mono text-[10px] text-[#71717A]">
              STEP 2 / 2
            </span>
          </div>

          <div className="space-y-4 pt-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                Subscription Summary
              </p>
              <h3 className="text-base font-semibold tracking-[-0.01em] text-[#FAFAFA]">
                Team Growth Plan
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                10 seats · SOC 2 audit logs · SSO included
              </p>
            </div>

            {/* Intentional alignment / overflow bug on mobile-width card */}
            <div
              data-testid="pricing-overflow-row"
              className="flex items-center justify-between border border-[#32323B] bg-[#0E0E11] px-3 py-2.5 whitespace-nowrap -mr-8 sm:-mr-10"
            >
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-lg font-semibold text-[#FAFAFA] tabular-nums">
                  $49
                </span>
                <span className="font-mono text-[11px] text-[#71717A]">
                  /mo billed yearly
                </span>
              </div>
              <span className="ml-3 border border-[#FF4D00] bg-[#161210] px-2 py-0.5 font-mono text-[10px] font-medium text-[#FF4D00]">
                SAVE 20% ANNUAL
              </span>
            </div>

            <div className="space-y-2 border-t border-[#232329] pt-3 font-mono text-[11px]">
              <div className="flex items-center justify-between text-[#A1A1AA]">
                <span>Subtotal</span>
                <span className="text-[#FAFAFA] tabular-nums">$588.00</span>
              </div>
              <div className="flex items-center justify-between text-[#A1A1AA]">
                <span>Annual discount</span>
                <span className="text-[#FAFAFA] tabular-nums">-$118.00</span>
              </div>
            </div>

            <button
              type="button"
              data-cta="complete-checkout"
              onClick={() => {
                if (!pinMode) onTriggerPinMode();
              }}
              className="w-full border border-[#FAFAFA] bg-[#FAFAFA] px-4 py-2 text-xs font-medium text-[#0A0A0B] hover:bg-[#E4E4E7] transition-colors"
            >
              Complete checkout — $470.00
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (scenarioId === "founder") {
    return (
      <div className="grid flex-1 grid-cols-1 border border-[#232329] bg-[#121215] sm:grid-cols-[124px_1fr]">
        {/* Sidebar */}
        <aside
          data-section="dev-sidebar"
          className="flex flex-row items-center gap-3 overflow-x-auto border-b border-[#232329] bg-[#0E0E11] px-3 py-2.5 text-xs sm:flex-col sm:items-stretch sm:gap-1 sm:border-b-0 sm:border-r sm:p-3"
        >
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FAFAFA] sm:mb-2 sm:px-2">
            Pulseboard
          </span>
          <span className="shrink-0 text-[#71717A] sm:px-2 sm:py-1">
            Overview
          </span>
          <span className="shrink-0 border border-[#232329] bg-[#121215] px-2 py-0.5 text-[#FAFAFA] sm:py-1">
            API Keys
          </span>
          <span className="shrink-0 text-[#71717A] sm:px-2 sm:py-1">
            Webhooks
          </span>
          <span className="shrink-0 text-[#71717A] sm:px-2 sm:py-1">
            Usage
          </span>
        </aside>

        {/* Main dashboard content with intentional broken API badge & spacing issue */}
        <div
          data-section="dev-api-panel"
          className="flex min-w-0 flex-col justify-between p-4 sm:p-5"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232329] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">
                  Production API
                </h3>
                <p className="font-mono text-[11px] text-[#71717A]">
                  v2.4 · us-east-1
                </p>
              </div>
              <button
                type="button"
                data-cta="rotate-api-key"
                onClick={() => {
                  if (!pinMode) onTriggerPinMode();
                }}
                className="border border-[#32323B] bg-[#0A0A0B] px-2.5 py-1 font-mono text-[11px] text-[#FAFAFA] hover:border-[#FAFAFA] transition-colors"
              >
                Rotate key
              </button>
            </div>

            {/* Intentional collision / spacing issue */}
            <div
              data-testid="api-endpoint-row"
              className="relative flex items-center justify-between border border-[#232329] bg-[#0A0A0B] px-3 py-2"
            >
              <code className="truncate pr-1 font-mono text-[11px] text-[#A1A1AA]">
                POST /v2/events/ingest
              </code>
              <span
                data-testid="api-status-badge"
                className="-ml-6 shrink-0 inline-flex items-center gap-1 border border-[#FF4D00] bg-[#161210] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FF4D00]"
              >
                <AlertTriangle className="h-3 w-3 shrink-0" />
                401 ERR · RATE_LIMIT
              </span>
            </div>

            {/* Cramped / uneven metric spacing bug */}
            <div
              data-section="api-metrics-grid"
              className="grid grid-cols-3 border border-[#232329] bg-[#0E0E11] font-mono text-[11px]"
            >
              <div className="border-r border-[#232329] px-2.5 py-1.5">
                <div className="text-[10px] text-[#71717A]">P95 LATENCY</div>
                <div className="text-[#FAFAFA] tabular-nums">418ms</div>
              </div>
              <div className="border-r border-[#232329] px-2.5 py-3">
                <div className="text-[10px] text-[#71717A]">ERROR RATE</div>
                <div className="text-[#FF4D00] tabular-nums">4.82%</div>
              </div>
              <div className="px-2 py-1">
                <div className="text-[10px] text-[#71717A]">QUOTA</div>
                <div className="text-[#FAFAFA] tabular-nums">92/100k</div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#232329] pt-3 font-mono text-[10px] text-[#71717A]">
            <span>KEY: pb_live_••••9a4c</span>
            <span>LAST CALL: 14s ago</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mock Client Header */}
      <div
        data-section="client-nav"
        className="flex items-center justify-between border-b border-[#232329] pb-4"
      >
        <span className="text-sm font-semibold tracking-tight text-[#FAFAFA]">
          KESTREL ARCHITECTURE
        </span>
        <div className="flex items-center gap-4 text-xs text-[#A1A1AA]">
          <span>Work</span>
          <span>Studio</span>
          <span>Contact</span>
        </div>
      </div>

      {/* Mock Client Body */}
      <div data-section="client-hero" className="py-8 space-y-4">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
          04 / COMMERCIAL RETROFIT · PORTLAND
        </p>
        <h3 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA] max-w-md leading-tight">
          Timber-framed workspaces built for daylight.
        </h3>
        <p className="text-sm text-[#A1A1AA] max-w-md leading-relaxed">
          Adaptive reuse for 12,000–40,000 sq ft industrial shells across the
          Pacific Northwest.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            data-cta="schedule-walkthrough"
            onClick={() => {
              if (!pinMode) onTriggerPinMode();
            }}
            className="border border-[#FAFAFA] bg-[#FAFAFA] px-4 py-2 text-xs font-medium text-[#0A0A0B] hover:bg-[#E4E4E7] transition-colors"
          >
            Schedule site walkthrough
          </button>
          <span
            data-testid="project-dossier-link"
            className="border border-[#32323B] px-4 py-2 text-xs text-[#FAFAFA]"
          >
            Download 2026 dossier (PDF)
          </span>
        </div>
      </div>

      {/* Mock Client Footer Strip */}
      <div
        data-section="client-meta"
        className="grid grid-cols-3 gap-2 border-t border-[#232329] pt-4 font-mono text-[11px] text-[#A1A1AA]"
      >
        <div>
          <div className="text-[#71717A]">AREA</div>
          <div className="text-[#FAFAFA]">24,800 sq ft</div>
        </div>
        <div>
          <div className="text-[#71717A]">TIMELINE</div>
          <div className="text-[#FAFAFA]">14 months</div>
        </div>
        <div>
          <div className="text-[#71717A]">STATUS</div>
          <div className="text-[#FAFAFA]">In review</div>
        </div>
      </div>
    </>
  );
}

export function LiveSandbox() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("freelance");
  const [pinsByScenario, setPinsByScenario] = useState<
    Record<ScenarioId, SandboxPin[]>
  >(createInitialPinsByScenario);
  const [activePinId, setActivePinId] = useState<string>(
    SCENARIO_MAP.freelance.initialPins[0].id
  );
  const [pinMode, setPinMode] = useState(false);
  const [pendingPin, setPendingPin] = useState<PendingPin | null>(null);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showMarkdown, setShowMarkdown] = useState(false);
  const [hoverRect, setHoverRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    selector: string;
  } | null>(null);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const cardSectionRef = useRef<HTMLDivElement | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);

  const scenario = SCENARIO_MAP[scenarioId];
  const pins = pinsByScenario[scenarioId];
  const activePin = pins.find((p) => p.id === activePinId) ?? pins[0] ?? null;

  const exitPinMode = useCallback(() => {
    setPinMode(false);
    setHoverRect(null);
  }, []);

  const handleSelectScenario = (nextId: ScenarioId) => {
    if (nextId === scenarioId) return;
    setScenarioId(nextId);
    setActivePinId(pinsByScenario[nextId][0]?.id ?? "");
    setPendingPin(null);
    setComment("");
    setFormError(null);
    setCopiedId(null);
    exitPinMode();
  };

  useEffect(() => {
    if (!pinMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPendingPin(null);
        exitPinMode();
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (!target || target.closest('[data-pagedot-ui="true"]')) {
        setHoverRect(null);
        return;
      }
      const rect = target.getBoundingClientRect();
      setHoverRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        selector: getShortestCssSelector(target),
      });
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest('[data-pagedot-ui="true"]')) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();

      const previewEl = previewRef.current;
      const inPreviewFrame = Boolean(previewEl && previewEl.contains(target));
      let clickXPct = (e.clientX / Math.max(window.innerWidth, 1)) * 100;
      let clickYPct = (e.clientY / Math.max(window.innerHeight, 1)) * 100;

      if (inPreviewFrame && previewEl) {
        const frameRect = previewEl.getBoundingClientRect();
        clickXPct =
          ((e.clientX - frameRect.left) / Math.max(frameRect.width, 1)) * 100;
        clickYPct =
          ((e.clientY - frameRect.top) / Math.max(frameRect.height, 1)) * 100;
      }

      const rawText = (target.textContent || "").replace(/\s+/g, " ").trim();
      const targetText =
        rawText.length > 64
          ? `${rawText.slice(0, 61)}...`
          : rawText || target.tagName.toLowerCase();

      setPendingPin({
        clientX: e.clientX,
        clientY: e.clientY,
        clickXPct: Math.max(2, Math.min(98, Number(clickXPct.toFixed(1)))),
        clickYPct: Math.max(2, Math.min(98, Number(clickYPct.toFixed(1)))),
        cssSelector: getShortestCssSelector(target),
        targetTag: target.tagName.toLowerCase(),
        targetText,
        pageUrl: inPreviewFrame ? scenario.previewUrl : window.location.href,
        inPreviewFrame,
      });
      setComment("");
      setFormError(null);
      setHoverRect(null);
      setPinMode(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousemove", handleMouseMove, true);
    window.addEventListener("click", handleClick, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousemove", handleMouseMove, true);
      window.removeEventListener("click", handleClick, true);
    };
  }, [pinMode, exitPinMode, scenario.previewUrl]);

  useEffect(() => {
    if (pendingPin) {
      const timer = window.setTimeout(() => {
        commentInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
  }, [pendingPin]);

  const handleSubmitPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPin) return;

    const validation = validatePinComment(comment);
    if (!validation.valid) {
      setFormError(validation.error ?? "Add a note before submitting.");
      return;
    }

    const { browser, os } = parseBrowserAndOs(navigator.userAgent);
    const nextNumber =
      pins.reduce((max, p) => Math.max(max, p.pinNumber), 0) + 1;

    const newPin: SandboxPin = {
      id: `${scenarioId}-pin-${Date.now()}`,
      pinNumber: nextNumber,
      comment: validation.value,
      authorName: authorName.trim() || scenario.defaultAuthor,
      pageUrl: pendingPin.pageUrl,
      viewportW: window.innerWidth,
      viewportH: window.innerHeight,
      browser,
      os,
      cssSelector: pendingPin.cssSelector,
      targetTag: pendingPin.targetTag,
      targetText: pendingPin.targetText,
      clickXPct: pendingPin.clickXPct,
      clickYPct: pendingPin.clickYPct,
      webpSizeKb: estimateSimulatedWebpKb(
        window.innerWidth,
        window.innerHeight,
        pendingPin.targetTag
      ),
      createdAtLabel: "Just now",
      inPreviewFrame: pendingPin.inPreviewFrame,
    };

    setPinsByScenario((prev) => ({
      ...prev,
      [scenarioId]: [newPin, ...prev[scenarioId]],
    }));
    setActivePinId(newPin.id);
    setPendingPin(null);
    setComment("");
    setFormError(null);

    if (!pendingPin.inPreviewFrame && cardSectionRef.current) {
      cardSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  };

  const handleCopyMarkdown = async (pin: SandboxPin) => {
    const md = formatScenarioMarkdown(scenarioId, pin);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      // Fallback when clipboard permission is unavailable
    }
    setCopiedId(pin.id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === pin.id ? null : current));
    }, 2000);
  };

  const handleDeletePin = (id: string) => {
    setPinsByScenario((prev) => {
      const next = prev[scenarioId].filter((p) => p.id !== id);
      if (activePinId === id) {
        setActivePinId(next[0]?.id ?? "");
      }
      return {
        ...prev,
        [scenarioId]: next,
      };
    });
  };

  const handleQuickFill = (text: string) => {
    setComment(text);
    setFormError(null);
    commentInputRef.current?.focus();
  };

  const popoverLeft = pendingPin
    ? Math.max(
        12,
        Math.min(
          pendingPin.clientX - 160,
          (typeof window !== "undefined" ? window.innerWidth : 1200) - 332
        )
      )
    : 12;
  const popoverTop = pendingPin
    ? Math.max(
        12,
        Math.min(
          pendingPin.clientY + 16,
          (typeof window !== "undefined" ? window.innerHeight : 800) - 356
        )
      )
    : 12;

  return (
    <section
      id="sandbox"
      aria-label="Live interactive pin sandbox"
      className="mx-auto max-w-6xl px-4 sm:px-6 pb-20"
    >
      {/* 3-Scenario Switcher Bar */}
      <div
        role="tablist"
        aria-label="Sandbox scenarios"
        data-pagedot-ui="true"
        className="grid grid-cols-1 border-x border-t border-[#232329] bg-[#0E0E11] sm:grid-cols-3"
      >
        {SCENARIOS.map((item, idx) => {
          const isSelected = item.id === scenarioId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-pagedot-ui="true"
              onClick={() => handleSelectScenario(item.id)}
              className={`flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                idx < SCENARIOS.length - 1
                  ? "border-b border-[#232329] sm:border-b-0 sm:border-r"
                  : ""
              } ${
                isSelected
                  ? "bg-[#121215] text-[#FAFAFA] shadow-[inset_0_-2px_0_#FF4D00]"
                  : "bg-[#0E0E11] text-[#A1A1AA] hover:bg-[#121215] hover:text-[#FAFAFA]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 text-xs sm:text-sm font-medium">
                <span
                  className={`h-1.5 w-1.5 shrink-0 ${
                    isSelected ? "bg-[#FF4D00]" : "bg-[#32323B]"
                  }`}
                />
                <span className="truncate">{item.tabLabel}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                {item.exportLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sandbox Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border border-[#232329] bg-[#121215] px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-2 w-2 shrink-0 bg-[#FF4D00]" />
          <p className="text-sm text-[#FAFAFA] font-medium truncate">
            Live sandbox — click anywhere on this page or the staging site below
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-pagedot-ui="true"
            onClick={() => {
              setPendingPin(null);
              setPinMode((prev) => !prev);
            }}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              pinMode
                ? "bg-[#FAFAFA] text-[#0A0A0B]"
                : "bg-[#FF4D00] text-[#FAFAFA] hover:bg-[#E04300]"
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {pinMode ? "Click any element (Esc to cancel)" : "Drop a test pin"}
          </button>
        </div>
      </div>

      {/* 2-Column Split: Client Staging View + Developer Pin Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-x border-b border-[#232329]">
        {/* Left: Realistic Staging Preview */}
        <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#232329] bg-[#0E0E11] flex flex-col">
          {/* Fake Browser Chrome */}
          <div className="flex items-center justify-between gap-2 border-b border-[#232329] bg-[#121215] px-4 py-2.5">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="h-2.5 w-2.5 border border-[#32323B] bg-[#0A0A0B]" />
              <span className="h-2.5 w-2.5 border border-[#32323B] bg-[#0A0A0B]" />
              <span className="h-2.5 w-2.5 border border-[#32323B] bg-[#0A0A0B]" />
            </div>
            <div className="font-mono text-xs text-[#A1A1AA] truncate px-2 py-0.5 border border-[#232329] bg-[#0A0A0B]">
              {scenario.previewUrl}
            </div>
            <span className="font-mono text-[11px] text-[#71717A] shrink-0 hidden sm:inline">
              {scenario.widgetStatusLabel}
            </span>
          </div>

          {/* Staging Site DOM */}
          <div
            ref={previewRef}
            data-section="staging-preview"
            className={`relative p-6 sm:p-8 flex-1 flex flex-col justify-between overflow-x-clip bg-[#141417] ${
              pinMode ? "cursor-crosshair" : ""
            }`}
          >
            <ScenarioPreviewCanvas
              scenarioId={scenarioId}
              pinMode={pinMode}
              onTriggerPinMode={() => setPinMode(true)}
            />

            {/* Rendered Pin Markers inside Preview Frame */}
            {pins
              .filter((p) => p.inPreviewFrame)
              .map((pin) => {
                const isSelected = activePin?.id === pin.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    data-pagedot-ui="true"
                    aria-label={`Inspect Pin #${pin.pinNumber}`}
                    onClick={() => setActivePinId(pin.id)}
                    style={{
                      left: `${pin.clickXPct}%`,
                      top: `${pin.clickYPct}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 h-7 w-7 font-mono text-xs font-semibold flex items-center justify-center border transition-transform cursor-pointer ${
                      isSelected
                        ? "bg-[#FF4D00] text-[#FAFAFA] border-[#FAFAFA] scale-110 z-20"
                        : "bg-[#121215] text-[#FAFAFA] border-[#FF4D00] hover:bg-[#FF4D00] z-10"
                    }`}
                  >
                    {pin.pinNumber}
                  </button>
                );
              })}
          </div>
        </div>

        {/* Right: Real Developer Pin Card */}
        <div
          ref={cardSectionRef}
          className="lg:col-span-5 bg-[#121215] p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            {/* Pin Switcher */}
            <div className="flex items-center justify-between gap-2 border-b border-[#232329] pb-3">
              <div className="min-w-0">
                <span className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                  Developer Pin Output
                </span>
                <p className="font-mono text-[10px] text-[#71717A] truncate">
                  Format: {scenario.exportLabel}
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-end shrink-0">
                {pins.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-pagedot-ui="true"
                    onClick={() => setActivePinId(p.id)}
                    className={`px-2 py-0.5 font-mono text-xs border cursor-pointer transition-colors ${
                      activePin?.id === p.id
                        ? "border-[#FF4D00] bg-[#FF4D00] text-[#FAFAFA]"
                        : "border-[#232329] bg-[#0A0A0B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    #{p.pinNumber}
                  </button>
                ))}
              </div>
            </div>

            {activePin ? (
              <div className="space-y-4">
                {/* Annotated Cropped Screenshot Representation */}
                <div className="relative border border-[#232329] bg-[#0A0A0B] p-4 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#71717A] mb-3">
                    <span>CAPTURED TARGET ({activePin.targetTag})</span>
                    <span className="border border-[#232329] bg-[#121215] px-1.5 py-0.5 text-[10px] text-[#A1A1AA] tabular-nums">
                      {activePin.webpSizeKb} KB WebP · &lt;150 KB cap
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border border-[#232329] bg-[#141417] px-3 py-3">
                    <div className="text-xs font-mono text-[#FAFAFA] truncate">
                      <span className="text-[#71717A]">
                        &lt;{activePin.targetTag}&gt;
                      </span>{" "}
                      {activePin.targetText}
                    </div>
                    <span className="shrink-0 h-6 w-6 bg-[#FF4D00] text-[#FAFAFA] border border-[#FAFAFA] font-mono text-[11px] font-semibold flex items-center justify-center">
                      {activePin.pinNumber}
                    </span>
                  </div>
                </div>

                {/* Comment & Author */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                    <span className="font-medium text-[#FAFAFA]">
                      {activePin.authorName}
                    </span>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {activePin.createdAtLabel}
                    </span>
                  </div>
                  <p className="text-sm text-[#FAFAFA] leading-relaxed">
                    {activePin.comment}
                  </p>
                </div>

                {/* Monospace Metadata Strip */}
                <dl className="grid grid-cols-1 gap-2 border border-[#232329] bg-[#0A0A0B] p-3 font-mono text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-[#71717A] shrink-0">PAGE</dt>
                    <dd className="min-w-0 text-right">
                      <a
                        href={activePin.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#FAFAFA] hover:text-[#FF4D00] underline underline-offset-2 break-all"
                      >
                        <span className="truncate max-w-[200px]">
                          {activePin.pageUrl.replace(/^https?:\/\//, "")}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">VIEWPORT</dt>
                    <dd className="text-[#FAFAFA] tabular-nums">
                      {activePin.viewportW}×{activePin.viewportH}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">ENV</dt>
                    <dd className="text-[#FAFAFA]">
                      {activePin.browser} · {activePin.os}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">CAPTURE</dt>
                    <dd className="text-[#A1A1AA] tabular-nums">
                      {activePin.webpSizeKb} KB WebP · &lt;150 KB cap
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">SELECTOR</dt>
                    <dd className="text-[#FF4D00] text-right break-all">
                      {activePin.cssSelector}
                    </dd>
                  </div>
                </dl>

                {/* Markdown Preview Toggle */}
                {showMarkdown && (
                  <pre className="border border-[#232329] bg-[#0A0A0B] p-3 font-mono text-[11px] text-[#A1A1AA] overflow-x-auto whitespace-pre-wrap break-words leading-relaxed">
                    {formatScenarioMarkdown(scenarioId, activePin)}
                  </pre>
                )}
              </div>
            ) : (
              <div className="border border-[#232329] bg-[#0A0A0B] p-6 text-center space-y-2">
                <p className="text-sm text-[#FAFAFA]">No test pins yet.</p>
                <p className="text-xs text-[#A1A1AA]">
                  Click &ldquo;Drop a test pin&rdquo; and tap any element on the
                  page.
                </p>
              </div>
            )}
          </div>

          {/* Actions Row */}
          {activePin && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#232329]">
              <button
                type="button"
                data-pagedot-ui="true"
                onClick={() => handleCopyMarkdown(activePin)}
                className="flex-1 inline-flex items-center justify-center gap-2 border border-[#32323B] bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#FAFAFA] transition-colors cursor-pointer"
              >
                {copiedId === activePin.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                    Copied Markdown
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy for Cursor / Linear
                  </>
                )}
              </button>
              <button
                type="button"
                data-pagedot-ui="true"
                onClick={() => setShowMarkdown((prev) => !prev)}
                className="inline-flex items-center gap-1.5 border border-[#232329] bg-[#0A0A0B] px-3 py-2 text-xs font-mono text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#32323B] transition-colors cursor-pointer"
                aria-label="Toggle Markdown preview"
              >
                <Terminal className="h-3.5 w-3.5" />
                MD
              </button>
              {pins.length > 1 && (
                <button
                  type="button"
                  data-pagedot-ui="true"
                  onClick={() => handleDeletePin(activePin.id)}
                  className="inline-flex items-center justify-center border border-[#232329] bg-[#0A0A0B] p-2 text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#32323B] transition-colors cursor-pointer"
                  aria-label="Delete test pin"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Live Hover Element Highlighter */}
      {pinMode && hoverRect && (
        <div
          aria-hidden="true"
          className="fixed pointer-events-none z-50 border-2 border-[#FF4D00] bg-[#FF4D00]/10"
          style={{
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
          }}
        >
          <span className="absolute -top-6 left-0 bg-[#FF4D00] text-[#FAFAFA] font-mono text-[11px] px-1.5 py-0.5 max-w-[260px] truncate">
            {hoverRect.selector}
          </span>
        </div>
      )}

      {/* Inline Comment Popover */}
      {pendingPin && (
        <div
          data-pagedot-ui="true"
          role="dialog"
          aria-label="Leave a feedback pin"
          style={{ top: popoverTop, left: popoverLeft }}
          className="fixed z-50 w-[320px] max-w-[calc(100vw-24px)] border border-[#32323B] bg-[#121215] p-4"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[11px] text-[#FF4D00] truncate">
              {pendingPin.cssSelector}
            </span>
            <button
              type="button"
              onClick={() => setPendingPin(null)}
              aria-label="Close feedback popover"
              className="text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={handleSubmitPin} className="space-y-3">
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                Quick-fill
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FILL_CHIPS.map((chip) => {
                  const isActive = comment === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickFill(chip)}
                      className={`border px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                        isActive
                          ? "border-[#FF4D00] bg-[#161210] text-[#FAFAFA]"
                          : "border-[#232329] bg-[#0A0A0B] text-[#A1A1AA] hover:border-[#FF4D00] hover:text-[#FAFAFA]"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="sandbox-comment" className="sr-only">
                Feedback note
              </label>
              <textarea
                ref={commentInputRef}
                id="sandbox-comment"
                rows={3}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="What should change on this element?"
                className="w-full border border-[#232329] bg-[#0A0A0B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none resize-none"
              />
              {formError && (
                <p role="alert" className="mt-1 text-xs text-[#FF4D00]">
                  {formError}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="sandbox-author" className="sr-only">
                Your name (optional)
              </label>
              <input
                id="sandbox-author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name (optional — no login)"
                className="w-full border border-[#232329] bg-[#0A0A0B] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingPin(null)}
                className="border border-[#232329] px-3 py-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#FF4D00] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:bg-[#E04300] cursor-pointer"
              >
                Drop pin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Persistent Feedback Pill (simulates real widget.js on /) */}
      <button
        type="button"
        data-pagedot-ui="true"
        onClick={() => {
          setPendingPin(null);
          setPinMode((prev) => !prev);
        }}
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
          pinMode
            ? "border-[#FAFAFA] bg-[#FAFAFA] text-[#0A0A0B]"
            : "border-[#FF4D00] bg-[#121215] text-[#FAFAFA] hover:bg-[#FF4D00]"
        }`}
      >
        <MessageSquarePlus className="h-4 w-4" />
        {pinMode ? "Exit pin mode" : "Leave feedback"}
      </button>
    </section>
  );
}
