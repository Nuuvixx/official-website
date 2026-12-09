import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { FileText } from "@phosphor-icons/react/dist/ssr";
import ServicePage from "@/components/studio/ServicePage";
import BidRequirementsDemo from "@/components/studio/demos/BidRequirementsDemo";
import { STUDIO_SERVICES } from "@/data/studioServices";

const service = STUDIO_SERVICES.find(s => s.slug === "bids")!;

export const metadata: Metadata = pageMetadata("/studio/bids", {
  title: "Nuuvixx Bid Intelligence | Tender Parsing & Qualification Briefs for Suppliers",
  description: "Extract mandatory qualification clauses, submission deadlines and compliance matrices from long tender documents.",
});

export default function BidIntelligencePage() {
  return (
    <ServicePage
      service={service}
      tone="copper"
      icon={<FileText size={15} weight="duotone" aria-hidden />}
      hero={{ lead: "Find the requirements", accent: "that decide the bid.", primaryCta: "Commission a tender brief", secondaryCta: "See the sample tender brief" }}
      flow={{ label: "Tender review", steps: ["Tender documents","Qualification gates","Response brief"] }}
      demo={{
        kind: "Guided synthetic walkthrough",
        title: "Read a sample tender analysis",
        intro: "Read example findings on mandatory criteria and disqualification risks from a synthetic procurement excerpt.",
        node: <BidRequirementsDemo headingLevel={3} />,
      }}
      audienceTitle="Who it is for"
      problemsTitle="Where bid time goes"
      scope={{ title: "Tender briefs and compliance matrices", intro: "The entry offer covers a concise qualification brief. A full matrix or addendum review can be scoped separately." }}
      boundary={{ title: "Award decisions", body: "Tender decisions are made by the procuring authority. We extract requirements and highlight risks; we do not guarantee awards." }}
      process={{ title: "From tender documents to a response brief", intro: "We confirm the turnaround for each tender once we have reviewed its documents and deadline." }}
      pricing={{ cta: "Commission a tender brief" }}
      faqTitle="Bid Intelligence questions"
      intake={{ title: "Commission a tender brief", intro: "Share the tender title, a link to the documents, or the deadline. We reply to confirm scope and timing before starting.", defaultService: "bid-intelligence", sourceContext: "Bid Intelligence Product Page" }}
    />
  );
}
