import type { MetadataRoute } from "next";
import { getBakeryProducts, getCakeProducts, getEvents, getPages } from "@/lib/cms";
import { siteOrigin } from "@/lib/site-url";

/** Rebuilt at most once an hour, so new products, cakes and events reach Google. */
export const revalidate = 3600;

const PAGES = [
  "",
  "/bagvaerk",
  "/kager",
  "/fryser",
  "/pizza",
  "/arrangementer",
  "/find-os",
  "/om-os",
  "/kontakt",
  "/firmaaftaler",
  "/levering",
  "/faq",
  "/handelsbetingelser",
  "/privatlivspolitik",
];

/** Every public page, product, cake and coming event, for search engines. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();
  const [products, cakes, events, pages] = await Promise.all([
    getBakeryProducts().catch(() => []),
    getCakeProducts().catch(() => []),
    getEvents().catch(() => []),
    getPages().catch(() => []),
  ]);
  // Pages Kristine created herself in the Studio (shown by src/app/[slug]).
  const ownPages = pages
    .filter((p) => !p.hidden && p.slug !== "forside" && !PAGES.includes(`/${p.slug}`))
    .map((p) => `/${p.slug}`);
  return [
    ...[...PAGES, ...ownPages].map((path) => ({ url: `${origin}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.7 })),
    ...products.map((p) => ({ url: `${origin}/bagvaerk/vare/${p.id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...cakes.map((c) => ({ url: `${origin}/kager/${c.id}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...events.map((e) => ({ url: `${origin}/arrangementer/${e.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
