import { Column, Heading, Link, Row, Section, Text } from "@react-email/components";
import { EmailButton, EmailLayout, EmailPanel, EmailRow, EmailSignoff, colors, emailStyles, greeting } from "@/emails/_layout";
import type { OrderDetails } from "@/lib/cart-order";
import { formatPrice } from "@/lib/format";
import { formatDayDate, pickupTimeText } from "@/lib/ordering/dates";
import { site } from "@/lib/site";

/*
  The customer's order confirmation, sent when Stripe says the payment went
  through. What the customer needs first is when and where to fetch it, so
  that sits on top in the tinted box with a "Find vej" button; then the
  order as a receipt; then how to reach Kristine. The pickup (place, date,
  time window) comes from the Checkout Session's metadata, the place's
  address and map link from the pickup locations, so it matches the site.
*/

const cell = {
  qty: { width: 44, fontSize: 16, color: colors.ink, padding: "12px 8px 12px 0", verticalAlign: "top" as const, ...emailStyles.tnum },
  name: { fontSize: 16, color: colors.ink, padding: "12px 12px 12px 0", verticalAlign: "top" as const, lineHeight: "1.4" },
  options: { display: "block", fontSize: 14, color: colors.muted, marginTop: 3, lineHeight: "1.45" },
  price: {
    fontSize: 16,
    color: colors.ink,
    padding: "12px 0",
    textAlign: "right" as const,
    verticalAlign: "top" as const,
    whiteSpace: "nowrap" as const,
    ...emailStyles.tnum,
  },
};
const rowLine = { borderBottom: `1px solid ${colors.line}` };

type Props = { order: OrderDetails; address: string; mapsUrl?: string };

/** A Google Maps search for the address, when the place has no map link of its own. */
export function mapsSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function pickupParts(order: OrderDetails, address: string) {
  const day = order.pickupDate ? formatDayDate(order.pickupDate, { year: true }) : "";
  const time = pickupTimeText(order.pickupFrom, order.pickupTo);
  const placeName = order.locationName || "Det valgte afhentningssted";
  return { day, time, placeName, address };
}

/** The subject line: "Din bestilling er bekræftet: lørdag den 19. december". */
export function orderCustomerSubject(order: OrderDetails): string {
  return order.pickupDate
    ? `Din bestilling er bekræftet: ${formatDayDate(order.pickupDate)}`
    : `Din bestilling hos ${site.name} er bekræftet`;
}

