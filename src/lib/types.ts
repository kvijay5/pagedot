import type { PlanTier } from "./brand";

export type PinStatus = "open" | "resolved";

export interface UserRecord {
  id: string;
  email: string;
  plan: PlanTier;
  billingCustomerId: string | null;
  freeExportsUsed: number;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  name: string;
  domain: string;
  publicKey: string;
  archivedAt: string | null;
  slackWebhookUrl: string | null;
  notifyEmail: string | null;
  createdAt: string;
}

export interface ProjectWithCounts extends ProjectRecord {
  openCount: number;
  resolvedCount: number;
  totalCount: number;
  lockedCount: number;
}

export interface PinRecord {
  id: string;
  projectId: string;
  pinNumber: number;
  comment: string;
  authorName: string | null;
  pageUrl: string;
  viewportW: number;
  viewportH: number;
  browser: string;
  os: string;
  cssSelector: string;
  clickXPct: number;
  clickYPct: number;
  screenshotUrl: string | null;
  status: PinStatus;
  createdAt: string;
}

export type SerializedPin =
  | ({ locked: false } & PinRecord)
  | {
      locked: true;
      id: string;
      projectId: string;
      pinNumber: number;
      status: PinStatus;
      createdAt: string;
    };

export interface CreatePinInput {
  comment: string;
  authorName?: string | null;
  pageUrl: string;
  viewportW: number;
  viewportH: number;
  browser: string;
  os: string;
  cssSelector: string;
  clickXPct: number;
  clickYPct: number;
  screenshotDataUrl?: string | null;
}

export interface NotificationLogEntry {
  id: string;
  type: "email" | "slack";
  recipient: string;
  pinId: string;
  projectId: string;
  status: "sent" | "logged" | "failed";
  createdAt: string;
}

export class StoreError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function isPaidPlan(plan: PlanTier): boolean {
  return plan === "solo_lifetime" || plan === "pro_monthly";
}

export function serializePinForPlan(pin: PinRecord, plan: PlanTier): SerializedPin {
  if (!isPaidPlan(plan) && pin.pinNumber > 3) {
    return {
      locked: true,
      id: pin.id,
      projectId: pin.projectId,
      pinNumber: pin.pinNumber,
      status: pin.status,
      createdAt: pin.createdAt,
    };
  }
  return {
    locked: false,
    ...pin,
  };
}
