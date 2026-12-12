import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { OrderDetails } from "@/lib/cart-order";
import { formatPrice } from "@/lib/format";
import { formatDayDate, pickupTimeText } from "@/lib/ordering/dates";
import { site } from "@/lib/site";
import { siteOrigin } from "@/lib/site-url";

/*
  The baking list as an A4 PDF that Kristine can print: attached to her order
  email. When and where first, then who, then the lines with big quantities
  and a "Pakket" box to tick in the bakery, then the total and the customer's
  message. Built with pdf-lib's standard Helvetica (Danish letters included),
  so nothing has to be installed on the server. Long orders run onto more
  pages with the table header repeated.
*/

const A4: [number, number] = [595.28, 841.89];
const M = 48; // page margin
const W = A4[0] - M * 2;

const INK = rgb(0.114, 0.114, 0.106);
const INK2 = rgb(0.239, 0.239, 0.224);
const MUTED = rgb(0.384, 0.388, 0.376);
const LINE = rgb(0.851, 0.843, 0.816);
const RUST = rgb(0.663, 0.322, 0.169);
const TINT = rgb(0.961, 0.914, 0.882);

/** Helvetica in a PDF knows Latin-1: æ, ø, å and friends. Typographic marks become plain ones; anything else (emoji) is left out. */
const REPLACE: Record<string, string> = {
  "\u2013": "-",
  "\u2014": "-",
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2026": "...",
  "\u00A0": " ",
  "\u2009": " ",
  "\u202F": " ",
};
function clean(text: string): string {
  return text
    .replace(/[\u2013\u2014\u2018\u2019\u201C\u201D\u2026\u00A0\u2009\u202F]/g, (c) => REPLACE[c] ?? " ")
    .replace(/\r/g, "")
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/gu, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** Lines that fit `width` at `size`, breaking at spaces (and inside very long words). */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const paragraph of clean(text).split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
        continue;
      }
      if (line) out.push(line);
      let rest = word;
      while (font.widthOfTextAtSize(rest, size) > width && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    out.push(line);
  }
  return out;
}

function upperFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "bestilling-LH-2412-0417-2026-12-19.pdf" */
export function orderPdfFilename(order: OrderDetails): string {
  const safe = (s: string) => s.replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  return `bestilling-${safe(order.orderNo) || "ordre"}${order.pickupDate ? `-${order.pickupDate}` : ""}.pdf`;
}

