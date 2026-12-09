import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/open-source", {
  title: "Open Source | Nuuvixx",
  description: "Explore public Nuuvixx repositories for agent reliability, bug triage, and developer tools.",
});

const repos = [
  { name: "AgentChaos", description: "Python research for simulated faults and recovery in sample agent workflows.", category: "Python", href: "https://github.com/Nuuvixx/agentchaos" },
  { name: "BugPulse CLI", description: "Experimental terminal client for a compatible BugPulse backend. The report command does not match the reviewed server contract.", category: "TypeScript", href: "https://github.com/Nuuvixx/BugPulse-CLI" },
  { name: "BugPulse MCP", description: "Experimental MCP adapter for a compatible BugPulse backend. Tool registration is verified; the report tool does not match the reviewed server contract.", category: "TypeScript", href: "https://github.com/Nuuvixx/BugPulse-mcp" },
  { name: "Synapse", description: "Research on browsing and notes. The published setup is incomplete for the full system.", category: "JavaScript", href: "https://github.com/Nuuvixx/Synapse" },
  { name: "DriveZen", description: "Experimental Windows CLI for disk cleanup and relocation. Windows behavior and recovery remain unverified.", category: "Python", href: "https://github.com/Nuuvixx/DriveZen" },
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
