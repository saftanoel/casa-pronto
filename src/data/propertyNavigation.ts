import type { Property } from "@/data/properties";
import {
  UNCLASSIFIED_LOCATION_SLUGS,
  type PropertyLocationGroup,
} from "@/data/propertyLocationGroups";
import {
  matchesPropertyListingFilters,
  type PropertyListingTab,
} from "@/lib/propertyTaxonomy";

export type NavigationTransaction = Extract<PropertyListingTab, "cumparare" | "inchiriere">;

export interface NavigationCategory {
  slug: string;
  label: string;
  groupAvailability: readonly PropertyLocationGroup[];
}

export interface NavigationSection {
  label?: string;
  categories: readonly NavigationCategory[];
}

export interface TransactionNavigation {
  label: string;
  sections: readonly NavigationSection[];
}

/**
 * Availability is based on the verified live audit (8 Dec 2026). Taxonomy slugs
 * remain the source of truth; these flags only prevent known empty group links.
 */
export const PROPERTY_NAVIGATION: Record<NavigationTransaction, TransactionNavigation> = {
  cumparare: {
    label: "Vânzări",
    sections: [
      {
        categories: [
          { slug: "apartamente", label: "Apartamente", groupAvailability: ["alba-iulia"] },
          { slug: "garsoniere", label: "Garsoniere", groupAvailability: ["alba-iulia"] },
          { slug: "case", label: "Case", groupAvailability: ["alba-iulia", "imprejurimi"] },
          { slug: "vile", label: "Vile", groupAvailability: ["alba-iulia", "imprejurimi"] },
          { slug: "terenuri", label: "Terenuri", groupAvailability: ["alba-iulia", "imprejurimi"] },
          { slug: "spatii-comerciale", label: "Spații comerciale", groupAvailability: ["alba-iulia"] },
          { slug: "birouri", label: "Birouri", groupAvailability: ["alba-iulia"] },
          { slug: "hale", label: "Hale", groupAvailability: ["alba-iulia"] },
          { slug: "pensiune", label: "Pensiuni", groupAvailability: ["alba-iulia"] },
        ],
      },
      {
        label: "Alte tipuri",
        categories: [
          { slug: "cabana", label: "Cabană", groupAvailability: ["alba-iulia", "imprejurimi"] },
          { slug: "crama", label: "Cramă", groupAvailability: ["imprejurimi"] },
          { slug: "proiecte-rezidentiale", label: "Proiecte rezidențiale", groupAvailability: ["alba-iulia"] },
          { slug: "restaurant", label: "Restaurant", groupAvailability: ["alba-iulia"] },
        ],
      },
    ],
  },
  inchiriere: {
    label: "Închirieri",
    sections: [
      {
        categories: [
          { slug: "apartamente", label: "Apartamente", groupAvailability: ["alba-iulia"] },
          { slug: "garsoniere", label: "Garsoniere", groupAvailability: ["alba-iulia"] },
          { slug: "case", label: "Case", groupAvailability: ["alba-iulia"] },
          { slug: "spatii-comerciale", label: "Spații comerciale", groupAvailability: ["alba-iulia"] },
          { slug: "birouri", label: "Birouri", groupAvailability: ["alba-iulia"] },
          { slug: "hale", label: "Hale", groupAvailability: ["alba-iulia"] },
        ],
      },
      {
        label: "Alte tipuri",
        categories: [
          { slug: "cabinet-medical", label: "Cabinet medical", groupAvailability: ["alba-iulia"] },
          { slug: "restaurant", label: "Restaurant", groupAvailability: ["alba-iulia"] },
        ],
      },
    ],
  },
};

export const INDIVIDUAL_NAVIGATION_LOCATIONS = [
  { slug: "aiud", label: "Aiud" },
  { slug: "ampoita", label: "Ampoita" },
  { slug: "blaj", label: "Blaj" },
  { slug: "ciugud", label: "Ciugud" },
  { slug: "cluj", label: "Cluj" },
  { slug: "cluj-napoca", label: "cluj napoca" },
  { slug: "cricau", label: "Cricau" },
  { slug: "cugir", label: "Cugir" },
  { slug: "geoagiu", label: "Geoagiu" },
  { slug: "ighiu", label: "ighiu" },
  { slug: "oiejdea", label: "Oiejdea" },
  { slug: "oradea", label: "Oradea" },
  { slug: "sebes", label: "Sebes" },
  { slug: "seusa", label: "Seusa" },
  { slug: "sinaia", label: "Sinaia" },
  { slug: "spring", label: "Spring" },
  { slug: "teius", label: "Teius" },
  { slug: "totoi", label: "Totoi" },
  { slug: "vintu-de-jos", label: "Vintu de jos" },
  { slug: "zlatna", label: "Zlatna" },
] as const;

export const UNCLASSIFIED_NAVIGATION_LOCATIONS = [
  { slug: "vint", label: "Vint" },
  { slug: "valisoara", label: "Valisoara" },
] as const;

export function getNavigationCategories(transaction: NavigationTransaction): readonly NavigationCategory[] {
  return PROPERTY_NAVIGATION[transaction].sections.flatMap((section) => section.categories);
}

/**
 * Contextual individual-locality links are computed with the same matcher as
 * the listing page, so they never need Header-specific filtering rules.
 */
export function getAvailableNavigationLocations(
  properties: readonly Property[],
  transaction: NavigationTransaction,
  category: NavigationCategory,
  locations: readonly { slug: string; label: string }[],
) {
  return locations.filter((location) => properties.some((property) => matchesPropertyListingFilters(property, {
    tab: transaction,
    tip: category.slug,
    zone: location.slug,
  })));
}

export function isUnclassifiedNavigationLocation(slug: string): boolean {
  return (UNCLASSIFIED_LOCATION_SLUGS as readonly string[]).includes(slug);
}
