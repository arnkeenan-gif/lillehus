import {
  Body,
  Button,
  Container,
  Font,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { site } from "@/lib/site";
import { siteOrigin } from "@/lib/site-url";

/*
  Shared shell for every email the site sends, made to look like the site:
  the rust band with the white hand-drawn logo (the site's one colour moment),
  Figtree, ink on white, hairlines, and the practical facts in the footer.
  Built from tables by React Email, so it holds up in Gmail, Outlook and
  Apple Mail, on phones too. Without images the band still reads: the logo's
  alt text is the name in white.
*/

const FONT_STACK = "Figtree, Helvetica, Arial, sans-serif";
const FIGTREE_WOFF2 = "https://fonts.gstatic.com/s/figtree/v9/_Xms-HUzqDCFdgfMm4S9DaRvzig.woff2";

/** The site's palette, from src/app/globals.css. */
export const colors = {
  paper: "#fafaf8",
  paper2: "#f1f0ec",
  line: "#d9d7d0",
  ink: "#1d1d1b",
  ink2: "#3d3d39",
  muted: "#626360",
  rust: "#a9522b",
  rustTint: "#f5e9e1",
  white: "#ffffff",
} as const;

export const emailStyles = {
  body: { backgroundColor: colors.paper, fontFamily: FONT_STACK, color: colors.ink, margin: 0, padding: "32px 12px" },
  container: { maxWidth: 600, margin: "0 auto" },
  band: { backgroundColor: colors.rust, borderRadius: "6px 6px 0 0", padding: "28px 24px 24px", textAlign: "center" as const },
  card: {
    backgroundColor: colors.white,
    border: `1px solid ${colors.line}`,
    borderTop: "none",
    borderRadius: "0 0 6px 6px",
    padding: "36px 32px 32px",
  },
  heading: { fontFamily: FONT_STACK, fontSize: 28, lineHeight: "1.2", fontWeight: 600, color: colors.ink, margin: "0 0 20px", letterSpacing: "-0.02em" },
  h2: { fontFamily: FONT_STACK, fontSize: 18, lineHeight: "1.3", fontWeight: 600, color: colors.ink, margin: "32px 0 8px" },
  text: { fontFamily: FONT_STACK, fontSize: 16, lineHeight: "1.6", color: colors.ink2, margin: "0 0 14px" },
  small: { fontFamily: FONT_STACK, fontSize: 14, lineHeight: "1.5", color: colors.muted, margin: "0 0 6px" },
  label: { fontFamily: FONT_STACK, fontSize: 14, color: colors.muted, margin: "14px 0 2px" },
  value: { fontFamily: FONT_STACK, fontSize: 16, lineHeight: "1.5", color: colors.ink, margin: 0 },
  hr: { borderColor: colors.line, borderTop: `1px solid ${colors.line}`, margin: "28px 0" },
  link: { color: colors.rust, textDecoration: "underline" },
  tnum: { fontVariantNumeric: "tabular-nums" as const },
  footer: { padding: "24px 16px 0", textAlign: "center" as const },
  footerText: { fontFamily: FONT_STACK, fontSize: 13, lineHeight: "1.6", color: colors.muted, margin: "0 0 4px" },
  footerLink: { color: colors.muted, textDecoration: "underline" },
} as const;

/** "detlillehuspaalandet.net" from the site's address, for the footer. */
function displayHost(origin: string): string {
  try {
    return new URL(origin).host.replace(/^www\./, "");
  } catch {
    return origin;
  }
}

export function EmailLayout({
  preview,
  title,
  children,
}: {
  preview: string;
  title: string;
  children: React.ReactNode;
}) {
  const origin = siteOrigin();
  return (
    <Html lang="da">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light" />
        <Font fontFamily="Figtree" fallbackFontFamily={["Helvetica", "Arial"]} webFont={{ url: FIGTREE_WOFF2, format: "woff2" }} fontWeight={400} fontStyle="normal" />
        <Font fontFamily="Figtree" fallbackFontFamily={["Helvetica", "Arial"]} webFont={{ url: FIGTREE_WOFF2, format: "woff2" }} fontWeight={600} fontStyle="normal" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={emailStyles.band}>
            <Link href={origin}>
              <Img
                src={`${origin}/images/email-logo-light.png`}
                width={150}
                height={126}
                alt={site.name}
                style={{ display: "block", margin: "0 auto", border: 0, color: colors.white, fontFamily: FONT_STACK, fontSize: 18, fontWeight: 600 }}
              />
            </Link>
          </Section>
          <Section style={emailStyles.card}>
            <Heading as="h1" style={emailStyles.heading}>
              {title}
            </Heading>
            {children}
          </Section>
          <Section style={emailStyles.footer}>
            <Text style={{ ...emailStyles.footerText, color: colors.ink, fontWeight: 600 }}>{site.name}</Text>
            <Text style={emailStyles.footerText}>
              {site.address.street}, {site.address.postalCode} {site.address.city}
            </Text>
            <Text style={emailStyles.footerText}>
              <Link href={`tel:${site.phoneHref}`} style={emailStyles.footerLink}>
                {site.phone}
              </Link>
              {"  ·  "}
              <Link href={`mailto:${site.email}`} style={emailStyles.footerLink}>
                {site.email}
              </Link>
            </Text>
            <Text style={emailStyles.footerText}>
              <Link href={origin} style={emailStyles.footerLink}>
                {displayHost(origin)}
              </Link>
              {"  ·  "}
              <Link href={site.social.facebook} style={emailStyles.footerLink}>
                Facebook
              </Link>
              {"  ·  "}
              <Link href={site.social.instagram} style={emailStyles.footerLink}>
                Instagram
              </Link>
            </Text>
            <Text style={{ ...emailStyles.footerText, marginTop: 8 }}>CVR {site.cvr}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/**
 * The first name for "Hej ...", or "" when the name does not look like a
 * name. The forms are public and the copy goes to whatever address was typed,
 * so a customer copy never repeats free text a stranger could have written.
 */
export function greetingName(name: string | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}][\p{L}'-]{0,29}$/u.test(first) ? first : "";
}

/** "Hej Mette", or just "Hej". */
export function greeting(name: string | undefined): string {
  const first = greetingName(name);
  return first ? `Hej ${first}` : "Hej";
}

/** Keeps only the rows whose label is in `allowed`: the fixed choices, never free text. */
export function onlyRows<T extends readonly [string, unknown]>(rows: T[], allowed: readonly string[]): T[] {
  return rows.filter(([label]) => allowed.includes(label));
}

/** A label/value pair used in every order and booking email. */
export function EmailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <Text style={emailStyles.label}>{label}</Text>
      <Text style={emailStyles.value}>{value}</Text>
    </>
  );
}

