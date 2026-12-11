/**
 * The site's own address, without a trailing slash, for Stripe's success and
 * cancel pages, links in emails and the logo in emails.
 *
 * 1. NEXT_PUBLIC_SITE_URL when it is set (the real domain, set in Vercel).
 * 2. Otherwise Vercel's own production address for the project, so payments
 *    and emails never point at localhost when the variable is forgotten.
 * 3. Otherwise localhost, for development.
 */
export function siteOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}
