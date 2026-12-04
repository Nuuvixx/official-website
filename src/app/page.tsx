import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import crystal from "../../public/brand/crystal.webp";
import robot from "../../public/brand/lunar-robot.webp";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Nuuvixx — Engineering Systems That Work",
  description: "Nuuvixx Studio helps teams launch software, repair commerce feeds, and secure applications. Nuuvixx Labs builds open-source infrastructure for AI systems.",
};

const services = [
  { href: "/studio/launch-rescue", name: "Launch & Rescue", description: "Get a stalled or AI-built application ready for its first customers." },
  { href: "/studio/commerce", name: "Commerce Rescue", description: "Diagnose catalog errors and repair product feed pipelines." },
  { href: "/studio/secure", name: "Nuuvixx Secure", description: "Review application security, permissions, and data boundaries." },
  { href: "/studio/creative", name: "Creative", description: "Build a repeatable workflow for commercial video production." },
  { href: "/studio/trade", name: "Trade Intelligence", description: "Reconcile cross-border records and flag document discrepancies." },
  { href: "/studio/bids", name: "Bid Intelligence", description: "Turn tender requirements into a structured submission brief." },
];

const labsProjects = [
  { name: "AgentVerse", href: "https://agentverse.nuuvixx.com", description: "Agent infrastructure" },
  { name: "AgentStore", href: "https://agentstore.nuuvixx.com", description: "Agent discovery" },
  { name: "BugPulse", href: "https://bugpulse.nuuvixx.com", description: "Agent telemetry" },
];

const engagement = [
  { name: "Assess", description: "Show us the system and what is blocking progress." },
  { name: "Scope", description: "Agree on the work, acceptance checks, and price." },
  { name: "Build", description: "Put the fixes through the flows that matter." },
  { name: "Hand over", description: "Get the results, remaining risks, and release notes." },
];

export default function Home() {
  return (
    <div className={styles.home}>
      <header className={`${styles.frame} ${styles.hero}`}>
        <div className={styles.heroContent}>
          <p className={styles.divisions}>Nuuvixx Studio <span aria-hidden> / </span> Nuuvixx Labs</p>
          <h1>Engineering<br />{" "}systems that <em>work.</em></h1>
          <p className={styles.lede}>We help teams launch software, repair commerce systems, and secure applications. In Labs, we build open-source infrastructure for AI.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/studio">Explore Studio <ArrowRight aria-hidden size={17} /></Link>
            <Link className={styles.secondary} href="/labs">Visit Labs <ArrowUpRight aria-hidden size={16} /></Link>
          </div>
        </div>
        <figure className={styles.heroArt}>
          <Image src={crystal} alt="" sizes="(max-width: 700px) 68vw, (max-width: 1200px) 45vw, 580px" fetchPriority="high" />
        </figure>
      </header>

      <section className={`${styles.frame} ${styles.section}`} aria-labelledby="studio-services">
        <div className={styles.sectionHeading}>
          <h2 id="studio-services">Nuuvixx Studio</h2>
          <p>Scoped engineering work for the problems holding up your launch or operations.</p>
        </div>
        <ul className={styles.services}>
          {services.map(({ href, name, description }, index) => (
            <li key={href} className={index === 0 ? styles.featured : undefined}>
              <Link href={href}>
                <h3>{name} <ArrowUpRight aria-hidden size={17} /></h3>
                <p>{description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className={`${styles.frame} ${styles.split}`}>
        <section className={styles.proof} aria-labelledby="proof-heading">
          <h2 id="proof-heading">See how we diagnose problems.</h2>
          <p>Run a local product feed check with sample data or your own file. The workbench shows which checks passed, flags issues by product, and exports the findings.</p>
          <Link className={styles.primary} href="/studio/commerce">Open the feed workbench <ArrowUpRight aria-hidden size={17} /></Link>
          <Link className={styles.textLink} href="/studio/work">See all engineering demos <ArrowRight aria-hidden size={17} /></Link>
        </section>
        <section className={styles.labs} aria-labelledby="labs-heading">
          <div>
            <h2 id="labs-heading">Nuuvixx Labs</h2>
            <p>Open-source tools for building, finding, and observing agents.</p>
            <ul className={styles.projects}>
              {labsProjects.map(({ href, name, description }) => (
                <li key={name}><a href={href}><strong>{name}</strong> <span>{description}</span><ArrowUpRight aria-hidden size={15} /></a></li>
              ))}
            </ul>
            <Link className={styles.textLink} href="/labs">Explore Labs <ArrowRight aria-hidden size={17} /></Link>
          </div>
          <Image className={styles.robot} src={robot} alt="Nuuvixx’s original lunar robot artwork" sizes="(max-width: 420px) 30vw, 160px" />
        </section>
      </div>

      <section className={`${styles.frame} ${styles.section}`} aria-labelledby="engagement-heading">
        <div className={styles.sectionHeading}>
          <h2 id="engagement-heading">How we work</h2>
        </div>
        <ol className={styles.process}>
          {engagement.map(({ name, description }) => <li key={name}><h3>{name}</h3><p>{description}</p></li>)}
        </ol>
      </section>

      <section className={styles.closing} aria-labelledby="contact-heading">
        <div className={styles.frame}>
          <h2 id="contact-heading">What do you need to ship?</h2>
          <Link className={styles.primary} href="/studio/contact">Start a project inquiry <ArrowRight aria-hidden size={18} /></Link>
        </div>
      </section>
    </div>
  );
}
