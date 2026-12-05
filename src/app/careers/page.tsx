import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import PublicPage, { PublicAction, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/careers", {
  title: "Careers — Nuuvixx",
  description: "Hiring information at Nuuvixx and practical ways to contribute to Nuuvixx projects, from code and documentation to issue reports.",
});

export default function CareersPage() {
  return (
    <PublicPage variant="editorial"
      group="Company"
      title={<>Careers at <em>Nuuvixx.</em></>}
      intro="We care about how software behaves under pressure and how clearly its engineers can explain what they built."
      actions={<PublicAction href="/contributors">Find ways to contribute</PublicAction>}
    >
      <PublicSection title="Open positions">
        <p>There are no open positions listed. If our work on reliable systems interests you, you can explore the public projects or contact us about collaborating.</p>
        <PublicAction href="/contact">Contact Nuuvixx</PublicAction>
      </PublicSection>
    </PublicPage>
  );
}
