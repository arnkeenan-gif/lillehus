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
      if (!retryable || attempt >= 2) return { ok: false, error: error.message };
    } catch (err) {
      if (attempt >= 2) return { ok: false, error: err instanceof Error ? err.message : "Ukendt fejl" };
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
}
