export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface SiteConfig {
  readonly brandName: string;
  readonly brandMark: string;
  readonly tagline: string;
  readonly defaultDescription: string;
  readonly locale: "de-DE" | "en-US";
  readonly addressRegister: "Sie" | "Du";
  readonly domain: string;
  readonly ogImage?: string;
  readonly contactEmail: string;
  readonly formEndpoint?: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly navigation: readonly NavItem[];
  readonly legal: {
    readonly companyName: string;
    readonly street: string;
    readonly postalCodeAndCity: string;
    readonly country: string;
    readonly representative: string;
    readonly phone: string;
    readonly vatId: string;
  };
}

export const SITE_CONFIG: SiteConfig = {
  brandName: "[Firmenname]",
  brandMark: "FN",
  tagline: "Klare Lösungen für Ihre Kundinnen und Kunden.",
  defaultDescription:
    "Offizielle Website von [Firmenname] – schnell, barrierefrei und DSGVO-konform.",
  locale: "de-DE",
  addressRegister: "Sie",
  domain: "https://example.com",
  contactEmail: "kontakt@example.com",
  ctaLabel: "Kontakt aufnehmen",
  ctaHref: "/#kontakt",
  navigation: [
    { label: "Leistungen", href: "/#leistungen" },
    { label: "Über uns", href: "/#ueber-uns" },
    { label: "Kontakt", href: "/#kontakt" },
  ],
  legal: {
    companyName: "[Firmenname eintragen]",
    street: "[Straße und Hausnummer]",
    postalCodeAndCity: "[PLZ Ort]",
    country: "Deutschland",
    representative: "[Vertretungsberechtigte Person]",
    phone: "[Telefonnummer]",
    vatId: "[USt-IdNr. optional]",
  },
};
