import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ShoppingCart } from "@phosphor-icons/react/dist/ssr";
import ServicePage from "@/components/studio/ServicePage";
import CommerceRescueValidator from "@/components/studio/commerce/CommerceRescueValidator";
import { STUDIO_SERVICES } from "@/data/studioServices";

const service = STUDIO_SERVICES.find(s => s.slug === "commerce")!;

export const metadata: Metadata = pageMetadata("/studio/commerce", {
  title: "Commerce Rescue — Google Merchant Center Feed Diagnostics & Repair | Nuuvixx",
  description: "Diagnose broken product feeds, variant mismatches, and Google Merchant Center disapprovals. Fixed-scope audit and remediation for Shopify stores.",
});

export default function CommerceRescuePage() {
  return (
    <ServicePage
      service={service}
      tone="amber"
      icon={<ShoppingCart size={15} weight="duotone" aria-hidden />}
      hero={{ lead: "Find the fault", accent: "in your product feed.", primaryCta: "Request feed remediation", secondaryCta: "Run the feed diagnostic" }}
      flow={{ label: "Product feed repair", steps: ["Catalog data","Field and link checks","Repair plan"] }}
      demo={{
        kind: "Working tool",
        title: "Diagnose product-feed issues",
        intro: "Upload a CSV, TSV or Google Base XML feed, or start from a sample feed. Each product is checked against documented Merchant Center specifications and every issue comes with a suggested fix. Local checks do not predict Merchant Center decisions.",
        node: <CommerceRescueValidator />,
      }}
      audienceTitle="Who it is for"
      problemsTitle="Problems we fix"
      scope={{ title: "Documented fixes, clearly scoped", intro: "We deliver concrete fixes and documentation for the issues in scope. Here is what is included and what is not." }}
      boundary={{ title: "Merchant Center decisions", body: "We fix documented feed and attribute errors. Approval and reinstatement decisions are made by Google; resolving the underlying data is the prerequisite, not a guarantee." }}
      process={{ title: "From feed export to corrected catalog", intro: "Timing depends on catalog size and the access you can share; we confirm it in the scope." }}
      pricing={{ cta: "Request feed remediation" }}
      faqTitle="Feed remediation questions"
      intake={{ title: "Start a Commerce Rescue engagement", intro: "Share your store URL and the symptoms you see in Merchant Center. We reply to confirm scope before any work starts.", defaultService: "commerce-rescue", sourceContext: "Commerce Rescue Product Page" }}
    />
  );
}
