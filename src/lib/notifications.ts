import { BRAND_NAME } from "./brand";
import { getRuntimeEnv } from "./env";
import { isPaidPlan, type PinRecord, type ProjectRecord, type UserRecord } from "./types";
import { recordLocalNotification } from "./store/local-store";

export interface NotificationResult {
  emailStatus: "sent" | "logged" | "skipped" | "failed";
  slackStatus: "sent" | "logged" | "skipped" | "failed";
}

export async function sendNewPinNotifications(params: {
  pin: PinRecord;
  project: ProjectRecord;
  owner: UserRecord;
  appUrl: string;
}): Promise<NotificationResult> {
  const { pin, project, owner, appUrl } = params;
  const result: NotificationResult = {
    emailStatus: "skipped",
    slackStatus: "skipped",
  };

  // 1. Owner email alert (Free + Paid — table-stakes parity)
  const recipientEmail = project.notifyEmail?.trim() || owner.email;
  if (recipientEmail) {
    const resendKey = getRuntimeEnv("RESEND_API_KEY");
    const fromEmail =
      getRuntimeEnv("EMAIL_FROM") || `${BRAND_NAME} <notifications@pagedot.app>`;
    const inboxLink = `${appUrl.replace(/\/$/, "")}/app?project=${project.id}`;
    const subject = `[${BRAND_NAME}] Pin #${pin.pinNumber} on ${project.name}`;
    const textBody = [
      `New client pin #${pin.pinNumber} on ${project.name}`,
      "",
      `Comment: ${pin.comment}`,
      `Author: ${pin.authorName || "Anonymous client"}`,
      `Page: ${pin.pageUrl}`,
      `Viewport: ${pin.viewportW}x${pin.viewportH}`,
      `Browser / OS: ${pin.browser} / ${pin.os}`,
      `CSS Selector: ${pin.cssSelector}`,
      "",
      `Open inbox: ${inboxLink}`,
    ].join("\n");

    if (resendKey && !resendKey.includes("your_resend_api_key")) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [recipientEmail],
            subject,
            text: textBody,
          }),
        });
        result.emailStatus = res.ok ? "sent" : "failed";
      } catch {
        result.emailStatus = "failed";
      }
    } else {
      result.emailStatus = "logged";
    }

    try {
      recordLocalNotification({
        type: "email",
        recipient: recipientEmail,
        pinId: pin.id,
        projectId: project.id,
        status: result.emailStatus === "sent" ? "sent" : result.emailStatus === "failed" ? "failed" : "logged",
      });
    } catch {
      // ignore local log errors in serverless environments
    }
  }

  // 2. Slack webhook alert (Paid ONLY)
  if (isPaidPlan(owner.plan) && project.slackWebhookUrl?.trim()) {
    const slackUrl = project.slackWebhookUrl.trim();
    const inboxLink = `${appUrl.replace(/\/$/, "")}/app?project=${project.id}`;
    try {
      const res = await fetch(slackUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `*${BRAND_NAME} Pin #${pin.pinNumber}* on *${project.name}*\n> ${pin.comment}\nPage: ${pin.pageUrl} · Viewport: ${pin.viewportW}x${pin.viewportH} · Selector: \`${pin.cssSelector}\`\n<${inboxLink}|Open in ${BRAND_NAME}>`,
        }),
      });
      result.slackStatus = res.ok ? "sent" : "failed";
    } catch {
      result.slackStatus = "failed";
    }

    try {
      recordLocalNotification({
        type: "slack",
        recipient: slackUrl,
        pinId: pin.id,
        projectId: project.id,
        status: result.slackStatus === "sent" ? "sent" : "failed",
      });
    } catch {
      // ignore
    }
  }

  return result;
}