async function loadLogo(doc: PDFDocument): Promise<PDFImage | null> {
  try {
    const res = await fetch(`${siteOrigin()}/images/pdf-logo.png`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    return await doc.embedPng(new Uint8Array(await res.arrayBuffer()));
  } catch {
    return null;
  }
}

export async function buildOrderPdf(order: OrderDetails, address: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Bagesedel ${order.orderNo}`);
  doc.setAuthor(site.name);
  doc.setLanguage("da-DK");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await loadLogo(doc);

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;

  const text = (s: string, x: number, yy: number, size: number, font = regular, color = INK) =>
    page.drawText(clean(s), { x, y: yy, size, font, color });
  const right = (s: string, xRight: number, yy: number, size: number, font = regular, color = INK) =>
    text(s, xRight - font.widthOfTextAtSize(clean(s), size), yy, size, font, color);
  const rule = (yy: number, color = LINE, thickness = 0.8) =>
    page.drawLine({ start: { x: M, y: yy }, end: { x: M + W, y: yy }, thickness, color });

  const newPage = () => {
    page = doc.addPage(A4);
    pages.push(page);
    y = A4[1] - M;
  };

  // Table columns: quantity, item, price, a box to tick when packed.
  const COL_QTY = M;
  const COL_ITEM = M + 52;
  const COL_PRICE_RIGHT = M + W - 56;
  const COL_BOX = M + W - 16;
  const ITEM_WIDTH = COL_PRICE_RIGHT - 80 - COL_ITEM;

  const tableHeader = () => {
    text("Antal", COL_QTY, y, 9, bold, MUTED);
    text("Vare", COL_ITEM, y, 9, bold, MUTED);
    right("Pris", COL_PRICE_RIGHT, y, 9, bold, MUTED);
    right("Pakket", M + W, y, 9, bold, MUTED);
    y -= 8;
    rule(y, INK, 1);
    y -= 18;
  };
  const ensure = (space: number, inTable = false) => {
    if (y - space >= M + 36) return;
    newPage();
    text(`Bagesedel ${order.orderNo}, fortsat`, M, y, 10, bold, MUTED);
    y -= 26;
    if (inTable) tableHeader();
  };

  newPage();

  // Header: logo and order number.
  if (logo) {
    const h = 58;
    const w = (logo.width / logo.height) * h;
    page.drawImage(logo, { x: M, y: y - h, width: w, height: h });
  }
  right(site.name, M + W, y - 12, 11, bold, INK);
  right(`Ordre ${order.orderNo}`, M + W, y - 28, 11, regular, INK2);
  right("Betalt online", M + W, y - 43, 9, regular, MUTED);
  y -= logo ? 86 : 50;

  text("Bagesedel", M, y, 28, bold, INK);
  y -= 22;

  // When and where, in the shop's tinted box.
  const day = order.pickupDate ? upperFirst(formatDayDate(order.pickupDate, { year: true })) : "Dag ikke oplyst";
  const time = pickupTimeText(order.pickupFrom, order.pickupTo);
  const place = order.locationName || "Sted ikke oplyst";
  const addressLines = address ? wrap(address, regular, 11, W - 32) : [];
  const boxH = 30 + 22 + (time ? 16 : 0) + 18 + addressLines.length * 14 + 10;
  page.drawRectangle({ x: M, y: y - boxH, width: W, height: boxH, color: TINT });
  page.drawRectangle({ x: M, y: y - boxH, width: 4, height: boxH, color: RUST });
  let by = y - 22;
  text("AFHENTNING", M + 18, by, 8.5, bold, RUST);
  by -= 24;
  text(day, M + 18, by, 18, bold, INK);
  if (time) {
    by -= 17;
    text(upperFirst(time), M + 18, by, 12, regular, INK2);
  }
  by -= 19;
  text(place, M + 18, by, 12, bold, INK);
  for (const line of addressLines) {
    by -= 14;
    text(line, M + 18, by, 11, regular, INK2);
  }
  y -= boxH + 26;

  // Customer.
  const colW = W / 3;
  const contact: [string, string][] = [
    ["Navn", order.customerName || "Ikke oplyst"],
    ["Telefon", order.phone || "Ikke oplyst"],
    ["E-mail", order.email || "Ikke oplyst"],
  ];
  contact.forEach(([label, value], i) => {
    const x = M + i * colW;
    text(label, x, y, 8.5, bold, MUTED);
    const lines = wrap(value, regular, 11, colW - 12);
    lines.slice(0, 2).forEach((l, j) => text(l, x, y - 15 - j * 13, 11, regular, INK));
  });
  y -= 50;

  // The lines.
  tableHeader();
  for (const line of order.lines) {
    const nameLines = wrap(line.name, bold, 12, ITEM_WIDTH);
    const optionLines = line.options.flatMap((o) => wrap(o, regular, 9.5, ITEM_WIDTH));
    const rowH = Math.max(22, nameLines.length * 15 + optionLines.length * 12.5) + 10;
    ensure(rowH + 4, true);
    const top = y;
    text(String(line.qty), COL_QTY, top - 3, 18, bold, INK);
    nameLines.forEach((l, i) => text(l, COL_ITEM, top - i * 15, 12, bold, INK));
    optionLines.forEach((l, i) => text(l, COL_ITEM, top - nameLines.length * 15 - i * 12.5 + 1, 9.5, regular, INK2));
    right(formatPrice(line.totalOere), COL_PRICE_RIGHT, top, 11, regular, INK);
    page.drawRectangle({ x: COL_BOX, y: top - 3, width: 13, height: 13, borderColor: INK2, borderWidth: 1 });
    y -= rowH;
    rule(y + 6);
    y -= 12;
  }

  // Total.
  ensure(40);
  y -= 2;
  text("I alt, betalt", COL_ITEM, y, 13, bold, INK);
  right(formatPrice(order.totalOere), COL_PRICE_RIGHT, y, 13, bold, INK);
  y -= 34;

  // The customer's message.
  if (order.note?.trim()) {
    const noteLines = wrap(order.note, regular, 11, W - 32);
    const noteH = 28 + noteLines.length * 14 + 10;
    ensure(noteH + 10);
    page.drawRectangle({ x: M, y: y - noteH, width: W, height: noteH, borderColor: LINE, borderWidth: 1 });
    text("BESKED FRA KUNDEN", M + 16, y - 20, 8.5, bold, RUST);
    noteLines.forEach((l, i) => text(l, M + 16, y - 38 - i * 14, 11, regular, INK));
    y -= noteH + 20;
  }

  // Footer on every page.
  const footer = `${site.name}  ·  ${site.address.street}, ${site.address.postalCode} ${site.address.city}  ·  Tlf. ${site.phone}  ·  CVR ${site.cvr}`;
  pages.forEach((p, i) => {
    page = p;
    rule(M + 14, LINE, 0.6);
    text(footer, M, M, 8, regular, MUTED);
    right(`Side ${i + 1} af ${pages.length}`, M + W, M, 8, regular, MUTED);
  });

  return doc.save();
}
