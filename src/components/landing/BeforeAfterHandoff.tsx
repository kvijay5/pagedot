"use client";

import React, { useState } from "react";
import { Check, Copy, ExternalLink, Terminal } from "lucide-react";

const AFTER_PIN = {
  pinNumber: 4,
  author: "Maya (Client)",
  time: "2m ago",
  comment:
    "Checkout button text clips against the right border on my iPhone. Tighten horizontal padding so it sits on one line.",
  pageUrl: "https://staging.acme-saas.io/pricing",
  selector: 'button[data-cta="checkout"]',
  viewport: "390×844",
  env: "Safari 18 · iOS",
  capture: "92 KB WebP · <150 KB cap",
  coords: "74.2%, 68.0%",
} as const;

const CURSOR_FIX_PROMPT = [
  `Fix the UI issue at \`${AFTER_PIN.selector}\` on \`${AFTER_PIN.pageUrl}\` (Pagedot Pin #${AFTER_PIN.pinNumber}).`,
  "",
  `> ${AFTER_PIN.comment}`,
  "",
  "### Pin Context",
  `- **Selector:** \`${AFTER_PIN.selector}\``,
  `- **Viewport:** \`${AFTER_PIN.viewport}\` (${AFTER_PIN.coords})`,
  `- **Environment:** ${AFTER_PIN.env}`,
  `- **Screenshot:** \`${AFTER_PIN.capture}\``,
  "",
  "### Instructions for Cursor",
  `1. Locate the component rendering \`${AFTER_PIN.selector}\`.`,
  "2. Adjust mobile horizontal padding / flex wrapping so the button fits cleanly at 390px.",
  "3. Keep desktop styles and dark theme tokens unchanged.",
].join("\n");

const BEFORE_MESSAGES = [
  {
    id: "m1",
    sender: "Client · WhatsApp",
    time: "4:12 PM",
    text: "Hey the navbar looks weird on my phone, also the pricing button is cut off somewhere—can you fix?",
    meta: null,
  },
  {
    id: "m2",
    sender: "You",
    time: "4:18 PM",
    text: "Which page and phone size? Can you send a screenshot?",
    meta: null,
  },
  {
    id: "m3",
    sender: "Client · Email (fwd)",
    time: "6:04 PM",
    text: "Tried sending a screen recording but it's too big. It's the one near the middle section, maybe on Safari?",
    meta: "Re: Re: Final tweaks before launch",
  },
] as const;

