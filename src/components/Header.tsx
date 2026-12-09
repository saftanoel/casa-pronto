import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown, Menu, X, Phone, Mail, Search } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { useSearch } from "@/context/SearchContext";
import { useAllProperties } from "@/hooks/useProperties";
import { getPropertyLocationGroup } from "@/data/propertyLocationGroups";
import {
  getAvailableNavigationLocations,
  getNavigationCategories,
  INDIVIDUAL_NAVIGATION_LOCATIONS,
  PROPERTY_NAVIGATION,
  UNCLASSIFIED_NAVIGATION_LOCATIONS,
  type NavigationCategory,
  type NavigationTransaction,
} from "@/data/propertyNavigation";
import { buildPropertyListingUrl } from "@/data/propertyListingRoutes";

const logo = "https://www.casapronto.ro/wp-content/uploads/2026/03/logo3-D-qtkmdT.jpg";

const ROOM_LINKS = [
  { value: "1", label: "1 cameră" },
  { value: "2", label: "2 camere" },
  { value: "3", label: "3 camere" },
  { value: "4+", label: "4+ camere" },
] as const;

interface ContextualLinksProps {
  transaction: NavigationTransaction;
  category: NavigationCategory;
  onNavigate: () => void;
  mobile?: boolean;
}

function ListingMenuLink({
  to,
  children,
  onNavigate,
  className,
}: {
  to: string;
  children: React.ReactNode;
  onNavigate: () => void;
  className?: string;
}) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className={cn(
        "block rounded-md px-3 py-2 text-sm text-foreground/80 transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
    >
      {children}
    </Link>
  );
}

