"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, ShieldCheck, Zap } from "lucide-react";
import { buildScriptTag } from "@/lib/pin-utils";

interface EmbedIsolationProofProps {
  widgetOrigin: string;
}

function toProjectKey(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0]
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28);

  return `pd_live_${cleaned || "myclient_com"}`;
}

function ShadowIsolatedPill() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    shadow.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = `
      :host {
        all: initial !important;
        display: inline-block !important;
        font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        box-sizing: border-box !important;
      }
      *, *::before, *::after {
        box-sizing: border-box;
        font-family: inherit;
      }
      .pd-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: #121215;
        color: #FAFAFA;
        border: 1px solid #32323B;
        padding: 10px 14px;
        font-size: 13px;
        font-weight: 500;
        line-height: 1;
        letter-spacing: 0;
        text-transform: none;
        white-space: nowrap;
        transform: none;
      }
      .pd-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #FF4D00;
        flex-shrink: 0;
      }
    `;

    const pill = document.createElement("span");
    pill.className = "pd-pill";
    pill.innerHTML = `<span class="pd-dot"></span><span>Leave feedback</span>`;

    shadow.appendChild(style);
    shadow.appendChild(pill);
  }, []);

  return (
    <div
      ref={hostRef}
      data-testid="shadow-dom-pill-host"
      aria-label="Isolated Pagedot feedback pill preview"
      className="relative z-10 inline-block"
    />
  );
}

