import {
  getPropertyLocationGroup,
  type PropertyLocationGroup,
} from "@/data/propertyLocationGroups";

export type TaxonomyFilterKey = "property_type" | "property_status" | "property_city";
export type PropertyListingTab = "toate" | "cumparare" | "inchiriere" | "vandute";

export interface TaxonomyMatchSource {
  taxonomies?: Partial<Record<TaxonomyFilterKey, readonly unknown[]>>;
}

export interface PropertyListingMatchSource extends TaxonomyMatchSource {
  beds?: number;
}

export interface PropertyListingFilters {
  tab?: PropertyListingTab;
  tip?: string;
  zone?: string;
  zoneGroup?: string;
  rooms?: string;
}

export function toTaxonomySlug(input: unknown): string {
  if (!input) return "";
  const value = typeof input === "string"
    ? input
    : typeof input === "object" && input !== null && "name" in input
      ? (input as { name?: unknown }).name
      : "";
  const str = typeof value === "string" ? value : "";
  return str
    .toLowerCase()
    .replace(/ă/g, "a").replace(/â/g, "a").replace(/î/g, "i")
    .replace(/ș/g, "s").replace(/ț/g, "t")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

/** Shared taxonomy matching used by listing filters and SSG route selection. */
export function matchesTaxonomy(
  property: TaxonomyMatchSource,
  key: TaxonomyFilterKey,
  filterValue: string,
): boolean {
  if (!filterValue) return true;
  const terms = property.taxonomies?.[key] ?? [];
  return terms.some((term) => toTaxonomySlug(term) === filterValue);
}

/** A specific WordPress city term always wins over a virtual location group. */
export function normalizeLocationFilters(filters: Pick<PropertyListingFilters, "zone" | "zoneGroup">) {
  const zone = filters.zone || "";
  const zoneGroup = zone || !getPropertyLocationGroup(filters.zoneGroup)
    ? ""
    : filters.zoneGroup as PropertyLocationGroup;

  return { zone, zoneGroup };
}

/** OR-match the approved city terms that make up a virtual location group. */
export function matchesLocationGroup(
  property: TaxonomyMatchSource,
  zoneGroup: string,
): boolean {
  const group = getPropertyLocationGroup(zoneGroup);
  if (!group) return true;

  return group.slugs.some((slug) => matchesTaxonomy(property, "property_city", slug));
}

/** Shared type + location matcher for dynamic listings and static SEO routes. */
export function matchesListingTaxonomyFilters(
  property: TaxonomyMatchSource,
  filters: Pick<PropertyListingFilters, "tip" | "zone" | "zoneGroup">,
): boolean {
  const { zone, zoneGroup } = normalizeLocationFilters(filters);

  return (!filters.tip || matchesTaxonomy(property, "property_type", filters.tip))
    && (!zone || matchesTaxonomy(property, "property_city", zone))
    && (!zoneGroup || matchesLocationGroup(property, zoneGroup));
}

export function matchesListingTab(
  property: TaxonomyMatchSource,
  tab: PropertyListingTab | undefined,
): boolean {
  if (!tab || tab === "toate") return true;

  const statusSlugs = (property.taxonomies?.property_status ?? []).map(toTaxonomySlug);
  switch (tab) {
    case "cumparare":
      return statusSlugs.some((status) => status.includes("cumpar") || status.includes("vanzar"));
    case "inchiriere":
      return statusSlugs.some((status) => status.includes("inchiri"));
    case "vandute":
      return statusSlugs.some((status) => status.includes("vandu"));
    default:
      return true;
  }
}

export function matchesRoomCount(property: Pick<PropertyListingMatchSource, "beds">, rooms: string | undefined): boolean {
  if (!rooms) return true;
  const beds = Number(property.beds);
  return rooms === "4+" ? beds >= 4 : beds === Number(rooms);
}

/**
 * The single matcher for menu availability and PropertiesPage taxonomy/status/room filtering.
 * Each call returns one boolean per property, so callers naturally retain ID-level deduplication.
 */
export function matchesPropertyListingFilters(
  property: PropertyListingMatchSource,
  filters: PropertyListingFilters,
): boolean {
  return matchesListingTaxonomyFilters(property, filters)
    && matchesListingTab(property, filters.tab)
    && matchesRoomCount(property, filters.rooms);
}

/** Keep a displayed listing stable even if an upstream response repeats an ID. */
export function deduplicatePropertyIds<T extends { id: number }>(properties: readonly T[]): T[] {
  const seen = new Set<number>();
  return properties.filter((property) => {
    if (seen.has(property.id)) return false;
    seen.add(property.id);
    return true;
  });
}
