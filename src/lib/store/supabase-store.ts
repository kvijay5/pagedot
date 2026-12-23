import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { FREE_LIMITS, type PlanTier } from "../brand";
import {
  isPaidPlan,
  serializePinForPlan,
  StoreError,
  type CreatePinInput,
  type PinRecord,
  type PinStatus,
  type ProjectRecord,
  type ProjectWithCounts,
  type SerializedPin,
  type UserRecord,
} from "../types";
import type { PaidPlanTier } from "../billing";

let cachedAdmin: SupabaseClient | null = null;

function getAdminClient(): SupabaseClient {
  if (cachedAdmin) return cachedAdmin;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new StoreError("CONFIG_ERROR", "Supabase is not configured.", 500);
  }
  cachedAdmin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedAdmin;
}

function mapUser(row: Record<string, unknown>): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    plan: (row.plan as PlanTier) || "free",
    billingCustomerId: row.billing_customer_id ? String(row.billing_customer_id) : null,
    freeExportsUsed: Number(row.free_exports_used ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapProject(row: Record<string, unknown>): ProjectRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    domain: String(row.domain),
    publicKey: String(row.public_key),
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    slackWebhookUrl: row.slack_webhook_url ? String(row.slack_webhook_url) : null,
    notifyEmail: row.notify_email ? String(row.notify_email) : null,
    createdAt: String(row.created_at),
  };
}

function mapPin(row: Record<string, unknown>): PinRecord {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    pinNumber: Number(row.pin_number),
    comment: String(row.comment),
    authorName: row.author_name ? String(row.author_name) : null,
    pageUrl: String(row.page_url),
    viewportW: Number(row.viewport_w),
    viewportH: Number(row.viewport_h),
    browser: String(row.browser),
    os: String(row.os),
    cssSelector: String(row.css_selector),
    clickXPct: Number(row.click_x_pct),
    clickYPct: Number(row.click_y_pct),
    screenshotUrl: row.screenshot_url ? String(row.screenshot_url) : null,
    status: (row.status as PinStatus) || "open",
    createdAt: String(row.created_at),
  };
}

function generatePublicKey(): string {
  return "pd_" + crypto.randomBytes(8).toString("hex");
}