function LocationLinks({ transaction, category, onNavigate, mobile = false }: ContextualLinksProps) {
  const { data: allProperties = [] } = useAllProperties();
  const [desktopExpanded, setDesktopExpanded] = useState<"localities" | "zones" | "">("");
  const otherLocations = getAvailableNavigationLocations(
    allProperties,
    transaction,
    category,
    INDIVIDUAL_NAVIGATION_LOCATIONS,
  );
  const unclassifiedLocations = getAvailableNavigationLocations(
    allProperties,
    transaction,
    category,
    UNCLASSIFIED_NAVIGATION_LOCATIONS,
  );

  const renderLinks = (locations: readonly { slug: string; label: string }[]) => (
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
      {locations.map((location) => (
        <ListingMenuLink
          key={location.slug}
          to={buildPropertyListingUrl({ tab: transaction, tip: category.slug, zone: location.slug })}
          onNavigate={onNavigate}
        >
          {location.label}
        </ListingMenuLink>
      ))}
    </div>
  );

  if (!otherLocations.length && !unclassifiedLocations.length) return null;

  if (mobile) {
    return (
      <Accordion type="single" collapsible className="mt-2 rounded-md border border-border/70 px-3">
        {otherLocations.length > 0 && (
          <AccordionItem value="localities" className="border-border/70">
            <AccordionTrigger className="font-sans -mx-1.5 rounded-md px-2.5 py-3 text-sm font-medium transition-colors hover:no-underline data-[state=open]:bg-accent/60 data-[state=open]:font-semibold data-[state=open]:text-primary [&[data-state=open]>svg]:text-primary">
              Alte localități
            </AccordionTrigger>
            <AccordionContent>{renderLinks(otherLocations)}</AccordionContent>
          </AccordionItem>
        )}
        {unclassifiedLocations.length > 0 && (
          <AccordionItem value="zones" className="border-0">
            <AccordionTrigger className="font-sans -mx-1.5 rounded-md px-2.5 py-3 text-sm font-medium transition-colors hover:no-underline data-[state=open]:bg-accent/60 data-[state=open]:font-semibold data-[state=open]:text-primary [&[data-state=open]>svg]:text-primary">
              Alte zone
            </AccordionTrigger>
            <AccordionContent>{renderLinks(unclassifiedLocations)}</AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    );
  }

  const expandableSection = (
    value: "localities" | "zones",
    label: string,
    locations: readonly { slug: string; label: string }[],
  ) => {
    if (!locations.length) return null;
    const isOpen = desktopExpanded === value;
    const id = `header-${transaction}-${category.slug}-${value}`;
    return (
      <div className="border-t border-border/70 pt-2">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => setDesktopExpanded(isOpen ? "" : value)}
          className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {label}
          <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
        </button>
        {isOpen && <div id={id} className="pt-1">{renderLinks(locations)}</div>}
      </div>
    );
  };

  return (
    <div className="mt-3 space-y-2">
      {expandableSection("localities", "Alte localități", otherLocations)}
      {expandableSection("zones", "Alte zone", unclassifiedLocations)}
    </div>
  );
}

function CategoryLinks({ transaction, category, onNavigate, mobile = false }: ContextualLinksProps) {
  const hasAlbaIulia = category.groupAvailability.includes("alba-iulia");
  const hasImprejurimi = category.groupAvailability.includes("imprejurimi");
  const linkClass = mobile ? "px-3 py-2.5" : "";

  return (
    <div className={cn("space-y-1", mobile && "px-1 pb-1")}>
      {hasAlbaIulia && (
        <ListingMenuLink
          to={buildPropertyListingUrl({ tab: transaction, tip: category.slug, zoneGroup: "alba-iulia" })}
          onNavigate={onNavigate}
          className={cn("font-medium text-primary", linkClass)}
        >
          {category.slug === "apartamente"
            ? "Toate apartamentele – Alba Iulia"
            : `${category.label} – Alba Iulia`}
        </ListingMenuLink>
      )}

      {category.slug === "apartamente" && hasAlbaIulia && (
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {ROOM_LINKS.map((room) => (
            <ListingMenuLink
              key={room.value}
              to={buildPropertyListingUrl({
                tab: transaction,
                tip: "apartamente",
                zoneGroup: "alba-iulia",
                rooms: room.value,
              })}
              onNavigate={onNavigate}
              className={linkClass}
            >
              {room.label}
            </ListingMenuLink>
          ))}
          <ListingMenuLink
            to={buildPropertyListingUrl({ tab: transaction, tip: "garsoniere", zoneGroup: "alba-iulia" })}
            onNavigate={onNavigate}
            className={linkClass}
          >
            Garsoniere – Alba Iulia
          </ListingMenuLink>
        </div>
      )}

      {hasImprejurimi && (
        <ListingMenuLink
          to={buildPropertyListingUrl({ tab: transaction, tip: category.slug, zoneGroup: "imprejurimi" })}
          onNavigate={onNavigate}
          className={linkClass}
        >
          {category.label} – {getPropertyLocationGroup("imprejurimi")?.label}
        </ListingMenuLink>
      )}

      <LocationLinks transaction={transaction} category={category} onNavigate={onNavigate} mobile={mobile} />
    </div>
  );
}

function MobileTransactionMenu({ transaction, onNavigate }: { transaction: NavigationTransaction; onNavigate: () => void }) {
  const config = PROPERTY_NAVIGATION[transaction];

  return (
    <Accordion type="single" collapsible className="rounded-md bg-muted/40 px-3">
      {config.sections.map((section) => (
        <div key={section.label || "main"} className="py-1">
          {section.label && <p className="px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{section.label}</p>}
          {section.categories.map((category) => (
            <AccordionItem key={category.slug} value={category.slug} className="border-border/70">
              <AccordionTrigger className="font-sans -mx-1.5 rounded-md px-2.5 py-3 text-sm font-medium transition-colors hover:no-underline data-[state=open]:bg-accent/70 data-[state=open]:font-semibold data-[state=open]:text-primary [&[data-state=open]>svg]:text-primary">
                {category.label}
              </AccordionTrigger>
              <AccordionContent>
                <CategoryLinks transaction={transaction} category={category} onNavigate={onNavigate} mobile />
              </AccordionContent>
            </AccordionItem>
          ))}
        </div>
      ))}
    </Accordion>
  );
}

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [localSearch, setLocalSearch] = useState("");
  const [openDesktopMenu, setOpenDesktopMenu] = useState<NavigationTransaction | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Record<NavigationTransaction, string>>({
    cumparare: "apartamente",
    inchiriere: "apartamente",
  });
  const searchInputRef = useRef<HTMLInputElement>(null);
  const desktopNavigationRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { setFilter } = useSearch();

  useEffect(() => {
    const handleScroll = () => setScrollProgress(Math.min(window.scrollY / 200, 1));
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeNavigation = useCallback(() => {
    setOpenDesktopMenu(null);
    setIsMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!openDesktopMenu) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenDesktopMenu(null);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!desktopNavigationRef.current?.contains(event.target as Node)) setOpenDesktopMenu(null);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [openDesktopMenu]);

  const handleDesktopMenu = (transaction: NavigationTransaction) => {
    setOpenDesktopMenu((current) => {
      const next = current === transaction ? null : transaction;
      if (next) setSelectedCategory((categories) => ({ ...categories, [transaction]: "apartamente" }));
      return next;
    });
  };

  const handleSearchToggle = () => {
    setIsSearchOpen((open) => {
      if (!open) setTimeout(() => searchInputRef.current?.focus(), 100);
      return !open;
    });
  };

  const handleSearchSubmit = useCallback(() => {
    if (!localSearch.trim()) return;
    const query = localSearch.trim();
    if (location.pathname.includes("/proprietati")) {
      setFilter("searchQuery", query);
      navigate(`/proprietati?q=${encodeURIComponent(query)}`, { replace: true });
    } else {
      navigate(`/proprietati?q=${encodeURIComponent(query)}`);
    }
    setIsSearchOpen(false);
    setIsMenuOpen(false);
  }, [localSearch, location.pathname, navigate, setFilter]);

  const handleSearchKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter") handleSearchSubmit();
  };

  const handleNavClick = (event: React.MouseEvent, href: string) => {
    if (href === "/") {
      event.preventDefault();
      if (location.pathname === "/") window.scrollTo({ top: 0, behavior: "smooth" });
      else {
        navigate("/");
        setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 100);
      }
    } else if (href.startsWith("/#")) {
      event.preventDefault();
      const hash = href.substring(1);
      if (location.pathname === "/") document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" });
      else navigate("/" + hash);
    } else {
      event.preventDefault();
      navigate(href);
    }
    closeNavigation();
  };

  const selectedDesktopCategory = openDesktopMenu
    ? getNavigationCategories(openDesktopMenu).find((category) => category.slug === selectedCategory[openDesktopMenu])
    : undefined;

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 border-b border-border backdrop-blur-md"
      style={{ backgroundColor: `hsl(0 65% ${100 - scrollProgress * 6}% / 0.95)`, transition: "background-color 150ms" }}
    >
      <div className="bg-foreground py-2 text-background">
        <div className="container mx-auto flex items-center justify-between px-4 text-sm">
          <div className="flex items-center gap-6">
            <a href="tel:0740197476" className="flex items-center gap-2 transition-colors hover:text-primary"><Phone className="h-3.5 w-3.5" /><span className="hidden sm:inline">0740 197 476</span></a>
            <a href="mailto:casa_pronto@yahoo.com" className="flex items-center gap-2 transition-colors hover:text-primary"><Mail className="h-3.5 w-3.5" /><span className="hidden sm:inline">casa_pronto@yahoo.com</span></a>
          </div>
          <p className="hidden text-background/70 md:block">Din 2004 vă punem la dispoziție cele mai frumoase proprietăți</p>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="relative flex h-16 items-center justify-between md:h-20">
          <a href="/" onClick={(event) => handleNavClick(event, "/")} className="flex cursor-pointer items-center gap-3">
            <img src={logo} alt="Casa Pronto Logo" className="h-14 w-auto object-contain md:h-18" />
            <div className="hidden sm:block"><h1 className="font-serif text-lg font-bold leading-tight">Casa Pronto</h1><p className="text-xs text-muted-foreground">Imobiliare</p></div>
          </a>

          <nav ref={desktopNavigationRef} aria-label="Navigare principală" data-testid="desktop-navigation" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-5 lg:flex">
            <a href="/" onClick={(event) => handleNavClick(event, "/")} className="relative text-sm font-medium text-foreground/80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Acasă</a>
            {(["cumparare", "inchiriere"] as const).map((transaction) => {
              const isOpen = openDesktopMenu === transaction;
              const config = PROPERTY_NAVIGATION[transaction];
              return (
                <div key={transaction} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`mega-menu-${transaction}`}
                    onClick={() => handleDesktopMenu(transaction)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {config.label}<ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && selectedDesktopCategory && (
                    <div id={`mega-menu-${transaction}`} role="region" aria-label={`${config.label} – categorii`} className="absolute left-1/2 top-full z-50 mt-4 grid w-[min(780px,calc(100vw-2rem))] -translate-x-1/2 grid-cols-[230px_1fr] overflow-hidden rounded-xl border border-border bg-background shadow-xl">
                      <div className="border-r border-border bg-muted/35 p-3">
                        {config.sections.map((section) => (
                          <div key={section.label || "main"} className="mb-3 last:mb-0">
                            {section.label && <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{section.label}</p>}
                            {section.categories.map((category) => (
                              <button
                                key={category.slug}
                                type="button"
                                aria-pressed={selectedDesktopCategory.slug === category.slug}
                                onClick={() => setSelectedCategory((categories) => ({ ...categories, [transaction]: category.slug }))}
                                className={cn("flex w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary", selectedDesktopCategory.slug === category.slug ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted")}
                              >
                                {category.label}
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                      <div className="max-h-[min(70vh,560px)] overflow-y-auto p-4">
                        <p className="mb-2 font-serif text-lg font-semibold">{selectedDesktopCategory.label}</p>
                        <CategoryLinks transaction={transaction} category={selectedDesktopCategory} onNavigate={closeNavigation} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <a href="/proprietati" onClick={(event) => handleNavClick(event, "/proprietati")} className="text-sm font-medium text-foreground/80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Toate proprietățile</a>
            <a href="/#about" onClick={(event) => handleNavClick(event, "/#about")} className="text-sm font-medium text-foreground/80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Despre noi</a>
            <a href="/#contact" onClick={(event) => handleNavClick(event, "/#contact")} className="text-sm font-medium text-foreground/80 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Contact</a>
          </nav>

          <div className="hidden items-center gap-4 lg:flex">
            <div className={cn("overflow-hidden transition-all duration-300", isSearchOpen ? "w-64" : "w-0")}>
              <Input ref={searchInputRef} placeholder="Caută proprietăți..." value={localSearch} onChange={(event) => setLocalSearch(event.target.value)} onKeyDown={handleSearchKeyDown} className="h-9" />
            </div>
            <Button variant="ghost" size="icon" aria-label={isSearchOpen ? "Închide căutarea" : "Deschide căutarea"} className="text-foreground/70" onClick={handleSearchToggle}>{isSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}</Button>
          </div>

          <button type="button" aria-label={isMenuOpen ? "Închide meniul" : "Deschide meniul"} aria-expanded={isMenuOpen} aria-controls="mobile-navigation" onClick={() => setIsMenuOpen((open) => !open)} className="rounded-lg p-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden">
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      <div id="mobile-navigation" data-testid="mobile-navigation" className={cn("overflow-hidden transition-all duration-300 lg:hidden", isMenuOpen ? "max-h-[calc(100vh-7rem)] overflow-y-auto border-t border-border" : "max-h-0")}>
        <nav aria-label="Navigare mobilă" className="container mx-auto flex flex-col gap-2 px-4 py-4">
          <Input placeholder="Caută proprietăți..." value={localSearch} onChange={(event) => setLocalSearch(event.target.value)} onKeyDown={handleSearchKeyDown} className="mb-2" />
          <a href="/" onClick={(event) => handleNavClick(event, "/")} className="rounded-lg px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Acasă</a>
          <Accordion type="single" collapsible>
            {(["cumparare", "inchiriere"] as const).map((transaction) => (
              <AccordionItem key={transaction} value={transaction} className="border-b-0">
                <AccordionTrigger className="font-sans rounded-lg px-4 py-3 text-sm font-medium transition-colors hover:bg-muted hover:no-underline data-[state=open]:bg-accent data-[state=open]:font-semibold data-[state=open]:text-primary [&[data-state=open]>svg]:text-primary">
                  {PROPERTY_NAVIGATION[transaction].label}
                </AccordionTrigger>
                <AccordionContent className="px-1"><MobileTransactionMenu transaction={transaction} onNavigate={closeNavigation} /></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <a href="/proprietati" onClick={(event) => handleNavClick(event, "/proprietati")} className="rounded-lg px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Toate proprietățile</a>
          <a href="/#about" onClick={(event) => handleNavClick(event, "/#about")} className="rounded-lg px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Despre noi</a>
          <a href="/#contact" onClick={(event) => handleNavClick(event, "/#contact")} className="rounded-lg px-4 py-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Contact</a>
        </nav>
      </div>
    </header>
  );
};

export default Header;
