import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter, Link, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Property } from "@/data/properties";
import { PROPERTY_LISTING_ROUTES } from "@/data/propertyListingRoutes";
import { useAllProperties, useInitialProperties, usePrerenderedProperties, useTaxonomies } from "@/hooks/useProperties";
import PropertiesPage from "@/pages/PropertiesPage";

vi.mock("@/hooks/useProperties", () => ({
  useAllProperties: vi.fn(),
  useInitialProperties: vi.fn(),
  usePrerenderedProperties: vi.fn(),
  useTaxonomies: vi.fn(),
}));

vi.mock("@/components/Header", () => ({ default: () => <header /> }));
vi.mock("@/components/Footer", () => ({ default: () => <footer /> }));
vi.mock("@/components/PropertyImageCarousel", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/ui/select", async () => {
  const React = await import("react");
  const SelectContext = React.createContext<((value: string) => void) | undefined>(undefined);
  return {
    Select: ({
      children,
      onValueChange,
    }: {
      children: React.ReactNode;
      onValueChange?: (value: string) => void;
    }) => (
      <SelectContext.Provider value={onValueChange}>
        <div>{children}</div>
      </SelectContext.Provider>
    ),
    SelectTrigger: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button>,
    SelectValue: () => null,
    SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    SelectItem: ({ children, value }: { children: React.ReactNode; value: string }) => {
      const onValueChange = React.useContext(SelectContext);
      return (
        <button type="button" data-select-value={value} onClick={() => onValueChange?.(value)}>
          {children}
        </button>
      );
    },
  };
});

const initialProperty: Property = {
  id: 41,
  image: "/property.jpg",
  images: ["/property.jpg"],
  title: "Apartament disponibil inițial",
  description: "Descriere",
  location: "Centru, Alba Iulia",
  zone: "centru",
  price: "80.000 €",
  priceValue: 80000,
  beds: 2,
  baths: 1,
  area: 70,
  type: "Vânzare",
  propertyType: "apartamente",
  isNew: false,
  features: [],
  agent: "Baba Elena",
  date: "2026-10-01T10:00:00",
  taxonomies: {
    property_type: ["apartamente"],
    property_status: ["cumparare"],
    property_city: ["centru"],
  },
};

function makeAlbaMicestiApartment(index: number): Property {
  return {
    ...initialProperty,
    id: 100 + index,
    title: `Apartament Alba Micesti ${index + 1}`,
    location: "Alba Micesti, Alba Iulia",
    zone: "alba-micesti",
    taxonomies: {
      ...initialProperty.taxonomies,
      property_city: ["alba-micesti"],
    },
  };
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location-probe">{`${location.pathname}${location.search}`}</output>;
}

