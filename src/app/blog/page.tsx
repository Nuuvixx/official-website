import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/blog", {
  title: "Blog & Dispatch — Nuuvixx",
  description: "Engineering writing, project documentation and research notes from Nuuvixx Studio and Nuuvixx Labs.",
});

export default function BlogPage() {
  return (
    <PublicPage
      group="Writing"
      title={<>Engineering <em>dispatch.</em></>}
      intro="Notes on the systems we build, the failures we study, and the decisions behind the work."
      actions={<PublicAction href="https://github.com/Nuuvixx">Follow the repositories</PublicAction>}
    >
      <PublicSection title="Read the work">
        <p>We haven’t published articles here yet. The project documentation is available while the dispatch takes shape.</p>
        <PublicDirectory items={[
          { name: "AgentChaos documentation", description: "Read how the framework measures agent behavior under infrastructure faults.", href: "https://github.com/Nuuvixx/agentchaos" },
          { name: "BugPulse CLI documentation", description: "Get started with issue triage from a terminal.", href: "https://github.com/Nuuvixx/BugPulse-CLI" },
          { name: "Research", description: "Explore the questions driving Nuuvixx Labs.", href: "/research" },
        ]} />
      </PublicSection>
    </PublicPage>
  );
}
