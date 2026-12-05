import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/open-source", {
  title: "Open Source | Nuuvixx",
  description: "Explore public Nuuvixx repositories for agent reliability, bug triage, and developer tools.",
});

const repos = [
  { name: "AgentChaos", description: "A Python framework for measuring agent behavior under infrastructure faults.", category: "Python", href: "https://github.com/Nuuvixx/agentchaos" },
  { name: "BugPulse CLI", description: "A terminal interface for reviewing and updating issues in a BugPulse instance.", category: "TypeScript", href: "https://github.com/Nuuvixx/BugPulse-CLI" },
  { name: "BugPulse MCP", description: "A Model Context Protocol server that connects compatible clients to the BugPulse triage tools.", category: "TypeScript", href: "https://github.com/Nuuvixx/BugPulse-mcp" },
  { name: "Synapse", description: "An active research project exploring connections between browsing, notes, and AI-assisted reasoning.", category: "JavaScript", href: "https://github.com/Nuuvixx/Synapse" },
  { name: "DriveZen", description: "A Windows CLI for reclaiming disk space and relocating files, with protected paths and checksum verification.", category: "Python", href: "https://github.com/Nuuvixx/DriveZen" },
];

export default function OpenSourcePage() {
  return (
    <PublicPage
      group={<Link href="/labs">Nuuvixx Labs</Link>}
      title={<>Built in <em>the open.</em></>}
      intro="Read the code, follow project discussions, and run experiments for yourself."
      theme="labs"
      actions={<PublicAction href="https://github.com/Nuuvixx">Browse GitHub</PublicAction>}
    >
      <PublicSection title="Public repositories">
        <PublicDirectory items={repos} />
      </PublicSection>
      <PublicSection title="Contribute a change">
        <p>Check each repository for its license, setup, and contribution guidance. Issues, documentation, and test cases are useful places to start.</p>
        <PublicAction href="/contributors">How to contribute</PublicAction>
      </PublicSection>
    </PublicPage>
  );
}
