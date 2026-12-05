import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import PublicPage, { PublicAction, PublicDirectory, PublicSection } from "@/components/public-info/PublicPage";

export const metadata: Metadata = pageMetadata("/community", {
  title: "Community — Nuuvixx",
  description: "Find public Nuuvixx repositories, report issues, and collaborate on open-source work.",
});

export default function CommunityPage() {
  return (
    <PublicPage variant="editorial"
      group="Community"
      title={<>Work in <em>the open.</em></>}
      intro="Share a reproducible issue, give feedback on a project, or tell us what you’re building."
      actions={<PublicAction href="https://github.com/Nuuvixx">Visit Nuuvixx on GitHub</PublicAction>}
    >
      <PublicSection title="Get involved">
        <PublicDirectory items={[
          { name: "GitHub repositories", description: "Choose a project to find its documentation and issue tracker.", href: "https://github.com/Nuuvixx" },
          { name: "Contribution guide", description: "Find a place to start and prepare a change for review.", href: "/contributors" },
          { name: "Engineering dispatch", description: "Find project documentation and read about areas of research.", href: "/blog" },
        ]} />
      </PublicSection>
      <PublicSection title="Collaborate with Labs">
        <p>If you’re working on a related problem in reliability or agent tooling, tell us about the project and where you’d like to collaborate.</p>
        <PublicAction href="/contact">Start a conversation</PublicAction>
      </PublicSection>
    </PublicPage>
  );
}
