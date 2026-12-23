import crypto from "crypto";
import fs from "fs";
import path from "path";
import { FREE_LIMITS } from "../brand";
import {
  isPaidPlan,
  serializePinForPlan,
  StoreError,
  type CreatePinInput,
  type NotificationLogEntry,
  type PinRecord,
  type PinStatus,
  type ProjectRecord,
  type ProjectWithCounts,
  type SerializedPin,
  type UserRecord,
} from "../types";
import type { PaidPlanTier } from "../billing";

interface LocalDatabase {
  users: UserRecord[];
  projects: ProjectRecord[];
  pins: PinRecord[];
  notifications: NotificationLogEntry[];
}

function getDbPath(): string {
  return (
    process.env.PAGEDOT_LOCAL_DB_PATH ||
    path.join(process.cwd(), ".pagedot-local-data.json")
  );
}

export function getLocalScreenshotsDir(): string {
  return (
    process.env.PAGEDOT_LOCAL_SCREENSHOTS_DIR ||
    path.join(process.cwd(), ".pagedot-local-screenshots")
  );
}

function readDb(): LocalDatabase {
  const dbPath = getDbPath();
  if (!fs.existsSync(/*turbopackIgnore: true*/ dbPath)) {
    return { users: [], projects: [], pins: [], notifications: [] };
  }
  try {
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ dbPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      pins: Array.isArray(parsed.pins) ? parsed.pins : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    };
  } catch {
    return { users: [], projects: [], pins: [], notifications: [] };
  }
}

function writeDb(db: LocalDatabase): void {
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(/*turbopackIgnore: true*/ dbPath, JSON.stringify(db, null, 2), "utf8");
}

function generatePublicKey(): string {
  return "pd_" + crypto.randomBytes(8).toString("hex");
}

function saveLocalScreenshot(dataUrl: string | null | undefined): string | null {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const ext = match[1] === "jpeg" ? "jpg" : match[1];
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength === 0 || bytes.byteLength > 200 * 1024) {
    return null;
  }

  const dir = getLocalScreenshotsDir();
  fs.mkdirSync(dir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(/*turbopackIgnore: true*/ dir, filename), bytes);
  return `/api/screenshots/${filename}`;
}

