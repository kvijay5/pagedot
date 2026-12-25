"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, ShieldCheck } from "lucide-react";
import { BRAND_NAME, COMPETITOR_MATRIX, PRICING } from "@/lib/brand";
import { buildScriptTag } from "@/lib/pin-utils";
import { LiveSandbox } from "./LiveSandbox";
import { BeforeAfterHandoff } from "./BeforeAfterHandoff";
import { EmbedIsolationProof } from "./EmbedIsolationProof";
import { TrustAndFaq } from "./TrustAndFaq";

const WIDGET_ORIGIN = "https://pagedot.app";
const DEMO_SCRIPT = buildScriptTag(WIDGET_ORIGIN, "pd_live_9x8k2m");

const STEPS = [
  {
    num: "01",
    title: "Click",
    detail:
      "Paste one script tag on your staging site. Your client clicks the floating pill and taps any broken element—desktop or phone, zero login.",
  },
  {
    num: "02",
    title: "Comment",
    detail:
      "They type one sentence and hit submit. Pagedot attaches the screenshot, clickable page URL, viewport size, browser/OS, and CSS selector.",
  },
  {
    num: "03",
    title: "Ship",
    detail:
      "Open your single-pane Pin Inbox, click Copy for Cursor / Linear, fix the exact selector, and mark it resolved.",
  },
] as const;

interface LandingPageProps {
  soloCheckoutUrl: string;
  proCheckoutUrl: string;
}

