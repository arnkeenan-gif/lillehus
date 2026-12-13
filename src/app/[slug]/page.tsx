import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage } from "@/lib/cms";
import { pageMetadata } from "@/components/cms/metadata";
import { Sections } from "@/components/sections/render";

/*
  Any page Kristine creates herself under "Andre sider" in the Studio, at
  /<its address>. The built-in pages (om-os, fryser, kager and the rest)
  have their own folders in src/app, which Next.js matches before this one.
  Until 13 December a new page got a menu and footer link but answered
  "Siden findes ikke".
*/

type Props = { params: Promise<{ slug: string }> };

const VALID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function load(slug: string) {
  if (!VALID.test(slug) || slug === "forside") return null;
  const page = await getPage(slug);
  return page && !page.hidden ? page : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await load(slug);
  return page ? pageMetadata(page, page.title) : {};
}

export default async function CmsPage({ params }: Props) {
  const { slug } = await params;
  const page = await load(slug);
  if (!page) notFound();
  return <Sections page={page} />;
}