export function BeforeAfterHandoff() {
  const [mobileView, setMobileView] = useState<"before" | "after">("after");
  const [copied, setCopied] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(CURSOR_FIX_PROMPT);
    } catch {
      // Clipboard API fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="handoff"
      aria-label="Before and after handoff comparison"
      className="border-t border-[#232329] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
              Handoff comparison
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Replace guesswork threads with one copy-ready pin.
            </h2>
            <p className="text-sm text-[#A1A1AA]">
              No chasing screenshots, browser versions, or &ldquo;which button
              did you mean?&rdquo; replies before you can ship a 2-minute fix.
            </p>
          </div>

          {/* Mobile Segmented Toggle */}
          <div
            role="group"
            aria-label="Compare before and after handoff"
            className="grid grid-cols-2 border border-[#232329] bg-[#121215] p-1 md:hidden"
          >
            <button
              type="button"
              onClick={() => setMobileView("before")}
              className={`px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                mobileView === "before"
                  ? "bg-[#232329] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              Before
            </button>
            <button
              type="button"
              onClick={() => setMobileView("after")}
              className={`px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                mobileView === "after"
                  ? "bg-[#FF4D00] text-[#FAFAFA]"
                  : "text-[#A1A1AA] hover:text-[#FAFAFA]"
              }`}
            >
              After
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Before Pagedot */}
          <div
            className={`${
              mobileView === "before" ? "flex" : "hidden"
            } md:flex flex-col justify-between border border-[#232329] bg-[#0E0E11] min-w-0`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#232329] bg-[#121215] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2 w-2 shrink-0 bg-[#71717A]" />
                  <h3 className="text-sm font-semibold text-[#FAFAFA] truncate">
                    Before Pagedot
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A] shrink-0">
                  WhatsApp / Email
                </span>
              </div>

              <div className="space-y-3 p-4 sm:p-6">
                {BEFORE_MESSAGES.map((msg) => {
                  const isYou = msg.sender === "You";
                  return (
                    <div
                      key={msg.id}
                      className={`border p-3 sm:p-3.5 space-y-1.5 min-w-0 ${
                        isYou
                          ? "ml-4 sm:ml-8 border-[#232329] bg-[#0A0A0B]"
                          : "mr-2 sm:mr-6 border-[#32323B] bg-[#121215]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#71717A]">
                        <span className="truncate">{msg.sender}</span>
                        <span className="shrink-0 tabular-nums">{msg.time}</span>
                      </div>
                      {msg.meta && (
                        <p className="font-mono text-[10px] text-[#A1A1AA] truncate">
                          {msg.meta}
                        </p>
                      )}
                      <p className="text-sm text-[#A1A1AA] leading-relaxed break-words">
                        &ldquo;{msg.text}&rdquo;
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#232329] bg-[#0A0A0B] px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#71717A]">
              <span>Missing: URL · viewport · browser · selector</span>
              <span className="text-[#A1A1AA] tabular-nums">~2 hrs lost</span>
            </div>
          </div>

          {/* After Pagedot */}
          <div
            className={`${
              mobileView === "after" ? "flex" : "hidden"
            } md:flex flex-col justify-between border border-[#FF4D00] bg-[#121215] min-w-0`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#232329] bg-[#161210] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2 w-2 shrink-0 bg-[#FF4D00]" />
                  <h3 className="text-sm font-semibold text-[#FAFAFA] truncate">
                    After Pagedot
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#FF4D00] shrink-0">
                  1 structured pin
                </span>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                {/* Pin Header + Comment */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[#FAFAFA] bg-[#FF4D00] font-mono text-[11px] font-semibold text-[#FAFAFA]">
                        #{AFTER_PIN.pinNumber}
                      </span>
                      <span className="text-xs font-medium text-[#FAFAFA] truncate">
                        {AFTER_PIN.author}
                      </span>
                    </div>
                    <span className="border border-[#232329] bg-[#0A0A0B] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA] tabular-nums">
                      {AFTER_PIN.capture}
                    </span>
                  </div>
                  <p className="text-sm text-[#FAFAFA] leading-relaxed">
                    {AFTER_PIN.comment}
                  </p>
                </div>

                {/* Metadata Readout */}
                <dl className="grid grid-cols-1 gap-2 border border-[#232329] bg-[#0A0A0B] p-3 font-mono text-xs">
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <dt className="text-[#71717A] shrink-0">PAGE</dt>
                    <dd className="min-w-0 text-right">
                      <span className="inline-flex items-center gap-1 text-[#FAFAFA] break-all">
                        <span className="truncate max-w-[190px] sm:max-w-[240px]">
                          staging.acme-saas.io/pricing
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#71717A]" />
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">DEVICE</dt>
                    <dd className="text-[#FAFAFA] tabular-nums text-right">
                      {AFTER_PIN.viewport} · Safari 18 iOS
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">SELECTOR</dt>
                    <dd className="text-[#FF4D00] text-right break-all">
                      {AFTER_PIN.selector}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[#232329] pt-2">
                    <dt className="text-[#71717A] shrink-0">CAPTURE</dt>
                    <dd className="text-[#A1A1AA] tabular-nums text-right">
                      {AFTER_PIN.capture}
                    </dd>
                  </div>
                </dl>

                {showPrompt && (
                  <pre className="border border-[#232329] bg-[#0A0A0B] p-3 font-mono text-[11px] text-[#A1A1AA] overflow-x-auto whitespace-pre-wrap break-words leading-relaxed">
                    {CURSOR_FIX_PROMPT}
                  </pre>
                )}
              </div>
            </div>

            <div className="border-t border-[#232329] bg-[#0E0E11] px-4 py-3 sm:px-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 bg-[#FF4D00] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied Cursor fix prompt
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Cursor fix prompt
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowPrompt((prev) => !prev)}
                aria-label="Toggle Cursor prompt preview"
                className="inline-flex items-center gap-1.5 border border-[#32323B] bg-[#0A0A0B] px-3 py-2 font-mono text-xs text-[#A1A1AA] hover:border-[#FAFAFA] hover:text-[#FAFAFA] transition-colors cursor-pointer"
              >
                <Terminal className="h-3.5 w-3.5" />
                {showPrompt ? "Hide" : "Preview"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
