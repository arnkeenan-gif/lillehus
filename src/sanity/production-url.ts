/**
 * Where a document shows on the site, for "Åbn forhåndsvisning" in the Studio's
 * document menu. The Studio lives on the site itself (/studio), so the address
 * is the Studio's own origin plus the page's path.
 */
import type { DocumentPluginOptions, SanityDocumentLike } from "sanity";
import { FORSIDE_ID } from "./schemas/constants";

function slugOf(doc: SanityDocumentLike): string | undefined {
  const slug = (doc as { slug?: { current?: string } }).slug?.current;
  return slug || undefined;
}

export function pathFor(doc: SanityDocumentLike): string | undefined {
  const slug = slugOf(doc);
  switch (doc._type) {
    case "page":
      if (doc._id.replace(/^drafts\./, "") === FORSIDE_ID || slug === "forside") return "/";
      return slug ? `/${slug}` : undefined;
    case "product":
      return slug ? `/bagvaerk/vare/${slug}` : "/bagvaerk";
    case "cake":
      return slug ? `/kager/${slug}` : "/kager";
    case "event":
      return slug ? `/arrangementer/${slug}` : "/arrangementer";
    case "eventCategory":
      return slug ? `/arrangementer/kategori/${slug}` : "/arrangementer";
    case "productCategory":
    case "pickupLocation":
    case "shopSettings":
      return "/bagvaerk";
    case "pizzaSettings":
      return "/pizza";
    case "hours":
      return "/aabningstider";
    case "faqItem":
      return "/faq";
    default:
      return "/";
  }
}

export const productionUrl: DocumentPluginOptions["productionUrl"] = async (prev, { document }) => {
  const path = pathFor(document);
  if (!path || typeof window === "undefined") return prev;
  return new URL(path, window.location.origin).toString();
};
