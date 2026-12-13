"use client";

/**
 * Sanity Studio, mounted at /studio by src/app/studio/[[...tool]]/page.tsx.
 * "use client" is required: the config holds React components and functions,
 * and Next passes it to the Studio as a client module reference.
 */
import { createElement } from "react";
import { defineConfig, isDev } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { daDKLocale } from "@sanity/locale-da-dk";
// Relative imports on purpose: the Sanity CLI (`npx sanity schema validate`) reads this file too and does not know the "@/" alias.
import { apiVersion, dataset, projectId, studioBasePath, studioTitle } from "./src/sanity/env";
import { orderingDocumentActions } from "./src/sanity/actions";
import { withSiteRefresh } from "./src/sanity/actions/refresh-site";
import { schemaTypes } from "./src/sanity/schemas";
import { isSingleton } from "./src/sanity/schemas/constants";
import { structure } from "./src/sanity/structure";
import { AutoSlugField, AutoSlugInput, isSlugType } from "./src/sanity/components/auto-slug";
import { productionUrl } from "./src/sanity/production-url";

export default defineConfig({
  name: "default",
  title: studioTitle,
  basePath: studioBasePath,
  projectId,
  dataset,
  plugins: [
    structureTool({ structure, title: "Indhold" }),
    // Danish Studio chrome: buttons, menus and messages.
    daDKLocale(),
    // GROQ playground, only while developing.
    ...(isDev ? [visionTool({ defaultApiVersion: apiVersion })] : []),
  ],
  schema: { types: schemaTypes },
  // A plain Studio for one person: write, publish, done. No releases, scheduling,
  // tasks, comments, media library or Sanity's product announcements.
  releases: { enabled: false },
  scheduledPublishing: { enabled: false },
  scheduledDrafts: { enabled: false },
  tasks: { enabled: false },
  mediaLibrary: { enabled: false },
  announcements: { enabled: false },
  beta: { create: { startInCreateEnabled: false } },
  form: {
    components: {
      // Every address (slug) fills itself in from the name; see auto-slug.tsx.
      input: (props) => (isSlugType(props.schemaType) ? createElement(AutoSlugInput, props) : props.renderDefault(props)),
      field: (props) => (isSlugType(props.schemaType) ? createElement(AutoSlugField, props) : props.renderDefault(props)),
    },
  },
  document: {
    comments: { enabled: false },
    // "Åbn forhåndsvisning" in a document's menu opens the page it is shown on.
    productionUrl,
    // "Åbn datoer" on pickup locations (ordering lane). Singletons can be edited and published but
    // never deleted, duplicated or unpublished.
    actions: (prev, context) => {
      // Publicér also asks the site to show the change right away (src/sanity/actions/refresh-site.ts).
      const actions = orderingDocumentActions(prev, context).map((action) => (action.action === "publish" ? withSiteRefresh(action) : action));
      return isSingleton(context.schemaType)
        ? actions.filter(({ action }) => !action || !["delete", "duplicate", "unpublish"].includes(action))
        : actions;
    },
    // Keep singletons out of the "new document" menu; they already exist.
    // Instagram pictures are not on any page, so they are not offered either.
    newDocumentOptions: (prev) => prev.filter((template) => !isSingleton(template.templateId) && template.templateId !== "instagramPost"),
  },
});
