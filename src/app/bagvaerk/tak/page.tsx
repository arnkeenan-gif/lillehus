import type { Metadata } from "next";
import type Stripe from "stripe";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { getBakeryProducts, getCakeProducts, getPickupLocations, getSiteSettings, type CmsImage } from "@/lib/cms";
import { orderFromSession } from "@/lib/cart-order";
import { OrderReceipt } from "@/components/shop/order-receipt";
import { locationDetails } from "@/lib/cart-pickup";
import { getStripe } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Tak for din bestilling",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ThanksPage({ searchParams }: Props) {
  const params = await searchParams;
  const sessionId = typeof params.session_id === "string" ? params.session_id : "";
  const stripe = getStripe();
  const settings = await getSiteSettings();

  if (!stripe || !sessionId) {
    return (
      <Calm
        title="Vi kan ikke finde bestillingen"
        text="Linket mangler et ordrenummer, eller betaling er ikke sat op endnu. Har du betalt, så ring til os, så finder vi den."
        phone={settings.phone}
      />
    );
  }

  let session: Stripe.Checkout.Session | null = null;
  let lineItems: Stripe.LineItem[] = [];
  try {
    // The line items separately: an expanded session only carries the first ten.
    [session, lineItems] = await Promise.all([
      stripe.checkout.sessions.retrieve(sessionId),
      stripe.checkout.sessions.listLineItems(sessionId, { limit: 100, expand: ["data.price.product"] }).then((r) => r.data),
    ]);
  } catch (err) {
    console.error("[tak] kunne ikke hente Stripe-session", err);
  }

  if (!session) {
    return (
      <Calm
        title="Vi kan ikke finde bestillingen"
        text="Ordren findes ikke, eller linket er gammelt. Har du betalt, så ring til os, så finder vi den."
        phone={settings.phone}
      />
    );
  }

  const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
  if (!paid) {
    return (
      <Calm
        title="Betalingen er ikke gået igennem endnu"
        text="Vi har ikke fået besked om betalingen. Gå tilbage til kassen og prøv igen, eller ring til os."
        phone={settings.phone}
        backHref="/bagvaerk/kasse"
        backLabel="Tilbage til kassen"
      />
    );
  }

  const order = orderFromSession(session, lineItems);
  const [locations, products, cakes] = await Promise.all([
    getPickupLocations({ includeInactive: true }),
    getBakeryProducts().catch(() => []),
    getCakeProducts().catch(() => []),
  ]);
  const location = order.locationId ? locations.find((l) => l.id === order.locationId) : undefined;
  // Each line's photo from the shop (so it follows Kristine's edits), else the one Stripe showed.
  const linePhotos = order.lines.map((line): CmsImage | undefined => {
    const photo =
      line.kind === "cake"
        ? cakes.find((c) => c.id === line.productId)?.photos[0]
        : products.find((p) => p.id === line.productId)?.photo;
    if (photo) return photo;
    return line.image ? { src: line.image, alt: "" } : undefined;
  });

  return (
    <OrderReceipt
      order={order}
      address={location ? locationDetails(location) : ""}
      mapsUrl={location?.mapsUrl || undefined}
      settings={settings}
      linePhotos={linePhotos}
    />
  );
}

function Calm({
  title,
  text,
  phone,
  backHref = "/bagvaerk",
  backLabel = "Tilbage til bagværket",
}: {
  title: string;
  text: string;
  phone: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <Section>
      <Container size="narrow">
        <h1 className="max-w-[18ch] text-balance text-display font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-5 max-w-[46ch] text-lead text-ink-2">{text}</p>
        <p className="mt-3 text-ink-2">
          Telefon <span className="tnum">{phone}</span>.
        </p>
        <div className="mt-8">
          <Button href={backHref}>{backLabel}</Button>
        </div>
      </Container>
    </Section>
  );
}
