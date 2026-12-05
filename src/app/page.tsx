import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Cube, LockKey, Lightning, Stack, MagnifyingGlass,
  Wrench, ShieldCheck, RocketLaunch, ShoppingCart, Play, ListChecks,
  ChartBar, Terminal, Graph, Code,
} from "@phosphor-icons/react/dist/ssr";
import CinematicMotion from "./cinematic-motion";
import FeaturedWorkbench from "./featured-workbench";
import SystemCore from "@/components/core/SystemCore";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Nuuvixx — Intelligent Software That Ships",
  description: "Nuuvixx Studio repairs, secures, and launches software. Nuuvixx Labs builds open infrastructure for intelligent systems.",
  alternates: { canonical: "/" },
};

const capabilities = [
  { title: "Repair", detail: "Unreliable systems", Icon: Cube },
  { title: "Secure", detail: "Protect and isolate", Icon: LockKey },
  { title: "Automate", detail: "Agents and workflows", Icon: Lightning },
  { title: "Scale", detail: "From fix to growth", Icon: Stack },
];

const stages = [
  { name: "Assess", Icon: MagnifyingGlass },
  { name: "Scope", Icon: ListChecks },
  { name: "Repair", Icon: Wrench },
  { name: "Verify", Icon: ShieldCheck },
  { name: "Hand over", Icon: RocketLaunch },
];

const services = [
  { href: "/studio/launch-rescue", name: "Launch & Rescue", Icon: RocketLaunch },
  { href: "/studio/commerce", name: "Commerce Rescue", Icon: ShoppingCart },
  { href: "/studio/secure", name: "Nuuvixx Secure", Icon: ShieldCheck },
  { href: "/studio/creative", name: "Creative", Icon: Play },
  { href: "/studio/bids", name: "Bid Intelligence", Icon: ListChecks },
  { href: "/studio/trade", name: "Trade Intelligence", Icon: ChartBar },
];

const projects = [
  { href: "https://agentverse.nuuvixx.com", name: "AgentVerse", detail: "Execution", Icon: Cube },
  { href: "https://agentstore.nuuvixx.com", name: "AgentStore", detail: "Discovery", Icon: Stack },
  { href: "https://github.com/Nuuvixx/BugPulse-CLI", name: "BugPulse CLI", detail: "Triage", Icon: Terminal },
  { href: "https://github.com/Nuuvixx/AgentChaos", name: "AgentChaos", detail: "Research", Icon: Graph },
];

