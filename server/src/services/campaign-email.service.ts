import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

export type SendResult = {
  status: "sent" | "logged" | "failed";
  providerMessageId?: string;
  error?: string;
};

function fromAddress() {
  return env.CAMPAIGN_FROM_EMAIL || "campaigns@documind.local";
}

async function sendViaResend(input: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string | null;
}): Promise<SendResult> {
  if (!env.RESEND_API_KEY) {
    return { status: "logged" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [input.to],
      subject: input.subject,
      html: input.html,
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
    }),
  });

  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) {
    return {
      status: "failed",
      error: data.message || `Resend HTTP ${res.status}`,
    };
  }
  return { status: "sent", providerMessageId: data.id };
}

async function sendViaSmtp(input: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string | null;
}): Promise<SendResult> {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return { status: "logged" };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT || 587,
    secure: (env.SMTP_PORT || 587) === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: fromAddress(),
    to: input.to,
    subject: input.subject,
    html: input.html,
    ...(input.replyTo ? { replyTo: input.replyTo } : {}),
  });

  return {
    status: "sent",
    providerMessageId: typeof info.messageId === "string" ? info.messageId : undefined,
  };
}

export function hasLiveEmailProvider() {
  return Boolean(env.RESEND_API_KEY || (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS));
}

export async function deliverCampaignEmail(input: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string | null;
}): Promise<SendResult> {
  try {
    if (env.RESEND_API_KEY) {
      return await sendViaResend(input);
    }
    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
      return await sendViaSmtp(input);
    }
    logger.info(`Campaign email logged (no provider) → ${input.to}: ${input.subject}`);
    return { status: "logged" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Send failed";
    logger.error("Campaign email delivery failed", err);
    return { status: "failed", error: message };
  }
}