/** The one rust button, like the site's primary button. */
export function EmailButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button
      href={href}
      style={{
        backgroundColor: colors.rust,
        color: colors.white,
        fontFamily: FONT_STACK,
        fontSize: 15,
        fontWeight: 600,
        textDecoration: "none",
        borderRadius: 4,
        padding: "12px 20px",
        display: "inline-block",
      }}
    >
      {children}
    </Button>
  );
}

/** The tinted box for what the reader must not miss: when and where. */
export function EmailPanel({ children }: { children: React.ReactNode }) {
  return (
    <Section style={{ backgroundColor: colors.rustTint, borderRadius: 6, padding: "20px 22px", margin: "8px 0 4px" }}>{children}</Section>
  );
}

/** "Kristine og Nicolas" under a customer email. */
export function EmailSignoff({ lines = ["Vi glæder os til at se dig.", "Kristine og Nicolas"] }: { lines?: string[] }) {
  return (
    <>
      <Hr style={emailStyles.hr} />
      {lines.map((l, i) => (
        <Text key={l} style={{ ...emailStyles.text, margin: i === lines.length - 1 ? 0 : "0 0 4px", color: i === lines.length - 1 ? colors.ink : colors.ink2 }}>
          {l}
        </Text>
      ))}
    </>
  );
}
