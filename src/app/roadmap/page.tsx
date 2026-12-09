import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";
import styles from "@/components/public-info/public-page.module.css";

export const metadata: Metadata = pageMetadata("/roadmap", {
  title: "Roadmap | Nuuvixx Labs",
  description: "Public Nuuvixx Labs work in progress and the open questions guiding future research into reliable AI agent infrastructure.",
});

export default function RoadmapPage() {
  return (
    <PublicPage
      group={<Link href="/labs">Nuuvixx Labs</Link>}
      title={<>The <em>roadmap.</em></>}
      intro="Our public work and the reliability questions that shape what we explore next. Research priorities can change as we learn."
      theme="labs"
      actions={<PublicAction href="/research">Explore research</PublicAction>}
    >
      <PublicSection title="Public work">
        <PublicDirectory items={[
          { name: "AgentChaos", description: "Fault injection and recovery experiments for multi-step agent workflows.", href: "https://github.com/Nuuvixx/agentchaos" },
          { name: "BugPulse CLI", description: "Experimental terminal client requiring a compatible BugPulse server.", href: "https://github.com/Nuuvixx/BugPulse-CLI" },
        ]} />
      </PublicSection>
      <PublicSection title="Research directions">
        <dl className={styles.points}>
          <div><dt>Recovery across steps</dt><dd>Investigate how interrupted workflows can resume without silently repeating work or losing context.</dd></div>
          <div><dt>Verification of tool use</dt><dd>Study how to capture what a tool received, what it returned, and what the next step did with the result.</dd></div>
          <div><dt>Useful traces</dt><dd>Explore the smallest set of observations an engineer needs to diagnose a failure.</dd></div>
        </dl>
      </PublicSection>
      <PublicSection title="See work in progress">
        <p>Read project repositories for implementation status, experiments, and issues.</p>
        <PublicAction href="https://github.com/Nuuvixx">Browse GitHub</PublicAction>
      </PublicSection>
    </PublicPage>
  );
}