export function recordLocalNotification(
  entry: Omit<NotificationLogEntry, "id" | "createdAt">
): void {
  const db = readDb();
  db.notifications.push({
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 200) {
    db.notifications = db.notifications.slice(-200);
  }
  writeDb(db);
}

export function getLocalNotifications(): NotificationLogEntry[] {
  return readDb().notifications;
}

export const localStore = {
  async getOrCreateUser(id: string | null, email: string): Promise<UserRecord> {
    const normalizedEmail = email.trim().toLowerCase();
    const db = readDb();
    let user = db.users.find(
      (u) => (id && u.id === id) || u.email.toLowerCase() === normalizedEmail
    );

    if (!user) {
      user = {
        id: id || crypto.randomUUID(),
        email: normalizedEmail,
        plan: "free",
        billingCustomerId: null,
        freeExportsUsed: 0,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);

      // Auto-provision 1 starter project so auth drops straight into /app ready to copy
      const starterProject: ProjectRecord = {
        id: crypto.randomUUID(),
        userId: user.id,
        name: "Staging Site",
        domain: "https://staging.example.com",
        publicKey: generatePublicKey(),
        archivedAt: null,
        slackWebhookUrl: null,
        notifyEmail: normalizedEmail,
        createdAt: new Date().toISOString(),
      };
      db.projects.push(starterProject);
      writeDb(db);
    }

    return user;
  },

  async getUserById(userId: string): Promise<UserRecord | null> {
    const db = readDb();
    return db.users.find((u) => u.id === userId) ?? null;
  },

  async getUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    const db = readDb();
    return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async updateUserPlan(
    lookup: { userId?: string | null; email?: string | null },
    plan: PaidPlanTier,
    billingCustomerId?: string | null
  ): Promise<UserRecord | null> {
    const db = readDb();
    const user = db.users.find(
      (u) =>
        (lookup.userId && u.id === lookup.userId) ||
        (lookup.email && u.email.toLowerCase() === lookup.email.trim().toLowerCase())
    );
    if (!user) return null;

    user.plan = plan;
    if (billingCustomerId) {
      user.billingCustomerId = billingCustomerId;
    }
    writeDb(db);
    return user;
  },

  async consumeExportCredit(userId: string): Promise<UserRecord> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      throw new StoreError("NOT_FOUND", "User not found", 404);
    }
    if (!isPaidPlan(user.plan) && user.freeExportsUsed >= FREE_LIMITS.maxFreeExports) {
      throw new StoreError(
        "PAYWALL_EXPORT_LIMIT",
        "Free accounts include 1 Markdown export. Upgrade to unlock unlimited exports.",
        402
      );
    }
    if (!isPaidPlan(user.plan)) {
      user.freeExportsUsed += 1;
      writeDb(db);
    }
    return user;
  },

  async listProjects(userId: string): Promise<ProjectWithCounts[]> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    const plan = user?.plan ?? "free";

    return db.projects
      .filter((p) => p.userId === userId && p.archivedAt === null)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((project) => {
        const projectPins = db.pins.filter((pin) => pin.projectId === project.id);
        const openCount = projectPins.filter((pin) => pin.status === "open").length;
        const resolvedCount = projectPins.filter((pin) => pin.status === "resolved").length;
        const lockedCount = isPaidPlan(plan)
          ? 0
          : projectPins.filter((pin) => pin.pinNumber > FREE_LIMITS.maxVisiblePins).length;
        return {
          ...project,
          openCount,
          resolvedCount,
          totalCount: projectPins.length,
          lockedCount,
        };
      });
  },

  async getProjectById(projectId: string): Promise<ProjectRecord | null> {
    const db = readDb();
    return db.projects.find((p) => p.id === projectId) ?? null;
  },

  async getActiveProjectByPublicKey(publicKey: string): Promise<{
    project: ProjectRecord;
    owner: UserRecord;
  } | null> {
    const db = readDb();
    const project = db.projects.find(
      (p) => p.publicKey === publicKey && p.archivedAt === null
    );
    if (!project) return null;
    const owner = db.users.find((u) => u.id === project.userId);
    if (!owner) return null;
    return { project, owner };
  },

  async createProject(
    userId: string,
    input: { name: string; domain: string }
  ): Promise<ProjectRecord> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      throw new StoreError("UNAUTHORIZED", "User not found", 401);
    }

    const activeProjects = db.projects.filter(
      (p) => p.userId === userId && p.archivedAt === null
    );
    if (
      !isPaidPlan(user.plan) &&
      activeProjects.length >= FREE_LIMITS.maxActiveProjects
    ) {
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

    const project: ProjectRecord = {
      id: crypto.randomUUID(),
      userId,
      name,
      domain,
      publicKey: generatePublicKey(),
      archivedAt: null,
      slackWebhookUrl: null,
      notifyEmail: user.email,
      createdAt: new Date().toISOString(),
    };

    db.projects.push(project);
    writeDb(db);
    return project;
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
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    const project = db.projects.find((p) => p.id === projectId && p.userId === userId);
    if (!user || !project) {
      throw new StoreError("NOT_FOUND", "Project not found", 404);
    }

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
      project.slackWebhookUrl = cleaned;
    }

    if (patch.notifyEmail !== undefined) {
      const cleaned = patch.notifyEmail?.trim() || null;
      if (cleaned && !cleaned.includes("@")) {
        throw new StoreError("VALIDATION_ERROR", "Enter a valid notification email.", 400);
      }
      project.notifyEmail = cleaned;
    }

    if (patch.name !== undefined) {
      const cleaned = patch.name.trim();
      if (!cleaned || cleaned.length > 100) {
        throw new StoreError("VALIDATION_ERROR", "Project name is required.", 400);
      }
      project.name = cleaned;
    }

    if (patch.domain !== undefined) {
      const cleaned = patch.domain.trim();
      if (!cleaned || cleaned.length > 255) {
        throw new StoreError("VALIDATION_ERROR", "Domain is required.", 400);
      }
      project.domain = cleaned;
    }

    if (patch.archive === true) {
      project.archivedAt = new Date().toISOString();
    }

    writeDb(db);
    return project;
  },

  async deleteProject(userId: string, projectId: string): Promise<void> {
    const db = readDb();
    const exists = db.projects.some((p) => p.id === projectId && p.userId === userId);
    if (!exists) {
      throw new StoreError("NOT_FOUND", "Project not found", 404);
    }
    db.projects = db.projects.filter((p) => p.id !== projectId);
    db.pins = db.pins.filter((pin) => pin.projectId !== projectId);
    writeDb(db);
  },

  async listPins(
    userId: string,
    projectId: string,
    statusFilter?: PinStatus
  ): Promise<{
    pins: SerializedPin[];
    counts: { open: number; resolved: number; total: number; locked: number };
  }> {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    const project = db.projects.find((p) => p.id === projectId && p.userId === userId);
    if (!user || !project) {
      throw new StoreError("NOT_FOUND", "Project not found", 404);
    }

    const allProjectPins = db.pins
      .filter((p) => p.projectId === projectId)
      .sort((a, b) => b.pinNumber - a.pinNumber);

    const open = allProjectPins.filter((p) => p.status === "open").length;
    const resolved = allProjectPins.filter((p) => p.status === "resolved").length;
    const locked = isPaidPlan(user.plan)
      ? 0
      : allProjectPins.filter((p) => p.pinNumber > FREE_LIMITS.maxVisiblePins).length;

    const filtered = statusFilter
      ? allProjectPins.filter((p) => p.status === statusFilter)
      : allProjectPins;

    return {
      pins: filtered.map((pin) => serializePinForPlan(pin, user.plan)),
      counts: {
        open,
        resolved,
        total: allProjectPins.length,
        locked,
      },
    };
  },

  async getPinById(userId: string, pinId: string): Promise<PinRecord | null> {
    const db = readDb();
    const pin = db.pins.find((p) => p.id === pinId);
    if (!pin) return null;
    const project = db.projects.find((p) => p.id === pin.projectId && p.userId === userId);
    if (!project) return null;
    return pin;
  },

  async createPin(
    publicKey: string,
    input: CreatePinInput
  ): Promise<{ pin: PinRecord; project: ProjectRecord; owner: UserRecord }> {
    const db = readDb();
    const project = db.projects.find(
      (p) => p.publicKey === publicKey && p.archivedAt === null
    );
    if (!project) {
      throw new StoreError("PROJECT_NOT_FOUND", "Invalid project key.", 404);
    }
    const owner = db.users.find((u) => u.id === project.userId);
    if (!owner) {
      throw new StoreError("PROJECT_NOT_FOUND", "Project owner not found.", 404);
    }

    const comment = input.comment.trim();
    if (!comment || comment.length > 2000) {
      throw new StoreError("VALIDATION_ERROR", "Comment is required (max 2000 chars).", 400);
    }

    const existingNums = db.pins
      .filter((p) => p.projectId === project.id)
      .map((p) => p.pinNumber);
    const nextPinNumber = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;

    const screenshotUrl = saveLocalScreenshot(input.screenshotDataUrl);

    const pin: PinRecord = {
      id: crypto.randomUUID(),
      projectId: project.id,
      pinNumber: nextPinNumber,
      comment,
      authorName: input.authorName?.trim() || null,
      pageUrl: input.pageUrl.trim() || project.domain,
      viewportW: Math.max(1, Math.round(input.viewportW || 1440)),
      viewportH: Math.max(1, Math.round(input.viewportH || 900)),
      browser: input.browser?.trim() || "Unknown Browser",
      os: input.os?.trim() || "Unknown OS",
      cssSelector: input.cssSelector?.trim() || "body",
      clickXPct: Math.min(100, Math.max(0, Number(input.clickXPct) || 50)),
      clickYPct: Math.min(100, Math.max(0, Number(input.clickYPct) || 50)),
      screenshotUrl,
      status: "open",
      createdAt: new Date().toISOString(),
    };

    db.pins.push(pin);
    writeDb(db);
    return { pin, project, owner };
  },

  async updatePinStatus(
    userId: string,
    pinId: string,
    status: PinStatus
  ): Promise<PinRecord> {
    const db = readDb();
    const pin = db.pins.find((p) => p.id === pinId);
    if (!pin) {
      throw new StoreError("NOT_FOUND", "Pin not found", 404);
    }
    const project = db.projects.find((p) => p.id === pin.projectId && p.userId === userId);
    if (!project) {
      throw new StoreError("NOT_FOUND", "Pin not found", 404);
    }
    pin.status = status;
    writeDb(db);
    return pin;
  },

  async deletePin(userId: string, pinId: string): Promise<void> {
    const db = readDb();
    const pin = db.pins.find((p) => p.id === pinId);
    if (!pin) {
      throw new StoreError("NOT_FOUND", "Pin not found", 404);
    }
    const project = db.projects.find((p) => p.id === pin.projectId && p.userId === userId);
    if (!project) {
      throw new StoreError("NOT_FOUND", "Pin not found", 404);
    }
    db.pins = db.pins.filter((p) => p.id !== pinId);
    writeDb(db);
  },
};
