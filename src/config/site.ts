export interface SiteConfig {
  readonly brandName: string;
  readonly tagline: string;
  readonly defaultDescription: string;
  readonly locale: "de-DE" | "en-US";
  readonly addressRegister: "Sie" | "Du";
  readonly domain: string;
  readonly contactEmail: string;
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
  brandName: "Blueprint: Website",
  tagline: "Statische Kunden-Websites mit Design-System und Higgsfield-Asset-Pipeline.",
  defaultDescription:
    "Produktionsreifes Website-Template auf Basis von Astro, React 19, Tailwind v4 und barrierefreier Qualitätssicherung.",
  locale: "de-DE",
  addressRegister: "Sie",
  domain: "https://example.com",
  contactEmail: "kontakt@example.com",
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