async function uploadScreenshot(
  supabase: SupabaseClient,
  projectId: string,
  dataUrl: string | null | undefined
): Promise<string | null> {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const mime = `image/${match[1]}`;
  const ext = match[1] === "jpeg" ? "jpg" : match[1];
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength === 0 || bytes.byteLength > 200 * 1024) return null;

  const objectPath = `${projectId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("pin-screenshots")
    .upload(objectPath, bytes, { contentType: mime, upsert: false });

  if (error) return null;
  const { data } = supabase.storage.from("pin-screenshots").getPublicUrl(objectPath);
  return data.publicUrl || null;
}

/**
 * Auto-provisions 1 starter project when a user has no project rows at all
 * (there is no Postgres auth trigger). Archived projects count as existing,
 * so a user who archived everything is not re-provisioned.
 */
async function ensureStarterProject(
  supabase: SupabaseClient,
  userId: string,
  email: string
): Promise<void> {
  const { count, error } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error || (count ?? 0) > 0) return;

  await supabase.from("projects").insert({
    user_id: userId,
    name: "Staging Site",
    domain: "https://staging.example.com",
    public_key: generatePublicKey(),
    notify_email: email,
  });
}

export const supabaseStore = {
  async getOrCreateUser(id: string | null, email: string): Promise<UserRecord> {
    const supabase = getAdminClient();
    const normalizedEmail = email.trim().toLowerCase();

    if (id) {
      const { data: existing } = await supabase
        .from("users")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (existing) {
        const user = mapUser(existing);
        await ensureStarterProject(supabase, user.id, user.email);
        return user;
      }
    }

    const { data: byEmail } = await supabase
      .from("users")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle();
    if (byEmail) {
      const user = mapUser(byEmail);
      await ensureStarterProject(supabase, user.id, user.email);
      return user;
    }

    if (!id) {
      throw new StoreError("UNAUTHORIZED", "Authenticated user ID required", 401);
    }

    const { data: inserted, error } = await supabase
      .from("users")
      .insert({ id, email: normalizedEmail, plan: "free", free_exports_used: 0 })
      .select("*")
      .single();

    if (error || !inserted) {
      // Concurrent first requests (e.g. /auth/callback + /app render) can race on the insert.
      const { data: raced } = await supabase.from("users").select("*").eq("id", id).maybeSingle();
      if (!raced) {
        throw new StoreError("DB_ERROR", error?.message || "Failed to create user", 500);
      }
      const user = mapUser(raced);
      await ensureStarterProject(supabase, user.id, user.email);
      return user;
    }

    await ensureStarterProject(supabase, id, normalizedEmail);

    return mapUser(inserted);
  },

  async getUserById(userId: string): Promise<UserRecord | null> {
    const supabase = getAdminClient();
    const { data } = await supabase.from("users").select("*").eq("id", userId).maybeSingle();
    return data ? mapUser(data) : null;
  },

  async getUserByEmail(email: string): Promise<UserRecord | null> {
    const supabase = getAdminClient();
    const { data } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();
    return data ? mapUser(data) : null;
  },

  async updateUserPlan(
    lookup: { userId?: string | null; email?: string | null },
    plan: PaidPlanTier,
    billingCustomerId?: string | null
  ): Promise<UserRecord | null> {
    const supabase = getAdminClient();
    let targetId = lookup.userId || null;

    if (!targetId && lookup.email) {
      const user = await this.getUserByEmail(lookup.email);
      targetId = user?.id ?? null;
    }
    if (!targetId) return null;

    const updatePayload: Record<string, unknown> = { plan };
    if (billingCustomerId) updatePayload.billing_customer_id = billingCustomerId;

    const { data } = await supabase
      .from("users")
      .update(updatePayload)
      .eq("id", targetId)
      .select("*")
      .maybeSingle();

    return data ? mapUser(data) : null;
  },

  async consumeExportCredit(userId: string): Promise<UserRecord> {
    const supabase = getAdminClient();
    const user = await this.getUserById(userId);
    if (!user) throw new StoreError("NOT_FOUND", "User not found", 404);

    if (!isPaidPlan(user.plan) && user.freeExportsUsed >= FREE_LIMITS.maxFreeExports) {
      throw new StoreError(
        "PAYWALL_EXPORT_LIMIT",
        "Free accounts include 1 Markdown export. Upgrade to unlock unlimited exports.",
        402
      );
    }

    if (!isPaidPlan(user.plan)) {
      const { data } = await supabase
        .from("users")
        .update({ free_exports_used: user.freeExportsUsed + 1 })
        .eq("id", userId)
        .select("*")
        .single();
      if (data) return mapUser(data);
    }
    return user;
  },

  async listProjects(userId: string): Promise<ProjectWithCounts[]> {
    const supabase = getAdminClient();
    const user = await this.getUserById(userId);
    const plan = user?.plan ?? "free";

    const { data: projects } = await supabase
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("created_at", { ascending: true });

    const rows = (projects ?? []).map(mapProject);
    if (rows.length === 0) return [];

    const projectIds = rows.map((p) => p.id);
    const { data: pins } = await supabase
      .from("pins")
      .select("project_id, status, pin_number")
      .in("project_id", projectIds);

    return rows.map((project) => {
      const pPins = (pins ?? []).filter((pin) => pin.project_id === project.id);
      const openCount = pPins.filter((pin) => pin.status === "open").length;
      const resolvedCount = pPins.filter((pin) => pin.status === "resolved").length;
      const lockedCount = isPaidPlan(plan)
        ? 0
        : pPins.filter((pin) => Number(pin.pin_number) > FREE_LIMITS.maxVisiblePins).length;
      return {
        ...project,
        openCount,
        resolvedCount,
        totalCount: pPins.length,
        lockedCount,
      };
    });
  },

  async getProjectById(projectId: string): Promise<ProjectRecord | null> {
    const supabase = getAdminClient();
    const { data } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .maybeSingle();
    return data ? mapProject(data) : null;
  },

  async getActiveProjectByPublicKey(publicKey: string): Promise<{
    project: ProjectRecord;
    owner: UserRecord;
  } | null> {
    const supabase = getAdminClient();
    const { data: projectRow } = await supabase
      .from("projects")
      .select("*")
      .eq("public_key", publicKey)
      .is("archived_at", null)
      .maybeSingle();
    if (!projectRow) return null;

    const project = mapProject(projectRow);
    const owner = await this.getUserById(project.userId);
    if (!owner) return null;
    return { project, owner };
  },

  async createProject(
    userId: string,
    input: { name: string; domain: string }
  ): Promise<ProjectRecord> {
    const supabase = getAdminClient();
    const user = await this.getUserById(userId);
    if (!user) throw new StoreError("UNAUTHORIZED", "User not found", 401);

    const { count } = await supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("archived_at", null);

    if (!isPaidPlan(user.plan) && (count ?? 0) >= FREE_LIMITS.maxActiveProjects) {
      throw new StoreError(
        "PAYWALL_PROJECT_LIMIT",
        "Free preview is limited to 1 active project. Upgrade for unlimited staging sites.",
        402
      );
    }

    const name = input.name.trim();
    const domain = input.domain.trim();
    if (!name || name.length > 100) {
      throw new StoreError("VALIDATION_ERROR", "Project name is required (max 100 chars).", 400);
    }
    if (!domain || domain.length > 255) {
      throw new StoreError("VALIDATION_ERROR", "Staging domain is required.", 400);
    }

    const { data, error } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        name,
        domain,
        public_key: generatePublicKey(),
        notify_email: user.email,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new StoreError("DB_ERROR", error?.message || "Failed to create project", 500);
    }
    return mapProject(data);
  },

  async updateProject(
    userId: string,
    projectId: string,
    patch: {
      name?: string;
      domain?: string;
      notifyEmail?: string | null;
      slackWebhookUrl?: string | null;
      archive?: boolean;
    }
  ): Promise<ProjectRecord> {
    const supabase = getAdminClient();
    const user = await this.getUserById(userId);
    const existing = await this.getProjectById(projectId);
    if (!user || !existing || existing.userId !== userId) {
      throw new StoreError("NOT_FOUND", "Project not found", 404);
    }

    const updates: Record<string, unknown> = {};
    if (patch.slackWebhookUrl !== undefined) {
      const cleaned = patch.slackWebhookUrl?.trim() || null;
      if (cleaned && !isPaidPlan(user.plan)) {
        throw new StoreError(
          "PAYWALL_SLACK_REQUIRED",
          "Slack webhook alerts require a Solo or Agency Flat plan.",
          402
        );
      }
      if (cleaned && !cleaned.startsWith("https://")) {
        throw new StoreError(
          "VALIDATION_ERROR",
          "Slack webhook URL must start with https://",
          400
        );
      }
      updates.slack_webhook_url = cleaned;
    }
    if (patch.notifyEmail !== undefined) {
      const cleaned = patch.notifyEmail?.trim() || null;
      if (cleaned && !cleaned.includes("@")) {
        throw new StoreError("VALIDATION_ERROR", "Enter a valid notification email.", 400);
      }
      updates.notify_email = cleaned;
    }
    if (patch.name !== undefined) updates.name = patch.name.trim();
    if (patch.domain !== undefined) updates.domain = patch.domain.trim();
    if (patch.archive === true) updates.archived_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", projectId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new StoreError("DB_ERROR", error?.message || "Failed to update project", 500);
    }
    return mapProject(data);
  },

  async deleteProject(userId: string, projectId: string): Promise<void> {
    const supabase = getAdminClient();
    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", projectId)
      .eq("user_id", userId);
    if (error) {
      throw new StoreError("DB_ERROR", error.message, 500);
    }
  },

  async listPins(
    userId: string,
    projectId: string,
    statusFilter?: PinStatus
  ): Promise<{
    pins: SerializedPin[];
    counts: { open: number; resolved: number; total: number; locked: number };
  }> {
    const supabase = getAdminClient();
    const user = await this.getUserById(userId);
    const project = await this.getProjectById(projectId);
    if (!user || !project || project.userId !== userId) {
      throw new StoreError("NOT_FOUND", "Project not found", 404);
    }

    const { data } = await supabase
      .from("pins")
      .select("*")
      .eq("project_id", projectId)
      .order("pin_number", { ascending: false });

    const allPins = (data ?? []).map(mapPin);
    const open = allPins.filter((p) => p.status === "open").length;
    const resolved = allPins.filter((p) => p.status === "resolved").length;
    const locked = isPaidPlan(user.plan)
      ? 0
      : allPins.filter((p) => p.pinNumber > FREE_LIMITS.maxVisiblePins).length;

    const filtered = statusFilter ? allPins.filter((p) => p.status === statusFilter) : allPins;
    return {
      pins: filtered.map((pin) => serializePinForPlan(pin, user.plan)),
      counts: { open, resolved, total: allPins.length, locked },
    };
  },

  async getPinById(userId: string, pinId: string): Promise<PinRecord | null> {
    const supabase = getAdminClient();
    const { data } = await supabase.from("pins").select("*").eq("id", pinId).maybeSingle();
    if (!data) return null;
    const pin = mapPin(data);
    const project = await this.getProjectById(pin.projectId);
    if (!project || project.userId !== userId) return null;
    return pin;
  },

  async createPin(
    publicKey: string,
    input: CreatePinInput
  ): Promise<{ pin: PinRecord; project: ProjectRecord; owner: UserRecord }> {
    const supabase = getAdminClient();
    const found = await this.getActiveProjectByPublicKey(publicKey);
    if (!found) {
      throw new StoreError("PROJECT_NOT_FOUND", "Invalid project key.", 404);
    }
    const { project, owner } = found;

    const comment = input.comment.trim();
    if (!comment || comment.length > 2000) {
      throw new StoreError("VALIDATION_ERROR", "Comment is required (max 2000 chars).", 400);
    }

    const { data: latest } = await supabase
      .from("pins")
      .select("pin_number")
      .eq("project_id", project.id)
      .order("pin_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextPinNumber = latest ? Number(latest.pin_number) + 1 : 1;
    const screenshotUrl = await uploadScreenshot(
      supabase,
      project.id,
      input.screenshotDataUrl
    );

    const { data, error } = await supabase
      .from("pins")
      .insert({
        project_id: project.id,
        pin_number: nextPinNumber,
        comment,
        author_name: input.authorName?.trim() || null,
        page_url: input.pageUrl.trim() || project.domain,
        viewport_w: Math.max(1, Math.round(input.viewportW || 1440)),
        viewport_h: Math.max(1, Math.round(input.viewportH || 900)),
        browser: input.browser?.trim() || "Unknown Browser",
        os: input.os?.trim() || "Unknown OS",
        css_selector: input.cssSelector?.trim() || "body",
        click_x_pct: Math.min(100, Math.max(0, Number(input.clickXPct) || 50)),
        click_y_pct: Math.min(100, Math.max(0, Number(input.clickYPct) || 50)),
        screenshot_url: screenshotUrl,
        status: "open",
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new StoreError("DB_ERROR", error?.message || "Failed to save pin", 500);
    }
    return { pin: mapPin(data), project, owner };
  },

  async updatePinStatus(
    userId: string,
    pinId: string,
    status: PinStatus
  ): Promise<PinRecord> {
    const supabase = getAdminClient();
    const existing = await this.getPinById(userId, pinId);
    if (!existing) throw new StoreError("NOT_FOUND", "Pin not found", 404);

    const { data, error } = await supabase
      .from("pins")
      .update({ status })
      .eq("id", pinId)
      .select("*")
      .single();

    if (error || !data) {
      throw new StoreError("DB_ERROR", error?.message || "Failed to update pin", 500);
    }
    return mapPin(data);
  },

  async deletePin(userId: string, pinId: string): Promise<void> {
    const supabase = getAdminClient();
    const existing = await this.getPinById(userId, pinId);
    if (!existing) throw new StoreError("NOT_FOUND", "Pin not found", 404);

    const { error } = await supabase.from("pins").delete().eq("id", pinId);
    if (error) {
      throw new StoreError("DB_ERROR", error.message, 500);
    }
  },
};
