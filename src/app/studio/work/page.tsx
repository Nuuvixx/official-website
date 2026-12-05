import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import type { ComponentType } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CaretRight, CheckCircle, MinusCircle, Wrench } from "@phosphor-icons/react/dist/ssr";
import CommerceFeedValidatorDemo from "@/components/studio/demos/CommerceFeedValidatorDemo";
import SecureCodeAuditorDemo from "@/components/studio/demos/SecureCodeAuditorDemo";
import CreativeWorkflowDemo from "@/components/studio/demos/CreativeWorkflowDemo";
import TradeDiscrepancyDemo from "@/components/studio/demos/TradeDiscrepancyDemo";
import BidRequirementsDemo from "@/components/studio/demos/BidRequirementsDemo";
import styles from "@/components/studio/service-page.module.css";
import work from "./work.module.css";

export const metadata: Metadata = pageMetadata("/studio/work", {
  title: "Proof of Work & Interactive Engineering Demos — Nuuvixx Studio",
  description: "Try sample engineering workflows for product feeds, application security, creative production, trade reconciliation and tender review, and open the full Commerce Rescue workbench.",
});

const DEMOS: { id: string; name: string; href: string; summary: string; Demo: ComponentType }[] = [
  { id: "commerce", name: "Commerce Rescue", href: "/studio/commerce", summary: "Product-feed checks for identifiers, availability values and Merchant Center attribute rules.", Demo: CommerceFeedValidatorDemo },
  { id: "secure", name: "Nuuvixx Secure", href: "/studio/secure", summary: "Row-level security and unprotected server-action checks on a deliberately vulnerable snippet.", Demo: SecureCodeAuditorDemo },
  { id: "creative", name: "Nuuvixx Creative", href: "/studio/creative", summary: "A product brief turned into hooks, a storyboard outline and audio cues.", Demo: CreativeWorkflowDemo },
  { id: "trade", name: "Trade Intelligence", href: "/studio/trade", summary: "Cross-checks between an invoice, packing list and shipping record.", Demo: TradeDiscrepancyDemo },
  { id: "bids", name: "Bid Intelligence", href: "/studio/bids", summary: "Mandatory-requirement extraction and a compliance matrix from a tender excerpt.", Demo: BidRequirementsDemo },
];

export default function StudioWorkPage() {
  return (
    <article className={styles.page} data-tone="amber">
      <header className={styles.hero}>
        <div className={styles.heroBody}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <ol>
              <li><Link href="/studio">Studio</Link></li>
              <li aria-hidden><CaretRight size={11} /></li>
              <li><span aria-current="page">Proof of work</span></li>
            </ol>
          </nav>
          <p className={styles.kicker}><Wrench size={15} weight="duotone" aria-hidden />Workbenches and demos</p>
          <h1 className={styles.title}>Engineering you <em>can inspect.</em></h1>
          <p className={styles.lead}>Run sample versions of the checks behind each Studio service, then open the full Commerce Rescue workbench to test your own product feed.</p>
          <div className={styles.actions}>
            <a href="#workbenches" className={styles.primary}>Open the demos <ArrowRight size={16} weight="bold" aria-hidden /></a>
            <Link href="/studio/commerce#demo" className={styles.secondary}>Full feed workbench <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
        </div>
        <aside className={styles.heroAside} aria-label="How each demo works">
          <figure className={styles.flow}>
            <figcaption>Workbench method</figcaption>
            <ol><li>Input or sample fixture</li><li>Diagnostic checks</li><li>Results you can inspect</li></ol>
          </figure>
        </aside>
      </header>

      <section className={styles.section} aria-labelledby="reading-title">
        <div className={styles.sectionHead}>
          <p className={styles.label}>Reading these demos</p>
          <h2 id="reading-title">What you are looking at.</h2>
        </div>
        <div className={styles.pair}>
          <div className={styles.panel}>
            <h3><CheckCircle size={20} weight="duotone" aria-hidden className={styles.iconPositive} />What they show</h3>
            <ul className={styles.list}>
              <li>The kinds of checks each service runs, on inputs prepared to include common problems.</li>
              <li>Results you can read line by line, with the reason for each finding.</li>
              <li>The Commerce Rescue page has the full workbench, which accepts your own feed file.</li>
            </ul>
          </div>
          <div className={styles.panel}>
            <h3><MinusCircle size={20} weight="duotone" aria-hidden className={styles.iconNeutral} />What they are not</h3>
            <ul className={`${styles.list} ${styles.listMuted}`}>
              <li>Client projects. Every input on this page is a synthetic sample.</li>
              <li>Predictions of decisions made by Google, customs authorities or procuring bodies.</li>
              <li>Compliance certifications such as SOC 2.</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="workbenches" className={styles.section} aria-labelledby="workbenches-title">
        <div className={styles.sectionHead}>
          <p className={styles.label}>Five sample workflows</p>
          <h2 id="workbenches-title">Run the checks yourself.</h2>
          <p>Each demo runs on a fixed synthetic input. Choose a run or sample option inside a demo to see its results.</p>
        </div>
        <ol className={work.demos}>
          {DEMOS.map(({ id, name, href, summary, Demo }, index) => (
            <li key={id} id={`demo-${id}`} className={work.demo}>
              <header className={work.demoHead}>
                <span className={work.index} aria-hidden>0{index + 1}</span>
                <div>
                  <h3>{name}</h3>
                  <p>{summary}</p>
                </div>
                <span className={work.badge}>Synthetic sample</span>
                <Link href={href} className={work.serviceLink}>Service details <ArrowRight size={14} aria-hidden /></Link>
              </header>
              <Demo />
            </li>
          ))}
        </ol>
      </section>

      <section className={`${styles.section} ${work.cta}`} aria-labelledby="work-cta-title">
        <p className={styles.label}>Project inquiry</p>
        <h2 id="work-cta-title">Have a system that needs these checks?</h2>
        <p>Tell us what is failing and what you need to ship. We reply to agree scope before any work starts.</p>
        <div className={styles.actions}>
          <Link href="/studio/contact" className={styles.primary}>Start a project inquiry <ArrowRight size={16} weight="bold" aria-hidden /></Link>
          <Link href="/studio" className={styles.secondary}>Compare Studio services</Link>
        </div>
      </section>
    </article>
  );
}
