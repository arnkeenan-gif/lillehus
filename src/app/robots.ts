import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-url";

/** Search engines may read every public page; the Studio, checkout steps and API stay out. */
export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/studio", "/api/", "/bagvaerk/kasse", "/bagvaerk/tak", "/arrangementer/tak"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