export function EmbedIsolationProof({ widgetOrigin }: EmbedIsolationProofProps) {
  const [slugInput, setSlugInput] = useState("myclient.com");
  const [copied, setCopied] = useState(false);
  const [chaosActive, setChaosActive] = useState(false);

  const projectKey = useMemo(() => toProjectKey(slugInput), [slugInput]);
  const scriptTag = useMemo(
    () => buildScriptTag(widgetOrigin, projectKey),
    [widgetOrigin, projectKey]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(scriptTag);
    } catch {
      // Clipboard API fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="embed"
      aria-label="Interactive embed snippet and Shadow DOM isolation proof"
      className="border-t border-[#232329] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
            Embed &amp; CSS isolation
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
            One tag on any site. Host CSS can never break it.
          </h2>
          <p className="text-sm text-[#A1A1AA]">
            Generate your staging snippet and test how {`widget.js`} stays
            pixel-crisp inside an isolated Shadow DOM root—even on chaotic
            client stylesheets.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Live Script Generator */}
          <div className="lg:col-span-6 border border-[#232329] bg-[#121215] p-5 sm:p-6 flex flex-col justify-between gap-6 min-w-0">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#232329] pb-3">
                <span className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                  1. Generate your embed tag
                </span>
                <span className="font-mono text-[10px] text-[#71717A]">
                  HTML · &lt;head&gt; or &lt;/body&gt;
                </span>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="embed-project-slug"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#71717A]"
                >
                  Sample client domain or project slug
                </label>
                <input
                  id="embed-project-slug"
                  type="text"
                  value={slugInput}
                  onChange={(e) => setSlugInput(e.target.value)}
                  placeholder="myclient.com"
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full border border-[#32323B] bg-[#0A0A0B] px-3 py-2.5 font-mono text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
                />
                <p className="font-mono text-[11px] text-[#71717A] truncate">
                  Active key:{" "}
                  <span className="text-[#FF4D00]">{projectKey}</span>
                </p>
              </div>

              <div className="border border-[#232329] bg-[#0A0A0B] p-3.5 space-y-3 min-w-0">
                <code className="block w-full min-w-0 whitespace-pre-wrap break-all sm:break-words font-mono text-xs leading-relaxed text-[#A1A1AA]">
                  <span className="text-[#71717A]">&lt;script </span>
                  <span className="text-[#FAFAFA]">
                    src=&quot;{widgetOrigin}/widget.js&quot;
                  </span>{" "}
                  <span className="text-[#FF4D00]">
                    data-project=&quot;{projectKey}&quot;
                  </span>
                  <span className="text-[#71717A]">&gt;&lt;/script&gt;</span>
                </code>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#232329] pt-3">
                  <span className="font-mono text-[10px] text-[#71717A]">
                    No npm package · No build step
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 border border-[#32323B] bg-[#121215] px-3 py-1.5 font-mono text-xs text-[#FAFAFA] hover:border-[#FF4D00] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy script
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <p className="font-mono text-[11px] text-[#71717A] border-t border-[#232329] pt-4">
              Works on Webflow, Shopify, WordPress, Next.js, and password-gated
              staging URLs.
            </p>
          </div>

          {/* Right: Live Shadow DOM Isolation Proof */}
          <div className="lg:col-span-6 border border-[#232329] bg-[#121215] p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232329] pb-3">
                <span className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
                  2. Live Shadow DOM proof
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={chaosActive}
                  onClick={() => setChaosActive((prev) => !prev)}
                  className={`inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                    chaosActive
                      ? "border-[#FF4D00] bg-[#FF4D00] text-[#FAFAFA]"
                      : "border-[#32323B] bg-[#0A0A0B] text-[#FAFAFA] hover:border-[#FF4D00]"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {chaosActive
                    ? "Host CSS Chaos: ON"
                    : "Simulate Host CSS Chaos"}
                </button>
              </div>

              {/* Mini Mock Host Container (overflow-hidden keeps skew inside bounds at 375px) */}
              <div
                className="relative overflow-hidden border transition-all duration-200 p-4 sm:p-5 min-h-[192px] flex flex-col justify-between gap-6"
                style={
                  chaosActive
                    ? {
                        backgroundColor: "#FFE600",
                        borderColor: "#FF00FF",
                        borderWidth: "4px",
                        borderStyle: "dashed",
                        color: "#1B00FF",
                        fontFamily: '"Comic Sans MS", "Comic Sans", cursive',
                      }
                    : {
                        backgroundColor: "#0E0E11",
                        borderColor: "#232329",
                        color: "#FAFAFA",
                      }
                }
              >
                {/* Host DOM Content affected by chaos CSS */}
                <div
                  className="space-y-2 transition-transform duration-200"
                  style={
                    chaosActive
                      ? {
                          transform: "skewX(-6deg) rotate(-1deg)",
                          transformOrigin: "left center",
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={
                        chaosActive
                          ? "font-bold uppercase tracking-widest bg-[#FF00FF] text-[#FFFF00] px-1.5 py-0.5"
                          : "font-mono uppercase tracking-wider text-[#71717A]"
                      }
                    >
                      {chaosActive
                        ? "HOST CSS: BROKEN & LEAKING"
                        : "HOST PAGE: CLEAN DOM"}
                    </span>
                  </div>
                  <h3
                    className={
                      chaosActive
                        ? "text-lg font-extrabold underline decoration-wavy"
                        : "text-base font-semibold tracking-tight text-[#FAFAFA]"
                    }
                  >
                    Client Marketing Page
                  </h3>
                  <p
                    className={
                      chaosActive
                        ? "text-xs leading-tight bg-[#00FFFF] text-[#000000] px-1.5 py-1 inline-block"
                        : "text-xs text-[#A1A1AA] leading-relaxed"
                    }
                  >
                    {chaosActive
                      ? "Comic Sans, clashing neon borders, skewed layout, and aggressive !important rules."
                      : "Standard client stylesheet before any legacy CSS or global overrides collide."}
                  </p>
                </div>

                {/* Bottom row: Real Shadow DOM isolated feedback pill */}
                <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
                  <span
                    className={
                      chaosActive
                        ? "text-[11px] font-bold bg-[#000000] text-[#00FF00] px-2 py-0.5"
                        : "font-mono text-[10px] uppercase tracking-wider text-[#71717A]"
                    }
                  >
                    {chaosActive
                      ? "Host broke → Pill stayed crisp"
                      : "Widget mounted in open ShadowRoot"}
                  </span>

                  {/* Real Shadow DOM mount */}
                  <ShadowIsolatedPill />
                </div>
              </div>
            </div>

            {/* Mono Isolation Callout */}
            <div className="flex items-start gap-2.5 border border-[#232329] bg-[#0A0A0B] p-3 font-mono text-[11px] text-[#A1A1AA] leading-relaxed">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF4D00] mt-0.5" />
              <p className="min-w-0 break-words">
                <code className="text-[#FAFAFA]">
                  :host {"{ all: initial !important; }"}
                </code>{" "}
                resets inherited fonts, colors, transforms, and resets inside
                Pagedot&apos;s Shadow DOM boundary so host CSS cannot bleed in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
