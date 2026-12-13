import siteJson from "@content/site.json";

export type SiteConfig = typeof siteJson;
export type SiteLocation = SiteConfig["locations"][number];

/**
 * Facts about the business. Starts from content/site.json; on the server
 * applyStudioContact() copies in what Kristine has written in the Studio, so
 * mails, the order PDF and messages follow her edits.
 */
export const site: SiteConfig = siteJson;

/** The contact details from the Studio (Kontakt, logo og besked), where she filled them in. */
export interface StudioContact {
  name?: string;
  tagline?: string;
  phone?: string;
  phoneHref?: string;
  email?: string;
  cvr?: string;
  address?: { street?: string; postalCode?: string; city?: string; country?: string };
  social?: { facebook?: string; instagram?: string };
}

/** Copies the Studio's contact details into `site`. Empty fields keep the value already there. */
export function applyStudioContact(studio: StudioContact): void {
  const text = (value: string | undefined, fallback: string) => (value && value.trim() ? value.trim() : fallback);
  site.name = text(studio.name, site.name);
  site.tagline = text(studio.tagline, site.tagline);
  site.phone = text(studio.phone, site.phone);
  site.phoneHref = text(studio.phoneHref, site.phoneHref);
  site.email = text(studio.email, site.email);
  site.cvr = text(studio.cvr, site.cvr);
  if (studio.address) {
    site.address = {
      ...site.address,
      street: text(studio.address.street, site.address.street),
      postalCode: text(studio.address.postalCode, site.address.postalCode),
      city: text(studio.address.city, site.address.city),
      country: text(studio.address.country, site.address.country),
    };
  }
  if (studio.social) {
    site.social = {
      ...site.social,
      facebook: text(studio.social.facebook, site.social.facebook),
      instagram: text(studio.social.instagram, site.social.instagram),
    };
  }
}

/** Main navigation. Keep to one line at desktop; seven short Danish labels. */
export const NAV = [
  { href: "/bagvaerk", label: "Bageri" },
  { href: "/kager", label: "Kager" },
  { href: "/pizza", label: "Pizzavogn" },
  { href: "/arrangementer", label: "Arrangementer" },
  { href: "/find-os", label: "Find os" },
  { href: "/om-os", label: "Om os" },
  { href: "/kontakt", label: "Kontakt" },
] as const;

/** Secondary links for the footer. */
export const FOOTER_LINKS = [
  { href: "/levering", label: "Levering" },
  { href: "/firmaaftaler", label: "Firmaaftaler" },
  { href: "/faq", label: "Spørgsmål og svar" },
  { href: "/handelsbetingelser", label: "Handelsbetingelser" },
  { href: "/privatlivspolitik", label: "Privatlivspolitik" },
] as const;

export function fullAddress(): string {
  const a = site.address;
  return `${a.street}, ${a.postalCode} ${a.city}`;
}
