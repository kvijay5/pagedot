"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Check,
  Copy,
  ExternalLink,
  Lock,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { BRAND_NAME, FREE_LIMITS } from "@/lib/brand";
import {
  isPaidPlan,
  type PinStatus,
  type ProjectWithCounts,
  type SerializedPin,
  type UserRecord,
} from "@/lib/types";
import { AuthGate } from "./AuthGate";
import { PinCard } from "./PinCard";
import { UpgradeModal } from "./UpgradeModal";

interface WorkspaceClientProps {
  initialUser: UserRecord | null;
  authMode: "supabase" | "local";
}

interface LightboxState {
  src: string;
  pinNumber: number;
  xPct: number;
  yPct: number;
}

export function WorkspaceClient({
  initialUser,
  authMode,
}: WorkspaceClientProps) {
  const [user, setUser] = useState<UserRecord | null>(initialUser);
  const [projects, setProjects] = useState<ProjectWithCounts[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [pins, setPins] = useState<SerializedPin[]>([]);
  const [pinCounts, setPinCounts] = useState({
    open: 0,
    resolved: 0,
    total: 0,
    locked: 0,
  });
  const [statusTab, setStatusTab] = useState<PinStatus>("open");
  const [loadingProjects, setLoadingProjects] = useState(Boolean(initialUser));
  const [loadingPins, setLoadingPins] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  // Embed & settings states
  const [appOrigin] = useState(() =>
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
  );
  const [copiedScript, setCopiedScript] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [slackWebhookUrl, setSlackWebhookUrl] = useState("");
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // New project modal
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDomain, setNewProjectDomain] = useState("");
  const [newProjectError, setNewProjectError] = useState<string | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);

  // Project delete/archive confirm
  const [confirmProjectAction, setConfirmProjectAction] = useState<{
    id: string;
    mode: "archive" | "delete";
  } | null>(null);

  // Upgrade modal & lightbox
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    reason?: string;
  }>({ open: false });
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [toast, setToast] = useState<string | null>(null);



  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }

  const fetchProjects = useCallback(async (preferredProjectId?: string | null) => {
    setLoadingProjects(true);
    try {
      const res = await fetch("/api/projects", { cache: "no-store" });
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        projects: ProjectWithCounts[];
        user: UserRecord;
      };
      setUser(data.user);
      setProjects(data.projects);
      setSelectedProjectId((current) => {
        const target = preferredProjectId ?? current;
        if (target && data.projects.some((p) => p.id === target)) {
          return target;
        }
        return data.projects[0]?.id ?? null;
      });
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  const fetchPins = useCallback(async (projectId: string, status: PinStatus) => {
    setLoadingPins(true);
    try {
      const res = await fetch(
        `/api/pins?projectId=${encodeURIComponent(projectId)}&status=${status}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        pins: SerializedPin[];
        counts: { open: number; resolved: number; total: number; locked: number };
      };
      setPins(data.pins);
      setPinCounts(data.counts);
    } finally {
      setLoadingPins(false);
    }
  }, []);

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? null;

  const userId = user?.id ?? null;
  const userEmail = user?.email ?? "";
  const activeProjectId = activeProject?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/projects", { cache: "no-store" });
      if (cancelled) return;
      if (res.status === 401) {
        setUser(null);
        setLoadingProjects(false);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          projects: ProjectWithCounts[];
          user: UserRecord;
        };
        if (cancelled) return;
        setUser(data.user);
        setProjects(data.projects);
        const first = data.projects[0] ?? null;
        setSelectedProjectId((current) => {
          if (current && data.projects.some((p) => p.id === current)) {
            return current;
          }
          return first?.id ?? null;
        });
        if (first) {
          setNotifyEmail(first.notifyEmail || data.user.email || "");
          setSlackWebhookUrl(first.slackWebhookUrl || "");
        }
      }
      setLoadingProjects(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!activeProjectId) return;
    let cancelled = false;
    (async () => {
      const res = await fetch(
        `/api/pins?projectId=${encodeURIComponent(activeProjectId)}&status=${statusTab}`,
        { cache: "no-store" }
      );
      if (cancelled) return;
      if (res.ok) {
        const data = (await res.json()) as {
          pins: SerializedPin[];
          counts: { open: number; resolved: number; total: number; locked: number };
        };
        if (cancelled) return;
        setPins(data.pins);
        setPinCounts(data.counts);
      }
      setLoadingPins(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [activeProjectId, statusTab]);

  if (!user) {
    return (
      <AuthGate
        authMode={authMode}
        onSignedIn={(signedInUser) => {
          setUser(signedInUser);
          void fetchProjects();
        }}
      />
    );
  }

  const paid = isPaidPlan(user.plan);
  const scriptSnippet = activeProject
    ? `<script src="${appOrigin}/widget.js" data-project="${activeProject.publicKey}"></script>`
    : "";

  async function handleSignOut() {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
    setProjects([]);
    setSelectedProjectId(null);
    setPins([]);
  }

  async function handleCopyScript() {
    if (!scriptSnippet) return;
    try {
      await navigator.clipboard.writeText(scriptSnippet);
    } catch {
      // clipboard fallback ignored
    }
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 1800);
  }

  function handleOpenNewProject() {
    if (!paid && projects.length >= FREE_LIMITS.maxActiveProjects) {
      setUpgradeModal({
        open: true,
        reason: "Free preview is limited to 1 active project. Upgrade for unlimited staging sites.",
      });
      return;
    }
    setNewProjectName("");
    setNewProjectDomain("");
    setNewProjectError(null);
    setNewProjectOpen(true);
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const name = newProjectName.trim();
    const domain = newProjectDomain.trim();
    if (!name) {
      setNewProjectError("Project name is required.");
      return;
    }
    if (!domain) {
      setNewProjectError("Staging domain is required.");
      return;
    }

    setCreatingProject(true);
    setNewProjectError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain }),
      });
      const data = (await res.json()) as {
        project?: ProjectWithCounts;
        code?: string;
        error?: string;
      };

      if (res.status === 402 || data.code === "PAYWALL_PROJECT_LIMIT") {
        setNewProjectOpen(false);
        setUpgradeModal({
          open: true,
          reason: data.error || "Upgrade for unlimited staging projects.",
        });
        return;
      }

      if (!res.ok || !data.project) {
        setNewProjectError(data.error || "Could not create project.");
        return;
      }

      setNewProjectOpen(false);
      await fetchProjects(data.project.id);
      showToast(`Created project "${data.project.name}"`);
    } finally {
      setCreatingProject(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProject) return;

    setSettingsSaving(true);
    setSettingsNotice(null);
    setSettingsError(null);
    try {
      const payload: Record<string, string | null> = {
        notifyEmail: notifyEmail.trim() || null,
      };
      if (paid) {
        payload.slackWebhookUrl = slackWebhookUrl.trim() || null;
      }

      const res = await fetch(`/api/projects/${activeProject.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; code?: string };

      if (res.status === 402 || data.code === "PAYWALL_SLACK_REQUIRED") {
        setUpgradeModal({
          open: true,
          reason: "Slack webhook alerts require a Solo or Agency Flat plan.",
        });
        return;
      }

      if (!res.ok) {
        setSettingsError(data.error || "Could not save settings.");
        return;
      }

      setSettingsNotice("Alert settings saved.");
      await fetchProjects(activeProject.id);
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handleConfirmProjectAction() {
    if (!confirmProjectAction) return;
    const { id, mode } = confirmProjectAction;
    setConfirmProjectAction(null);

    if (mode === "archive") {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archive: true }),
      });
      if (res.ok) {
        showToast("Project archived.");
        await fetchProjects();
      }
    } else {
      const res = await fetch(`/api/projects/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("Project deleted.");
        await fetchProjects();
      }
    }
  }

  async function handleTogglePinStatus(
    pinId: string,
    nextStatus: "open" | "resolved"
  ) {
    const res = await fetch(`/api/pins/${pinId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok && activeProject) {
      await Promise.all([
        fetchPins(activeProject.id, statusTab),
        fetchProjects(activeProject.id),
      ]);
      showToast(nextStatus === "resolved" ? "Pin marked resolved." : "Pin reopened.");
    }
  }

  async function handleDeletePin(pinId: string) {
    const res = await fetch(`/api/pins/${pinId}`, { method: "DELETE" });
    if (res.ok && activeProject) {
      await Promise.all([
        fetchPins(activeProject.id, statusTab),
        fetchProjects(activeProject.id),
      ]);
      showToast("Pin deleted.");
    }
  }

  async function handleExportPin(pinId: string): Promise<boolean> {
    if (!paid && user && user.freeExportsUsed >= FREE_LIMITS.maxFreeExports) {
      setUpgradeModal({
        open: true,
        reason:
          "Free accounts include 1 Markdown export. Upgrade to unlock unlimited exports.",
      });
      return false;
    }

    const res = await fetch(`/api/pins/${pinId}/export`, { method: "POST" });
    const data = (await res.json()) as {
      markdown?: string;
      freeExportsUsed?: number;
      code?: string;
      error?: string;
    };

    if (res.status === 402 || data.code === "PAYWALL_EXPORT_LIMIT") {
      setUpgradeModal({
        open: true,
        reason:
          data.error ||
          "Free accounts include 1 Markdown export. Upgrade for unlimited exports.",
      });
      return false;
    }

    if (!res.ok || !data.markdown) {
      showToast(data.error || "Could not export pin.");
      return false;
    }

    try {
      await navigator.clipboard.writeText(data.markdown);
    } catch {
      // clipboard fallback ignored in headless contexts
    }
    if (typeof data.freeExportsUsed === "number") {
      setUser((prev) =>
        prev ? { ...prev, freeExportsUsed: data.freeExportsUsed! } : prev
      );
    }
    showToast("Copied Markdown for Cursor / Linear.");
    return true;
  }

  const planLabel =
    user.plan === "solo_lifetime"
      ? "Solo License"
      : user.plan === "pro_monthly"
        ? "Agency Flat"
        : "Free Preview";

  const railContent = (
    <div className="flex flex-col h-full justify-between gap-6">
      <div className="space-y-6">
        {/* Projects Header + List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              Staging Projects
            </h2>
            <button
              type="button"
              onClick={handleOpenNewProject}
              data-testid="new-project-btn"
              className="inline-flex items-center gap-1 border border-[#32323B] bg-[#0A0A0B] px-2.5 py-1 font-mono text-[11px] text-[#FAFAFA] hover:border-[#FF4D00] transition-colors cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>New Project</span>
            </button>
          </div>

          {loadingProjects ? (
            <div className="space-y-2">
              <div className="h-12 bg-[#18181C] animate-pulse border border-[#232329]" />
            </div>
          ) : projects.length === 0 ? (
            <div className="border border-[#232329] bg-[#0A0A0B] p-4 space-y-2">
              <p className="text-xs text-[#A1A1AA]">No active staging projects.</p>
              <button
                type="button"
                onClick={handleOpenNewProject}
                className="bg-[#FF4D00] px-3 py-1.5 font-mono text-xs text-[#FAFAFA] hover:bg-[#E04300] cursor-pointer"
              >
                Create your first project
              </button>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {projects.map((project) => {
                const isSelected = project.id === activeProject?.id;
                return (
                  <li
                    key={project.id}
                    className={`border transition-colors ${
                      isSelected
                        ? "border-[#FF4D00] bg-[#18181C]"
                        : "border-[#232329] bg-[#0A0A0B] hover:border-[#32323B]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 p-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProjectId(project.id);
                          setNotifyEmail(project.notifyEmail || userEmail);
                          setSlackWebhookUrl(project.slackWebhookUrl || "");
                          setSettingsNotice(null);
                          setSettingsError(null);
                          setLoadingPins(true);
                          setMobileRailOpen(false);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="text-sm font-medium text-[#FAFAFA] truncate">
                          {project.name}
                        </div>
                        <div className="font-mono text-[11px] text-[#71717A] truncate">
                          {project.domain}
                        </div>
                      </button>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums border border-[#232329] bg-[#121215] px-1.5 py-0.5 text-[#A1A1AA]">
                        {project.openCount}
                      </span>
                    </div>

                    {isSelected && (
                      <div className="flex items-center justify-end gap-2 border-t border-[#232329] px-3 py-1.5 bg-[#121215]">
                        {confirmProjectAction?.id === project.id ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-[#A1A1AA]">
                              {confirmProjectAction.mode === "archive"
                                ? "Archive?"
                                : "Delete forever?"}
                            </span>
                            <button
                              type="button"
                              onClick={handleConfirmProjectAction}
                              className="bg-[#FF4D00] px-2 py-0.5 font-mono text-[10px] text-[#FAFAFA] cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmProjectAction(null)}
                              className="border border-[#232329] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmProjectAction({
                                  id: project.id,
                                  mode: "archive",
                                })
                              }
                              className="inline-flex items-center gap-1 font-mono text-[10px] text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
                            >
                              <Archive className="h-3 w-3" />
                              <span>Archive</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmProjectAction({
                                  id: project.id,
                                  mode: "delete",
                                })
                              }
                              className="inline-flex items-center gap-1 font-mono text-[10px] text-[#71717A] hover:text-[#FF4D00] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 1-Line Embed Script */}
        {activeProject && (
          <div className="space-y-2.5 border-t border-[#232329] pt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                1-Line Embed Script
              </h3>
              <a
                href={`/test-embed.html?project=${encodeURIComponent(
                  activeProject.publicKey
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF4D00] hover:underline"
              >
                <span>Test page</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="border border-[#232329] bg-[#0A0A0B] p-2.5 font-mono text-[11px] text-[#FAFAFA] break-all leading-relaxed">
              {scriptSnippet}
            </div>
            <button
              type="button"
              onClick={handleCopyScript}
              data-testid="copy-script-btn"
              className="w-full inline-flex items-center justify-center gap-1.5 border border-[#32323B] bg-[#0A0A0B] px-3 py-2 font-mono text-xs text-[#FAFAFA] hover:border-[#FF4D00] transition-colors cursor-pointer"
            >
              {copiedScript ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                  <span>Copied &lt;script&gt; tag</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" />
                  <span>Copy &lt;script&gt; tag</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Notifications (Owner Email on Free + Paid, Slack on Paid) */}
        {activeProject && (
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 border-t border-[#232329] pt-5"
          >
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
              Notifications
            </h3>

            <div className="space-y-1.5">
              <label
                htmlFor="notify-email"
                className="block font-mono text-[11px] text-[#A1A1AA]"
              >
                Owner email alert (Free + Paid)
              </label>
              <input
                id="notify-email"
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="you@studio.com"
                className="w-full border border-[#232329] bg-[#0A0A0B] px-2.5 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="slack-webhook"
                  className="block font-mono text-[11px] text-[#A1A1AA]"
                >
                  Slack webhook URL
                </label>
                {!paid && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#FF4D00]">
                    <Lock className="h-2.5 w-2.5" />
                    Paid
                  </span>
                )}
              </div>

              {paid ? (
                <input
                  id="slack-webhook"
                  type="url"
                  value={slackWebhookUrl}
                  onChange={(e) => setSlackWebhookUrl(e.target.value)}
                  placeholder="https://hooks.slack.com/services/..."
                  className="w-full border border-[#232329] bg-[#0A0A0B] px-2.5 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
                />
              ) : (
                <button
                  type="button"
                  data-testid="slack-locked-btn"
                  onClick={() =>
                    setUpgradeModal({
                      open: true,
                      reason:
                        "Enable Slack webhook notifications with Solo ($39 once) or Agency Flat ($19/mo).",
                    })
                  }
                  className="w-full flex items-center justify-between border border-[#232329] bg-[#0A0A0B] px-2.5 py-2 text-xs text-[#71717A] hover:border-[#FF4D00] hover:text-[#FAFAFA] transition-colors cursor-pointer"
                >
                  <span>Unlock Slack alerts</span>
                  <Lock className="h-3.5 w-3.5 text-[#FF4D00]" />
                </button>
              )}
            </div>

            {settingsError && (
              <p role="alert" className="text-xs text-[#FF4D00]">
                {settingsError}
              </p>
            )}
            {settingsNotice && (
              <p className="text-xs text-[#22C55E]">{settingsNotice}</p>
            )}

            <button
              type="submit"
              disabled={settingsSaving}
              className="w-full border border-[#32323B] bg-[#0A0A0B] px-3 py-2 font-mono text-xs text-[#FAFAFA] hover:border-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-60"
            >
              {settingsSaving ? "Saving..." : "Save alert settings"}
            </button>
          </form>
        )}
      </div>

      {/* Plan Status Footer */}
      <div className="border-t border-[#232329] pt-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div
              data-testid="plan-badge"
              className="font-mono text-xs font-medium text-[#FAFAFA]"
            >
              {planLabel}
            </div>
            <div className="font-mono text-[11px] text-[#71717A] truncate">
              {user.email}
            </div>
          </div>
          {!paid && (
            <button
              type="button"
              onClick={() => setUpgradeModal({ open: true })}
              className="shrink-0 bg-[#FF4D00] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#FAFAFA] hover:bg-[#E04300] cursor-pointer"
            >
              Upgrade
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#FAFAFA] flex flex-col overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#232329] bg-[#0A0A0B]/95 backdrop-blur-sm">
        <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileRailOpen((prev) => !prev)}
              aria-label="Toggle projects and embed panel"
              className="lg:hidden inline-flex items-center gap-1.5 border border-[#232329] bg-[#121215] px-2.5 py-1.5 font-mono text-xs text-[#FAFAFA] cursor-pointer"
            >
              {mobileRailOpen ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Menu className="h-3.5 w-3.5" />
              )}
              <span>Projects</span>
            </button>

            <Link href="/" className="flex items-center gap-2 shrink-0">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF4D00]" />
              <span className="font-mono text-sm font-semibold tracking-tight">
                {BRAND_NAME}
              </span>
            </Link>

            {activeProject && (
              <span className="hidden sm:inline font-mono text-xs text-[#71717A] truncate">
                / {activeProject.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {!paid && (
              <button
                type="button"
                onClick={() => setUpgradeModal({ open: true })}
                className="bg-[#FF4D00] px-3 py-1.5 font-mono text-xs font-medium text-[#FAFAFA] hover:bg-[#E04300] transition-colors cursor-pointer"
              >
                $39 Once
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 border border-[#232329] bg-[#121215] px-2.5 py-1.5 font-mono text-xs text-[#A1A1AA] hover:border-[#FAFAFA] hover:text-[#FAFAFA] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile collapsible rail */}
      {mobileRailOpen && (
        <div className="lg:hidden border-b border-[#232329] bg-[#121215] p-4">
          {railContent}
        </div>
      )}

      {/* 2-Pane Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[320px_1fr] min-h-0">
        {/* Desktop Left Rail */}
        <aside className="hidden lg:block border-r border-[#232329] bg-[#121215] p-5">
          {railContent}
        </aside>

        {/* Main Pane: Pin Inbox */}
        <main className="min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          {activeProject ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#232329] pb-5">
                <div className="space-y-1 min-w-0">
                  <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#FAFAFA] truncate">
                    {activeProject.name}
                  </h1>
                  <p className="font-mono text-xs text-[#71717A] truncate">
                    {activeProject.domain}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <div
                    role="tablist"
                    aria-label="Pin status filter"
                    className="inline-flex border border-[#232329] bg-[#121215] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={statusTab === "open"}
                      onClick={() => setStatusTab("open")}
                      className={`px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                        statusTab === "open"
                          ? "bg-[#FF4D00] text-[#FAFAFA]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      Open ({pinCounts.open})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={statusTab === "resolved"}
                      onClick={() => setStatusTab("resolved")}
                      className={`px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                        statusTab === "resolved"
                          ? "bg-[#FF4D00] text-[#FAFAFA]"
                          : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                      }`}
                    >
                      Resolved ({pinCounts.resolved})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void fetchPins(activeProject.id, statusTab)}
                    aria-label="Refresh pins"
                    className="border border-[#232329] bg-[#121215] p-2 text-[#A1A1AA] hover:border-[#FAFAFA] hover:text-[#FAFAFA] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {loadingPins ? (
                <div className="space-y-4">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-44 border border-[#232329] bg-[#121215] animate-pulse"
                    />
                  ))}
                </div>
              ) : pins.length === 0 ? (
                <div className="border border-[#232329] bg-[#121215] p-8 sm:p-10 text-center space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-base font-medium text-[#FAFAFA]">
                      {statusTab === "open"
                        ? "No open pins yet"
                        : "No resolved pins yet"}
                    </h2>
                    <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                      {statusTab === "open"
                        ? "Paste the 1-line script tag into your staging site or open the test embed page to drop your first client pin."
                        : "Pins you mark as resolved will appear here for reference."}
                    </p>
                  </div>
                  {statusTab === "open" && (
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleCopyScript}
                        className="inline-flex items-center gap-1.5 border border-[#32323B] bg-[#0A0A0B] px-4 py-2 font-mono text-xs text-[#FAFAFA] hover:border-[#FF4D00] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy &lt;script&gt; tag</span>
                      </button>
                      <a
                        href={`/test-embed.html?project=${encodeURIComponent(
                          activeProject.publicKey
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-[#FF4D00] px-4 py-2 font-mono text-xs text-[#FAFAFA] hover:bg-[#E04300]"
                      >
                        <span>Open test staging page</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {pins.map((pin) => (
                    <PinCard
                      key={pin.id}
                      pin={pin}
                      lockedCount={pinCounts.locked}
                      onToggleStatus={handleTogglePinStatus}
                      onDelete={handleDeletePin}
                      onExport={handleExportPin}
                      onOpenLightbox={(src, pinNumber, xPct, yPct) =>
                        setLightbox({ src, pinNumber, xPct, yPct })
                      }
                      onOpenUpgrade={(reason) =>
                        setUpgradeModal({ open: true, reason })
                      }
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="border border-[#232329] bg-[#121215] p-10 text-center space-y-4">
              <h1 className="text-lg font-semibold text-[#FAFAFA]">
                Create a staging project
              </h1>
              <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                Add your client staging domain to generate a 1-line embed script
                and start receiving pins.
              </p>
              <button
                type="button"
                onClick={handleOpenNewProject}
                className="bg-[#FF4D00] px-4 py-2.5 font-mono text-xs font-medium text-[#FAFAFA] hover:bg-[#E04300] cursor-pointer"
              >
                + New Project
              </button>
            </div>
          )}
        </main>
      </div>

      {/* New Project Modal */}
      {newProjectOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-project-title"
        >
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md border border-[#32323B] bg-[#121215] p-6 space-y-5"
            noValidate
          >
            <div className="flex items-center justify-between border-b border-[#232329] pb-4">
              <h2
                id="new-project-title"
                className="text-base font-semibold text-[#FAFAFA]"
              >
                New staging project
              </h2>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                aria-label="Close modal"
                className="border border-[#232329] p-1 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="project-name"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]"
                >
                  Project name
                </label>
                <input
                  id="project-name"
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Acme Marketing Redesign"
                  className="w-full border border-[#232329] bg-[#0A0A0B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="project-domain"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[#A1A1AA]"
                >
                  Staging URL / Domain
                </label>
                <input
                  id="project-domain"
                  type="text"
                  value={newProjectDomain}
                  onChange={(e) => setNewProjectDomain(e.target.value)}
                  placeholder="https://staging.acme.com"
                  className="w-full border border-[#232329] bg-[#0A0A0B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#FF4D00] focus:outline-none"
                />
              </div>

              {newProjectError && (
                <p role="alert" className="text-xs text-[#FF4D00]">
                  {newProjectError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className="border border-[#232329] px-3 py-2 font-mono text-xs text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingProject}
                className="bg-[#FF4D00] px-4 py-2 font-mono text-xs font-medium text-[#FAFAFA] hover:bg-[#E04300] cursor-pointer disabled:opacity-60"
              >
                {creatingProject ? "Creating..." : "Create project"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Screenshot Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-5xl w-full border border-[#32323B] bg-[#121215] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#232329]">
              <span className="font-mono text-xs text-[#FAFAFA]">
                Pin #{lightbox.pinNumber} · {lightbox.xPct.toFixed(0)}%,{" "}
                {lightbox.yPct.toFixed(0)}%
              </span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="border border-[#232329] px-2 py-1 font-mono text-xs text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="relative overflow-hidden border border-[#232329] bg-[#0A0A0B]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.src}
                alt={`Full screenshot for pin #${lightbox.pinNumber}`}
                className="w-full h-auto max-h-[75vh] object-contain"
              />
              <span
                style={{
                  left: `${lightbox.xPct}%`,
                  top: `${lightbox.yPct}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FF4D00] font-mono text-xs font-semibold text-[#FAFAFA] ring-2 ring-[#0A0A0B]"
              >
                {lightbox.pinNumber}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade Modal */}
      <UpgradeModal
        open={upgradeModal.open}
        reason={upgradeModal.reason}
        user={user}
        onClose={() => setUpgradeModal({ open: false })}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-40 border border-[#32323B] bg-[#121215] px-4 py-2.5 font-mono text-xs text-[#FAFAFA]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
