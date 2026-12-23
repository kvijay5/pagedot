"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  ImageOff,
  Lock,
  Maximize2,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { SerializedPin } from "@/lib/types";

interface PinCardProps {
  pin: SerializedPin;
  lockedCount: number;
  onToggleStatus: (pinId: string, nextStatus: "open" | "resolved") => Promise<void>;
  onDelete: (pinId: string) => Promise<void>;
  onExport: (pinId: string) => Promise<boolean>;
  onOpenLightbox: (src: string, pinNumber: number, xPct: number, yPct: number) => void;
  onOpenUpgrade: (reason: string) => void;
}

function formatTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function PinCard({
  pin,
  lockedCount,
  onToggleStatus,
  onDelete,
  onExport,
  onOpenLightbox,
  onOpenUpgrade,
}: PinCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  if (pin.locked) {
    return (
      <article
        data-testid={`pin-card-locked-${pin.pinNumber}`}
        className="border border-[#232329] bg-[#121215] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#232329] font-mono text-[11px] text-[#A1A1AA]">
              {pin.pinNumber}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#FF4D00]">
              <Lock className="h-3.5 w-3.5" />
              Locked on Free preview
            </span>
            <span className="font-mono text-[11px] text-[#71717A]">
              {formatTime(pin.createdAt)}
            </span>
          </div>
          <p className="text-sm text-[#A1A1AA]">
            Client feedback saved safely. Screenshot, comment, and CSS selector
            unlock immediately after payment.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenUpgrade(
              `Unlock ${lockedCount} waiting client ${
                lockedCount === 1 ? "pin" : "pins"
              } — $39 once`
            )
          }
          className="shrink-0 bg-[#FF4D00] px-4 py-2 text-xs font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors cursor-pointer"
        >
          Unlock {lockedCount} waiting {lockedCount === 1 ? "pin" : "pins"} — $39 once
        </button>
      </article>
    );
  }

  async function handleExportClick() {
    setBusy(true);
    const ok = await onExport(pin.id);
    setBusy(false);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  async function handleStatusClick() {
    setBusy(true);
    await onToggleStatus(pin.id, pin.status === "open" ? "resolved" : "open");
    setBusy(false);
  }

  async function handleDeleteConfirm() {
    setBusy(true);
    await onDelete(pin.id);
    setBusy(false);
  }

  return (
    <article
      data-testid={`pin-card-${pin.pinNumber}`}
      className="border border-[#232329] bg-[#121215] overflow-hidden"
    >
      <div className="p-4 sm:p-5 flex flex-col lg:flex-row gap-5">
        {/* Annotated screenshot preview */}
        <div className="w-full lg:w-64 shrink-0">
          {pin.screenshotUrl ? (
            <button
              type="button"
              onClick={() =>
                onOpenLightbox(
                  pin.screenshotUrl!,
                  pin.pinNumber,
                  pin.clickXPct,
                  pin.clickYPct
                )
              }
              className="group relative block w-full aspect-video border border-[#232329] bg-[#0A0A0B] overflow-hidden cursor-pointer text-left"
              aria-label={`Open screenshot for pin #${pin.pinNumber}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pin.screenshotUrl}
                alt={`Annotated screenshot for pin #${pin.pinNumber}`}
                className="h-full w-full object-cover object-top"
              />
              <span
                style={{
                  left: `${pin.clickXPct}%`,
                  top: `${pin.clickYPct}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FF4D00] font-mono text-[11px] font-semibold text-[#FAFAFA] ring-2 ring-[#0A0A0B]"
              >
                {pin.pinNumber}
              </span>
              <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 border border-[#232329] bg-[#0A0A0B]/90 px-2 py-0.5 font-mono text-[10px] text-[#FAFAFA] opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="h-3 w-3" />
                Inspect
              </span>
            </button>
          ) : (
            <div className="w-full aspect-video border border-[#232329] bg-[#0A0A0B] flex flex-col items-center justify-center gap-1.5 px-3 text-center">
              <ImageOff className="h-4 w-4 text-[#71717A]" />
              <span className="font-mono text-[11px] text-[#71717A]">
                Metadata-only capture
              </span>
              <span className="font-mono text-[10px] text-[#52525B]">
                Pin at {pin.clickXPct.toFixed(0)}%, {pin.clickYPct.toFixed(0)}%
              </span>
            </div>
          )}
        </div>

        {/* Pin details */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF4D00] font-mono text-xs font-semibold text-[#FAFAFA]">
                  {pin.pinNumber}
                </span>
                <span className="text-sm font-medium text-[#FAFAFA] truncate">
                  {pin.authorName || "Client reviewer"}
                </span>
                <span className="font-mono text-[11px] text-[#71717A]">
                  {formatTime(pin.createdAt)}
                </span>
              </div>
              <span
                className={`font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 border ${
                  pin.status === "open"
                    ? "border-[#FF4D00]/40 text-[#FF4D00]"
                    : "border-[#22C55E]/40 text-[#22C55E]"
                }`}
              >
                {pin.status}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#FAFAFA] whitespace-pre-wrap break-words">
              {pin.comment}
            </p>

            {/* Monospace metadata strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border border-[#232329] bg-[#0A0A0B] p-3 font-mono text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#71717A] shrink-0">URL</span>
                <a
                  href={pin.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#FAFAFA] hover:text-[#FF4D00] underline underline-offset-2 truncate"
                >
                  <span className="truncate">Open page</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#71717A] shrink-0">VIEWPORT</span>
                <span className="text-[#FAFAFA] tabular-nums">
                  {pin.viewportW}x{pin.viewportH}
                </span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#71717A] shrink-0">ENV</span>
                <span className="text-[#A1A1AA] truncate">
                  {pin.browser} · {pin.os}
                </span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#71717A] shrink-0">SELECTOR</span>
                <code className="text-[#FF4D00] truncate">{pin.cssSelector}</code>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#232329]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportClick}
                className="inline-flex items-center gap-1.5 border border-[#32323B] bg-[#0A0A0B] px-3 py-1.5 font-mono text-xs text-[#FAFAFA] hover:border-[#FF4D00] transition-colors cursor-pointer disabled:opacity-60"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                    <span>Copied Markdown</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" />
                    <span>Copy for Cursor / Linear</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleStatusClick}
                className="inline-flex items-center gap-1.5 border border-[#232329] bg-[#0A0A0B] px-3 py-1.5 font-mono text-xs text-[#A1A1AA] hover:border-[#FAFAFA] hover:text-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-60"
              >
                {pin.status === "open" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Resolve</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reopen</span>
                  </>
                )}
              </button>
            </div>

            {confirmDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-[#A1A1AA]">
                  Delete pin?
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteConfirm}
                  className="bg-[#FF4D00] px-2.5 py-1 font-mono text-[11px] text-[#FAFAFA] hover:bg-[#E04300] cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="border border-[#232329] px-2.5 py-1 font-mono text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
                aria-label={`Delete pin #${pin.pinNumber}`}
                className="inline-flex items-center gap-1 border border-[#232329] px-2.5 py-1.5 font-mono text-xs text-[#71717A] hover:border-[#FF4D00] hover:text-[#FF4D00] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
