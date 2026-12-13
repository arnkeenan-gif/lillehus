/**
 * Called by the Studio right after Kristine presses Publicér (see
 * src/sanity/actions/refresh-site.ts), so her change is on the site within
 * seconds instead of after the next 15-second refresh, and the first reload
 * already shows it.
 *
 * No secret is needed: the request names a document, and the cache is only
 * cleared when that document was published within the last few minutes. A
 * stranger can at most make the site fetch fresh data right after a real
 * edit, which is harmless. (The signed Sanity webhook in ../route.ts still
 * works too, if it is ever set up.)
 */
import { revalidatePath, revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { getClient } from "@/sanity/lib/client";
import { isSanityConfigured } from "@/sanity/env";

/** Every cache tag the site reads Sanity with; one publish can change what several of them show. */
const ALL_TAGS = [
  "siteSettings",
  "hours",
  "shopSettings",
  "pizzaSettings",
  "page",
  "product",
  "productCategory",
  "cake",
  "pickupLocation",
  "event",
  "eventCategory",
  "faqItem",
  "instagramPost",
];

const RECENT_MS = 5 * 60 * 1000;
let lastRefresh = 0;

export async function POST(req: NextRequest) {
  if (!isSanityConfigured) return NextResponse.json({ refreshed: false }, { status: 503 });

  let id = "";
  try {
    const body = (await req.json()) as { id?: unknown };
    id = typeof body?.id === "string" ? body.id.replace(/^drafts\./, "") : "";
  } catch {
    id = "";
  }
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(id)) return NextResponse.json({ refreshed: false }, { status: 400 });

  try {
    const doc = await getClient()
      .withConfig({ useCdn: false })
      .fetch<{ _updatedAt?: string } | null>(`*[_id == $id][0]{_updatedAt}`, { id }, { cache: "no-store" });
    const updated = doc?._updatedAt ? Date.parse(doc._updatedAt) : NaN;
    if (!Number.isFinite(updated) || Date.now() - updated > RECENT_MS) {
      return NextResponse.json({ refreshed: false }, { status: 409 });
    }
    // The Studio asks a few times in a row; one refresh a second is plenty.
    if (Date.now() - lastRefresh < 1000) return NextResponse.json({ refreshed: true, throttled: true });
    lastRefresh = Date.now();

    for (const tag of ALL_TAGS) revalidateTag(tag, { expire: 0 });
    revalidatePath("/", "layout");
    return NextResponse.json({ refreshed: true });
  } catch (error) {
    console.error("[revalidate/studio] kunne ikke opdatere siden", error);
    return NextResponse.json({ refreshed: false }, { status: 500 });
  }
}
