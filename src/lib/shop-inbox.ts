import { getSiteSettings } from "@/lib/cms";
import { EMAIL_TO } from "@/lib/resend";
import { applyStudioContact } from "@/lib/site";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Where the shop's own mail goes: baking lists, bookings, requests and
 * messages. Kristine sets it in the Studio (Kontakt, logo og besked, "hvilken
 * mail bestillingerne sendes til"); without a valid address there, EMAIL_TO.
 *
 * Every sender awaits this before it builds its mails, so it also brings in
 * the Studio's name, phone, e-mail, address and CVR for the mails and the
 * order PDF.
 */
export async function shopInbox(): Promise<string> {
  try {
    const settings = await getSiteSettings();
    applyStudioContact(settings);
    const address = settings.orderEmailTo?.trim();
    if (address && EMAIL.test(address)) return address;
  } catch (err) {
    console.error("[mail] kunne ikke læse modtageradressen fra Studio, bruger EMAIL_TO", err);
  }
  return EMAIL_TO;
}
