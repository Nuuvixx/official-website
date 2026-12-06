import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, CaretRight, CheckCircle, MinusCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import CommercialInquiryForm from "@/components/studio/CommercialInquiryForm";
import { FALLBACK_EMAIL } from "@/data/contact";
import type { CommercialService } from "@/data/studioServices";
import { breadcrumbJsonLd, JsonLd, serviceJsonLd } from "@/lib/structured-data";
import { currentAmount, formatRate, SERVICE_PACKAGES } from "@/data/commercialPricing";
import { getDecemberOffer } from "@/lib/commercial-offer";
import DecemberOffer from "./DecemberOffer";
import styles from "./service-page.module.css";

export interface ServicePageConfig {
  service: CommercialService;
  /** Accent within the brand palette that gives each service its own identity. */
  tone: "amber" | "copper" | "lavender" | "ivory" | "rose";
  icon: ReactNode;
  hero: { lead: string; accent: string; primaryCta: string; secondaryCta: string };
  flow: { label: string; steps: string[] };
  demo: { title: string; intro: string; kind: "Working tool" | "Synthetic sample"; node: ReactNode };
  audienceTitle: string;
  problemsTitle: string;
  scope: { title: string; intro: string };
  boundary: { title: string; body: string };
  process: { title: string; intro: string };
  pricing: { cta: string };
  faqTitle: string;
  intake: { title: string; intro: string; defaultService: string; sourceContext: string };
}

const SECTIONS = [
  ["overview", "Overview"],
  ["demo", "Demo"],
  ["scope", "Scope"],
  ["process", "Process"],
  ["pricing", "Pricing"],
  ["faq", "FAQ"],
  ["intake", "Inquiry"],
] as const;

