import { Hr, Text } from "@react-email/components";
import { EmailLayout, EmailRow, EmailSignoff, emailStyles, greeting, onlyRows } from "@/emails/_layout";
import { site } from "@/lib/site";
import { filledCakeRows, type CakeEmailData } from "@/emails/cake-kristine";

export const CAKE_NEXT_STEPS =
  "Det er en forespørgsel, ikke en bestilling. Kristine svarer, når hun har set den, og bekræfter, om kagen kan laves til den dato, og hvad den koster.";

const pre = { whiteSpace: "pre-line" as const };

/** What the customer's copy repeats: the fixed choices only, never the free text from the form. */
export const CAKE_COPY_ROWS = ["Kage", "Antal", "Skal bruges", "Afhentning", "Sted", "Antal personer"] as const;

export function CakeCustomerEmail({ data }: { data: CakeEmailData }) {
  return (
    <EmailLayout preview="Vi har fået din kageforespørgsel" title="Tak for din forespørgsel">
      <Text style={emailStyles.text}>{greeting(data.name)}</Text>
      <Text style={emailStyles.text}>
        Vi har fået din forespørgsel på {data.cake.toLowerCase()} til {data.date}. {CAKE_NEXT_STEPS}
      </Text>
      <Text style={emailStyles.text}>
        Har du spørgsmål i mellemtiden, så svar på denne mail eller ring på {site.phone}.
      </Text>
      <Hr style={emailStyles.hr} />
      <Text style={emailStyles.small}>Det har du sendt:</Text>
      {onlyRows(filledCakeRows(data), CAKE_COPY_ROWS).map(([label, value]) => (
        <EmailRow key={label} label={label} value={<span style={pre}>{value}</span>} />
      ))}
      <EmailSignoff lines={["De bedste hilsner", "Kristine og Nicolas"]} />
    </EmailLayout>
  );
}
