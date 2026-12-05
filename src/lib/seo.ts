import type { Metadata } from "next";

/**
 * Per-route metadata: one canonical URL, matching Open Graph and Twitter cards, and a social image
 * rendered from the page title. Paths are relative; `metadataBase` in the root layout makes them
 * absolute on the canonical origin.
 */
export function pageMetadata(path: string, { title, description, ...rest }: Metadata & { title: string; description: string }): Metadata {
  const image = `/api/og?title=${encodeURIComponent(title.replace(/\s+\|\s+Nuuvixx(?: Studio| Labs)?$/, ""))}`;
  return {
    ...rest,
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Nuuvixx",
      locale: "en_US",
      url: path,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", site: "@nuuvixx", title, description, images: [image] },
  };
}
