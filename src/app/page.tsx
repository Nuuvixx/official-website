import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import ReleaseCircuit from "./release-circuit";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Nuuvixx — Intelligent Software Built to Hold Up",
  description: "Nuuvixx Studio launches, repairs, and secures software. Nuuvixx Labs builds and explores tooling for reliable agent systems.",
};

const services = [
  { href: "/studio/secure", name: "Nuuvixx Secure", problem: "Unclear permissions or data boundaries" },
  { href: "/studio/commerce", name: "Commerce Rescue", problem: "Rejected feeds and unreliable catalogs" },
  { href: "/studio/creative", name: "Creative", problem: "Video production that needs a repeatable workflow" },
  { href: "/studio/bids", name: "Bid Intelligence", problem: "Complex tenders and scattered requirements" },
  { href: "/studio/trade", name: "Trade Intelligence", problem: "Conflicting records across trade documents" },
];

const labsProjects = [
  { name: "AgentVerse", href: "https://agentverse.nuuvixx.com", action: "Build", description: "Agent infrastructure" },
  { name: "AgentStore", href: "https://agentstore.nuuvixx.com", action: "Discover", description: "Agent discovery" },
  { name: "BugPulse", href: "https://github.com/Nuuvixx/BugPulse-CLI", action: "Observe", description: "Open-source issue triage CLI" },
];

const engagement = [
  { name: "Inspect", description: "Find what stalls the release or breaks a critical workflow." },
  { name: "Repair", description: "Agree on a scope and make the changes that matter." },
  { name: "Verify", description: "Rerun the critical flows and hand over the evidence." },
];

export default function Home() {
  return (
    <div className={styles.home}>
      <header className={styles.hero}>
        <div className={`${styles.frame} ${styles.heroGrid}`}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>Nuuvixx Studio <span aria-hidden> / </span> Nuuvixx Labs</p>
            <h1>Intelligent software.<br />{" "}<span>Built to hold up.</span></h1>
            <p className={styles.lede}>We take stalled software into production, fix the systems it depends on, and build open tooling for the agents that run it.</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/studio">Explore Studio <ArrowRight aria-hidden size={18} /></Link>
              <Link className={styles.secondary} href="/labs">Visit Labs <ArrowUpRight aria-hidden size={16} /></Link>
            </div>
          </div>
          <ReleaseCircuit />
        </div>
      </header>

      <section className={`${styles.frame} ${styles.method}`} aria-labelledby="method">
        <div className={styles.methodIntro}>
          <p className={styles.eyebrow}>From prototype to production</p>
          <h2 id="method">A release is a set of things you can prove.</h2>
        </div>
        <ol className={styles.process}>
          {engagement.map(({ name, description }) => <li key={name}><h3>{name}</h3><p>{description}</p></li>)}
        </ol>
      </section>

      <section className={styles.studio} aria-labelledby="studio-services">
        <div className={styles.frame}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>Nuuvixx Studio</p>
              <h2 id="studio-services">When the system<br />needs to ship.</h2>
            </div>
            <p>Bring us a prototype, a broken workflow, or a release you can’t verify. We’ll scope the engineering work and agree on how to know it’s done.</p>
          </div>
          <div className={styles.studioGrid}>
            <article className={styles.feature}>
              <span className={styles.featureMark} aria-hidden><ArrowDown size={27} /></span>
              <h3>Launch &amp; Rescue</h3>
              <p>For teams with unfinished or unreliable software. Get a readiness assessment, an ordered repair plan, and verification for the flows your customers depend on.</p>
              <Link href="/studio/launch-rescue">Explore Launch &amp; Rescue <ArrowUpRight aria-hidden size={17} /></Link>
            </article>
            <ul className={styles.services}>
              {services.map(({ href, name, problem }) => (
                <li key={href}>
                  <Link href={href}><h3>{name}</h3><p>{problem}</p><ArrowUpRight aria-hidden size={19} /></Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={`${styles.frame} ${styles.labs}`} aria-labelledby="labs-heading">
        <div className={styles.labIntro}>
          <p className={styles.eyebrow}>Nuuvixx Labs</p>
          <h2 id="labs-heading">Infrastructure for agents people can trust.</h2>
          <p>The same questions that come up in delivery guide our research. How do teams assemble agents, see what they do, and diagnose what went wrong?</p>
          <Link className={styles.textLink} href="/labs">Explore Labs <ArrowRight aria-hidden size={17} /></Link>
        </div>
        <ol className={styles.projects}>
          {labsProjects.map(({ href, name, action, description }) => (
            <li key={name}><a href={href}><span>{action}</span><div><h3>{name}</h3><p>{description}</p></div><ArrowUpRight aria-hidden size={17} /></a></li>
          ))}
        </ol>
      </section>

      <section className={`${styles.frame} ${styles.evidence}`} aria-labelledby="proof-heading">
        <div>
          <p className={styles.eyebrow}>Engineering workbench</p>
          <h2 id="proof-heading">See what a check actually finds.</h2>
          <p>Run a local product feed check with a sample or your own file. Inspect findings by product and export the results.</p>
          <Link className={styles.primary} href="/studio/commerce">Open the feed workbench <ArrowUpRight aria-hidden size={17} /></Link>
          <Link className={styles.textLink} href="/studio/work">See all engineering demos <ArrowRight aria-hidden size={17} /></Link>
        </div>
        <dl className={styles.workbench}>
          <div><dt>Input</dt><dd>Product feed</dd></div>
          <div><dt>Checks</dt><dd>Required fields, links, and product data</dd></div>
          <div><dt>Output</dt><dd>Findings by item, with CSV and JSON export</dd></div>
        </dl>
      </section>

      <section className={styles.closing} aria-labelledby="contact-heading">
        <div className={styles.frame}>
          <div>
            <h2 id="contact-heading">What do you need to ship?</h2>
            <p>Bring us a system that needs work, or get in touch about building with Labs.</p>
          </div>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/studio/contact">Start a project inquiry <ArrowRight aria-hidden size={17} /></Link>
            <Link className={styles.secondary} href="/contact">Contact Nuuvixx <ArrowUpRight aria-hidden size={17} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
