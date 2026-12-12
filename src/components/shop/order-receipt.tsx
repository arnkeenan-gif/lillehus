import Image from "next/image";
import { Bread, Cake, CalendarPlus, CheckCircle, MapPin } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { ClearCart } from "@/components/shop/clear-cart";
import { PrintButton } from "@/components/shop/print-button";
import { isOptimizable } from "@/components/shop/product-photo";
import { cn } from "@/lib/cn";
import type { CmsImage, SiteSettings } from "@/lib/cms";
import type { OrderDetails } from "@/lib/cart-order";
import { formatPrice } from "@/lib/format";
import { addDays, formatDayDate, normalizeClock, pickupTimeText } from "@/lib/ordering/dates";

function upperFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The first name for the greeting, when it looks like one. */
function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}][\p{L}'-]{0,29}$/u.test(first) ? first : "";
}

/** "9.00" to "090000", for calendar links. */
function calendarClock(clock: string): string {
  const [h, m] = clock.split(".");
  return `${h.padStart(2, "0")}${(m ?? "00").padStart(2, "0")}00`;
}

/** A Google Calendar event for the pickup: with the time window when there is one, otherwise all day. */
function calendarUrl(order: OrderDetails, place: string, address: string, shopName: string): string | null {
  if (!order.pickupDate) return null;
  const day = order.pickupDate.replace(/-/g, "");
  const from = normalizeClock(order.pickupFrom);
  const to = normalizeClock(order.pickupTo);
  let dates: string;
  if (from) {
    const end = to || `${Number(from.split(".")[0]) + 1}.${from.split(".")[1]}`;
    dates = `${day}T${calendarClock(from)}/${day}T${calendarClock(end)}`;
  } else {
    dates = `${day}/${addDays(order.pickupDate, 1).replace(/-/g, "")}`;
  }
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Hent bestilling hos ${shopName}`,
    dates,
    ctz: "Europe/Copenhagen",
    details: `Ordre ${order.orderNo}: ${order.lines.map((l) => `${l.qty} x ${l.name}`).join(", ")}`,
    location: address ? `${place}, ${address}` : place,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** The small square photo beside each line of the order. */
function Photo({ image, alt, sizes, className }: { image: CmsImage; alt?: string; sizes: string; className?: string }) {
  const position = image.hotspot ? `${Math.round(image.hotspot.x * 100)}% ${Math.round(image.hotspot.y * 100)}%` : "50% 50%";
  return (
    <Image
      src={image.src}
      alt={alt ?? image.alt}
      fill
      sizes={sizes}
      className={cn("object-cover", className)}
      style={{ objectPosition: position }}
      placeholder={image.lqip ? "blur" : "empty"}
      blurDataURL={image.lqip}
      unoptimized={!isOptimizable(image.src)}
    />
  );
}

/**
 * The order confirmation after Stripe. On a computer: the thank-you, when
 * and where to fetch it (with directions and a calendar link), what happens
 * next and how to reach the bakery on the left; the order with a picture of
 * every item on the right. On a phone the same, one under the
 * other. Prints cleanly on one A4 page without the photos.
 */
export function OrderReceipt({
  order,
  address,
  mapsUrl,
  settings,
  linePhotos,
}: {
  order: OrderDetails;
  address: string;
  mapsUrl?: string;
  settings: SiteSettings;
  linePhotos: (CmsImage | undefined)[];
}) {
  const day = order.pickupDate ? formatDayDate(order.pickupDate, { year: true }) : "";
  const shortDay = order.pickupDate ? formatDayDate(order.pickupDate) : "den valgte dag";
  const time = pickupTimeText(order.pickupFrom, order.pickupTo);
  const place = order.locationName || "Det valgte afhentningssted";
  const name = firstName(order.customerName);
  const directions = mapsUrl || (address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : "");
  const calendar = calendarUrl(order, place, address, settings.name);
  const showSubtotal = order.subtotalOere > 0 && order.subtotalOere !== order.totalOere;

  const steps = [
    order.email
      ? `Vi har sendt en ordrebekræftelse til ${order.email}. Kan du ikke finde den, så kig i spam.`
      : "Gem gerne ordrenummeret, du finder det ved din bestilling.",
    `Vi bager din bestilling frisk til ${shortDay}.`,
    `Du henter den ${time ? `${time} ` : ""}på ${place}. Sig dit navn eller ordrenummeret ${order.orderNo}.`,
  ];

  return (
    <Section className="print:py-0">
      <Container className="print:max-w-none print:px-0">
        <ClearCart />
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-x-16 lg:gap-y-0 print:block">
          {/* Left on a computer, first on a phone: thanks, pickup, what happens next. */}
          <div className="lg:col-span-7">
            <p className="flex items-center gap-2 font-semibold text-rust print:text-[#000]">
              <CheckCircle size={26} weight="fill" aria-hidden="true" />
              Betalingen er gået igennem
            </p>
            <h1 className="mt-4 max-w-[18ch] text-balance text-display font-semibold tracking-tight text-ink print:text-2xl">
              {name ? `Tak for din bestilling, ${name}` : "Tak for din bestilling"}
            </h1>
            <p className="mt-5 max-w-[44ch] text-lead text-ink-2 print:mt-3 print:text-base print:text-[#000]">
              Din bestilling er på plads, og vi glæder os til at se dig.
            </p>

            <div className="mt-10 rounded-md border-l-4 border-rust bg-rust-tint p-6 sm:p-8 print:mt-6 print:border print:border-[#000] print:bg-transparent print:p-4">
              <p className="text-sm text-ink-2 print:text-[#000]">Du henter din bestilling</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl print:text-xl">
                {day ? upperFirst(day) : "På den dag, du valgte"}
              </p>
              {time ? <p className="tnum mt-1 text-lg text-ink-2 print:text-base print:text-[#000]">{upperFirst(time)}</p> : null}
              <p className="mt-4 font-semibold text-ink">{place}</p>
              {address ? <p className="text-ink-2 print:text-[#000]">{address}</p> : null}
              {directions || calendar ? (
                <div className="no-print mt-6 flex flex-wrap gap-3">
                  {directions ? (
                    <Button href={directions} target="_blank" rel="noreferrer">
                      <MapPin size={20} aria-hidden="true" />
                      Find vej
                    </Button>
                  ) : null}
                  {calendar ? (
                    <Button href={calendar} target="_blank" rel="noreferrer" variant="secondary">
                      <CalendarPlus size={20} aria-hidden="true" />
                      Gem i kalender
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <h2 className="mt-12 text-title font-semibold text-ink print:mt-6 print:text-lg">Det sker nu</h2>
            <ol className="mt-5 space-y-4 print:mt-3 print:space-y-1">
              {steps.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="tnum flex size-7 shrink-0 items-center justify-center rounded-full bg-rust text-sm font-semibold text-white print:border print:border-[#000] print:bg-transparent print:text-[#000]"
                  >
                    {i + 1}
                  </span>
                  <span className="max-w-[52ch] pt-0.5 text-ink-2 print:text-[#000]">{step}</span>
                </li>
              ))}
            </ol>

          </div>

          {/* Right: the order, with a picture of every item. */}
          <aside className="lg:col-span-5 lg:row-span-2 print:mt-6">
            <div className="lg:sticky lg:top-28">
              <div className="rounded-md border border-line bg-white p-6 sm:p-7 print:border-0 print:p-0">
                <h2 className="text-title font-semibold text-ink print:text-lg">Din bestilling</h2>
                <ul className="mt-4 divide-y divide-line print:divide-[#000]">
                  {order.lines.map((line, i) => {
                    const photo = linePhotos[i];
                    return (
                      <li key={i} className="flex items-start gap-4 py-4 print:py-2">
                        <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-paper-2 print:hidden">
                          {photo ? (
                            <Photo image={photo} alt="" sizes="64px" />
                          ) : (
                            <span className="flex size-full items-center justify-center text-muted">
                              {line.kind === "cake" ? <Cake size={28} aria-hidden="true" /> : <Bread size={28} aria-hidden="true" />}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-ink">
                            <span className="tnum">{line.qty} ×</span> {line.name}
                          </span>
                          {line.options.length > 0 ? (
                            <span className="mt-1 block text-sm text-ink-2 print:text-[#000]">{line.options.join(". ")}</span>
                          ) : null}
                        </span>
                        <span className="tnum shrink-0 text-ink">{formatPrice(line.totalOere)}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="border-t border-line pt-4 print:border-[#000]">
                  {showSubtotal ? (
                    <p className="tnum flex justify-between text-ink-2">
                      <span>Varer</span>
                      <span>{formatPrice(order.subtotalOere)}</span>
                    </p>
                  ) : null}
                  <p className="tnum mt-1 flex justify-between text-lg font-semibold text-ink">
                    <span>I alt, betalt</span>
                    <span>{formatPrice(order.totalOere)}</span>
                  </p>
                  <p className="mt-2 text-sm text-muted print:text-[#000]">
                    Ordrenummer <span className="tnum">{order.orderNo}</span>. Priserne er inkl. moms.
                  </p>
                </div>
                {order.note ? (
                  <div className="mt-6 rounded-md bg-paper-2 p-4 print:bg-transparent print:p-0">
                    <p className="text-sm text-muted print:text-[#000]">Din besked til os</p>
                    <p className="mt-1 whitespace-pre-line text-ink">{order.note}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </aside>

          {/* Under the left column on a computer, after the order on a phone: how to reach the bakery. */}
          <div className="border-t border-line pt-8 lg:col-span-7 lg:mt-12 print:hidden">
            <p className="font-semibold text-ink">Skal du ændre noget?</p>
            <p className="mt-2 max-w-[52ch] text-ink-2">
              Ring på{" "}
              <a href={`tel:${settings.phoneHref}`} className="tnum text-rust underline underline-offset-4 hover:text-rust-deep">
                {settings.phone}
              </a>{" "}
              eller skriv til{" "}
              <a href={`mailto:${settings.email}`} className="text-rust underline underline-offset-4 hover:text-rust-deep">
                {settings.email}
              </a>
              , så finder vi ud af det.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <PrintButton />
              <Button href="/bagvaerk" variant="secondary">
                Tilbage til bagværket
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