export default async function ServicePage(config: ServicePageConfig) {
  const { service, tone, icon, hero, flow, demo, scope, boundary, process, pricing, intake } = config;
  const december = await getDecemberOffer();
  const entry = SERVICE_PACKAGES[service.slug][0];
  const amount = currentAmount(entry, december);
  const price = formatRate(amount, entry.startingAt);
  const serviceName = service.name.replace(/^Nuuvixx (?!Secure)/, "");
  const servicePath = `/studio/${service.slug}`;

  return (
    <article className={styles.page} data-tone={tone}>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Studio", path: "/studio" }, { name: serviceName, path: servicePath }]),
        serviceJsonLd({ name: service.name, description: service.tagline, path: servicePath, priceFrom: amount ?? undefined }),
      ]} />
      <header className={styles.hero}>
        <div className={styles.heroBody}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <ol>
              <li><Link href="/studio">Studio</Link></li>
              <li aria-hidden><CaretRight size={11} /></li>
              <li><span aria-current="page" className={styles.current}>{icon}{serviceName}</span></li>
            </ol>
          </nav>
          <h1 className={styles.title}>{hero.lead} <em>{hero.accent}</em></h1>
          <p className={styles.lead}>{service.description}</p>
          <div className={styles.actions}>
            <a href="#intake" className={styles.primary}>{hero.primaryCta} <ArrowRight size={16} weight="bold" aria-hidden /></a>
            <a href="#demo" className={styles.secondary}>{hero.secondaryCta} <ArrowDown size={15} aria-hidden /></a>
          </div>
        </div>
        <aside className={styles.heroAside} aria-label="Engagement at a glance">
          <figure className={styles.flow}>
            <figcaption>{flow.label}</figcaption>
            <ol>{flow.steps.map(step => <li key={step}>{step}</li>)}</ol>
          </figure>
          <dl className={styles.priceChip}>
            <dt>{december ? "December introductory rate" : "Starting scope"}</dt>
            <dd>{price}</dd>
            <dd className={styles.priceModel}>{entry.name}</dd>
          </dl>
        </aside>
      </header>

      <nav className={styles.sectionNav} aria-label="On this page">
        <ul>{SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
      </nav>

      <section id="overview" className={styles.section} aria-labelledby="overview-title">
        <h2 id="overview-title" className={styles.srOnly}>Overview</h2>
        <div className={styles.pair}>
          <div className={styles.panel}>
            <h3><CheckCircle size={20} weight="duotone" aria-hidden className={styles.iconPositive} />{config.audienceTitle}</h3>
            <ul className={styles.list}>{service.targetAudience.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
          <div className={styles.panel}>
            <h3><WarningCircle size={20} weight="duotone" aria-hidden className={styles.iconAttention} />{config.problemsTitle}</h3>
            <ul className={styles.list}>{service.primaryProblems.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
        </div>
      </section>

      <section id="demo" className={styles.section} aria-labelledby="demo-title">
        <div className={styles.sectionHead}>
          <p className={styles.label}>{demo.kind}</p>
          <h2 id="demo-title">{demo.title}</h2>
          <p>{demo.intro}</p>
        </div>
        <div className={styles.demo}>{demo.node}</div>
      </section>

      <section id="scope" className={styles.section} aria-labelledby="scope-title">
        <div className={styles.sectionHead}>
          <h2 id="scope-title">{scope.title}</h2>
          <p>{scope.intro}</p>
        </div>
        <div className={styles.pair}>
          <div className={styles.panel}>
            <h3><CheckCircle size={20} weight="duotone" aria-hidden className={styles.iconPositive} />Included</h3>
            <ul className={styles.list}>
              {[...service.deliverables, ...service.scopeAndExclusions.included].map(item => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <div className={styles.panel}>
            <h3><MinusCircle size={20} weight="duotone" aria-hidden className={styles.iconNeutral} />Not included</h3>
            <ul className={`${styles.list} ${styles.listMuted}`}>
              {service.scopeAndExclusions.excluded.map(item => <li key={item}>{item}</li>)}
            </ul>
            <aside className={styles.note}>
              <strong>{boundary.title}</strong>
              <p>{boundary.body}</p>
            </aside>
          </div>
        </div>
      </section>

      <section id="process" className={styles.section} aria-labelledby="process-title">
        <div className={styles.sectionHead}>
          <h2 id="process-title">{process.title}</h2>
          <p>{process.intro}</p>
        </div>
        <ol className={styles.process}>
          {service.processSteps.map(step => (
            <li key={step.step}>
              <span className={styles.stepNumber} aria-hidden>{step.step}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="pricing" className={styles.section} aria-labelledby="pricing-title">
        <div className={styles.pricing}>
          <div>
            <p className={styles.label}>{december ? "December introductory rate" : "Starting scope"}</p>
            <h2 id="pricing-title" className={styles.price}>{price}</h2>
            <p className={styles.priceModelLarge}>{entry.name}</p>
            <p className={styles.priceNote}>{entry.scope}</p>
            {december && <>
              <p className={styles.priceNote}>{entry.standard === null ? "Standard engagements are custom-scoped." : `Planned standard rate: ${formatRate(entry.standard, entry.startingAt)}.`}</p>
              <div className={styles.priceNote}><DecemberOffer /></div>
            </>}
          </div>
          <div className={styles.pricingSide}>
            {service.futureRoadmap && (
              <p className={styles.roadmap}><span>Future direction · not yet available</span>{service.futureRoadmap}</p>
            )}
            <a href="#intake" className={styles.primary}>{pricing.cta} <ArrowRight size={16} weight="bold" aria-hidden /></a>
          </div>
        </div>
      </section>

      {service.faqs.length > 0 && (
        <section id="faq" className={styles.section} aria-labelledby="faq-title">
          <div className={styles.sectionHead}>
            <h2 id="faq-title">{config.faqTitle}</h2>
          </div>
          <div className={styles.faq}>
            {service.faqs.map((faq, index) => (
              <details key={faq.question} name={`${service.slug}-faq`} open={index === 0}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <section id="intake" className={`${styles.section} ${styles.intake}`} aria-labelledby="intake-title">
        <div className={styles.intakeIntro}>
          <h2 id="intake-title">{intake.title}</h2>
          <p>{intake.intro}</p>
          <p className={styles.intakeEmail}>Prefer email? <a href={`mailto:${FALLBACK_EMAIL}`}>{FALLBACK_EMAIL}</a></p>
          <p className={styles.intakeSafety}>Share descriptions or public links first. Keep credentials and private customer data out of the form.</p>
        </div>
        <CommercialInquiryForm defaultService={intake.defaultService} sourceContext={intake.sourceContext} />
      </section>
    </article>
  );
}
