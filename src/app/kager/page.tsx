import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage } from "@/lib/cms";
import { pageMetadata } from "@/components/cms/metadata";
import { Sections } from "@/components/sections/render";

const SLUG = "kager";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getPage(SLUG), "Kager");
}

/** Rendered from the CMS page "kager": the sections Kristine ordered in the Studio, or the JSON fallback. */
export default async function KagerPage() {
  const page = await getPage(SLUG);
  if (!page || page.hidden) notFound();
  return <Sections page={page} />;
}
