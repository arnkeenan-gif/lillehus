import { createElement } from "react";
import type Stripe from "stripe";
import { OrderCustomerEmail, orderCustomerSubject, orderCustomerText } from "@/emails/order-customer";
import { OrderKristineEmail, orderKristineText } from "@/emails/order-kristine";
import { getPickupLocations } from "@/lib/cms";
import { orderFromSession } from "@/lib/cart-order";
import { locationDetails } from "@/lib/cart-pickup";
import { handleEventCheckoutCompleted } from "@/lib/events/stripe";
import { formatDayDate } from "@/lib/ordering/dates";
import { alertAdmin, sendEmail } from "@/lib/resend";
import { site } from "@/lib/site";
import { getStripe } from "@/lib/stripe";
import { shopInbox } from "@/lib/shop-inbox";
import { buildOrderPdf, orderPdfFilename } from "@/lib/order-pdf";

/*
  Stripe calls this after a Checkout Session is paid. We verify the signature,
  then do the work before answering: sessions with metadata.kind "event" are
  paid event sign-ups (handleEventCheckoutCompleted), sessions with kind
  "bakery" are bagværk orders (the baking list to Kristine and a receipt to
  the customer). Anything else in the Stripe account is ignored.

  The baking list is the only record Kristine works from, so if it cannot be
  sent we answer 500 and Stripe tries again (for up to three days). Every
  email carries an idempotency key built from the session id, so a retry,
  or the same event reaching two server instances, never sends anything twice.
*/

export const runtime = "nodejs";

const processed = new Set<string>();
const MAX_REMEMBERED = 1000;

function remember(id: string) {
  processed.add(id);
  if (processed.size > MAX_REMEMBERED) {
    const oldest = processed.values().next().value;
    if (oldest) processed.delete(oldest);
  }
}

/** Sends the baking list and the receipt. True when Kristine's baking list went out. Throws if Stripe or Sanity fails. */
async function sendOrderEmails(stripe: Stripe, session: Stripe.Checkout.Session): Promise<boolean> {
  const [lineItems, locations] = await Promise.all([
    stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ["data.price.product"] }),
    getPickupLocations({ includeInactive: true }),
  ]);
  const order = orderFromSession(session, lineItems.data);
  const location = locations.find((l) => l.id === order.locationId);
  const address = location ? locationDetails(location) : "";
  const mapsUrl = location?.mapsUrl || undefined;
  const day = order.pickupDate ? formatDayDate(order.pickupDate) : "ukendt dag";
  // First, so the PDF and both mails carry the contact details from the Studio.
  const inbox = await shopInbox();

  // The baking list as a printable PDF. If it cannot be made, the mail still goes out without it.
  let pdf: Buffer | null = null;
  try {
    pdf = Buffer.from(await buildOrderPdf(order, address));
  } catch (err) {
    console.error("[webhook] PDF til bagesedlen kunne ikke laves", order.orderNo, err);
    await alertAdmin("pdf", `PDF-bagesedlen til ordre ${order.orderNo} kunne ikke laves (mailen gik ud uden)`, err);
  }

  // One after the other, to stay under Resend's per-second limit.
  const toKristine = await sendEmail({
    to: inbox,
    subject: `Ny bestilling til ${day}${order.locationName ? `, ${order.locationName}` : ""}: ${order.customerName || "ukendt navn"}`,
    react: createElement(OrderKristineEmail, { order, address, hasPdf: Boolean(pdf) }),
    text: orderKristineText(order, address),
    replyTo: order.email || undefined,
    idempotencyKey: `order/${session.id}/kristine`,
    ...(pdf ? { attachments: [{ filename: orderPdfFilename(order), content: pdf }] } : {}),
  });
  const toCustomer = order.email
    ? await sendEmail({
        to: order.email,
        subject: orderCustomerSubject(order),
        react: createElement(OrderCustomerEmail, { order, address, mapsUrl }),
        text: orderCustomerText(order, address, mapsUrl),
        replyTo: site.email,
        idempotencyKey: `order/${session.id}/customer`,
      })
    : ({ ok: true, skipped: true } as const);

  if (!toCustomer.ok) console.error("[webhook] kvitteringen kunne ikke sendes", order.orderNo, toCustomer.error);
  if (!toKristine.ok) {
    console.error("[webhook] bagesedlen kunne ikke sendes, Stripe prøver igen", order.orderNo, toKristine.error);
    await alertAdmin("order-mail", `Bagesedlen til ordre ${order.orderNo} kunne ikke sendes til Kristine. Stripe prøver igen.`, toKristine.error);
    return false;
  }
  return true;
}

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    await alertAdmin("stripe-config", "Stripe-webhooken mangler STRIPE_SECRET_KEY eller STRIPE_WEBHOOK_SECRET");
    return new Response("Stripe er ikke sat op", { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Signatur mangler", { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.warn("[webhook] ugyldig signatur", err instanceof Error ? err.message : err);
    await alertAdmin("webhook-signature", "Stripe-webhooken afviste et kald med ugyldig signatur. Passer STRIPE_WEBHOOK_SECRET til webhooken i Stripe?", err);
    return new Response("Ugyldig signatur", { status: 400 });
  }

  if (processed.has(event.id)) return Response.json({ received: true, duplicate: true });

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
    const kind = session.metadata?.kind;
    if (paid && (kind === "event" || kind === "bakery")) {
      let sent = false;
      try {
        sent = kind === "event" ? await handleEventCheckoutCompleted(session) : await sendOrderEmails(stripe, session);
      } catch (err) {
        console.error("[webhook] betalingen kunne ikke behandles, Stripe prøver igen", session.id, err);
        await alertAdmin("webhook", `En betaling kunne ikke behandles (${kind === "event" ? "tilmelding" : "bestilling"}). Stripe prøver igen.`, err);
      }
      if (!sent) return new Response("Kunne ikke sende mails, prøv igen", { status: 500 });
    } else if (paid) {
      console.info("[webhook] ignorerer en session, der ikke er fra siden", session.id);
    }
  }

  remember(event.id);
  return Response.json({ received: true });
}
