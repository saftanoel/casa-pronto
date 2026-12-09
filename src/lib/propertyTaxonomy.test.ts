import { describe, expect, it } from "vitest";
import {
  getPropertyLocationGroup,
  isPropertyLocationGroup,
  PROPERTY_LOCATION_GROUPS,
} from "@/data/propertyLocationGroups";
import {
  deduplicatePropertyIds,
  matchesListingTaxonomyFilters,
  matchesPropertyListingFilters,
  matchesRoomCount,
  normalizeLocationFilters,
} from "@/lib/propertyTaxonomy";

const apartmentForSale = {
  id: 3551,
  beds: 2,
  taxonomies: {
    property_type: ["Apartamente"],
    property_status: ["Cumparari"],
    property_city: ["Cetate", "Micesti"],
  },
};

describe("approved property location groups", () => {
  it("contains exactly the approved WordPress slugs", () => {
    expect(PROPERTY_LOCATION_GROUPS["alba-iulia"].slugs).toEqual([
      "ampoi", "ampoi3", "barabant", "centru", "cetate", "micesti", "oarda", "oarda-de-sus",
      "piclisa", "partos", "schit", "tolstoi", "alba-micesti", "caroline", "cetate-alba-carolina",
      "periferie", "sard", "stadion", "zona-stadion", "valea-popii",
    ]);
    expect(PROPERTY_LOCATION_GROUPS.imprejurimi.slugs).toEqual([
      "ampoita", "ciugud", "cricau", "ighiu", "oiejdea", "seusa", "totoi", "vintu-de-jos",
    ]);
  });

  it("OR-matches terms inside a group and keeps a multi-city property to one displayed ID", () => {
    const matching = deduplicatePropertyIds([apartmentForSale, { ...apartmentForSale }].filter((property) => matchesListingTaxonomyFilters(property, {
      zoneGroup: "alba-iulia",
    })));

    expect(matching.map((property) => property.id)).toEqual([3551]);
    expect(matchesListingTaxonomyFilters(apartmentForSale, { zoneGroup: "imprejurimi" })).toBe(false);
  });

  it("AND-matches group, transaction, type and room count", () => {
    expect(matchesPropertyListingFilters(apartmentForSale, {
      tab: "cumparare",
      tip: "apartamente",
      zoneGroup: "alba-iulia",
      rooms: "2",
    })).toBe(true);
    expect(matchesPropertyListingFilters(apartmentForSale, {
      tab: "inchiriere",
      tip: "apartamente",
      zoneGroup: "alba-iulia",
      rooms: "2",
    })).toBe(false);
    expect(matchesPropertyListingFilters(apartmentForSale, {
      tab: "cumparare",
      tip: "garsoniere",
      zoneGroup: "alba-iulia",
      rooms: "2",
    })).toBe(false);
  });

  it("keeps the existing exact single-zone filter behavior", () => {
    expect(matchesListingTaxonomyFilters(apartmentForSale, { zone: "cetate", zoneGroup: "imprejurimi" })).toBe(true);
    expect(matchesListingTaxonomyFilters(apartmentForSale, { zone: "ciugud" })).toBe(false);
  });

  it("treats 4+ as four and every value above four", () => {
    expect(matchesRoomCount({ beds: 3 }, "4+")).toBe(false);
    expect(matchesRoomCount({ beds: 4 }, "4+")).toBe(true);
    expect(matchesRoomCount({ beds: 32 }, "4+")).toBe(true);
  });

  it.each(["constructor", "toString", "__proto__", "unknown-group"])(
    "rejects invalid or inherited location group keys safely: %s",
    (invalidGroup) => {
      expect(isPropertyLocationGroup(invalidGroup)).toBe(false);
      expect(getPropertyLocationGroup(invalidGroup)).toBeUndefined();
      expect(normalizeLocationFilters({ zone: "", zoneGroup: invalidGroup })).toEqual({
        zone: "",
        zoneGroup: "",
      });
      expect(() => matchesListingTaxonomyFilters(apartmentForSale, { zoneGroup: invalidGroup })).not.toThrow();
      expect(matchesListingTaxonomyFilters(apartmentForSale, { zoneGroup: invalidGroup })).toBe(true);
      expect(() =>
        matchesPropertyListingFilters(apartmentForSale, {
          tab: "cumparare",
          tip: "apartamente",
          zoneGroup: invalidGroup,
          rooms: "2",
        }),
      ).not.toThrow();
      expect(
        matchesPropertyListingFilters(apartmentForSale, {
          tab: "cumparare",
          tip: "apartamente",
          zoneGroup: invalidGroup,
          rooms: "2",
        }),
      ).toBe(true);
    },
  );
});
