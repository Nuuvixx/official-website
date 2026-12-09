import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { LAUNCH_RESCUE, STUDIO_SERVICES } from "@/data/studioServices";
import CommercialInquiryForm from "@/components/studio/CommercialInquiryForm";
import { serviceRate } from "@/data/commercialPricing";
import { getDecemberOffer } from "@/lib/commercial-offer";
import DecemberOffer from "@/components/studio/DecemberOffer";
import system from "../systems.module.css";
import styles from "./studio-index.module.css";

export const metadata: Metadata = pageMetadata("/studio", {
  title: "Nuuvixx Studio | Software Rescue, Security Reviews & Launch Engineering",
  description: "Scoped engineering for launch blockers, application security, commerce systems, trade and tender workflows, and creative production.",
});

const briefs: Partial<Record<string, { problem: string; outcome: string }>> = {
  "nuuvixx-secure": {
    problem: "You need to trust who can access your application and data.",
    outcome: "Review authorization, tenant isolation, and scoped remediation.",
  },
  "commerce-rescue": {
    problem: "Your product feed is being rejected or drifting from your catalog.",
    outcome: "Identify feed errors and repair the catalog pipeline.",
  },
  "nuuvixx-creative": {
    problem: "Your team needs a repeatable way to produce commercial video.",
    outcome: "Build a workflow for briefs, storyboards, and creative variants.",
  },
  "bid-intelligence": {
    problem: "A tender hides critical requirements across many documents.",
    outcome: "Extract qualification gates and structure the response brief.",
  },
  "trade-intelligence": {
    problem: "Your trade and shipping records disagree.",
    outcome: "Reconcile the documents and flag discrepancies for review.",
  },
};

export default async function StudioOverviewPage() {
  const december = await getDecemberOffer();
  return (
    <div className={system.page}>
      <header className={system.hero}>
        <div>
          <div className={system.label}>Nuuvixx Studio</div>
          <h1>Build, repair,<br /> and <em>ship.</em></h1>
        </div>
        <div>
          <p>Work directly with a software specialist. We agree on the scope and price before work starts, then show how we verified what changed.</p>
          <div className={system.actions}>
            <Link href="/studio/contact" className={system.button}>Start an inquiry <ArrowUpRight aria-hidden size={17} /></Link>
            <a href="#divisions" className={system.buttonOutline}>Explore services <ArrowDown aria-hidden size={16} /></a>
          </div>
        </div>
      </header>

      <section className={`${system.section} ${styles.feature}`} aria-labelledby="studio-launch">
        <div className={styles.featureCopy}>
          <span className={system.label}>Application launch</span>
          <h2 id="studio-launch">The last mile from prototype to production.</h2>
          <p>Bring an unfinished or unreliable application. We trace what is blocking the release, agree on the checks, and verify the repair.</p>
          <div className={system.actions}>
            <Link href="/studio/launch-rescue" className={system.button}>Explore Launch &amp; Rescue <ArrowRight aria-hidden size={16} /></Link>
            <span className={styles.price}>{serviceRate("launch-rescue", december)}{december && " · December rate"}</span>
          </div>
        </div>
        <ol className={styles.featurePath} aria-label="Launch and Rescue process">
          <li><span>Prototype</span><small>Identify the failing flow</small></li>
          <li><span>Remediation</span><small>Repair the agreed blockers</small></li>
          <li><span>Verification</span><small>Test the flow and document handover</small></li>
        </ol>
      </section>

      <section id="divisions" className={system.section} aria-labelledby="studio-services">
        <div className={system.split}>
          <h2 id="studio-services">Where we can help.</h2>
          <p>Each service addresses an operational problem. Find the one that matches what your team needs to deliver.</p>
        </div>
        {december && <DecemberOffer />}
        <ul className={styles.services}>
          {STUDIO_SERVICES.filter(service => service.id !== LAUNCH_RESCUE.id).map(service => (
            <li key={service.id}>
              <Link href={`/studio/${service.slug}`} className={styles.service}>
                <div>
                  <h3>{service.name}</h3>
                  <div className={styles.price}>{serviceRate(service.slug, december)}</div>
                </div>
                <div className={styles.serviceCopy}>
                  <p>{briefs[service.id]?.problem ?? service.tagline}</p>
                  <p>{briefs[service.id]?.outcome ?? service.description}</p>
                </div>
                <ArrowUpRight aria-hidden size={18} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${system.section} ${system.split}`} aria-labelledby="studio-proof">
        <h2 id="studio-proof">Judge the work by the evidence.</h2>
        <div>
          <p>We start with discovery and a written scope. For implementation work, we review progress with you, check the result against the agreed criteria, then hand over the evidence, any remaining risks and next steps.</p>
          <div className={system.actions}>
            <Link href="/studio/work" className={system.buttonOutline}>See proof of work <ArrowUpRight aria-hidden size={16} /></Link>
            <Link href="/labs" className={system.link}>Explore Nuuvixx Labs <ArrowUpRight aria-hidden size={16} /></Link>
          </div>
        </div>
      </section>

      <section id="contact" className={system.formLayout} aria-labelledby="studio-contact">
        <div>
          <h2 id="studio-contact">Start with what is stuck.</h2>
          <p>Tell us what you need to launch, fix, or automate. We’ll review the brief and confirm a proposed scope before work begins.</p>
        </div>
        <CommercialInquiryForm sourceContext="Nuuvixx Studio Overview" />
      </section>
    </div>
  );
}
