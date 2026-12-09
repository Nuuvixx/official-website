import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/projects", {
  title: "Products & Projects | Nuuvixx",
  description: "Explore Nuuvixx’s work on agent execution, tool discovery, issue triage, and related software projects.",
});

const projects = [
  { name: "AgentChaos", description: "Run simulated fault and recovery experiments on sample agent workflows.", category: "Research", href: "https://github.com/Nuuvixx/agentchaos" },
  { name: "BugPulse", description: "Experimental CLI and MCP clients require a compatible backend. See the source directory for current limitations.", category: "Experimental", href: "/open-source" },
];

export default function ProjectsPage() {
  return (
    <PublicPage
      group={<Link href="/labs">Nuuvixx Labs</Link>}
      title={<>Products &amp; <em>projects.</em></>}
      intro="Explore tools and projects for building agents, finding what they need, and understanding how they behave."
      theme="labs"
      actions={<PublicAction href="/open-source">Browse public repositories</PublicAction>}
    >
      <PublicSection title="Agent infrastructure">
        <PublicDirectory items={projects} />
      </PublicSection>
      <PublicSection title="Related work">
        <PublicDirectory items={[
          { name: "CareerOS", description: "Related job-application tooling. End-to-end setup, including the documented résumé worker, is unverified.", category: "Developer project", href: "https://github.com/ritinpaul/CareerOS" },
        ]} />
      </PublicSection>
    </PublicPage>
  );
}
