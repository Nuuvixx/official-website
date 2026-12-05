import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import PublicPage, { PublicAction, PublicSection } from "@/components/public-info/PublicPage";
import styles from "@/components/public-info/public-page.module.css";

export const metadata: Metadata = pageMetadata("/contributors", {
  title: "Contributors — Nuuvixx",
  description: "Ways to contribute code, documentation, and issue reports to Nuuvixx projects.",
});

export default function ContributorsPage() {
  return (
    <PublicPage
      group="Community"
      title={<>Contribute to <em>Nuuvixx.</em></>}
      intro="You can help with a reproducible issue report, clearer documentation, a test case, or a patch."
      actions={<PublicAction href="/open-source">Browse the repositories</PublicAction>}
    >
      <PublicSection title="Make a contribution">
        <dl className={styles.points}>
          <div><dt>Pick a repository</dt><dd>Read the project README and any contribution guidelines. Each project has its own setup and license.</dd></div>
          <div><dt>Describe the problem</dt><dd>Search existing issues first. If you open a new issue, include the version and a minimal reproduction.</dd></div>
          <div><dt>Give reviewers context</dt><dd>For code and documentation changes, explain what changed and how you verified it.</dd></div>
        </dl>
      </PublicSection>
    </PublicPage>
  );
}
