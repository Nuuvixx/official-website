import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/projects", {
  title: "Products & Projects | Nuuvixx",
  description: "Explore Nuuvixx’s work on agent execution, tool discovery, issue triage, and related software projects.",
});

const projects = [
  { name: "AgentVerse", description: "An agent console project for designing and running workflows.", category: "Execution", href: "https://agentverse.nuuvixx.com" },
  { name: "AgentStore", description: "A project for finding agent tools and manifests.", category: "Discovery", href: "https://agentstore.nuuvixx.com" },
  { name: "BugPulse", description: "Tools for making failures easier to investigate and triage.", category: "Observability", href: "https://bugpulse.nuuvixx.com" },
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
        <PublicAction href="https://github.com/Nuuvixx/BugPulse-CLI">Read the BugPulse CLI source</PublicAction>
      </PublicSection>
      <PublicSection title="Related work">
        <PublicDirectory items={[
          { name: "CareerOS", description: "A public project for tracking job applications, assessing résumé fit, and preparing for interviews.", category: "Developer project", href: "https://github.com/ritinpaul/CareerOS" },
        ]} />
      </PublicSection>
    </PublicPage>
  );
}
