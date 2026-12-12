import { render } from "@react-email/components";
import { Resend } from "resend";
import type { ReactElement } from "react";

/**
 * One place to send email from. Works without a key in development: the
 * message is logged instead of sent, and the caller still gets { ok: true }
 * so forms can show their success state. In production a missing key is an
 * error the caller must surface in Danish.
 */

const apiKey = process.env.RESEND_API_KEY;
/**
 * The sender. In production it falls back to the shop's own address (the
 * domain must be verified in Resend); Resend's sandbox sender only delivers
 * to the Resend account owner, so it is used in development only.
 */
export const EMAIL_FROM =
  process.env.EMAIL_FROM?.trim() ||
  (process.env.NODE_ENV === "production"
    ? "Det lille hus på landet <bestilling@detlillehuspaalandet.net>"
    : "Det lille hus på landet <onboarding@resend.dev>");
export const EMAIL_TO = process.env.EMAIL_TO ?? "kristine.k.h@gmail.com";
/** Who hears about it when something on the site breaks (the person who looks after the site, not Kristine). */
export const ALERT_EMAIL = process.env.ALERT_EMAIL?.trim() || "arnkeenan@gmail.com";

let client: Resend | null = null;

export function getResend(): Resend | null {
  if (!apiKey) return null;
  if (!client) client = new Resend(apiKey);
  return client;
}

export function isEmailConfigured(): boolean {
  return Boolean(apiKey);
}

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  react: ReactElement;
  /** Plain-text fallback. Keep it; some clients and spam filters want it. */
  text: string;
  replyTo?: string;
  /**
   * Same key, same email: Resend sends it only once within 24 hours. Used by
   * the Stripe webhook, so a retried webhook never mails anyone twice.
   */
  idempotencyKey?: string;
  /** Files to attach, e.g. the printable order PDF for Kristine. */
  attachments?: { filename: string; content: Buffer }[];
}

export type SendEmailResult = { ok: true; id?: string; skipped?: boolean } | { ok: false; error: string };

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const resend = getResend();
  if (!resend) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "RESEND_API_KEY mangler" };
    }
    console.info("[email skipped, no RESEND_API_KEY]", {
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
    return { ok: true, skipped: true };
  }
  // Render the HTML here rather than handing Resend the React element: Resend
  // would import "@react-email/render" on its own, which is not installed (the
  // renderer ships inside @react-email/components), so every send failed.
  let html: string;
  try {
    html = await render(input.react);
  } catch (err) {
    console.error("[mail] kunne ikke lave mailens HTML", err);
    await alertAdmin("email-render", `En mail kunne ikke laves: ${input.subject}`, err);
    return { ok: false, error: err instanceof Error ? err.message : "Mailen kunne ikke laves" };
  }
  const payload = {
    from: EMAIL_FROM,
    to: input.to,
    subject: input.subject,
    html,
    text: input.text,
    replyTo: input.replyTo,
    ...(input.attachments?.length ? { attachments: input.attachments } : {}),
  };
  const options = input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined;
  // One more try after a short pause when Resend is busy (rate limit) or has a passing server error.
  for (let attempt = 1; ; attempt++) {
    try {
      const { data, error } = await resend.emails.send(payload, options);
      if (!error) return { ok: true, id: data?.id };
      const retryable = error.name === "rate_limit_exceeded" || error.name === "internal_server_error" || error.name === "application_error";
      if (!retryable || attempt >= 2) {
        await alertAdmin("email", `En mail kunne ikke sendes: ${input.subject}`, error.message);
        return { ok: false, error: error.message };
      }
    } catch (err) {
      if (attempt >= 2) {
        const message = err instanceof Error ? err.message : "Ukendt fejl";
        await alertAdmin("email", `En mail kunne ikke sendes: ${input.subject}`, message);
        return { ok: false, error: message };
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
}

/**
 * Mails ALERT_EMAIL when something on the site breaks: an order that cannot
 * be handled, a mail that cannot be sent, payment that cannot start, a
 * server error. Plain text, sent straight through Resend (not sendEmail, so a
 * failing alert never alerts about itself). At most one mail per kind per
 * hour (per day for "server-error"): the idempotency key carries the hour, and
 * Resend sends a key only once. Never throws. If Resend itself is what is
 * broken, the alert cannot go out either; it is still in the Vercel logs.
 */
export async function alertAdmin(kind: string, summary: string, details?: unknown): Promise<void> {
  console.error(`[alarm] ${kind}: ${summary}`, details ?? "");
  const resend = getResend();
  if (!resend || process.env.NODE_ENV !== "production") return;
  const now = new Date();
  const bucket = kind === "server-error" ? now.toISOString().slice(0, 10) : now.toISOString().slice(0, 13);
  const detail =
    details instanceof Error ? `${details.name}: ${details.message}` : typeof details === "string" ? details : details ? JSON.stringify(details) : "";
  const when = now.toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", dateStyle: "long", timeStyle: "short" });
  const text = [
    "Der er sket en fejl på hjemmesiden detlillehuspaalandet.net.",
    "",
    `Hvad: ${summary}`,
    `Hvornår: ${when}`,
    detail ? `Fejlbesked: ${detail.slice(0, 2000)}` : "",
    "",
    "Se mere i Vercel: Logs for projektet lillehus.",
    `Du får højst én mail i ${kind === "server-error" ? "døgnet" : "timen"} om denne slags fejl (${kind}).`,
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");
  try {
    await resend.emails.send(
      { from: EMAIL_FROM, to: ALERT_EMAIL, subject: `Fejl på hjemmesiden: ${summary}`.slice(0, 200), text },
      { idempotencyKey: `alert/${kind}/${bucket}` },
    );
  } catch (err) {
    console.error("[alarm] kunne ikke sende alarmen", err);
  }
}
