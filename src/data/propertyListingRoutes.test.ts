import { describe, expect, it } from "vitest";
import { buildPropertyListingUrl } from "@/data/propertyListingRoutes";
import { normalizeLocationFilters } from "@/lib/propertyTaxonomy";

describe("property listing URL filters", () => {
  it("serializes a group alongside transaction, category and encoded room count", () => {
    expect(buildPropertyListingUrl({
      tab: "cumparare",
      tip: "apartamente",
      zoneGroup: "alba-iulia",
      rooms: "4+",
    })).toBe("/apartamente?tab=cumparare&zoneGroup=alba-iulia&rooms=4%2B");
  });

  it("uses the individual zone when a URL contains both location filters", () => {
    expect(normalizeLocationFilters({ zone: "cugir", zoneGroup: "alba-iulia" })).toEqual({
      zone: "cugir",
      zoneGroup: "",
    });
    expect(buildPropertyListingUrl({
      tab: "inchiriere",
      tip: "case",
      zone: "vint",
      zoneGroup: "imprejurimi",
      rooms: "3",
    })).toBe("/case?tab=inchiriere&zone=vint&rooms=3");
  });

  it("preserves transaction, type and room parameters when switching location specificity", () => {
    const groupUrl = buildPropertyListingUrl({
      tab: "cumparare",
      tip: "garsoniere",
      zoneGroup: "alba-iulia",
      rooms: "1",
    });
    const zoneUrl = buildPropertyListingUrl({
      tab: "cumparare",
      tip: "garsoniere",
      zone: "cugir",
      rooms: "1",
    });

    expect(groupUrl).toBe("/garsoniere?tab=cumparare&zoneGroup=alba-iulia&rooms=1");
    expect(zoneUrl).toBe("/garsoniere?tab=cumparare&zone=cugir&rooms=1");
  });
});