export function LandingPage({
  soloCheckoutUrl,
  proCheckoutUrl,
}: LandingPageProps) {
  const [billingPlan, setBillingPlan] = useState<
    "solo_lifetime" | "pro_monthly"
  >("solo_lifetime");
  const [scriptCopied, setScriptCopied] = useState(false);

  const selectedPlan =
    billingPlan === "solo_lifetime" ? PRICING.solo : PRICING.pro;
  // Pricing card CTA follows the $39 once / $19/mo toggle.
  const checkoutHref =
    billingPlan === "solo_lifetime" ? soloCheckoutUrl : proCheckoutUrl;
  // Header and hero CTAs are labelled "$39", so they always open the Solo one-time checkout.
  const soloCheckoutHref = soloCheckoutUrl;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_SCRIPT);
    } catch {
      // Clipboard API fallback
    }
    setScriptCopied(true);
    window.setTimeout(() => setScriptCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#FAFAFA] flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-[#232329] bg-[#0A0A0B]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#FAFAFA]"
          >
            <span className="h-2.5 w-2.5 bg-[#FF4D00] inline-block" />
            <span>{BRAND_NAME}</span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-sm text-[#A1A1AA]"
          >
            <a href="#sandbox" className="hover:text-[#FAFAFA] transition-colors">
              Live sandbox
            </a>
            <a href="#workflow" className="hover:text-[#FAFAFA] transition-colors">
              How it works
            </a>
            <a href="#compare" className="hover:text-[#FAFAFA] transition-colors">
              Compare
            </a>
            <a href="#pricing" className="hover:text-[#FAFAFA] transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="text-xs sm:text-sm text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
            >
              Sign in
            </Link>
            <a
              href={soloCheckoutHref}
              className="inline-flex items-center gap-1.5 bg-[#FF4D00] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors"
            >
              <span>Get Solo — $39</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-12">
          <div className="max-w-3xl space-y-6">
            <p className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">
              Runs on your real staging site · No proxy viewer · No client login · No seats
            </p>

            <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#FAFAFA] leading-[1.08]">
              Clients click the bug. You get the selector.
            </h1>

            <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-2xl">
              Drop one <code className="font-mono text-sm text-[#FAFAFA]">&lt;script&gt;</code> tag
              on any Webflow, Next.js, or Shopify staging site. Clients pin
              feedback with zero signup—every pin arrives with a screenshot,
              clickable URL, viewport, browser, and CSS selector.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <a
                href={soloCheckoutHref}
                className="inline-flex items-center justify-center gap-2 bg-[#FF4D00] px-5 py-3 text-sm font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors"
              >
                <span>Get Solo License — $39 once</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/app"
                className="inline-flex items-center justify-center gap-2 border border-[#32323B] bg-[#121215] px-5 py-3 text-sm font-medium text-[#FAFAFA] hover:border-[#FAFAFA] transition-colors"
              >
                Try Free on 1 Staging Site (3 pins)
              </Link>
            </div>

            {/* 1-Line Script Preview */}
            <div className="pt-2">
              <div className="flex flex-col items-stretch gap-3 border border-[#232329] bg-[#121215] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <code className="block w-full min-w-0 flex-1 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#A1A1AA] sm:overflow-x-auto sm:whitespace-nowrap sm:break-normal sm:leading-normal">
                  <span className="text-[#71717A]">&lt;script </span>
                  <span className="text-[#FAFAFA]">
                    src=&quot;https://pagedot.app/widget.js&quot;
                  </span>{" "}
                  <span className="text-[#FF4D00]">
                    data-project=&quot;pd_live_9x8k2m&quot;
                  </span>
                  <span className="text-[#71717A]">&gt;&lt;/script&gt;</span>
                </code>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1.5 border border-[#232329] bg-[#0A0A0B] px-2.5 py-1 text-xs font-mono text-[#FAFAFA] hover:border-[#32323B] shrink-0 self-end cursor-pointer sm:self-auto"
                >
                  {scriptCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Live Interactive Pin Sandbox */}
        <LiveSandbox />

        {/* 3-Step Flow: Click -> Comment -> Ship */}
        <section
          id="workflow"
          className="border-t border-[#232329] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                Workflow
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
                Click, comment, ship. Nothing in between.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#232329]">
              {STEPS.map((step, idx) => (
                <div
                  key={step.num}
                  className={`p-6 bg-[#121215] space-y-3 ${
                    idx < STEPS.length - 1
                      ? "border-b md:border-b-0 md:border-r border-[#232329]"
                      : ""
                  }`}
                >
                  <div className="font-mono text-xs text-[#FF4D00]">
                    {step.num}
                  </div>
                  <h3 className="text-lg font-semibold text-[#FAFAFA]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Before vs. After Handoff Comparison */}
        <BeforeAfterHandoff />

        {/* Interactive Embed + Live Shadow DOM Isolation Proof */}
        <EmbedIsolationProof widgetOrigin={WIDGET_ORIGIN} />

        {/* Competitor Price Anchor Table */}
        <section
          id="compare"
          className="border-t border-[#232329] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                Honest comparison
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
                Stop paying $50–$79/mo for proxy viewers and seat math.
              </h2>
              <p className="text-sm text-[#A1A1AA]">
                Proxy tools break behind staging passwords and modern SPAs.{" "}
                {BRAND_NAME} runs directly on your real DOM inside a Shadow DOM
                container.
              </p>
            </div>

            <div className="space-y-3">
              <div className="overflow-x-auto border border-[#232329]">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[#232329] bg-[#121215] font-mono text-xs text-[#71717A] uppercase">
                      <th className="px-4 py-3 font-medium">Tool</th>
                      <th className="px-4 py-3 font-medium">Starting Price</th>
                      <th className="px-4 py-3 font-medium">Billing Model</th>
                      <th className="px-4 py-3 font-medium">Free Access</th>
                      <th className="px-4 py-3 font-medium">
                        AI / Cursor Export
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232329] text-sm">
                    {COMPETITOR_MATRIX.map((row) => (
                      <tr
                        key={row.name}
                        className={
                          row.highlight
                            ? "bg-[#161210] text-[#FAFAFA]"
                            : "bg-[#0A0A0B] text-[#A1A1AA]"
                        }
                      >
                        <td className="px-4 py-3.5 font-medium text-[#FAFAFA] whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            {row.highlight && (
                              <span className="h-2 w-2 bg-[#FF4D00] shrink-0" />
                            )}
                            {row.name}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3.5 font-mono text-xs tabular-nums ${
                            row.highlight
                              ? "text-[#FF4D00] font-semibold"
                              : "text-[#FAFAFA]"
                          }`}
                        >
                          {row.startingPrice}
                        </td>
                        <td className="px-4 py-3.5">{row.billingModel}</td>
                        <td className="px-4 py-3.5">{row.freeAccess}</td>
                        <td
                          className={`px-4 py-3.5 font-mono text-xs ${
                            row.highlight ? "text-[#FAFAFA]" : "text-[#71717A]"
                          }`}
                        >
                          {row.aiExport}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="font-mono text-[11px] text-[#71717A]">
                Competitor pricing reflects public entry plans as of late 2026.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section
          id="pricing"
          className="border-t border-[#232329] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
                  Flat pricing
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
                  Unlimited client reviewers. Zero per-seat tax.
                </h2>
              </div>

              {/* Solo Once vs Agency Monthly Toggle */}
              <div
                role="group"
                aria-label="Paid plan billing option"
                className="inline-flex border border-[#232329] bg-[#121215] p-1 self-start"
              >
                <button
                  type="button"
                  onClick={() => setBillingPlan("solo_lifetime")}
                  className={`px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer ${
                    billingPlan === "solo_lifetime"
                      ? "bg-[#FF4D00] text-[#FAFAFA]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  $39 once (Solo)
                </button>
                <button
                  type="button"
                  onClick={() => setBillingPlan("pro_monthly")}
                  className={`px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer ${
                    billingPlan === "pro_monthly"
                      ? "bg-[#FF4D00] text-[#FAFAFA]"
                      : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  $19/mo (Agency flat)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Free Preview Tier */}
              <div className="border border-[#232329] bg-[#121215] p-6 sm:p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold text-[#FAFAFA]">
                      Free Preview
                    </h3>
                    <p className="text-sm text-[#A1A1AA]">
                      Test the real widget on one live staging site before you
                      pay.
                    </p>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold text-[#FAFAFA] tabular-nums">
                      $0
                    </span>
                    <span className="font-mono text-xs text-[#71717A]">
                      preview
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#A1A1AA] border-t border-[#232329] pt-5">
                    <li>1 active staging project</li>
                    <li>First 3 client pins unlocked (pin #4+ saved &amp; locked)</li>
                    <li>Owner email alert on every new pin</li>
                    <li>1 free Copy for Cursor / Linear Markdown export</li>
                    <li>Includes &ldquo;Powered by {BRAND_NAME}&rdquo; badge</li>
                  </ul>
                </div>

                <Link
                  href="/app"
                  className="inline-flex items-center justify-center border border-[#32323B] bg-[#0A0A0B] px-4 py-3 text-sm font-medium text-[#FAFAFA] hover:border-[#FAFAFA] transition-colors"
                >
                  Try Free on 1 Staging Site
                </Link>
              </div>

              {/* Paid Tier */}
              <div className="border border-[#FF4D00] bg-[#121215] p-6 sm:p-8 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#FAFAFA]">
                      {selectedPlan.name}
                    </h3>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#FF4D00] border border-[#FF4D00] px-2 py-0.5">
                      Full unlock
                    </span>
                  </div>
                  <p className="text-sm text-[#A1A1AA]">
                    {selectedPlan.summary}
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold text-[#FAFAFA] tabular-nums">
                      {selectedPlan.priceLabel}
                    </span>
                    <span className="font-mono text-xs text-[#A1A1AA]">
                      {selectedPlan.cadence}
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[#FAFAFA] border-t border-[#232329] pt-5">
                    <li>Unlimited staging projects &amp; client sites</li>
                    <li>Unlimited unlocked pins &amp; client reviewers</li>
                    <li>Unlimited Copy for Cursor / Linear Markdown exports</li>
                    <li>Owner email alerts + Slack webhook notifications</li>
                    <li>Clean white-label widget (no {BRAND_NAME} badge)</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <a
                    href={checkoutHref}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#FF4D00] px-4 py-3 text-sm font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors"
                  >
                    <span>
                      Get {selectedPlan.name} — {selectedPlan.priceLabel}{" "}
                      {selectedPlan.cadence}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <div className="flex items-center justify-center gap-1.5 border border-[#232329] bg-[#0A0A0B] px-3 py-1.5 font-mono text-[11px] text-[#FAFAFA]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FF4D00]" />
                    <span>14-day no-questions-asked refund guarantee</span>
                  </div>
                  <p className="text-center font-mono text-[11px] leading-relaxed text-[#71717A]">
                    Secure checkout via Dodo Payments · No recurring lock-in on
                    Solo · 30-second script install
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Proof Strip, Founder Block & FAQ Accordion */}
        <TrustAndFaq />
      </main>

      {/* Footer */}
      <footer className="border-t border-[#232329] py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#71717A]">
          <div className="inline-flex items-center gap-2 text-[#A1A1AA]">
            <span className="h-2 w-2 bg-[#FF4D00]" />
            <span className="font-medium text-[#FAFAFA]">{BRAND_NAME}</span>
            <span>·</span>
            <span>Zero-login visual website feedback</span>
          </div>
          <div className="flex items-center gap-6 font-mono">
            <a href="#sandbox" className="hover:text-[#FAFAFA]">
              Sandbox
            </a>
            <a href="#pricing" className="hover:text-[#FAFAFA]">
              Pricing
            </a>
            <Link href="/app" className="hover:text-[#FAFAFA]">
              Pin Inbox
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