describe("PropertiesPage full-catalog failure", () => {
  const refetch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    delete window.__PRERENDER_HYDRATION__;
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
    Object.defineProperty(window, "scrollTo", { configurable: true, value: vi.fn() });
    vi.mocked(useInitialProperties).mockReturnValue({
      data: [initialProperty],
      isLoading: false,
    } as ReturnType<typeof useInitialProperties>);
    vi.mocked(useTaxonomies).mockReturnValue({
      data: { property_city: [], property_type: [], property_status: [] },
    } as ReturnType<typeof useTaxonomies>);
    vi.mocked(usePrerenderedProperties).mockReturnValue({
      data: undefined,
    } as ReturnType<typeof usePrerenderedProperties>);
    refetch.mockResolvedValue(undefined);
    vi.mocked(useAllProperties).mockReturnValue({
      data: undefined,
      isFetched: true,
      isError: true,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);
  });

  afterEach(() => {
    delete window.__PRERENDER_HYDRATION__;
    window.history.replaceState({}, "", "/");
  });

  it("shows initial properties and an error with a retry action instead of an infinite filter spinner", () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati?tab=cumparare"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Nu am putut încărca toate ofertele");
    expect(screen.getByText("Apartament disponibil inițial")).toBeInTheDocument();
    expect(screen.queryByText("Căutăm prin toate ofertele...")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reîncearcă încărcarea" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("treats a successfully loaded empty full catalog as data, not as an error", () => {
    vi.mocked(useAllProperties).mockReturnValue({
      data: [],
      isFetched: true,
      isError: false,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText("Nu s-au găsit proprietăți cu filtrele selectate.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Căutăm prin toate ofertele...")).not.toBeInTheDocument();
  });

  it("keeps hydrated Alba Micesti route results visible while the full catalog loads in the background", () => {
    const prerenderedProperties = Array.from({ length: 40 }, (_, index) => makeAlbaMicestiApartment(index));
    window.history.replaceState({}, "", "/apartamente-alba-micesti/");
    window.__PRERENDER_HYDRATION__ = {
      route: "/apartamente-alba-micesti",
      queryState: { mutations: [], queries: [] },
    };
    vi.mocked(useInitialProperties).mockReturnValue({
      data: [],
      isLoading: false,
    } as ReturnType<typeof useInitialProperties>);
    vi.mocked(usePrerenderedProperties).mockReturnValue({
      data: prerenderedProperties,
    } as ReturnType<typeof usePrerenderedProperties>);
    vi.mocked(useAllProperties).mockReturnValue({
      data: undefined,
      isFetched: false,
      isError: false,
      isFetching: true,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/apartamente-alba-micesti/"]}>
          <PropertiesPage tip="apartamente" zone="alba-micesti" />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText("Apartament Alba Micesti 1")).toBeInTheDocument();
    expect(screen.getByText("40 proprietăți")).toBeInTheDocument();
    expect(screen.queryByText("Căutăm prin toate ofertele...")).not.toBeInTheDocument();
    expect(document.querySelectorAll('a[href^="/proprietate/"]').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(screen.getByText("Apartament Alba Micesti 19")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "3" }));
    expect(screen.getByText("Apartament Alba Micesti 37")).toBeInTheDocument();
    expect(screen.getByText("40 proprietăți")).toBeInTheDocument();
    expect(screen.queryByText("Căutăm prin toate ofertele...")).not.toBeInTheDocument();
  });

  it("keeps hydrated route results visible and retryable after the background catalog fails", () => {
    const prerenderedProperties = Array.from({ length: 40 }, (_, index) => makeAlbaMicestiApartment(index));
    window.history.replaceState({}, "", "/apartamente-alba-micesti/");
    window.__PRERENDER_HYDRATION__ = {
      route: "/apartamente-alba-micesti",
      queryState: { mutations: [], queries: [] },
    };
    vi.mocked(useInitialProperties).mockReturnValue({
      data: [],
      isLoading: false,
    } as ReturnType<typeof useInitialProperties>);
    vi.mocked(usePrerenderedProperties).mockReturnValue({
      data: prerenderedProperties,
    } as ReturnType<typeof usePrerenderedProperties>);
    vi.mocked(useAllProperties).mockReturnValue({
      data: undefined,
      isFetched: true,
      isError: true,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/apartamente-alba-micesti/"]}>
          <PropertiesPage tip="apartamente" zone="alba-micesti" />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText("Apartament Alba Micesti 1")).toBeInTheDocument();
    expect(screen.getByText("40 proprietăți")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Nu am putut încărca toate ofertele");
    expect(screen.queryByText("Căutăm prin toate ofertele...")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reîncearcă încărcarea" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("keeps the exact 40 route matches after the full catalog succeeds", () => {
    const exactRouteProperties = Array.from({ length: 40 }, (_, index) => makeAlbaMicestiApartment(index));
    const unrelatedProperty: Property = {
      ...initialProperty,
      id: 999,
      title: "Apartament din altă zonă",
      zone: "centru",
      taxonomies: {
        ...initialProperty.taxonomies,
        property_city: ["centru"],
      },
    };
    window.history.replaceState({}, "", "/apartamente-alba-micesti/");
    window.__PRERENDER_HYDRATION__ = {
      route: "/apartamente-alba-micesti",
      queryState: { mutations: [], queries: [] },
    };
    vi.mocked(useInitialProperties).mockReturnValue({
      data: [],
      isLoading: false,
    } as ReturnType<typeof useInitialProperties>);
    vi.mocked(usePrerenderedProperties).mockReturnValue({
      data: exactRouteProperties,
    } as ReturnType<typeof usePrerenderedProperties>);
    vi.mocked(useAllProperties).mockReturnValue({
      data: [...exactRouteProperties, unrelatedProperty],
      isFetched: true,
      isError: false,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/apartamente-alba-micesti/"]}>
          <PropertiesPage tip="apartamente" zone="alba-micesti" />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText("Apartament Alba Micesti 1")).toBeInTheDocument();
    expect(screen.getByText("40 proprietăți")).toBeInTheDocument();
    expect(screen.queryByText("Căutăm prin toate ofertele...")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the full-catalog loading overlay for dynamic filtered searches", () => {
    window.history.replaceState({}, "", "/proprietati?zone=alba-micesti&tip=apartamente");
    window.__PRERENDER_HYDRATION__ = {
      route: "/proprietati",
      queryState: { mutations: [], queries: [] },
    };
    vi.mocked(useAllProperties).mockReturnValue({
      data: undefined,
      isFetched: false,
      isError: false,
      isFetching: true,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);
    vi.mocked(useInitialProperties).mockReturnValue({
      data: [makeAlbaMicestiApartment(0)],
      isLoading: false,
    } as ReturnType<typeof useInitialProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati?zone=alba-micesti&tip=apartamente"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText("Apartament Alba Micesti 1")).toBeInTheDocument();
    expect(screen.getByText("Căutăm prin toate ofertele...")).toBeInTheDocument();
  });

  it("applies a direct zoneGroup URL together with transaction, type and room filters", () => {
    const matchingProperty: Property = {
      ...initialProperty,
      id: 501,
      title: "Apartament Alba Iulia cu două camere",
      beds: 2,
      taxonomies: {
        property_type: ["apartamente"],
        property_status: ["Cumparari"],
        property_city: ["Centru", "Micesti"],
      },
    };
    const outsideGroup: Property = {
      ...matchingProperty,
      id: 502,
      title: "Apartament Cugir cu două camere",
      taxonomies: { ...matchingProperty.taxonomies, property_city: ["Cugir"] },
    };
    const wrongRoom: Property = { ...matchingProperty, id: 503, title: "Apartament Alba Iulia cu trei camere", beds: 3 };
    const studio: Property = {
      ...matchingProperty,
      id: 504,
      title: "Garsonieră Alba Iulia",
      taxonomies: { ...matchingProperty.taxonomies, property_type: ["Garsoniere"] },
    };
    vi.mocked(useAllProperties).mockReturnValue({
      data: [matchingProperty, outsideGroup, wrongRoom, studio],
      isFetched: true,
      isError: false,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati?tab=cumparare&tip=apartamente&zoneGroup=alba-iulia&rooms=2"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>,
    );

    expect(screen.getByText("Apartament Alba Iulia cu două camere")).toBeInTheDocument();
    expect(screen.queryByText("Apartament Cugir cu două camere")).not.toBeInTheDocument();
    expect(screen.queryByText("Apartament Alba Iulia cu trei camere")).not.toBeInTheDocument();
    expect(screen.queryByText("Garsonieră Alba Iulia")).not.toBeInTheDocument();
  });

  it("keeps direct SEO-route query filters after effects and full-catalog updates", async () => {
    const matchingProperty: Property = {
      ...initialProperty,
      id: 601,
      title: "Garsonieră Alba Iulia directă",
      taxonomies: {
        property_type: ["Garsoniere"],
        property_status: ["Cumparari"],
        property_city: ["Centru"],
      },
    };
    let catalogResponse = {
      data: undefined,
      isFetched: false,
      isError: false,
      isFetching: true,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>;
    vi.mocked(useAllProperties).mockImplementation(() => catalogResponse);
    window.history.replaceState({}, "", "/garsoniere?tab=cumparare&zoneGroup=alba-iulia");

    const rendered = render(
      <HelmetProvider>
        <BrowserRouter>
          <LocationProbe />
          <PropertiesPage tip="garsoniere" />
        </BrowserRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=cumparare&zoneGroup=alba-iulia",
      );
    });

    catalogResponse = {
      data: [matchingProperty],
      isFetched: true,
      isError: false,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>;
    rendered.rerender(
      <HelmetProvider>
        <BrowserRouter>
          <LocationProbe />
          <PropertiesPage tip="garsoniere" />
        </BrowserRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=cumparare&zoneGroup=alba-iulia",
      );
    });
    expect(screen.getByText("Garsonieră Alba Iulia directă")).toBeInTheDocument();
  });

  it.each([
    ["/apartamente?tab=cumparare&zoneGroup=alba-iulia&rooms=2", "apartamente"],
    ["/apartamente?tab=inchiriere&zoneGroup=alba-iulia&rooms=4%2B", "apartamente"],
    ["/case?tab=cumparare&zoneGroup=imprejurimi", "case"],
    ["/proprietati?tab=cumparare&tip=apartamente&zoneGroup=alba-iulia&rooms=2", undefined],
  ])("keeps every valid direct filter URL intact: %s", async (url, routeTip) => {
    window.history.replaceState({}, "", url);

    render(
      <HelmetProvider>
        <BrowserRouter>
          <LocationProbe />
          <PropertiesPage tip={routeTip} />
        </BrowserRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(url);
    });
  });

  it("normalizes a mixed zone and zoneGroup URL without losing compatible filters", async () => {
    window.history.replaceState({}, "", "/garsoniere?tab=cumparare&zone=cugir&zoneGroup=alba-iulia&rooms=1");

    render(
      <HelmetProvider>
        <BrowserRouter>
          <LocationProbe />
          <PropertiesPage tip="garsoniere" />
        </BrowserRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=cumparare&zone=cugir&rooms=1",
      );
    });
  });

  it("keeps URL sync responsive and drops stale q when clicking a tab within 300ms after route navigation", async () => {
    vi.useFakeTimers();
    try {
      render(
        <HelmetProvider>
          <MemoryRouter initialEntries={["/proprietati?q=alba"]}>
            <LocationProbe />
            <Link to="/garsoniere?tab=cumparare&zoneGroup=alba-iulia">Go Garsoniere</Link>
            <Routes>
              {PROPERTY_LISTING_ROUTES.map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={<PropertiesPage tip={route.tip} zone={route.zone} />}
                />
              ))}
            </Routes>
          </MemoryRouter>
        </HelmetProvider>,
      );

      expect(screen.getByTestId("location-probe")).toHaveTextContent("/proprietati?q=alba");

      fireEvent.click(screen.getByRole("link", { name: "Go Garsoniere" }));
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=cumparare&zoneGroup=alba-iulia",
      );

      act(() => {
        vi.advanceTimersByTime(50);
      });
      fireEvent.click(screen.getByRole("button", { name: "ÎNCHIRIERI" }));
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=inchiriere&zoneGroup=alba-iulia",
      );

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=inchiriere&zoneGroup=alba-iulia",
      );
      expect(screen.getByTestId("location-probe").textContent).not.toContain("q=alba");

      fireEvent.click(screen.getByRole("button", { name: "VÂNDUTE" }));
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/garsoniere?tab=vandute&zoneGroup=alba-iulia",
      );
      expect(screen.getByTestId("location-probe").textContent).not.toContain("q=alba");
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves rooms, area, price and q when escaping fixed SEO routes and enforces zone/zoneGroup exclusivity", async () => {
    vi.mocked(useTaxonomies).mockReturnValue({
      data: {
        property_city: [
          { slug: "centru", name: "Centru" },
          { slug: "cetate", name: "Cetate" },
        ],
        property_type: [
          { slug: "apartamente", name: "Apartamente" },
          { slug: "case", name: "Case" },
          { slug: "pensiune", name: "Pensiuni" },
        ],
        property_status: [],
      },
    } as ReturnType<typeof useTaxonomies>);

    const renderListingRoutes = (initialUrl: string) =>
      render(
        <HelmetProvider>
          <MemoryRouter initialEntries={[initialUrl]}>
            <LocationProbe />
            <Routes>
              {PROPERTY_LISTING_ROUTES.map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={<PropertiesPage tip={route.tip} zone={route.zone} />}
                />
              ))}
            </Routes>
          </MemoryRouter>
        </HelmetProvider>,
      );

    // 1. SEO category route -> another category with dedicated SEO route (/case), no duplicate tip
    const first = renderListingRoutes(
      "/apartamente?tab=cumparare&zoneGroup=alba-iulia&rooms=2&area=sub-1000&price=50000-75000&q=etaj",
    );
    const firstSidebar = first.container.querySelector("aside")!;
    fireEvent.click(within(firstSidebar).getByRole("button", { name: "Case" }));
    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/case?tab=cumparare&zoneGroup=alba-iulia&rooms=2&area=sub-1000&price=50000-75000&q=etaj",
      );
    });
    // 2. Selecting a non-SEO category escapes to /proprietati preserving all compatible params
    fireEvent.click(within(firstSidebar).getByRole("button", { name: "Pensiuni" }));
    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/proprietati?tab=cumparare&zoneGroup=alba-iulia&rooms=2&area=sub-1000&price=50000-75000&q=etaj&tip=pensiune",
      );
    });
    // 3. Selecting a specific locality removes zoneGroup while keeping compatible filters
    fireEvent.click(within(firstSidebar).getByRole("button", { name: "Centru" }));
    await waitFor(() => {
      const probeText = screen.getByTestId("location-probe").textContent || "";
      expect(probeText).toContain("/proprietati?");
      expect(probeText).toContain("zone=centru");
      expect(probeText).not.toContain("zoneGroup=");
      expect(probeText).toContain("tab=cumparare");
      expect(probeText).toContain("tip=pensiune");
      expect(probeText).toContain("rooms=2");
      expect(probeText).toContain("area=sub-1000");
      expect(probeText).toContain("price=50000-75000");
      expect(probeText).toContain("q=etaj");
    });
    first.unmount();

    // 4. Fixed tip+zone SEO route -> changing locality preserves rooms, area, price, q and avoids duplicate tip
    const second = renderListingRoutes(
      "/apartamente-cetate?tab=cumparare&rooms=2&area=sub-1000&price=50000-75000&q=etaj",
    );
    const secondSidebar = second.container.querySelector("aside")!;
    fireEvent.click(within(secondSidebar).getByRole("button", { name: "Centru" }));
    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/apartamente?tab=cumparare&rooms=2&area=sub-1000&price=50000-75000&q=etaj&zone=centru",
      );
    });
    second.unmount();
  });

  it("shows desktop reset-filters only when user filters are active and preserves fixed SEO route filters on reset", async () => {
    const studio: Property = {
      ...initialProperty,
      id: 701,
      title: "Garsonieră Cetate",
      taxonomies: {
        property_type: ["Garsoniere"],
        property_status: ["Cumparari"],
        property_city: ["Cetate"],
      },
    };
    const apartmentCetate: Property = {
      ...initialProperty,
      id: 702,
      title: "Apartament Cetate",
      beds: 2,
      taxonomies: {
        property_type: ["Apartamente"],
        property_status: ["Cumparari"],
        property_city: ["Cetate"],
      },
    };
    const apartmentCentru: Property = {
      ...initialProperty,
      id: 703,
      title: "Apartament Centru",
      beds: 2,
      taxonomies: {
        property_type: ["Apartamente"],
        property_status: ["Cumparari"],
        property_city: ["Centru"],
      },
    };
    vi.mocked(useAllProperties).mockReturnValue({
      data: [studio, apartmentCetate, apartmentCentru],
      isFetched: true,
      isError: false,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    // Bare /proprietati has no resettable user filters -> desktop reset button hidden
    const bareCatalog = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
    const bareCatalogSidebar = bareCatalog.container.querySelector("aside")!;
    expect(within(bareCatalogSidebar).queryByRole("button", { name: /resetează filtrele/i })).not.toBeInTheDocument();
    bareCatalog.unmount();

    // Bare SEO route has no resettable user filters -> desktop reset button hidden
    const bareRoute = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/garsoniere"]}>
          <PropertiesPage tip="garsoniere" />
        </MemoryRouter>
      </HelmetProvider>,
    );
    const bareSidebar = bareRoute.container.querySelector("aside")!;
    expect(within(bareSidebar).queryByRole("button", { name: /resetează filtrele/i })).not.toBeInTheDocument();
    bareRoute.unmount();

    // Filtered empty-results state keeps sidebar reset on desktop and hides empty-state reset on desktop (lg:hidden)
    const emptyFiltered = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/garsoniere?tab=cumparare&q=inexistent"]}>
          <PropertiesPage tip="garsoniere" />
        </MemoryRouter>
      </HelmetProvider>,
    );
    const emptySidebar = emptyFiltered.container.querySelector("aside")!;
    expect(within(emptySidebar).getByRole("button", { name: "Resetează filtrele" })).toBeInTheDocument();
    const emptyStateReset = screen.getByRole("button", { name: "Resetează Filtrele" });
    expect(emptyStateReset.className.split(/\s+/)).toContain("lg:hidden");
    emptyFiltered.unmount();

    // Filtered SEO tip+zone route with matching results -> desktop reset button shown and preserves tip+zone on reset
    const filteredRoute = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/apartamente-cetate?tab=cumparare&rooms=2"]}>
          <LocationProbe />
          <PropertiesPage tip="apartamente" zone="cetate" />
        </MemoryRouter>
      </HelmetProvider>,
    );
    const sidebar = filteredRoute.container.querySelector("aside")!;
    const resetButton = within(sidebar).getByRole("button", { name: "Resetează filtrele" });
    expect(resetButton).toBeInTheDocument();
    expect(screen.getByText("Apartament Cetate")).toBeInTheDocument();
    expect(screen.queryByText("Apartament Centru")).not.toBeInTheDocument();

    fireEvent.click(resetButton);
    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent("/apartamente-cetate");
    });
    expect(within(sidebar).queryByRole("button", { name: "Resetează filtrele" })).not.toBeInTheDocument();
    expect(screen.getByText("Apartament Cetate")).toBeInTheDocument();
    expect(screen.queryByText("Apartament Centru")).not.toBeInTheDocument();
    expect(screen.queryByText("Garsonieră Cetate")).not.toBeInTheDocument();
    filteredRoute.unmount();
  });

  it("does not match non-Alba properties on q=alba via synthetic location and returns accurate q=cugir results", async () => {
    const cugirProperty: Property = {
      ...initialProperty,
      id: 801,
      title: "Spațiu comercial situat în Cugir",
      location: "Alba Iulia", // synthetic fallback from extractLocation
      zone: "",
      taxonomies: {
        property_type: ["spatii-comerciale"],
        property_status: ["inchiriere"],
        property_city: ["Cugir"],
      },
    };
    const albaProperty: Property = {
      ...initialProperty,
      id: 802,
      title: "Apartament zona Alba Micesti",
      location: "Alba Micesti, Alba Iulia",
      zone: "alba-micesti",
      taxonomies: {
        property_type: ["apartamente"],
        property_status: ["cumparare"],
        property_city: ["Alba Micesti"],
      },
    };
    vi.mocked(useAllProperties).mockReturnValue({
      data: [cugirProperty, albaProperty],
      isFetched: true,
      isError: false,
      isFetching: false,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);

    const albaRender = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati?q=alba"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByText("Apartament zona Alba Micesti")).toBeInTheDocument();
    expect(screen.queryByText("Spațiu comercial situat în Cugir")).not.toBeInTheDocument();
    albaRender.unmount();

    const cugirRender = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati?q=cugir"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByText("Spațiu comercial situat în Cugir")).toBeInTheDocument();
    expect(screen.queryByText("Apartament zona Alba Micesti")).not.toBeInTheDocument();
    cugirRender.unmount();

    // Typing "cugir" into the search input produces the same filtered result and URL
    vi.useFakeTimers();
    try {
      const typedRender = render(
        <HelmetProvider>
          <MemoryRouter initialEntries={["/proprietati"]}>
            <LocationProbe />
            <PropertiesPage />
          </MemoryRouter>
        </HelmetProvider>,
      );
      const searchInput = within(typedRender.container.querySelector("aside")!).getByPlaceholderText("Caută anunțuri...");
      fireEvent.change(searchInput, { target: { value: "cugir" } });
      act(() => {
        vi.advanceTimersByTime(350);
      });
      expect(screen.getByTestId("location-probe")).toHaveTextContent("/proprietati?q=cugir");
      expect(screen.getByText("Spațiu comercial situat în Cugir")).toBeInTheDocument();
      expect(screen.queryByText("Apartament zona Alba Micesti")).not.toBeInTheDocument();
      typedRender.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders the full-catalog loading state in-flow on mobile and scoped to the results wrapper on desktop", () => {
    window.history.replaceState({}, "", "/proprietati?zone=alba-micesti&tip=apartamente");
    vi.mocked(useAllProperties).mockReturnValue({
      data: undefined,
      isFetched: false,
      isError: false,
      isFetching: true,
      refetch,
    } as unknown as ReturnType<typeof useAllProperties>);
    vi.mocked(useInitialProperties).mockReturnValue({
      data: [makeAlbaMicestiApartment(0)],
      isLoading: false,
    } as ReturnType<typeof useInitialProperties>);

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati?zone=alba-micesti&tip=apartamente"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>,
    );

    const loadingBlock = screen.getByTestId("full-catalog-loading");
    const classList = loadingBlock.className.split(/\s+/);
    // Mobile (< lg): in normal flow, no unscoped absolute/inset-0/min-h-[400px]
    expect(classList).not.toContain("absolute");
    expect(classList).not.toContain("inset-0");
    expect(classList).not.toContain("min-h-[400px]");
    // Desktop (>= lg): scoped translucent overlay inside relative lg:min-h-[420px] results wrapper
    expect(classList).toContain("lg:absolute");
    expect(classList).toContain("lg:inset-0");
    expect(classList).toContain("lg:bg-background/80");
    expect(loadingBlock.parentElement?.className).toContain("relative");
    expect(loadingBlock.parentElement?.className).toContain("lg:min-h-[420px]");
    expect(screen.getByText("Apartament Alba Micesti 1")).toBeInTheDocument();
  });

  it("renders a location-aware H1 for Împrejurimi, individual localities, and default Alba Iulia", () => {
    vi.mocked(useTaxonomies).mockReturnValue({
      data: {
        property_city: [
          { slug: "cugir", name: "Cugir" },
          { slug: "oarda-de-sus", name: "Oarda de Sus" },
        ],
        property_type: [
          { slug: "case", name: "Case" },
          { slug: "apartamente", name: "Apartamente" },
        ],
        property_status: [],
      },
    } as ReturnType<typeof useTaxonomies>);

    const imprejurimiRender = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/case?tab=cumparare&zoneGroup=imprejurimi"]}>
          <PropertiesPage tip="case" />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Case Împrejurimi");
    imprejurimiRender.unmount();

    const localityRender = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/case?tab=cumparare&zone=cugir"]}>
          <PropertiesPage tip="case" />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Case Cugir");
    localityRender.unmount();

    const albaGroupRender = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/apartamente?tab=cumparare&zoneGroup=alba-iulia"]}>
          <PropertiesPage tip="apartamente" />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Apartamente Alba Iulia");
    albaGroupRender.unmount();

    const defaultRender = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/proprietati"]}>
          <PropertiesPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Anunțuri Imobiliare Alba Iulia");
    defaultRender.unmount();
  });
});
