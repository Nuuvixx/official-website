import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { VideoCamera } from "@phosphor-icons/react/dist/ssr";
import ServicePage from "@/components/studio/ServicePage";
import CreativeWorkflowDemo from "@/components/studio/demos/CreativeWorkflowDemo";
import { STUDIO_SERVICES } from "@/data/studioServices";

const service = STUDIO_SERVICES.find(s => s.slug === "creative")!;

export const metadata: Metadata = pageMetadata("/studio/creative", {
  title: "Nuuvixx Creative | Commercial Video Production & Campaign Variations",
  description: "Commercial video ads, product demonstrations and campaign variations for ecommerce and SaaS brands.",
});

export default function NuuvixxCreativePage() {
  return (
    <ServicePage
      service={service}
      tone="rose"
      icon={<VideoCamera size={15} weight="duotone" aria-hidden />}
      hero={{ lead: "Make commercial video", accent: "more repeatable.", primaryCta: "Commission a creative package", secondaryCta: "Explore the storyboard demo" }}
      flow={{ label: "Creative production", steps: ["Product brief","Storyboard","Campaign variants"] }}
      demo={{
        kind: "Guided synthetic walkthrough",
        title: "From product brief to storyboard",
        intro: "See how a sample product brief becomes hooks, a storyboard and audio cues. The brief and the outputs are illustrative samples.",
        node: <CreativeWorkflowDemo headingLevel={3} />,
      }}
      audienceTitle="Who it is for"
      problemsTitle="Creative bottlenecks we address"
      scope={{ title: "Edited assets ready for your ad accounts", intro: "The starting scope covers one deliverable. We agree its format, asset rights, intended use and revisions in the quote." }}
      boundary={{ title: "Licensing", body: "The sources and licences for fonts, music, voice and media are agreed in scope before production starts." }}
      process={{ title: "From product brief to campaign variants", intro: "Timing depends on the package and the number of revisions; we confirm it in the scope." }}
      pricing={{ cta: "Commission a creative package" }}
      faqTitle="Creative production questions"
      intake={{ title: "Commission a creative package", intro: "Share your product link and creative goals. We reply with concept directions and a scope before production starts.", defaultService: "nuuvixx-creative", sourceContext: "Nuuvixx Creative Product Page" }}
    />
  );
}
