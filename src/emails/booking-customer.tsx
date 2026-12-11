import { Hr, Text } from "@react-email/components";
import { EmailLayout, EmailRow, EmailSignoff, emailStyles, greeting, onlyRows } from "@/emails/_layout";
import { site } from "@/lib/site";
import { bookingRows, type BookingEmailData } from "@/emails/booking-kristine";

/** Same wording in the email and in the plain-text body. */
export const BOOKING_NEXT_STEPS =
  "Det er en forespørgsel, ikke en endelig booking. Kristine vender tilbage og bekræfter pris og dato og sender oplysninger til betaling af depositum. Bookingen er først endelig, når depositum er betalt.";

const pre = { whiteSpace: "pre-line" as const };

/** What the customer's copy repeats: the fixed choices only, never the free text from the form. */
export const BOOKING_COPY_ROWS = [
  "Dato",
  "Ønsket spisetid",
  "Arrangement",
  "Antal voksne",
  "Børn 0 til 7 år",
  "Pizzaer",
  "Veganske eller glutenfri kuverter",
  "Dessert",
  "Cirkapris",
  "Depositum",
] as const;

export function BookingCustomerEmail({ data }: { data: BookingEmailData }) {
  return (
    <EmailLayout preview="Vi har fået din forespørgsel på pizzavognen" title="Tak for din forespørgsel">
      <Text style={emailStyles.text}>{greeting(data.name)}</Text>
      <Text style={emailStyles.text}>
        Vi har fået din forespørgsel på pizzavognen til {data.date}. {BOOKING_NEXT_STEPS}
      </Text>
      <Text style={emailStyles.text}>
        Har du spørgsmål i mellemtiden, så svar på denne mail eller ring på {site.phone}.
      </Text>
      <Hr style={emailStyles.hr} />
      <Text style={emailStyles.small}>Det har du sendt:</Text>
      {onlyRows(bookingRows(data), BOOKING_COPY_ROWS).map(([label, value]) => (
        <EmailRow key={label} label={label} value={<span style={pre}>{String(value)}</span>} />
      ))}
      <EmailSignoff lines={["Vi glæder os til at hygge om jer.", "Kristine og Nicolas"]} />
    </EmailLayout>
  );
}