export function OrderCustomerEmail({ order, address, mapsUrl }: Props) {
  const { day, time, placeName } = pickupParts(order, address);
  const mapHref = mapsUrl || (address ? mapsSearchUrl(address) : "");
  const showSubtotal = order.subtotalOere > 0 && order.subtotalOere !== order.totalOere;

  return (
    <EmailLayout
      preview={`${day ? `Du henter den ${day}${time ? `, ${time}` : ""}. ` : ""}Ordrenummer ${order.orderNo}.`}
      title="Tak for din bestilling"
    >
      <Text style={emailStyles.text}>{greeting(order.customerName)}</Text>
      <Text style={emailStyles.text}>
        Din betaling er gået igennem, og din bestilling er på plads. Vi bager den frisk til dig.
      </Text>

      <EmailPanel>
        <Text style={{ ...emailStyles.small, color: colors.ink2, margin: "0 0 6px" }}>Du henter din bestilling</Text>
        <Text style={{ ...emailStyles.value, fontSize: 22, lineHeight: "1.25", fontWeight: 600, letterSpacing: "-0.01em", margin: "0 0 4px" }}>
          {day ? capitalize(day) : "På den dag, du valgte"}
        </Text>
        {time ? <Text style={{ ...emailStyles.value, ...emailStyles.tnum, margin: "0 0 14px" }}>{capitalize(time)}</Text> : null}
        <Text style={{ ...emailStyles.value, fontWeight: 600, margin: time ? 0 : "10px 0 0" }}>{placeName}</Text>
        {address ? <Text style={{ ...emailStyles.value, color: colors.ink2 }}>{address}</Text> : null}
        {mapHref ? (
          <Section style={{ marginTop: 18 }}>
            <EmailButton href={mapHref}>Find vej</EmailButton>
          </Section>
        ) : null}
      </EmailPanel>

      <Heading as="h2" style={emailStyles.h2}>
        Din bestilling
      </Heading>
      <Section>
        {order.lines.map((l, i) => (
          <Row key={i} style={rowLine}>
            <Column style={cell.qty}>{l.qty} ×</Column>
            <Column style={cell.name}>
              {l.name}
              {l.options.length > 0 ? <span style={cell.options}>{l.options.join(". ")}</span> : null}
            </Column>
            <Column style={cell.price}>{formatPrice(l.totalOere)}</Column>
          </Row>
        ))}
        {showSubtotal ? (
          <Row>
            <Column style={{ ...cell.name, color: colors.muted, paddingBottom: 0 }}>Varer</Column>
            <Column style={{ ...cell.price, color: colors.muted, paddingBottom: 0 }}>{formatPrice(order.subtotalOere)}</Column>
          </Row>
        ) : null}
        <Row>
          <Column style={{ ...cell.name, fontWeight: 600, fontSize: 17 }}>I alt, betalt</Column>
          <Column style={{ ...cell.price, fontWeight: 600, fontSize: 17 }}>{formatPrice(order.totalOere)}</Column>
        </Row>
      </Section>
      <Text style={{ ...emailStyles.small, marginTop: 4 }}>
        Ordrenummer <span style={emailStyles.tnum}>{order.orderNo}</span>. Priserne er inkl. moms.
      </Text>

      {order.note ? <EmailRow label="Din besked til os" value={order.note} /> : null}

      <Text style={{ ...emailStyles.text, marginTop: 24 }}>
        Skal du ændre noget, eller kan du ikke nå det? Ring på{" "}
        <Link href={`tel:${site.phoneHref}`} style={emailStyles.link}>
          {site.phone}
        </Link>{" "}
        eller svar på denne mail, så finder vi ud af det.
      </Text>

      <EmailSignoff />
    </EmailLayout>
  );
}

export function orderCustomerText(order: OrderDetails, address: string, mapsUrl?: string): string {
  const { day, time, placeName } = pickupParts(order, address);
  const mapHref = mapsUrl || (address ? mapsSearchUrl(address) : "");
  const out: string[] = ["Tak for din bestilling", "", greeting(order.customerName), ""];
  out.push("Din betaling er gået igennem, og din bestilling er på plads. Vi bager den frisk til dig.", "");
  out.push("DU HENTER DIN BESTILLING");
  out.push(day ? capitalize(day) : "På den dag, du valgte");
  if (time) out.push(capitalize(time));
  out.push(placeName);
  if (address) out.push(address);
  if (mapHref) out.push(`Find vej: ${mapHref}`);
  out.push("", "DIN BESTILLING");
  for (const l of order.lines) {
    out.push(`${l.qty} x ${l.name}   ${formatPrice(l.totalOere)}`);
    for (const option of l.options) out.push(`    ${option}`);
  }
  if (order.subtotalOere > 0 && order.subtotalOere !== order.totalOere) out.push(`Varer: ${formatPrice(order.subtotalOere)}`);
  out.push(`I alt, betalt: ${formatPrice(order.totalOere)}`);
  out.push(`Ordrenummer ${order.orderNo}. Priserne er inkl. moms.`);
  if (order.note) out.push("", `Din besked til os: ${order.note}`);
  out.push("", `Skal du ændre noget, eller kan du ikke nå det? Ring på ${site.phone} eller svar på denne mail, så finder vi ud af det.`);
  out.push("", "Vi glæder os til at se dig.", "Kristine og Nicolas");
  out.push("", site.name, `${site.address.street}, ${site.address.postalCode} ${site.address.city}`, `Tlf. ${site.phone}`, `CVR ${site.cvr}`);
  return out.join("\n");
}
