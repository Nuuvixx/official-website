import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import CommercialInquiryForm from "@/components/studio/CommercialInquiryForm";
import { CONTACT_EMAIL } from "@/data/contact";
import { LAUNCH_RESCUE } from "@/data/studioServices";
import system from "../../systems.module.css";
import styles from "./launch-rescue.module.css";

export const metadata: Metadata = {
  title: "Launch & Rescue — Nuuvixx Studio",
  description: "Find and resolve launch blockers in unfinished, unreliable, and AI-built applications. Get a readiness assessment, a focused rescue sprint, or scoped production engineering.",
};

const offers = [
  { name: "Launch Readiness Assessment", price: "$99", description: "A written review of the highest-risk flows, launch blockers, and recommended next steps." },
  { name: "MVP Rescue Sprint", price: "$299–599", description: "A focused implementation sprint for agreed blockers, with verification and handover notes." },
  { name: "Prototype-to-Production Engineering", price: "$799+", description: "A scoped engagement for a prototype that needs deeper implementation and release preparation." },
];

export default function LaunchRescuePage() {
  return (
    <article className={system.page}>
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
        <h2 id="launch-method">How we verify the work.</h2>
        <ol className={`${system.rail} ${styles.process}`}>
          {LAUNCH_RESCUE.processSteps.map(({ step, title, description }) => (
            <li key={step}>
              <span aria-hidden className={styles.step}>{step}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
        <div className={styles.deliverables}>
          <div>
            <h3>What you receive</h3>
            <ul>{LAUNCH_RESCUE.deliverables.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
          <div>
            <h3>Scope boundaries</h3>
            <p>We agree on the affected flows, environments, and access before starting. Third-party approvals, certifications, and ongoing operations are outside the engagement.</p>
            <p>Share a description or public link first. Keep credentials and private customer data out of the form.</p>
          </div>
        </div>
      </section>

      <section id="launch-pricing" className={system.section} aria-labelledby="launch-pricing-title">
        <h2 id="launch-pricing-title">Choose a starting scope.</h2>
        <p>{LAUNCH_RESCUE.introPricing.note}</p>
        <ul className={`${system.rail} ${styles.offers}`}>
          {offers.map(({ name, price, description }) => (
            <li key={name}><h3>{name}</h3><p className={styles.price}>{price}</p><p>{description}</p></li>
          ))}
        </ul>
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
