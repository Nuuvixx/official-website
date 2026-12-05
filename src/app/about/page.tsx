import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import PublicPage, { PublicAction, PublicSection } from "@/components/public-info/PublicPage";
import styles from "@/components/public-info/public-page.module.css";

export const metadata: Metadata = pageMetadata("/about", {
  title: "About Nuuvixx — Engineering Studio and Open Infrastructure Lab",
  description: "Learn how Nuuvixx Studio and Labs approach commercial engineering and agent infrastructure.",
});

export default function AboutPage() {
  return (
    <PublicPage variant="editorial"
      group="Company"
      title={<>About <em>Nuuvixx.</em></>}
      intro="Nuuvixx pairs commercial engineering with open research into the infrastructure behind intelligent software."
      actions={<PublicAction href="/manifesto">Read our manifesto</PublicAction>}
    >
      <PublicSection title="Why we started">
        <p>It is easy to show what a prototype can do in a demo. It takes different work to find failure modes, verify important flows, and give another team a system they can operate.</p>
        <p>Nuuvixx grew out of that gap. Studio works on specific problems in applications and commercial workflows. Labs explores tools that make agent systems easier to build, observe, and diagnose.</p>
      </PublicSection>
      <PublicSection title="How we work">
        <dl className={styles.points}>
          <div><dt>Make the design legible</dt><dd>Describe the dependencies and trade-offs so the next engineer can make an informed decision.</dd></div>
          <div><dt>Verify what matters</dt><dd>Set acceptance checks for the flows people rely on, then document the results and remaining risks.</dd></div>
          <div><dt>Build in the open where possible</dt><dd>Share source code and reproducible experiments when the work can be public.</dd></div>
        </dl>
        <PublicAction href="/studio">Explore Studio</PublicAction>
        <br />
        <PublicAction href="/labs">Explore Labs</PublicAction>
      </PublicSection>
    </PublicPage>
  );
}
