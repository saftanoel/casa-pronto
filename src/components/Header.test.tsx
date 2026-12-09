import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Header from "@/components/Header";
import { SearchProvider } from "@/context/SearchContext";
import { useAllProperties } from "@/hooks/useProperties";

vi.mock("@/hooks/useProperties", () => ({
  useAllProperties: vi.fn(),
}));

function renderHeader() {
  return render(
    <MemoryRouter>
      <SearchProvider>
        <Header />
      </SearchProvider>
    </MemoryRouter>,
  );
}

describe("Header navigation", () => {
  beforeEach(() => {
    vi.mocked(useAllProperties).mockReturnValue({ data: [] } as ReturnType<typeof useAllProperties>);
    Object.defineProperty(window, "scrollTo", { configurable: true, value: vi.fn() });
  });

  it("opens the desktop sales mega-menu with the default apartment context and unchanged global catalog link", () => {
    renderHeader();
    const desktopNavigation = screen.getByTestId("desktop-navigation");

    expect(within(desktopNavigation).getByRole("link", { name: "Toate proprietățile" })).toHaveAttribute("href", "/proprietati");
    fireEvent.click(within(desktopNavigation).getByRole("button", { name: "Vânzări" }));

    const menu = screen.getByRole("region", { name: "Vânzări – categorii" });
    expect(within(menu).getByRole("link", { name: "Toate apartamentele – Alba Iulia" })).toHaveAttribute(
      "href",
      "/apartamente?tab=cumparare&zoneGroup=alba-iulia",
    );
    expect(within(menu).getByRole("link", { name: "4+ camere" })).toHaveAttribute(
      "href",
      "/apartamente?tab=cumparare&zoneGroup=alba-iulia&rooms=4%2B",
    );
    expect(within(menu).getByRole("link", { name: "Garsoniere – Alba Iulia" })).toHaveAttribute(
      "href",
      "/garsoniere?tab=cumparare&zoneGroup=alba-iulia",
    );
  });

  it("changes the desktop contextual column and closes it with Escape", () => {
    renderHeader();
    const desktopNavigation = screen.getByTestId("desktop-navigation");
    fireEvent.click(within(desktopNavigation).getByRole("button", { name: "Vânzări" }));

    const menu = screen.getByRole("region", { name: "Vânzări – categorii" });
    fireEvent.click(within(menu).getByRole("button", { name: "Case" }));
    expect(within(menu).getByRole("link", { name: "Case – Alba Iulia" })).toHaveAttribute(
      "href",
      "/case?tab=cumparare&zoneGroup=alba-iulia",
    );
    expect(within(menu).getByRole("link", { name: "Case – Împrejurimi" })).toHaveAttribute(
      "href",
      "/case?tab=cumparare&zoneGroup=imprejurimi",
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Vânzări – categorii" })).not.toBeInTheDocument();
  });

  it("keeps the mobile hamburger and exposes nested sales accordions", () => {
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Deschide meniul" }));

    const mobileNavigation = screen.getByTestId("mobile-navigation");
    fireEvent.click(within(mobileNavigation).getByRole("button", { name: "Vânzări" }));
    fireEvent.click(within(mobileNavigation).getByRole("button", { name: "Apartamente" }));

    expect(within(mobileNavigation).getByRole("link", { name: "Toate apartamentele – Alba Iulia" })).toHaveAttribute(
      "href",
      "/apartamente?tab=cumparare&zoneGroup=alba-iulia",
    );
    expect(within(mobileNavigation).getByRole("link", { name: "1 cameră" })).toBeInTheDocument();
    expect(within(mobileNavigation).getByRole("link", { name: "Garsoniere – Alba Iulia" })).toHaveAttribute(
      "href",
      "/garsoniere?tab=cumparare&zoneGroup=alba-iulia",
    );
  });

  it("applies sans-serif typography and active Radix open-state styling to mobile accordion triggers", () => {
    vi.mocked(useAllProperties).mockReturnValue({
      data: [
        {
          id: 901,
          taxonomies: {
            property_type: ["Case"],
            property_status: ["Cumparari"],
            property_city: ["Cugir"],
          },
        },
      ],
    } as unknown as ReturnType<typeof useAllProperties>);

    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Deschide meniul" }));
    const mobileNavigation = screen.getByTestId("mobile-navigation");

    const salesTrigger = within(mobileNavigation).getByRole("button", { name: "Vânzări" });
    expect(salesTrigger.parentElement?.tagName).toBe("H3");
    expect(salesTrigger.parentElement?.className).toContain("font-sans");
    expect(salesTrigger.className).toContain("font-sans");
    expect(salesTrigger.className).toContain("data-[state=open]:text-primary");
    expect(salesTrigger.className).toContain("data-[state=open]:bg-accent");
    expect(salesTrigger.className).toContain("data-[state=open]:font-semibold");
    expect(salesTrigger.className).toContain("[&[data-state=open]>svg]:text-primary");

    fireEvent.click(salesTrigger);
    expect(salesTrigger).toHaveAttribute("data-state", "open");

    const housesTrigger = within(mobileNavigation).getByRole("button", { name: "Case" });
    expect(housesTrigger.className).toContain("font-sans");
    expect(housesTrigger.className).toContain("data-[state=open]:bg-accent/70");
    expect(housesTrigger.className).toContain("data-[state=open]:text-primary");

    fireEvent.click(housesTrigger);
    expect(housesTrigger).toHaveAttribute("data-state", "open");

    const localitiesTrigger = within(mobileNavigation).getByRole("button", { name: "Alte localități" });
    expect(localitiesTrigger.className).toContain("font-sans");
    expect(localitiesTrigger.className).toContain("data-[state=open]:bg-accent/60");
    expect(localitiesTrigger.className).toContain("data-[state=open]:text-primary");
  });
});
