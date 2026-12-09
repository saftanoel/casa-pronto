/**
 * Editorially approved location groups used by the property listing filters.
 * The values are WordPress property_city slugs; do not infer or merge terms.
 */
export const PROPERTY_LOCATION_GROUPS = {
  "alba-iulia": {
    label: "Alba Iulia",
    slugs: [
      "ampoi",
      "ampoi3",
      "barabant",
      "centru",
      "cetate",
      "micesti",
      "oarda",
      "oarda-de-sus",
      "piclisa",
      "partos",
      "schit",
      "tolstoi",
      "alba-micesti",
      "caroline",
      "cetate-alba-carolina",
      "periferie",
      "sard",
      "stadion",
      "zona-stadion",
      "valea-popii",
    ],
  },
  imprejurimi: {
    label: "Împrejurimi",
    slugs: [
      "ampoita",
      "ciugud",
      "cricau",
      "ighiu",
      "oiejdea",
      "seusa",
      "totoi",
      "vintu-de-jos",
    ],
  },
} as const;

export type PropertyLocationGroup = keyof typeof PROPERTY_LOCATION_GROUPS;

export const UNCLASSIFIED_LOCATION_SLUGS = ["vint", "valisoara"] as const;

export function isPropertyLocationGroup(value: string | null | undefined): value is PropertyLocationGroup {
  return !!value && Object.prototype.hasOwnProperty.call(PROPERTY_LOCATION_GROUPS, value);
}

export function getPropertyLocationGroup(value: string | null | undefined) {
  return isPropertyLocationGroup(value) ? PROPERTY_LOCATION_GROUPS[value] : undefined;
}
