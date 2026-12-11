import { Hr, Section, Text } from "@react-email/components";
import { EmailButton, EmailLayout, EmailPanel, EmailRow, EmailSignoff, colors, emailStyles, greeting, onlyRows } from "@/emails/_layout";
import { formatPrice } from "@/lib/format";
import { site } from "@/lib/site";
import { eventSignupRows, filledRows, type EventSignupEmailData } from "@/emails/event-kristine";
import { EVENT_NEXT_STEPS } from "@/lib/events/copy";

export { EVENT_NEXT_STEPS };

const pre = { whiteSpace: "pre-line" as const };

/** What the guest's copy repeats: the fixed facts only, never the free text from the form. */
export const EVENT_COPY_ROWS = ["Arrangement", "Dato", "Sted", "Antal personer", "Pris", "Betalt"] as const;

/** The confirmation the guest gets: after the free form, or after paying through Stripe. */
export function EventSignupCustomerEmail({ data }: { data: EventSignupEmailData }) {
  const intro = introText(data);

  return (
    <EmailLayout preview={`Din tilmelding til ${data.eventTitle}`} title="Tak for din tilmelding">
      <Text style={emailStyles.text}>{greeting(data.name)}</Text>
      <Text style={emailStyles.text}>{intro}</Text>
      <EmailPanel>
        <Text style={{ ...emailStyles.small, color: colors.ink2, margin: "0 0 6px" }}>{data.eventTitle}</Text>
        <Text style={{ ...emailStyles.value, fontSize: 20, lineHeight: "1.3", fontWeight: 600, margin: "0 0 6px" }}>{data.eventDate}</Text>
        <Text style={{ ...emailStyles.value, color: colors.ink2 }}>{data.eventPlace}</Text>
        {data.eventUrl ? (
          <Section style={{ marginTop: 18 }}>
            <EmailButton href={data.eventUrl}>Se arrangementet</EmailButton>
          </Section>
        ) : null}
      </EmailPanel>
      <Text style={{ ...emailStyles.text, marginTop: 20 }}>
        Har du spørgsmål, så svar på denne mail eller ring på {site.phone}.
      </Text>
      <Hr style={emailStyles.hr} />
      <Text style={emailStyles.small}>Din tilmelding:</Text>
      {onlyRows(filledRows(eventSignupRows(data)), EVENT_COPY_ROWS).map(([label, value]) => (
        <EmailRow key={label} label={label} value={<span style={pre}>{value}</span>} />
      ))}
      <EmailSignoff />
    </EmailLayout>
  );
}

/** The same message as plain text, for clients that do not show HTML. */
export function eventSignupCustomerText(data: EventSignupEmailData): string {
  const intro = introText(data);
  return [
    greeting(data.name),
    "",
    intro,
    `Har du spørgsmål, så svar på denne mail eller ring på ${site.phone}.`,
    "",
    ...onlyRows(filledRows(eventSignupRows(data)), EVENT_COPY_ROWS).map(([label, value]) => `${label}: ${value}`),
    ...(data.eventUrl ? ["", data.eventUrl] : []),
    "",
    "Vi glæder os til at se dig.",
    "Kristine og Nicolas",
  ].join("\n");
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** "Du er tilmeldt Brødkursus, lørdag den 7. november. Du har betalt 900 kr. for 2 personer." */
function introText(data: EventSignupEmailData): string {
  const what = `${data.eventTitle}, ${lowerFirst(data.eventDate)}`;
  if (!data.paid) return `Vi har fået din tilmelding til ${what}. ${EVENT_NEXT_STEPS}`;
  const who = data.persons === 1 ? "1 person" : `${data.persons} personer`;
  return `Du er tilmeldt ${what}. Du har betalt ${formatPrice(data.paid.totalOere)} for ${who}.`;
}
