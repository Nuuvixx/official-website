import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import ServicePage from "@/components/studio/ServicePage";
import SecureCodeAuditorDemo from "@/components/studio/demos/SecureCodeAuditorDemo";
import { STUDIO_SERVICES } from "@/data/studioServices";

const service = STUDIO_SERVICES.find(s => s.slug === "secure")!;

export const metadata: Metadata = pageMetadata("/studio/secure", {
  title: "Nuuvixx Secure | Security Reviews for AI-Built and Vibe-Coded Apps",
  description: "Scoped access-control and code security reviews for applications built with Cursor, Bolt and Supabase: row-level security, exposed keys and unprotected server actions.",
});

export default function NuuvixxSecurePage() {
  return (
    <ServicePage
      service={service}
      tone="lavender"
      icon={<ShieldCheck size={15} weight="duotone" aria-hidden />}
      hero={{ lead: "Know who can access", accent: "your application.", primaryCta: "Request a security review", secondaryCta: "See sample access findings" }}
      flow={{ label: "Authorization review", steps: ["User and role model","Access boundaries","Findings and scoped fixes"] }}
      demo={{
        kind: "Guided synthetic walkthrough",
        title: "Inspect a sample access-control review",
        intro: "Read example access-control findings for a synthetic Next.js and Supabase snippet.",
        node: <SecureCodeAuditorDemo headingLevel={3} />,
      }}
      audienceTitle="Who it is for"
      problemsTitle="What we look for"
      scope={{ title: "Findings with fixes you can apply", intro: "The targeted review covers authentication or authorization in one agreed area. Broader review and implementation of fixes are quoted separately." }}
      boundary={{ title: "Handling your code", body: "Before you share code, we agree approved access, tools, storage, deletion and confidentiality terms, including an NDA where needed." }}
      process={{ title: "From access model to findings", intro: "Timing depends on the size of the codebase and the access you can share; we confirm it in the scope." }}
      pricing={{ cta: "Request a security review" }}
      faqTitle="Security review questions"
      intake={{ title: "Request a security review", intro: "Share your framework, database and what you are concerned about. We reply to agree scope and terms before any code is shared.", defaultService: "nuuvixx-secure", sourceContext: "Nuuvixx Secure Product Page" }}
    />
  );
}
