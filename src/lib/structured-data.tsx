import { siteOrigin } from "./site-origin";

/**
 * Structured data built only from facts the site already states. No ratings, reviews, addresses,
 * awards, staff or customer counts: Nuuvixx publishes none, so none are claimed.
 */

type Json = Record<string, unknown>;

export const ORGANIZATION_ID = `${siteOrigin}/#organization`;

export function organizationJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: "Nuuvixx",
    url: `${siteOrigin}/`,
    logo: `${siteOrigin}/logo.png`,
    description: "Nuuvixx is a software engineering company. Nuuvixx Studio rescues, secures and launches software; Nuuvixx Labs builds open infrastructure for AI agents.",
    sameAs: ["https://github.com/Nuuvixx", "https://x.com/nuuvixx"],
  };
}

export function websiteJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteOrigin}/#website`,
    name: "Nuuvixx",
    url: `${siteOrigin}/`,
    publisher: { "@id": ORGANIZATION_ID },
    inLanguage: "en",
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: new URL(item.path, siteOrigin).toString(),
    })),
  };
}

/** A professional service Nuuvixx offers, with the published starting price when there is one. */
export function serviceJsonLd({ name, description, path, priceFrom }: { name: string; description: string; path: string; priceFrom?: number }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    url: new URL(path, siteOrigin).toString(),
    provider: { "@id": ORGANIZATION_ID },
    areaServed: "Worldwide",
    ...(priceFrom !== undefined && {
      offers: {
        "@type": "Offer",
        priceCurrency: "USD",
        priceSpecification: { "@type": "PriceSpecification", minPrice: priceFrom, priceCurrency: "USD" },
        url: new URL(path, siteOrigin).toString(),
      },
    }),
  };
}

/** Serialise safely: `<` is escaped so text can never close the script element. */
export function JsonLd({ data }: { data: Json | Json[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
