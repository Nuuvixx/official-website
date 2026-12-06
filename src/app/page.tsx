import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import HeroMotion from "./cinematic-motion";
import FeaturedWorkbench from "./featured-workbench";
import SystemCore from "@/components/core/SystemCore";
import Thread from "@/components/motion/Thread";
import { HeroSignal, PortalSignal, SkySignal } from "./signal-art";
import { LAUNCH_RESCUE, STUDIO_SERVICES } from "@/data/studioServices";
import { breadcrumbJsonLd, JsonLd } from "@/lib/structured-data";
import { serviceRate } from "@/data/commercialPricing";
import { getDecemberOffer } from "@/lib/commercial-offer";
import DecemberOffer from "@/components/studio/DecemberOffer";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata("/", {
  title: "Nuuvixx | Intelligent software that ships",
  description: "Nuuvixx Studio rescues, secures and launches unfinished or AI-built software with fixed, written scopes. Nuuvixx Labs builds open infrastructure for AI agents.",
});

/** Studio services in the order a visitor is most likely to need them. */
const SERVICE_ORDER = ["launch-rescue", "secure", "commerce", "creative", "bids", "trade"] as const;
const SERVICE_PROBLEMS: Record<(typeof SERVICE_ORDER)[number], string> = {
  "launch-rescue": "An app that demos well but breaks before launch.",
  secure: "Customer data behind access rules nobody has checked.",
  commerce: "Products disapproved or missing from Google Shopping.",
  creative: "Campaign videos without a studio-sized budget.",
  bids: "Hundred-page tenders that need a fast bid decision.",
  trade: "Shipping documents that disagree with each other.",
};


const projects = [
  { href: "https://agentverse.nuuvixx.com", name: "AgentVerse", role: "Agent execution", status: "Public site" },
  { href: "https://agentstore.nuuvixx.com", name: "AgentStore", role: "Tool and agent discovery", status: "Public site" },
  { href: "https://github.com/Nuuvixx/BugPulse-CLI", name: "BugPulse CLI", role: "Failure triage in the terminal", status: "Public source" },
  { href: "https://github.com/Nuuvixx/AgentChaos", name: "AgentChaos", role: "Fault injection for agents", status: "Research repository" },
];

