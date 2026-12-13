import type { DocumentActionComponent } from "sanity";

/**
 * Asks the site to show a just-published change right away (see
 * src/app/api/revalidate/studio/route.ts). Publishing finishes a moment after
 * the click, and Sanity's CDN a moment after that, so it asks three times.
 * Fails silently: at worst the change shows after the site's own 15-second
 * refresh, as before.
 */
function refreshSite(id: string) {
  for (const delay of [1500, 5000, 12000]) {
    window.setTimeout(() => {
      fetch("/api/revalidate/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        keepalive: true,
      }).catch(() => undefined);
    }, delay);
  }
}

/** Wraps Studio's own Publicér button: it publishes exactly as before, then refreshes the site. Nothing changes on screen. */
export function withSiteRefresh(original: DocumentActionComponent): DocumentActionComponent {
  const Wrapped: DocumentActionComponent = (props) => {
    const description = original(props);
    if (!description) return description;
    const { onHandle } = description;
    return {
      ...description,
      onHandle: () => {
        onHandle?.();
        refreshSite(props.id);
      },
    };
  };
  Wrapped.action = original.action;
  Wrapped.displayName = original.displayName;
  return Wrapped;
}
