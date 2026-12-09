import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import CommercialInquiryForm from "@/components/studio/CommercialInquiryForm";
import ProcessCore from "@/components/core/ProcessCore";
import { CONTACT_EMAIL } from "@/data/contact";
import { LAUNCH_RESCUE } from "@/data/studioServices";
import { currentAmount, DECEMBER_OFFER, formatRate, SERVICE_PACKAGES } from "@/data/commercialPricing";
import { getDecemberOffer } from "@/lib/commercial-offer";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";
import DecemberOffer from "@/components/studio/DecemberOffer";
import system from "../../systems.module.css";
import styles from "./launch-rescue.module.css";

export const metadata: Metadata = pageMetadata("/studio/launch-rescue", {
  title: "Launch & Rescue | Nuuvixx",
  description: "Find and resolve launch blockers in unfinished, unreliable, and AI-built applications. Get a readiness assessment, a focused rescue sprint, or scoped production engineering.",
});

const offers = SERVICE_PACKAGES["launch-rescue"];

export default async function LaunchRescuePage() {
  const december = await getDecemberOffer();
  return (
    <article className={system.page}>
      <JsonLd data={serviceJsonLd({ name: LAUNCH_RESCUE.name, description: LAUNCH_RESCUE.tagline, path: "/studio/launch-rescue", priceFrom: currentAmount(offers[0], december) ?? undefined })} />
      <header className={system.hero}>
        <div>
          <Link href="/studio" className={`${system.label} ${system.labelLink}`}>Nuuvixx Studio <ArrowUpRight aria-hidden size={14} /></Link>
          <h1 className={styles.title}>Launch <em>&amp; Rescue</em></h1>
        </div>
        <div>
          <p>Get an unfinished application ready for its first customers. We find what is blocking release, agree on the fixes, and verify the work.</p>
          <div className={system.actions}>
            <a href="#intake" className={system.button}>Start a project inquiry <ArrowDown aria-hidden size={17} /></a>
            <a href="#launch-pricing" className={system.buttonOutline}>See starting scopes <ArrowDown aria-hidden size={17} /></a>
          </div>
        </div>
      </header>

      <section className={`${system.section} ${system.split}`} aria-labelledby="launch-blockers">
        <div>
          <h2 id="launch-blockers">Find what is holding up the release.</h2>
          <p>{LAUNCH_RESCUE.description}</p>
        </div>
        <div className={styles.checks}>
          <div>
            <h3>Who it helps</h3>
            <ul>{LAUNCH_RESCUE.targetAudience.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
          <div>
            <h3>What we look for</h3>
            <ul>{LAUNCH_RESCUE.primaryProblems.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className={system.section} aria-labelledby="launch-method">
        <h2 id="launch-method">From assessment to handover.</h2>
        <ProcessCore steps={LAUNCH_RESCUE.processSteps} />
        <div className={styles.deliverables}>
          <div>
            <h3>What you receive</h3>
            <ul>{LAUNCH_RESCUE.deliverables.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
          <div>
            <h3>Scope boundaries</h3>
            <p>We agree on the affected flows, environments, and access before starting. Third-party approvals, certifications, and ongoing operations are outside the engagement.</p>
            <p>Feedback rounds cover changes within the agreed scope. New features and scope changes are estimated separately. Report any reproducible defect against the agreed acceptance checks; support terms are set in writing. Keep credentials and private customer data out of the form.</p>
          </div>
        </div>
      </section>

      <section id="launch-pricing" className={system.section} aria-labelledby="launch-pricing-title">
        <h2 id="launch-pricing-title">Choose a starting scope.</h2>
        {december && <DecemberOffer />}
        <ul className={`${system.rail} ${styles.offers}`}>
          {offers.map(offer => (
            <li key={offer.name}>
              <h3>{offer.name}</h3>
              <p className={styles.price}>{formatRate(currentAmount(offer, december), offer.startingAt)}</p>
              {december && <p>Planned standard rate: {formatRate(offer.standard, offer.startingAt)}.</p>}
              <p>{offer.scope}</p>
            </li>
          ))}
        </ul>
        {december && <p>The {formatRate(offers[0].december, false)} assessment fee can be credited toward a qualifying MVP Rescue Sprint booked within {DECEMBER_OFFER.assessmentCreditDays} days of the assessment, subject to agreed scope.</p>}
        <div className={system.actions}>
          <a href="#intake" className={system.button}>Ask about Launch &amp; Rescue <ArrowDown aria-hidden size={16} /></a>
          <Link href="/studio/work#launch-assessment" className={system.link}>See a sample assessment <ArrowUpRight aria-hidden size={14} /></Link>
        </div>
      </section>

      <section id="intake" className={system.formLayout} aria-labelledby="launch-intake">
        <div>
          <h2 id="launch-intake">Tell us what you need to ship.</h2>
          <p>Describe the application, what is blocking launch, and the date you are working toward.</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className={system.link}>{CONTACT_EMAIL} <ArrowUpRight aria-hidden size={16} /></a>
        </div>
        <CommercialInquiryForm defaultService={LAUNCH_RESCUE.id} sourceContext="Launch & Rescue service page" />
      </section>
    </article>
  );
}
