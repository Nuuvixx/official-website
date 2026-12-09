import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ShoppingCart } from "@phosphor-icons/react/dist/ssr";
import ServicePage from "@/components/studio/ServicePage";
import CommerceRescueValidator from "@/components/studio/commerce/CommerceRescueValidator";
import { STUDIO_SERVICES } from "@/data/studioServices";

const service = STUDIO_SERVICES.find(s => s.slug === "commerce")!;

export const metadata: Metadata = pageMetadata("/studio/commerce", {
  title: "Commerce Rescue for Google Merchant Center | Nuuvixx",
  description: "Diagnose broken product feeds, variant mismatches, and Google Merchant Center disapprovals. Fixed-scope audit and remediation for Shopify stores.",
});

export default function CommerceRescuePage() {
  return (
    <ServicePage
      service={service}
      tone="amber"
      icon={<ShoppingCart size={15} weight="duotone" aria-hidden />}
      hero={{ lead: "Find the fault", accent: "in your product feed.", primaryCta: "Request a feed diagnostic", secondaryCta: "Run the feed diagnostic" }}
      flow={{ label: "Product feed repair", steps: ["Catalog data","Field and link checks","Repair plan"] }}
      demo={{
        kind: "Working tool",
        title: "Diagnose product-feed issues",
        intro: "Upload a CSV, TSV or Google Base XML feed, or start from a sample feed. Each product is checked against documented Merchant Center specifications and every issue comes with a suggested fix. Local checks do not predict Merchant Center decisions.",
        node: <CommerceRescueValidator />,
      }}
      audienceTitle="Who it is for"
      problemsTitle="Problems we fix"
      scope={{ title: "Documented fixes, clearly scoped", intro: "The diagnostic covers one bounded feed and prioritizes corrections. Implementation and larger catalogs are quoted separately." }}
      boundary={{ title: "Merchant Center decisions", body: "Google decides approvals and reinstatements. Local checks can identify feed issues and guide what to verify in Merchant Center." }}
      process={{ title: "From feed export to corrected catalog", intro: "Timing depends on catalog size and the access you can share; we confirm it in the scope." }}
      pricing={{ cta: "Request a feed diagnostic" }}
      faqTitle="Feed remediation questions"
      intake={{ title: "Start a Commerce Rescue engagement", intro: "Share your store URL and the symptoms you see in Merchant Center. We reply to confirm scope before any work starts.", defaultService: "commerce-rescue", sourceContext: "Commerce Rescue Product Page" }}
    />
  );
}
