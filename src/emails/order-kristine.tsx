import { Column, Hr, Row, Section, Text } from "@react-email/components";
import { EmailLayout, EmailRow, emailStyles } from "@/emails/_layout";
import type { OrderDetails } from "@/lib/cart-order";
import { formatPrice } from "@/lib/format";
import { formatDayDate, pickupTimeText } from "@/lib/ordering/dates";

/*
  The baking list. Lines first, big and tabular, with the chosen options
  under each name, then where, when and who. Kristine reads this on her
  phone at five in the morning, so the numbers come first.
*/

export function orderDayLabel(order: OrderDetails): string {
  return order.pickupDate ? formatDayDate(order.pickupDate) : "ukendt dag";
}

const line = {
  row: { borderBottom: "1px solid #d9d7d0" },
  qty: {
    width: 56,
    fontSize: 24,
    fontWeight: 600,
    color: "#1d1d1b",
    padding: "10px 8px 10px 0",
    verticalAlign: "top" as const,
    ...emailStyles.tnum,
  },
  name: { fontSize: 18, color: "#1d1d1b", padding: "12px 8px 10px 0", verticalAlign: "top" as const },
  options: { display: "block", fontSize: 15, color: "#3d3d39", marginTop: 4 },
  price: {
    fontSize: 15,
    color: "#626360",
    padding: "13px 0 10px",
    textAlign: "right" as const,
    verticalAlign: "top" as const,
    whiteSpace: "nowrap" as const,
    ...emailStyles.tnum,
  },
};

type Props = { order: OrderDetails; address: string; hasPdf?: boolean };

function pickupLine(order: OrderDetails): string {
  const time = pickupTimeText(order.pickupFrom, order.pickupTo);
  return [order.pickupDate ? formatDayDate(order.pickupDate, { year: true }) : "ukendt dag", order.locationName || "ukendt sted", time]
    .filter(Boolean)
    .join(", ");
}

export function OrderKristineEmail({ order, address, hasPdf = false }: Props) {
  const day = orderDayLabel(order);
  const preview = `${order.customerName || "Ukendt navn"}: ${order.lines.map((l) => `${l.qty} ${l.name}`).join(", ")}`;

  return (
    <EmailLayout preview={preview} title={`Bagesedel til ${day}${order.locationName ? `, ${order.locationName}` : ""}`}>
      <Section>
        {order.lines.map((l, i) => (
          <Row key={i} style={line.row}>
            <Column style={line.qty}>{l.qty}</Column>
            <Column style={line.name}>
              {l.name}
              {l.options.map((option) => (
                <span key={option} style={line.options}>
                  {option}
                </span>
              ))}
            </Column>
            <Column style={line.price}>{formatPrice(l.totalOere)}</Column>
          </Row>
        ))}
      </Section>
      <Text style={{ ...emailStyles.text, marginTop: 12, fontWeight: 600, color: "#1d1d1b" }}>
        Betalt i alt: <span style={emailStyles.tnum}>{formatPrice(order.totalOere)}</span>
      </Text>
      <Hr style={emailStyles.hr} />
      <EmailRow label="Ordrenummer" value={order.orderNo} />
      <EmailRow label="Afhentning" value={pickupLine(order)} />
      {address ? <EmailRow label="Adresse" value={address} /> : null}
      <EmailRow label="Navn" value={order.customerName || "Ikke oplyst"} />
      <EmailRow label="Telefon" value={order.phone || "Ikke oplyst"} />
      <EmailRow label="E-mail" value={order.email || "Ikke oplyst"} />
      {order.note ? <EmailRow label="Besked" value={order.note} /> : null}
      {hasPdf ? (
        <Text style={{ ...emailStyles.text, marginTop: 20 }}>Bagesedlen er vedhæftet som PDF, klar til at printe.</Text>
      ) : null}
      <Text style={{ ...emailStyles.small, marginTop: 16 }}>Svar på denne mail, hvis du vil skrive til kunden.</Text>
    </EmailLayout>
  );
}

export function orderKristineText(order: OrderDetails, address: string): string {
  const day = orderDayLabel(order);
  const out: string[] = [`Bagesedel til ${day}${order.locationName ? `, ${order.locationName}` : ""}`, ""];
  for (const l of order.lines) {
    out.push(`${l.qty} x ${l.name}   ${formatPrice(l.totalOere)}`);
    for (const option of l.options) out.push(`    ${option}`);
  }
  out.push("", `Betalt i alt: ${formatPrice(order.totalOere)}`, "");
  out.push(`Ordrenummer: ${order.orderNo}`);
  out.push(`Afhentning: ${pickupLine(order)}`);
  if (address) out.push(`Adresse: ${address}`);
  out.push(`Navn: ${order.customerName || "Ikke oplyst"}`);
  out.push(`Telefon: ${order.phone || "Ikke oplyst"}`);
  out.push(`E-mail: ${order.email || "Ikke oplyst"}`);
  if (order.note) out.push(`Besked: ${order.note}`);
  return out.join("\n");
}
