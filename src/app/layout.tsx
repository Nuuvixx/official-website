import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";

import NavigationBar from "@/components/layout/NavigationBar";
import Footer from "@/components/layout/Footer";
import CommandPalette from "@/components/layout/CommandPalette";
import MotionRoot from "@/components/motion/MotionRoot";
import HashHistory from "@/components/layout/HashHistory";
import { siteOrigin } from "@/lib/site-origin";
import { JsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/structured-data";

// Accent italic for a few words per page. Self-hosted by next/font at build time (SIL OFL 1.1).
const accent = Instrument_Serif({
  weight: "400",
  style: "italic",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-instrument-serif",
});

const description = "Nuuvixx Studio rescues, secures and launches unfinished or AI-built software. Nuuvixx Labs builds open infrastructure for AI agents.";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: "Nuuvixx — Software Engineering Studio & Open Agent Infrastructure",
    template: "%s — Nuuvixx",
  },
  description,
  applicationName: "Nuuvixx",
  openGraph: {
    type: "website",
    siteName: "Nuuvixx",
    locale: "en_US",
    title: "Nuuvixx — Software Engineering Studio & Open Agent Infrastructure",
    description,
    images: [{ url: "/api/og", width: 1200, height: 630, alt: "Nuuvixx" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@nuuvixx",
    images: ["/api/og"],
  },
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#101116",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${accent.variable}`}
    >
      <head>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </head>
      <body>
        <a className="skip-to-content" href="#main-content">Skip to content</a>
        <NavigationBar />
        <CommandPalette />
        <MotionRoot />
        <HashHistory />
        <main id="main-content" tabIndex={-1} style={{ minHeight: "100vh", paddingTop: "var(--navigation-height)" }}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
