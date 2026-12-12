import { createElement } from "react";
import type Stripe from "stripe";
import { EventSignupCustomerEmail, eventSignupCustomerText } from "@/emails/event-customer";
import { EventSignupKristineEmail, eventSignupRows, type EventSignupEmailData } from "@/emails/event-kristine";
import { plainText } from "@/lib/forms";
import { EMAIL_TO, sendEmail } from "@/lib/resend";
import { siteOrigin } from "@/lib/stripe";
import { fromSessionMetadata } from "./metadata";
import { shopInbox } from "@/lib/shop-inbox";

/*
  Called by the Stripe webhook (src/app/api/stripe/webhook/route.ts, owned by
  the ordering lane) for a Checkout Session with metadata.kind === "event":
  a paid sign-up started by startEventCheckout in
  src/app/arrangementer/actions.ts. Mails Kristine the sign-up (the guest's
  answers are in the session's metadata) and sends the guest a confirmation.
  Returns true when the mail to Kristine went out (or there was nothing to
  send); false makes the webhook answer 500 so Stripe tries again. Both
  mails carry an idempotency key from the session id, so a retry never sends
  them twice, also when it reaches another server instance.
*/

const handled = new Set<string>();
const MAX_REMEMBERED = 500;

function remember(id: string) {
  handled.add(id);
  if (handled.size > MAX_REMEMBERED) {
    const oldest = handled.values().next().value;
    if (oldest) handled.delete(oldest);
  }
}

export async function handleEventCheckoutCompleted(session: Stripe.Checkout.Session): Promise<boolean> {
  const details = fromSessionMetadata(session.metadata);
  if (!details) {
    console.warn("[arrangement-betaling] sessionen er ikke en tilmelding til et arrangement", session.id);
    return true;
  }
  const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
  if (!paid) return true;
  if (handled.has(session.id)) return true;

  const email = session.customer_details?.email || session.customer_email || details.email;
  const phone = details.phone || session.customer_details?.phone || "";
  const name = details.name || session.customer_details?.name || "";
  const totalOere = session.amount_total ?? details.unitOere * details.persons;
  const reference =
    typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? session.id);

  const data: EventSignupEmailData = {
    eventTitle: details.eventTitle,
    eventDate: details.eventWhen || details.eventStart,
    eventPlace: details.eventPlace,
    eventUrl: `${siteOrigin()}/arrangementer/${details.eventSlug}`,
    persons: details.persons,
    name,
    email,
    phone,
    message: details.message,
    paid: { totalOere, reference },
  };

  // One after the other, to stay under Resend's per-second limit.
  const toKristine = await sendEmail({
    to: await shopInbox(),
    subject: `Betalt tilmelding: ${details.eventTitle}, ${name || "ukendt navn"}`,
    react: createElement(EventSignupKristineEmail, { data }),
    text: plainText(`Betalt tilmelding: ${details.eventTitle}`, eventSignupRows(data)),
    replyTo: email || undefined,
    idempotencyKey: `event/${session.id}/kristine`,
  });
  const toGuest = email
    ? await sendEmail({
        to: email,
        subject: `Din tilmelding til ${details.eventTitle}`,
        react: createElement(EventSignupCustomerEmail, { data }),
        text: eventSignupCustomerText(data),
        replyTo: EMAIL_TO,
        idempotencyKey: `event/${session.id}/guest`,
      })
    : ({ ok: true, skipped: true } as const);
  if (!toGuest.ok) console.error("[arrangement-betaling] bekræftelsen til gæsten fejlede", session.id, toGuest.error);
  if (!toKristine.ok) {
    console.error("[arrangement-betaling] mail til Kristine fejlede, Stripe prøver igen", session.id, toKristine.error);
    return false;
  }
  remember(session.id);
  return true;
}
