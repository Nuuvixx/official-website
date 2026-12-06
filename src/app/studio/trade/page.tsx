import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Scales } from "@phosphor-icons/react/dist/ssr";
import ServicePage from "@/components/studio/ServicePage";
import TradeDiscrepancyDemo from "@/components/studio/demos/TradeDiscrepancyDemo";
import { STUDIO_SERVICES } from "@/data/studioServices";

const service = STUDIO_SERVICES.find(s => s.slug === "trade")!;

export const metadata: Metadata = pageMetadata("/studio/trade", {
  title: "Nuuvixx Trade Intelligence | Cross-Border Shipping Document Reconciliation",
  description: "Cross-check commercial invoices, packing lists and purchase orders to find discrepancies before customs filing.",
});

export default function TradeIntelligencePage() {
  return (
    <ServicePage
      service={service}
      tone="ivory"
      icon={<Scales size={15} weight="duotone" aria-hidden />}
      hero={{ lead: "Find where your", accent: "shipping records disagree.", primaryCta: "Start a reconciliation pilot", secondaryCta: "Try the document matcher" }}
      flow={{ label: "Document reconciliation", steps: ["Trade and shipping records","Cross-document checks","Exceptions for review"] }}
      demo={{
        kind: "Synthetic sample",
        title: "Compare a sample shipment's documents",
        intro: "Run the reconciliation check on a synthetic invoice, packing list and purchase order to see how weight, HS code and arithmetic differences are flagged.",
        node: <TradeDiscrepancyDemo headingLevel={3} />,
      }}
      audienceTitle="Who it is for"
      problemsTitle="Where document differences cost time"
      scope={{ title: "Exceptions your operations team can act on", intro: "We deliver structured exception lists for the documents in scope, so your team can resolve differences before filing." }}
      boundary={{ title: "Customs authority", body: "Trade Intelligence verifies and reconciles document data. We do not provide legal customs advice or act as a licensed customs broker." }}
      process={{ title: "From shipment documents to exception briefs", intro: "Document formats, volumes and timing are agreed in the pilot scope." }}
      pricing={{ headline: "Pilot · custom scope", cta: "Start a reconciliation pilot" }}
      faqTitle="Trade document questions"
      intake={{ title: "Request a reconciliation pilot", intro: "Share your typical shipment volume and document formats. We reply to arrange a call about your workflow.", defaultService: "trade-intelligence", sourceContext: "Trade Intelligence Product Page" }}
    />
  );
}
