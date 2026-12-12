/**
 * Next.js calls onRequestError for every error thrown while the server renders
 * a page, runs a route handler or a server action. Each one is mailed to
 * ALERT_EMAIL (at most one such mail a day, see alertAdmin), so a broken page
 * or a CMS outage does not go unnoticed. Node.js runtime only: the mail helper
 * needs Node.
 */
export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: { routePath: string; routeType: string },
): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { alertAdmin } = await import("./lib/resend");
  const path = request.path.split("?")[0];
  await alertAdmin("server-error", `Serverfejl på ${path} (${context.routeType}, ${context.routePath})`, error);
}
