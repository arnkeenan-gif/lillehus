/**
 * The menu on the left in the Studio, in plain words and in the order Kristine
 * uses it: the pages first, then what she sells and runs, then the facts that
 * rarely change. Everything she seldom touches sits under "Mere", so the
 * first screen stays short.
 */
import type { StructureResolver } from "sanity/structure";
import { EllipsisHorizontalIcon } from "@sanity/icons/EllipsisHorizontal";
import { SunIcon } from "@sanity/icons/Sun";
import { ClockIcon, CogIcon, DocumentsIcon, HelpCircleIcon, HomeIcon, ImagesIcon, TrolleyIcon } from "./icons";
import { orderingListItems, orderingSettingsItems } from "./desk/ordering";
import { eventListItems } from "./desk/events";
import { apiVersion } from "./env";
import { FORSIDE_ID } from "./schemas/constants";

export const structure: StructureResolver = (S) => {
  const [shopSettings] = orderingSettingsItems(S);
  const [pickupLocations, bakery, cakes] = orderingListItems(S);
  const [events] = eventListItems(S);

  return S.list()
    .title("Hvad vil du rette?")
    .items([
      S.listItem()
        .id("forside")
        .title("Forsiden")
        .icon(HomeIcon)
        .child(S.document().schemaType("page").documentId(FORSIDE_ID).title("Forsiden")),
      S.listItem()
        .id("sider")
        .title("Andre sider")
        .icon(DocumentsIcon)
        .child(
          S.documentList()
            .id("andre-sider")
            .title("Andre sider")
            .schemaType("page")
            .apiVersion(apiVersion)
            .filter('_type == "page" && !(_id in [$forside, "drafts." + $forside])')
            .params({ forside: FORSIDE_ID })
            .defaultOrdering([
              { field: "navOrder", direction: "asc" },
              { field: "title", direction: "asc" },
            ]),
        ),
      S.divider(),
      bakery.title("Bagværk og priser"),
      cakes,
      pickupLocations.title("Afhentning og datoer"),
      S.listItem()
        .id("pizzaSettings")
        .title("Pizzavognen")
        .icon(TrolleyIcon)
        .child(S.document().schemaType("pizzaSettings").documentId("pizzaSettings").title("Pizzavognen")),
      events,
      S.divider(),
      S.listItem()
        .id("hours")
        .title("Åbningstider")
        .icon(ClockIcon)
        .child(S.document().schemaType("hours").documentId("hours").title("Åbningstider")),
      S.listItem()
        .id("ferie")
        .title("Ferie og lukket")
        .icon(SunIcon)
        .child(S.document().schemaType("shopSettings").documentId("shopSettings").title("Ferie og lukket")),
      S.listItem()
        .id("siteSettings")
        .title("Kontakt, logo og besked")
        .icon(CogIcon)
        .child(S.document().schemaType("siteSettings").documentId("siteSettings").title("Kontakt, logo og besked")),
      S.listItem()
        .id("mere")
        .title("Mere")
        .icon(EllipsisHorizontalIcon)
        .child(
          S.list()
            .id("mere-menu")
            .title("Mere")
            .items([
              shopSettings.title("Bestillingsfrist og regler"),
              S.documentTypeListItem("faqItem")
                .title("Spørgsmål og svar")
                .icon(HelpCircleIcon)
                .child(
                  S.documentTypeList("faqItem")
                    .title("Spørgsmål og svar")
                    .defaultOrdering([
                      { field: "group", direction: "asc" },
                      { field: "sort", direction: "asc" },
                    ]),
                ),
              S.documentTypeListItem("instagramPost")
                .title("Instagram-billeder")
                .icon(ImagesIcon)
                .child(S.documentTypeList("instagramPost").title("Instagram-billeder").defaultOrdering([{ field: "sort", direction: "asc" }])),
            ]),
        ),
    ]);
};
