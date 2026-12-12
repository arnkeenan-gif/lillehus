import type { OrderingSettings } from "@/lib/cms/ordering-types";
import { addDays, formatDayDate } from "@/lib/ordering/dates";

/**
 * The notice the bagværk page shows for "Ferie og lukket", from today until
 * the last closed day; null outside that time. Kristine's own message wins.
 *   Before: "Vi holder ferie fra onsdag den 23. december til og med tirsdag den 19. januar.
 *            Du kan bestille til afhentning igen fra onsdag den 20. januar."
 *   During: "Vi holder ferie til og med tirsdag den 19. januar. Du kan bestille ..."
 */
export function holidayNotice(holiday: OrderingSettings["holiday"], today: string): string | null {
  if (!holiday || today > holiday.to) return null;
  if (holiday.message) return holiday.message;
  const back = `Du kan bestille til afhentning igen fra ${formatDayDate(addDays(holiday.to, 1))}.`;
  if (today >= holiday.from) return `Vi holder ferie til og med ${formatDayDate(holiday.to)}. ${back}`;
  return `Vi holder ferie fra ${formatDayDate(holiday.from)} til og med ${formatDayDate(holiday.to)}. ${back}`;
}