function DivisionalLinks({ items }: { items: typeof services | typeof projects }) {
  return (
    <ul className={styles.divisionalLinks}>
      {items.map(({ href, name, Icon, ...item }) => (
        <li key={href}>
          <Link href={href}>
            <Icon size={18} weight="regular" aria-hidden />
            <span>{name}</span>
            {"detail" in item && <small>{item.detail}</small>}
            <ArrowUpRight className={styles.rowArrow} size={14} aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One strand per Studio service (left) and Labs project (right); hovering a link lights its strand. */
function EnterpriseFilaments() {
  const studio = services.map((_, index) => 24 + index * 31);
  const labs = projects.map((_, index) => 48 + index * 36);
  return (
    <div className={styles.connection} aria-hidden="true">
      <svg viewBox="0 0 290 204" fill="none" focusable="false">
        {studio.map((y, index) => (
          <path key={y} data-strand={`s${index}`} pathLength={1} d={`M0 ${y}C72 ${y},81 ${62 + index * 16},124 102`} stroke="#ed906d" strokeOpacity={0.42 + index % 3 * 0.12} />
        ))}
        {labs.map((y, index) => (
          <path key={y} data-strand={`l${index}`} pathLength={1} d={`M166 102C214 ${72 + index * 20},226 ${y},290 ${y}`} stroke="#c5b1e9" strokeOpacity={0.38 + index % 2 * 0.14} />
        ))}
      </svg>
      <Image src="/logo.png" width={68} height={68} alt="" />
    </div>
  );
}

export default function Home() {
  return (
    <div className={styles.home}>
      <CinematicMotion />
      <header className={styles.hero}>
        <div className={styles.scene} data-cinematic="hero" aria-hidden="true">
          <picture>
            <source media="(max-width: 730px)" srcSet="/cinema/robot-mobile.webp" />
            {/* Local art variants have explicit crops and are optimized offline. */}
            <img src="/cinema/robot-wide.webp" width="1536" height="1024" alt="" fetchPriority="high" />
          </picture>
          <div className={styles.sceneLight} />
        </div>
        <div className={`${styles.frame} ${styles.heroFrame}`}>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>Nuuvixx Studio <span aria-hidden>/</span> Nuuvixx Labs</p>
            <h1>Intelligent<br />{" "}software.<br />{" "}<em>That ships.</em></h1>
            <p className={styles.lede}>We take broken, unfinished, or AI-generated software and turn it into reliable, secure systems. In Labs, we build the open infrastructure for what comes next.</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/studio">Explore Studio <ArrowRight size={17} aria-hidden /></Link>
              <Link className={styles.secondary} href="/labs">Visit Labs <ArrowUpRight size={16} aria-hidden /></Link>
            </div>
            <Link className={styles.heroInquiry} href="/studio/contact">Project inquiry <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
          <div className={styles.pipeline} aria-hidden="true">
            <div className={styles.codeMarker}><Code size={25} /></div>
            <p>Release pipeline</p>
            {stages.map(({ name, Icon }, index) => <span key={name} style={{ "--i": index } as React.CSSProperties}><Icon size={14} />{name}</span>)}
          </div>
          <p className={styles.sceneCaption}>From prototype<br />to production</p>
        </div>
        <ul className={`${styles.frame} ${styles.capabilities}`}>
          {capabilities.map(({ title, detail, Icon }) => (
            <li key={title}><Icon size={27} aria-hidden /><div><strong>{title}</strong><span>{detail}</span></div></li>
          ))}
        </ul>
      </header>

      <SystemCore />

      <section className={styles.ecosystem} id="studio-labs" aria-label="Studio and Labs">
        <div className={`${styles.frame} ${styles.ecosystemFrame}`}>
          <article className={`${styles.division} ${styles.studio}`}>
            <div>
              <p className={styles.eyebrow}>Commercial engineering</p>
              <h2>Nuuvixx<br /><em>Studio</em></h2>
              <p className={styles.divisionCopy}>Solve real business problems with software your team can put to work.</p>
              <Link className={styles.secondary} href="/studio">Explore Studio <ArrowRight size={16} aria-hidden /></Link>
            </div>
            <DivisionalLinks items={services} />
          </article>
          <EnterpriseFilaments />
          <article className={`${styles.division} ${styles.labs}`}>
            <div>
              <p className={styles.eyebrow}>Open technology &amp; research</p>
              <h2>Nuuvixx<br /><em>Labs</em></h2>
              <p className={styles.divisionCopy}>Build, test, and share the infrastructure intelligent systems depend on.</p>
              <Link className={styles.secondary} href="/labs">Explore Labs <ArrowUpRight size={16} aria-hidden /></Link>
            </div>
            <DivisionalLinks items={projects} />
          </article>
        </div>
      </section>

      <section className={styles.evidence} aria-labelledby="evidence-heading">
        <div className={`${styles.frame} ${styles.evidenceLayout}`}>
          <header>
            <p className={styles.eyebrow}>Featured workbench</p>
            <h2 id="evidence-heading">See the system <em>in action.</em></h2>
            <p>Inspect a sample diagnostic, explore technical demos, or run the full workbench with your own feed.</p>
            <Link href="/studio/commerce" className={styles.secondary}>Open Workbench <ArrowRight size={16} aria-hidden /></Link>
          </header>
          <FeaturedWorkbench />
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="closing-heading">
        <div className={styles.closingScene} data-closing-scene aria-hidden="true">
          <div className={styles.closingCamera}>
            <picture>
              <source media="(max-width: 730px)" srcSet="/cinema/horizon-mobile.webp" />
              <img src="/cinema/horizon-wide.webp" width="1536" height="1024" alt="" loading="lazy" />
            </picture>
            <div className={styles.closingPortal} />
          </div>
        </div>
        <div className={`${styles.frame} ${styles.closingFrame}`}>
          <div>
            <p className={styles.eyebrow}>The bigger picture</p>
            <h2 id="closing-heading">Reliable software today.<br />{" "}Intelligent systems <em>tomorrow.</em></h2>
          </div>
          <div>
            <p>Put dependable software to work now. Build with us on the open infrastructure that comes next.</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/studio/contact">Start a project inquiry <ArrowUpRight size={16} aria-hidden /></Link>
              <Link className={styles.secondary} href="/contact">Talk to Nuuvixx <ArrowRight size={16} aria-hidden /></Link>
            </div>
            <a className={styles.devPath} href="https://github.com/Nuuvixx">Developers: build with Labs on GitHub <ArrowUpRight size={14} aria-hidden /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
