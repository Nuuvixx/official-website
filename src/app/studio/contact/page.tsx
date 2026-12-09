import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import CommercialInquiryForm from "@/components/studio/CommercialInquiryForm";
import { STUDIO_SERVICES } from "@/data/studioServices";
import { CONTACT_EMAIL, FALLBACK_EMAIL } from "@/data/contact";
import system from "../../systems.module.css";

export const metadata: Metadata = pageMetadata("/studio/contact", {
  title: "Project Inquiry | Nuuvixx Studio",
  description: "Tell Nuuvixx Studio what you need to launch, fix, or build. Get a scoped proposal before work begins.",
});

export default async function StudioContactPage({ searchParams }: { searchParams: Promise<{ service?: string | string[] }> }) {
  const { service } = await searchParams;
  const selected = STUDIO_SERVICES.find(item => item.id === service)?.id;
  return (
    <div className={system.page}>
      <section className={system.formLayout} aria-labelledby="studio-intake">
        <div>
          <Link href="/studio" className={`${system.label} ${system.labelLink}`}>Nuuvixx Studio <ArrowUpRight aria-hidden size={14} /></Link>
          <h1 id="studio-intake" className={system.display}>Start a <em>project.</em></h1>
          <p>Tell us what you need to launch, fix, or build. We’ll review your brief and confirm the scope before quoting.</p>
          <ul className={system.routeList}>
            <li><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL} <ArrowUpRight aria-hidden size={16} /></a></li>
            {CONTACT_EMAIL !== FALLBACK_EMAIL && <li><a href={`mailto:${FALLBACK_EMAIL}`}>Fallback: {FALLBACK_EMAIL} <ArrowUpRight aria-hidden size={16} /></a></li>}
          </ul>
        </div>
        <CommercialInquiryForm defaultService={selected} headingLevel={2} sourceContext="Dedicated Studio Contact Page" />
      </section>

      <section className={system.section} aria-labelledby="intake-next">
        <h2 id="intake-next">What happens next.</h2>
        <ol className={system.rail}>
          <li><h3>Review the brief</h3><p>An engineer reviews the issue, the intended outcome, and any constraints you share.</p></li>
          <li><h3>Agree on scope</h3><p>We confirm the deliverables, schedule, acceptance checks, and fee in writing.</p></li>
          <li><h3>Start work</h3><p>If access to private material is needed, we agree separately on what to share and how to protect it.</p></li>
        </ol>
      </section>
    </div>
  );
}
