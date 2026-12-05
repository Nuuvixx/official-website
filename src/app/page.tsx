import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import HeroMotion from "./cinematic-motion";
import FeaturedWorkbench from "./featured-workbench";
import SystemCore from "@/components/core/SystemCore";
import Thread from "@/components/motion/Thread";
import { LAUNCH_RESCUE, STUDIO_SERVICES } from "@/data/studioServices";
import { breadcrumbJsonLd, JsonLd } from "@/lib/structured-data";
import styles from "./page.module.css";

export const metadata: Metadata = pageMetadata("/", {
  title: "Nuuvixx — Software Engineering Studio & Open Agent Infrastructure",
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

const services = SERVICE_ORDER.map(slug => {
  const service = slug === "launch-rescue" ? LAUNCH_RESCUE : STUDIO_SERVICES.find(item => item.slug === slug)!;
  return {
    href: `/studio/${slug}`,
    name: service.name.replace(/^Nuuvixx (?!Secure)/, ""),
    problem: SERVICE_PROBLEMS[slug],
    price: service.introPricing.range.replace("Validation Pilot / Custom Scope", "Pilot · custom scope"),
  };
});

const projects = [
  { href: "https://agentverse.nuuvixx.com", name: "AgentVerse", role: "Agent execution", status: "Public site" },
  { href: "https://agentstore.nuuvixx.com", name: "AgentStore", role: "Tool and agent discovery", status: "Public site" },
  { href: "https://github.com/Nuuvixx/BugPulse-CLI", name: "BugPulse CLI", role: "Failure triage in the terminal", status: "Public source" },
  { href: "https://github.com/Nuuvixx/AgentChaos", name: "AgentChaos", role: "Fault injection for agents", status: "Research repository" },
];

export default function Home() {
  return (
    <div className={styles.home}>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }])} />
      <HeroMotion />
      <Thread />

      {/* Act I: what Nuuvixx is. The thread starts at the robot's light. */}
      <header className={styles.hero} data-scene="exit">
        <div className={styles.scene} data-hero-scene aria-hidden="true">
          <picture>
            <source media="(max-width: 730px)" srcSet="/cinema/robot-mobile.webp" />
            {/* Local art variants have explicit crops and are optimized offline. */}
            <img src="/cinema/robot-wide.webp" width="1536" height="1024" alt="" fetchPriority="high" />
          </picture>
          <div className={styles.sceneLight} data-thread="0.672,0.53" data-thread-narrow="0.7,0.47" />
        </div>
        <div className={`${styles.frame} ${styles.heroFrame}`}>
          <h1>
            <span className={styles.line}><span>Intelligent software.</span></span>{" "}
            <span className={styles.line}><span><em>That ships.</em></span></span>
          </h1>
          <p className={styles.lede}>We take broken, unfinished, or AI-generated software and turn it into reliable, secure systems. In Labs, we build the open infrastructure for what comes next.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/studio" prefetch={false}>Explore Studio <ArrowRight size={17} aria-hidden /></Link>
            <Link className={styles.secondary} href="/labs" prefetch={false}>Visit Labs <ArrowUpRight size={16} aria-hidden /></Link>
          </div>
          <Link className={styles.heroInquiry} href="/studio/contact" prefetch={false}>Project inquiry <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
        <a className={`${styles.frame} ${styles.cue}`} href="#system" data-thread="0.86,1" data-thread-narrow="0.5,1">
          <span>From prototype to production</span> <ArrowDown size={14} aria-hidden />
        </a>
      </header>

      <div className={styles.studioGround}>
        {/* Acts II and III: the gap, and the engineering that closes it. */}
        <SystemCore />

        <section className={styles.divisions} id="studio-labs" aria-label="Studio and Labs">
          {/* Act IV: the commercial work, set as an index rather than a card grid. */}
          <div className={`${styles.frame} ${styles.studio}`} data-thread="0.5,0" data-thread-narrow="0.5,0" data-thread-break>
            <h2 className={styles.statement} data-thread="-0.018,0.5" data-thread-narrow="-0.03,0.5">
              Studio fixes what stands between your software and <em>your customers.</em>
            </h2>
            <ol className={styles.index}>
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
            <Link className={styles.textLink} href="/studio" data-thread="-0.018,0.5" data-thread-narrow="-0.03,0.5">How Studio engagements work <ArrowRight size={16} aria-hidden /></Link>
          </div>

          {/* Act V: Labs. The thread changes temperature and the composition opens horizontally. */}
          <div className={styles.labs} data-thread-tone="labs">
            <div className={styles.frame}>
              <h2 className={styles.statement} data-thread="-0.018,0.5" data-thread-narrow="-0.03,0.5">
                Labs builds the open infrastructure <em>intelligent systems run on.</em>
              </h2>
              <ul className={styles.specimens}>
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
              <Link className={styles.textLink} href="/labs" data-thread="-0.018,0.5" data-thread-narrow="-0.03,0.5">Inside Nuuvixx Labs <ArrowRight size={16} aria-hidden /></Link>
            </div>
          </div>
        </section>
      </div>

      {/* Act VI: proof that runs in the browser. */}
      <section className={styles.evidence} aria-labelledby="evidence-heading">
        <div className={styles.frame}>
          <div className={styles.evidenceHead} data-thread="-0.018,0.4" data-thread-narrow="-0.03,0.4">
            <h2 id="evidence-heading">See the system <em>in action.</em></h2>
            <p>Inspect a sample diagnostic, explore technical demos, or run the full workbench with your own feed.</p>
            <Link href="/studio/commerce" className={styles.textLink}>Open the workbench <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <FeaturedWorkbench />
        </div>
      </section>

      {/* Act VII: the horizon. The thread reaches the painted gate, and the gate wakes with scroll: light
          climbs both sides of the portal's own ring from its lit base, the aperture warms, and the light
          runs down the painted path toward the visitor. Every light layer is a window onto the artwork
          itself, registered to it, so nothing floats on top of the painting. */}
      <section
        className={styles.closing}
        aria-labelledby="closing-heading"
        data-scene="cover"
        data-scene-states="emerging:0,igniting:0.38,lit:0.66,settled:0.9"
        data-state="settled"
        data-thread="0.585,0" data-thread-narrow="0.56,0"
      >
        <div className={styles.closingStage}>
          <div className={styles.closingScene} data-closing-scene aria-hidden="true">
            <div className={styles.plate}>
              {/* eslint-disable-next-line @next/next/no-img-element -- optimized offline; the light layers are registered to this exact file and crop */}
              <img src="/cinema/horizon-wide.webp" width="1536" height="1024" alt="" loading="lazy" decoding="async" />
              <div className={styles.gate} data-closing-gate>
                <div className={styles.horizonLight} />
                <div className={`${styles.lit} ${styles.aperture}`} />
                {[0, 1, 2, 3, 4, 5].map(k => (
                  <div key={k} className={`${styles.lit} ${styles.arc}`} data-arc={k} />
                ))}
                {[0, 1, 2].map(k => (
                  <div key={k} className={`${styles.lit} ${styles.path}`} data-path={k} />
                ))}
              </div>
            </div>
            <div className={`${styles.haze} ${styles.hazeFar}`} />
            <div className={`${styles.haze} ${styles.hazeNear}`} />
            <svg className={styles.ridge} viewBox="0 0 1600 260" preserveAspectRatio="none" focusable="false">
              <path d="M0 260V172L58 151 104 160 151 126 214 138 262 103 318 121 371 92 437 116 492 98 551 131 604 119 655 142 713 128 760 151 812 139 868 163 921 141 978 116 1031 128 1092 98 1149 117 1203 91 1261 112 1318 101 1377 129 1436 116 1489 142 1546 133 1600 150V260Z" />
            </svg>
            <div className={styles.veil} />
          </div>
          <div className={`${styles.frame} ${styles.closingFrame}`}>
            <h2 id="closing-heading">Reliable software today. Intelligent systems <em>tomorrow.</em></h2>
            <div className={styles.closingCopy}>
              <p>Put dependable software to work now. Build with us on the open infrastructure that comes next.</p>
              <div className={styles.actions}>
                <Link className={styles.primary} href="/studio/contact">Start a project inquiry <ArrowUpRight size={16} aria-hidden /></Link>
                <Link className={styles.secondary} href="/contact">Talk to Nuuvixx <ArrowRight size={16} aria-hidden /></Link>
              </div>
              <a className={styles.devPath} href="https://github.com/Nuuvixx">Developers: build with Labs on GitHub <ArrowUpRight size={14} aria-hidden /></a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
