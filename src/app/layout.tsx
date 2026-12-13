import type { Metadata, Viewport } from "next";
import { getSiteSettings } from "@/lib/cms";
import { Figtree } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { site } from "@/lib/site";
import { siteOrigin } from "@/lib/site-url";

const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-brand",
  display: "swap",
});

const siteUrl = siteOrigin();

/** The browser tab's name and the default description follow "Navn" and "Kort beskrivelse" in the Studio. */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings().catch(() => null);
  const name = settings?.name?.trim() || site.name;
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: name,
      template: `%s | ${name}`,
    },
    description: settings?.tagline?.trim() || site.tagline,
    openGraph: {
      type: "website",
      locale: "da_DK",
      siteName: name,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#fafaf8",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="da" className={`${figtree.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">
        <a
          href="#indhold"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Spring til indhold
        </a>
        <Header />
        <main id="indhold" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