export default async function Home() {
  const december = await getDecemberOffer();
  const services = SERVICE_ORDER.map(slug => {
    const service = slug === "launch-rescue" ? LAUNCH_RESCUE : STUDIO_SERVICES.find(item => item.slug === slug)!;
    return {
      href: `/studio/${slug}`,
      name: service.name.replace(/^Nuuvixx (?!Secure)/, ""),
      problem: SERVICE_PROBLEMS[slug],
      price: serviceRate(slug, december),
    };
  });
  return (
    <div className={styles.home} data-home-page>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }])} />
      <HeroMotion />
      <Thread />

      {/* Act I: what Nuuvixx is. The signal leaves from the tower in the artwork. */}
      <header className={styles.hero} data-scene="exit">
        <div className={styles.scene} data-hero-scene aria-hidden="true">
          <picture>
            <source media="(max-width: 730px)" srcSet="/cinema/robot-mobile.webp" />
            {/* Local art variants have explicit crops and are optimized offline. */}
            <img src="/cinema/robot-wide.webp" width="1536" height="1024" alt="" fetchPriority="high" />
          </picture>
        </div>
        <HeroSignal />
        <div className={`${styles.frame} ${styles.heroFrame}`}>
          <h1>
            <span className={styles.line}><span>Intelligent software.</span></span>{" "}
            <span className={styles.line}><span><em>That ships.</em></span></span>
          </h1>
          <p className={styles.lede} data-signal-gap>We repair, secure and ship unfinished or AI-built software. In Labs, we build open infrastructure for intelligent systems.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/studio" prefetch={false}>Explore Studio <ArrowRight size={17} aria-hidden /></Link>
            <Link className={styles.secondary} href="/labs" prefetch={false}>Visit Labs <ArrowUpRight size={16} aria-hidden /></Link>
          </div>
          <Link className={styles.heroInquiry} href="/studio/contact" prefetch={false}>Project inquiry <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
        <a className={`${styles.frame} ${styles.cue}`} href="#system">
          <span data-signal-avoid>From prototype to production</span> <ArrowDown size={14} aria-hidden />
        </a>
      </header>

      <div className={styles.studioGround}>
        {/* Acts II and III: the gap, and the engineering that closes it. */}
        <SystemCore />

        <section className={styles.divisions} id="studio-labs" aria-label="Studio and Labs">
          {/* Act IV: the commercial work, set as an index rather than a card grid. */}
          <div className={`${styles.frame} ${styles.studio}`} data-signal-frame>
            <h2 className={styles.statement} data-signal-statement>
              Studio. <em>Built to deliver.</em>
            </h2>
            <p className={styles.divisionIntro}>Fixed-scope engineering for the work between prototype and production.</p>
            {december && <div className={styles.decemberOffer}><DecemberOffer /></div>}
            <ol className={styles.index} data-signal-anchor="studio-rule">
              {services.map((service, index) => (
                <li key={service.href} data-thread-node>
                  <Link href={service.href}>
                    <span className={styles.indexNumber} aria-hidden>{String(index + 1).padStart(2, "0")}</span>
                    <span className={styles.indexName}>{service.name}</span>
                    <span className={styles.indexProblem}>{service.problem}</span>
                    <span className={styles.indexPrice}>{service.price}</span>
                    <ArrowRight className={styles.indexArrow} size={20} aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
            <Link className={styles.textLink} href="/studio">How Studio engagements work <ArrowRight size={16} aria-hidden /></Link>
          </div>

          {/* Act V: Labs. The composition opens horizontally; the signal runs along its rule. */}
          <div className={styles.labs}>
            <div className={styles.frame}>
              <h2 className={styles.statement}>
                Labs. <em>Open by design.</em>
              </h2>
              <p className={styles.divisionIntro}>Open-source tools for AI agents and the systems that run them.</p>
              <ul className={styles.specimens} data-signal-anchor="labs-rule">
                {projects.map(project => (
                  <li key={project.href} data-thread-node>
                    <a href={project.href}>
                      <span className={styles.specimenName}>{project.name}</span>
                      <span className={styles.specimenRole}>{project.role}</span>
                      <span className={styles.specimenStatus}>{project.status}</span>
                      <ArrowUpRight size={18} aria-hidden />
                      <span className={styles.srOnly}> (external site)</span>
                    </a>
                  </li>
                ))}
              </ul>
              <Link className={styles.textLink} href="/labs">Inside Nuuvixx Labs <ArrowRight size={16} aria-hidden /></Link>
            </div>
          </div>
        </section>
      </div>

      {/* Act VI: proof that runs in the browser. */}
      <section className={styles.evidence} aria-labelledby="evidence-heading">
        <div className={styles.frame}>
          <div className={styles.evidenceHead}>
            <h2 id="evidence-heading">Try the <em>workbench.</em></h2>
            <p>Inspect a sample diagnostic, explore technical demos, or run the full workbench with your own feed.</p>
            <Link href="/studio/commerce" className={styles.textLink}>Open the workbench <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <FeaturedWorkbench />
        </div>
      </section>

      {/* Act VII: the signal lands on the painted ring and lights it. */}
      <section
        className={styles.closing}
        aria-labelledby="closing-heading"
        data-scene="cover"
        data-state="settled"
      >
        <div className={styles.closingStage}>
          <div className={styles.closingScene} data-closing-scene aria-hidden="true">
            <div className={styles.plate}>
              {/* eslint-disable-next-line @next/next/no-img-element -- optimized offline; the light layers are registered to this exact file and crop */}
              <img src="/cinema/horizon-wide.webp" width="1536" height="1024" alt="" loading="lazy" decoding="async" />
              <PortalSignal />
            </div>
            <div className={styles.veil} />
            <div className={styles.atmosphere} />
            <SkySignal />
          </div>
          <div className={`${styles.frame} ${styles.closingFrame}`}>
            <h2 id="closing-heading">What we <em>build next.</em></h2>
            <div className={styles.closingCopy}>
              <p>Ship dependable software with Studio or help build open infrastructure with Labs.</p>
              <div className={styles.actions}>
                <Link className={styles.primary} href="/studio/contact">Start a project inquiry <ArrowUpRight size={16} aria-hidden /></Link>
                <Link className={styles.secondary} href="/labs">Explore Labs <ArrowRight size={16} aria-hidden /></Link>
              </div>
              <a className={styles.devPath} href="https://github.com/Nuuvixx">Build with Labs on GitHub <ArrowUpRight size={14} aria-hidden /></a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
