"use client";

/**
 * The address (slug) field, made so Kristine never has to think about it.
 *
 * Until a document has been published, its address follows its name: type
 * "Kanelsnegl" and the address becomes "kanelsnegl". Once the document is
 * published the address stays put, because the cart, links and Google point
 * at it, and the field only shows it as a quiet line. No "Generer" button.
 *
 * Used for every slug field through form.components in sanity.config.ts.
 * Relative imports only: the Sanity CLI reads this file too.
 */
import { useEffect } from "react";
import { Box, Text } from "@sanity/ui";
import { set, useEditState, useFormValue, type FieldProps, type InputProps, type SchemaType, type SlugValue } from "sanity";
import { danishSlugify } from "../schemas/events/fields";

/** True for a slug field, also when it is defined inline on a document. */
export function isSlugType(schemaType: SchemaType | undefined): boolean {
  for (let t: SchemaType | undefined = schemaType; t; t = t.type) {
    if (t.name === "slug") return true;
  }
  return false;
}

function sourceField(schemaType: SchemaType): string | null {
  const source = (schemaType.options as { source?: unknown } | undefined)?.source;
  return typeof source === "string" ? source : null;
}

function maxLength(schemaType: SchemaType): number {
  const max = (schemaType.options as { maxLength?: unknown } | undefined)?.maxLength;
  return typeof max === "number" ? max : 60;
}

export function AutoSlugInput(props: InputProps) {
  const { schemaType, onChange } = props;
  const value = props.value as SlugValue | undefined;
  const source = sourceField(schemaType);

  const id = (useFormValue(["_id"]) as string | undefined) ?? "";
  const type = (useFormValue(["_type"]) as string | undefined) ?? "";
  const name = useFormValue([source ?? "_type"]);

  const { published, ready } = useEditState(id.replace(/^drafts\./, ""), type);
  const isPublished = Boolean(published);
  const next = source && typeof name === "string" ? danishSlugify(name, maxLength(schemaType)) : "";
  const current = value?.current ?? "";

  useEffect(() => {
    if (!ready || isPublished || !next || next === current) return;
    onChange(set({ _type: "slug", current: next }));
  }, [ready, isPublished, next, current, onChange]);

  if (!source) return props.renderDefault(props);

  const shown = isPublished ? current : next || current;
  return (
    <Box paddingY={1}>
      <Text size={1} muted>
        {shown ? `Adresse: ${shown}` : "Adressen laves af navnet, når du skriver det."}
      </Text>
    </Box>
  );
}

/** The slug field without its title and long help text: only the quiet line above. */
export function AutoSlugField(props: FieldProps) {
  if (!sourceField(props.schemaType)) return props.renderDefault(props);
  return <Box>{props.children}</Box>;
}
