"use client";

import React, { useState } from "react";
import { ChevronDown, Globe, Image as ImageIcon, ShieldCheck } from "lucide-react";

const PROOF_SPECS = [
  {
    label: "Shadow DOM Isolated",
    detail: "Zero CSS conflicts",
    Icon: ShieldCheck,
  },
  {
    label: "<150 KB WebP Captures",
    detail: "Auto-compressed on client",
    Icon: ImageIcon,
  },
  {
    label: "Cloudflare Edge Hosted",
    detail: "Low-latency global delivery",
    Icon: Globe,
  },
] as const;

const FAQ_ITEMS = [
  {
    id: "css-performance",
    question: "Will the script break my site's CSS or slow it down?",
    answer:
      "No. widget.js mounts inside an open Shadow DOM root with :host { all: initial !important; }, so your host styles cannot bleed in and Pagedot styles cannot leak out. It ships as a lightweight minified IIFE bundle with no framework runtime, and viewport screenshots are only captured when someone actually drops a pin.",
  },
  {
    id: "client-accounts",
    question: "Do my clients need to create an account to leave feedback?",
    answer:
      "No. Clients open your real staging URL, click the floating pill, tap any element, type a note (their name is optional), and submit. There is no signup, no browser extension, and no proxy viewer to break password-protected pages.",
  },
  {
    id: "cors-screenshot-fallback",
    question: "What happens if a screenshot fails on a restricted/CORS page?",
    answer:
      "The pin is still saved cleanly. Pagedot always captures the comment, clickable page URL, viewport dimensions, browser/OS, click coordinates, and shortest CSS selector—so you never lose actionable feedback even if a cross-origin asset or iframe blocks canvas capture.",
  },
  {
    id: "solo-vs-pro",
    question:
      "What is the difference between the $39 one-time Solo license and $19/mo Pro?",
    answer:
      "Both unlock unlimited staging projects, unlimited pins and client reviewers, unlimited Cursor/Linear Markdown exports, Slack webhooks, and the white-label widget without the Pagedot badge. Solo is a single $39 payment with no recurring billing; Pro ($19/mo flat, zero seat limits) is a predictable monthly option for active client rosters.",
  },
  {
    id: "refunds",
    question: "How do refunds work?",
    answer:
      "Every paid plan includes a 14-day no-questions-asked refund guarantee. Reply to your Dodo Payments receipt email within 14 days of purchase and we will issue a full refund.",
  },
] as const;

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

export function TrustAndFaq() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {/* Verifiable Technical Proof Strip */}
      <section
        aria-label="Technical specifications"
        className="border-t border-[#232329] bg-[#0E0E11]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 border-x border-[#232329]">
            {PROOF_SPECS.map((spec, idx) => {
              const Icon = spec.Icon;
              return (
                <div
                  key={spec.label}
                  className={`flex items-start gap-3 px-4 py-4 sm:px-5 sm:py-5 min-w-0 ${
                    idx < PROOF_SPECS.length - 1
                      ? "border-b sm:border-b-0 sm:border-r border-[#232329]"
                      : ""
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#FF4D00] mt-0.5" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-xs font-medium text-[#FAFAFA]">
                      {spec.label}
                    </p>
                    <p className="font-mono text-[11px] text-[#71717A]">
                      {spec.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Named Founder Block */}
      <section
        id="founder"
        aria-label="About the founder"
        className="border-t border-[#232329] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="border border-[#232329] bg-[#121215] p-6 sm:p-8 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col sm:flex-row items-start gap-5 min-w-0 max-w-3xl">
              {/* Monogram avatar (ready to swap for /founder.jpg later) */}
              <div
                aria-hidden="true"
                className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#32323B] bg-[#0E0E11] font-mono text-base font-semibold tracking-wider text-[#FAFAFA]"
              >
                KV
              </div>

              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-semibold tracking-[-0.01em] text-[#FAFAFA]">
                    Built by Kruti
                  </h2>
                  <span className="border border-[#232329] bg-[#0A0A0B] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    Indie Maker
                  </span>
                </div>
                <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed">
                  &ldquo;I built Pagedot so freelance devs, small agencies, and
                  solo founders don&apos;t have to pay $50+/mo just to collect
                  visual feedback from clients. Drop one script tag, get exact
                  selectors + WebP captures, and paste straight into Cursor or
                  Linear.&rdquo;
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 sm:pl-[76px] md:pl-0">
              <a
                href="https://x.com/Krutivijay"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kruti on X"
                className="inline-flex items-center gap-2 border border-[#232329] bg-[#0A0A0B] px-3 py-2 font-mono text-xs text-[#A1A1AA] hover:border-[#32323B] hover:text-[#FAFAFA] transition-colors"
              >
                <XIcon className="h-3.5 w-3.5 shrink-0" />
                <span>X</span>
              </a>
              <a
                href="https://github.com/kvijay5"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kruti on GitHub"
                className="inline-flex items-center gap-2 border border-[#232329] bg-[#0A0A0B] px-3 py-2 font-mono text-xs text-[#A1A1AA] hover:border-[#32323B] hover:text-[#FAFAFA] transition-colors"
              >
                <GitHubIcon className="h-3.5 w-3.5 shrink-0" />
                <span>GitHub</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Objection-Handling FAQ Accordion */}
      <section
        id="faq"
        aria-label="Frequently asked questions"
        className="border-t border-[#232329] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-wider text-[#71717A]">
              FAQ
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#FAFAFA]">
              Quick answers before you drop the script tag.
            </h2>
          </div>

          <div className="border border-[#232329] bg-[#121215] divide-y divide-[#232329]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              const panelId = `faq-panel-${item.id}`;
              const triggerId = `faq-trigger-${item.id}`;
              return (
                <div key={item.id}>
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleFaq(item.id)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5 text-left hover:bg-[#16161A] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-medium text-[#FAFAFA] min-w-0">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#A1A1AA] transition-transform duration-150 ${
                        isOpen ? "rotate-180 text-[#FF4D00]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="border-t border-[#232329] bg-[#0E0E11] px-5 py-4 sm:px-6 sm:py-5"
                    >
                      <p className="max-w-3xl text-sm text-[#A1A1AA] leading-relaxed">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
