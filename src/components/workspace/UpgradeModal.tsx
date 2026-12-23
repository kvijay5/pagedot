"use client";

import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { BRAND_NAME, getHostedCheckoutUrl, PRICING } from "@/lib/brand";
import type { UserRecord } from "@/lib/types";

interface UpgradeModalProps {
  open: boolean;
  reason?: string;
  user: UserRecord;
  onClose: () => void;
}

export function UpgradeModal({ open, reason, user, onClose }: UpgradeModalProps) {
  const [plan, setPlan] = useState<"solo_lifetime" | "pro_monthly">("solo_lifetime");

  if (!open) return null;

  const selected = plan === "solo_lifetime" ? PRICING.solo : PRICING.pro;
  const checkoutUrl = getHostedCheckoutUrl(plan, {
    userId: user.id,
    email: user.email,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="w-full max-w-lg border border-[#32323B] bg-[#121215] p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#232329] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4D00]">
              Upgrade {BRAND_NAME}
            </p>
            <h2
              id="upgrade-modal-title"
              className="text-lg font-semibold text-[#FAFAFA]"
            >
              {reason || "Unlock unlimited projects, pins, and white-label widget"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade modal"
            className="border border-[#232329] p-1.5 text-[#A1A1AA] hover:border-[#FAFAFA] hover:text-[#FAFAFA] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Billing Toggle */}
        <div
          role="group"
          aria-label="Choose plan"
          className="grid grid-cols-2 border border-[#232329] bg-[#0A0A0B] p-1"
        >
          <button
            type="button"
            onClick={() => setPlan("solo_lifetime")}
            className={`py-2 text-xs font-mono transition-colors cursor-pointer ${
              plan === "solo_lifetime"
                ? "bg-[#FF4D00] text-[#FAFAFA]"
                : "text-[#A1A1AA] hover:text-[#FAFAFA]"
            }`}
          >
            $39 once (Solo)
          </button>
          <button
            type="button"
            onClick={() => setPlan("pro_monthly")}
            className={`py-2 text-xs font-mono transition-colors cursor-pointer ${
              plan === "pro_monthly"
                ? "bg-[#FF4D00] text-[#FAFAFA]"
                : "text-[#A1A1AA] hover:text-[#FAFAFA]"
            }`}
          >
            $19/mo (Agency flat)
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-[#FAFAFA] tabular-nums">
              {selected.priceLabel}
            </span>
            <span className="font-mono text-xs text-[#A1A1AA]">
              {selected.cadence}
            </span>
          </div>
          <p className="text-sm text-[#A1A1AA]">{selected.summary}</p>
          <ul className="space-y-2 text-sm text-[#FAFAFA] border-t border-[#232329] pt-4">
            <li>Unlimited staging projects &amp; client sites</li>
            <li>Instantly unlock all waiting client pins (Pin #4+)</li>
            <li>Unlimited Copy for Cursor / Linear Markdown exports</li>
            <li>Slack webhook notifications on new pins</li>
            <li>Remove &ldquo;Powered by {BRAND_NAME}&rdquo; badge from widget</li>
          </ul>
        </div>

        <div className="space-y-2.5 pt-2">
          <a
            href={checkoutUrl}
            target={checkoutUrl.startsWith("http") ? "_blank" : undefined}
            rel={checkoutUrl.startsWith("http") ? "noopener noreferrer" : undefined}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#FF4D00] px-4 py-3 text-sm font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors"
          >
            <span>
              Continue to Checkout — {selected.priceLabel} {selected.cadence}
            </span>
            <ArrowRight className="h-4 w-4" />
          </a>
          <p className="text-center font-mono text-[11px] text-[#71717A]">
            Have a launch or regional code? Apply at checkout.
          </p>
        </div>
      </div>
    </div>
  );
}
