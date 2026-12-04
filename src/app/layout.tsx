import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

import SmoothScroller from "@/components/layout/SmoothScroller";
import NavigationBar from "@/components/layout/NavigationBar";
import Footer from "@/components/layout/Footer";
import CommandPalette from "@/components/layout/CommandPalette";
import NoiseOverlay from "@/components/layout/NoiseOverlay";
import RouteInteractiveGrid from "@/components/layout/RouteInteractiveGrid";

export const metadata: Metadata = {
  title: "Nuuvixx | AI Infrastructure & Commercial Engineering Studio",
  description: "Nuuvixx builds the layer beneath modern AI systems: open-source agent infrastructure in Nuuvixx Labs, and high-impact commercial engineering divisions in Nuuvixx Studio.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html 
      lang="en" 
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Nuuvixx",
              "url": "https://nuuvixx.com",
              "logo": "https://nuuvixx.com/logo.png",
              "description": "Infrastructure for the machines that think. Open-source agent infrastructure (Nuuvixx Labs) and commercial engineering divisions (Nuuvixx Studio).",
              "sameAs": [
                "https://github.com/Nuuvixx",
                "https://x.com/nuuvixx"
              ]
            })
          }}
        />
      </head>
      <body>
        <a className="skip-to-content" href="#main-content">Skip to content</a>
        <NoiseOverlay />
        <RouteInteractiveGrid />
        <SmoothScroller>
          <NavigationBar />
          <CommandPalette />
          <main id="main-content" tabIndex={-1} style={{ minHeight: "100vh", paddingTop: "80px" }}>
            {children}
          </main>
          <Footer />
        </SmoothScroller>
      </body>
    </html>
  );
}
