import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import PublicPage, { PublicAction, PublicSection } from "@/components/public-info/PublicPage";
import styles from "@/components/public-info/public-page.module.css";

export const metadata: Metadata = pageMetadata("/manifesto", {
  title: "The Nuuvixx Manifesto | Nuuvixx",
  description: "Nuuvixx’s principles for building observable, verifiable, and open infrastructure.",
});

export default function ManifestoPage() {
  return (
    <PublicPage variant="editorial"
      group="Company"
      title={<>The Nuuvixx <em>manifesto.</em></>}
      intro="The teams using intelligent systems should be able to understand how they work and see what happens when they fail."
      actions={<PublicAction href="/research">Explore our research</PublicAction>}
    >
      <PublicSection title="Observe the system">
        <blockquote className={styles.quote}>
          “You wouldn’t run a production server without monitoring. Neither should your agents.”
        </blockquote>
        <p>Capture enough information to explain what ran, what it depended on, and where the result diverged from expectations.</p>
      </PublicSection>
      <PublicSection title="Share the foundations">
        <p>Open source makes it possible to inspect assumptions, reproduce findings, and improve tools together. Repositories and experiments give others a way to challenge what we think we know.</p>
        <PublicAction href="/open-source">Explore the source</PublicAction>
      </PublicSection>
      <PublicSection title="Know what you can verify">
        <p>A working demonstration can answer a question about an idea. A production assessment also needs checks for failure modes and a handover that someone else can use. We distinguish those kinds of work so people know what evidence is available.</p>
      </PublicSection>
    </PublicPage>
  );
}
