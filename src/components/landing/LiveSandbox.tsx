"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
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
  formatPinMarkdown,
  getShortestCssSelector,
  parseBrowserAndOs,
  validatePinComment,
} from "@/lib/pin-utils";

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

const INITIAL_PIN: SandboxPin = {
  id: "demo-pin-1",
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
  createdAtLabel: "Sample pin",
  inPreviewFrame: true,
};

export function LiveSandbox() {
  const [pinMode, setPinMode] = useState(false);
  const [pins, setPins] = useState<SandboxPin[]>([INITIAL_PIN]);
  const [activePinId, setActivePinId] = useState<string>(INITIAL_PIN.id);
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

  const activePin = pins.find((p) => p.id === activePinId) ?? pins[0] ?? null;

  const exitPinMode = useCallback(() => {
    setPinMode(false);
    setHoverRect(null);
  }, []);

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
        rawText.length > 64 ? `${rawText.slice(0, 61)}...` : rawText || target.tagName.toLowerCase();

      setPendingPin({
        clientX: e.clientX,
        clientY: e.clientY,
        clickXPct: Math.max(2, Math.min(98, Number(clickXPct.toFixed(1)))),
        clickYPct: Math.max(2, Math.min(98, Number(clickYPct.toFixed(1)))),
        cssSelector: getShortestCssSelector(target),
        targetTag: target.tagName.toLowerCase(),
        targetText,
        pageUrl: inPreviewFrame
          ? "https://staging.kestrel-arch.com/projects"
          : window.location.href,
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
  }, [pinMode, exitPinMode]);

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
      id: `sandbox-pin-${Date.now()}`,
      pinNumber: nextNumber,
      comment: validation.value,
      authorName: authorName.trim() || "Client (no login)",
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
      createdAtLabel: "Just now",
      inPreviewFrame: pendingPin.inPreviewFrame,
    };

    setPins((prev) => [newPin, ...prev]);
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
    const md = formatPinMarkdown(pin);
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
    setPins((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePinId === id) {
        setActivePinId(next[0]?.id ?? "");
      }
      return next;
    });
  };

  const popoverLeft = pendingPin
    ? Math.max(12, Math.min(pendingPin.clientX - 160, (typeof window !== "undefined" ? window.innerWidth : 1200) - 332))
    : 12;
  const popoverTop = pendingPin
    ? Math.max(12, Math.min(pendingPin.clientY + 16, (typeof window !== "undefined" ? window.innerHeight : 800) - 270))
    : 12;

  return (
    <section
      id="sandbox"
      aria-label="Live interactive pin sandbox"
      className="mx-auto max-w-6xl px-4 sm:px-6 pb-20"
    >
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
        {/* Left: Realistic Client Staging Site */}
        <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#232329] bg-[#0E0E11] flex flex-col">
          {/* Fake Browser Chrome */}
          <div className="flex items-center justify-between gap-2 border-b border-[#232329] bg-[#121215] px-4 py-2.5">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="h-2.5 w-2.5 border border-[#32323B] bg-[#0A0A0B]" />
              <span className="h-2.5 w-2.5 border border-[#32323B] bg-[#0A0A0B]" />
              <span className="h-2.5 w-2.5 border border-[#32323B] bg-[#0A0A0B]" />
            </div>
            <div className="font-mono text-xs text-[#A1A1AA] truncate px-2 py-0.5 border border-[#232329] bg-[#0A0A0B]">
              https://staging.kestrel-arch.com/projects
            </div>
            <span className="font-mono text-[11px] text-[#71717A] shrink-0 hidden sm:inline">
              widget.js active
            </span>
          </div>

          {/* Staging Site DOM */}
          <div
            ref={previewRef}
            data-section="staging-preview"
            className={`relative p-6 sm:p-8 flex-1 flex flex-col justify-between bg-[#141417] ${
              pinMode ? "cursor-crosshair" : ""
            }`}
          >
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
                Adaptive reuse for 12,000–40,000 sq ft industrial shells across
                the Pacific Northwest.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  data-cta="schedule-walkthrough"
                  onClick={() => {
                    if (!pinMode) setPinMode(true);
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
              <span className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                Developer Pin Output
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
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
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#71717A] mb-3">
                    <span>CAPTURED TARGET ({activePin.targetTag})</span>
                    <span>
                      {activePin.clickXPct}% , {activePin.clickYPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border border-[#232329] bg-[#141417] px-3 py-3">
                    <div className="text-xs font-mono text-[#FAFAFA] truncate">
                      <span className="text-[#71717A]">&lt;{activePin.targetTag}&gt;</span>{" "}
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
                    {formatPinMarkdown(activePin)}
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
