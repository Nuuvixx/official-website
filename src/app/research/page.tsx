import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import PublicPage, { PublicAction, PublicSection } from "@/components/public-info/PublicPage";
import styles from "@/components/public-info/public-page.module.css";

export const metadata: Metadata = pageMetadata("/research", {
  title: "Research | Nuuvixx Labs",
  description: "Nuuvixx Labs research into agent reliability, state recovery, and failure diagnosis.",
});

export default function ResearchPage() {
  return (
    <PublicPage
      group={<Link href="/labs">Nuuvixx Labs</Link>}
      title={<>Research into <em>reliability.</em></>}
      intro="We want to know how agents behave when their tools, context, or infrastructure stop working as expected."
      theme="labs"
      actions={<PublicAction href="https://github.com/Nuuvixx/agentchaos">Explore AgentChaos</PublicAction>}
    >
      <PublicSection title="Questions we study">
        <dl className={styles.points}>
          <div><dt>How do failures propagate?</dt><dd>Examine whether a timeout, rate limit, or lost context changes the result of a multi-step workflow.</dd></div>
          <div><dt>What can a workflow recover?</dt><dd>Compare recovery methods and record what state each method can preserve.</dd></div>
          <div><dt>What evidence helps an engineer?</dt><dd>Investigate which events, logs, and execution traces make agent failures easier to diagnose.</dd></div>
        </dl>
      </PublicSection>
      <PublicSection title="A public experiment">
        <p>AgentChaos documents a planner, executor, and verifier pipeline with controlled fault injection. The repository includes tasks for comparing baseline behavior, faults, and mitigations in simulation. Live-model results depend on provider, model and environment.</p>
        <PublicAction href="https://github.com/Nuuvixx/agentchaos">Read the source and methodology</PublicAction>
      </PublicSection>
    </PublicPage>
  );
}
