import {
  matchesListingTaxonomyFilters,
  normalizeLocationFilters,
  type PropertyListingFilters,
  type TaxonomyMatchSource,
} from "@/lib/propertyTaxonomy";

export interface PropertyListingRoute {
  path: string;
  tip?: string;
  zone?: string;
}

/** Shared by React routing and SSG candidate selection. Keep these route filters in one place. */
export const PROPERTY_LISTING_ROUTES: readonly PropertyListingRoute[] = [
  { path: "/apartamente", tip: "apartamente" },
  { path: "/case", tip: "case" },
  { path: "/terenuri", tip: "terenuri" },
  { path: "/spatii-comerciale", tip: "spatii-comerciale" },
  { path: "/garsoniere", tip: "garsoniere" },
  { path: "/hale", tip: "hale" },
  { path: "/birouri", tip: "birouri" },
  { path: "/vile", tip: "vile" },

  { path: "/apartamente-cetate", tip: "apartamente", zone: "cetate" },
  { path: "/apartamente-centru", tip: "apartamente", zone: "centru" },
  { path: "/apartamente-ampoi", tip: "apartamente", zone: "ampoi" },
  { path: "/apartamente-alba-micesti", tip: "apartamente", zone: "alba-micesti" },
  { path: "/garsoniere-cetate", tip: "garsoniere", zone: "cetate" },
  { path: "/garsoniere-centru", tip: "garsoniere", zone: "centru" },

  { path: "/case-cetate", tip: "case", zone: "cetate" },
  { path: "/case-centru", tip: "case", zone: "centru" },
  { path: "/case-alba-micesti", tip: "case", zone: "alba-micesti" },
  { path: "/case-micesti", tip: "case", zone: "micesti" },
  { path: "/case-ciugud", tip: "case", zone: "ciugud" },
  { path: "/case-barabant", tip: "case", zone: "barabant" },
  { path: "/case-oarda", tip: "case", zone: "oarda" },
  { path: "/case-cugir", tip: "case", zone: "cugir" },

  { path: "/terenuri-cetate", tip: "terenuri", zone: "cetate" },
  { path: "/terenuri-centru", tip: "terenuri", zone: "centru" },
  { path: "/terenuri-alba-micesti", tip: "terenuri", zone: "alba-micesti" },
  { path: "/terenuri-micesti", tip: "terenuri", zone: "micesti" },
  { path: "/terenuri-ciugud", tip: "terenuri", zone: "ciugud" },
  { path: "/terenuri-oarda", tip: "terenuri", zone: "oarda" },

  { path: "/spatii-comerciale-cetate", tip: "spatii-comerciale", zone: "cetate" },
  { path: "/spatii-comerciale-centru", tip: "spatii-comerciale", zone: "centru" },
  { path: "/hale-cetate", tip: "hale", zone: "cetate" },
  { path: "/hale-centru", tip: "hale", zone: "centru" },
  { path: "/proprietati" },
];

export function findPropertyListingRoute(pathname: string): PropertyListingRoute | undefined {
  const normalizedPath = pathname.split("?")[0].replace(/\/+$/, "").toLowerCase() || "/";
  return PROPERTY_LISTING_ROUTES.find((route) => route.path === normalizedPath);
}

/** Match the route's taxonomy filters with the same AND semantics used by PropertiesPage. */
export function matchesPropertyRouteFilters(
  property: TaxonomyMatchSource,
  route: Pick<PropertyListingRoute, "tip" | "zone">,
): boolean {
  return matchesListingTaxonomyFilters(property, route);
}

/** Reuse a category's existing SEO route whenever it exists. */
export function getPropertyListingPath(tip?: string): string {
  return PROPERTY_LISTING_ROUTES.find((route) => route.tip === tip && !route.zone)?.path || "/proprietati";
}

/**
 * Build dynamic listing URLs for the header menus. A specific zone deliberately
 * clears zoneGroup, and URLSearchParams encodes values such as rooms=4+ safely.
 */
export function buildPropertyListingUrl(filters: PropertyListingFilters): string {
  const { zone, zoneGroup } = normalizeLocationFilters(filters);
  const path = getPropertyListingPath(filters.tip);
  const pathContainsTip = path !== "/proprietati";
  const params = new URLSearchParams();

  if (filters.tab && filters.tab !== "toate") params.set("tab", filters.tab);
  if (filters.tip && !pathContainsTip) params.set("tip", filters.tip);
  if (zone) params.set("zone", zone);
  else if (zoneGroup) params.set("zoneGroup", zoneGroup);
  if (filters.rooms) params.set("rooms", filters.rooms);

  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
