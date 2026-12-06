import Link from "next/link";
import {
  ArrowCounterClockwise, ArrowRight, ArrowUpRight, CheckCircle, Code, Cube, Database,
  Fingerprint, Flask, GitCommit, ListChecks, MagnifyingGlass, Pulse, RocketLaunch,
  ShieldCheck, Sneaker, Sock, Terminal, TreeStructure, TShirt, WarningCircle, XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { parseProductFeed } from "@/lib/commerce/parsers";
import { SAMPLE_BROKEN_XML_FEED } from "@/lib/commerce/sampleFeeds";
import type { ProductCheckStatus } from "@/lib/commerce/types";
import { validateProductFeed } from "@/lib/commerce/validator";
import styles from "./featured-workbench.module.css";

const views = [
  { id: "diagnostics", name: "Diagnostics", Icon: Terminal, title: "Find the feed faults.", description: "Inspect product records for pricing, availability and catalog errors before you submit your feed.", href: "/studio/commerce", action: "Run the diagnostic" },
  { id: "release", name: "Release check", Icon: ListChecks, title: "Verify before release.", description: "Test a critical workflow, record the evidence and agree how to roll back if something breaks.", href: "/studio/launch-rescue", action: "Launch & Rescue" },
  { id: "security", name: "Security review", Icon: ShieldCheck, title: "Review who gets access.", description: "Trace how requests reach customer data. Check identity, permissions and tenant boundaries.", href: "/studio/secure", action: "Nuuvixx Secure" },
  { id: "agents", name: "Agent tooling", Icon: Cube, title: "Trace an agent workflow.", description: "Explore the Nuuvixx Labs projects for finding tools, running workflows and investigating failures.", href: "/labs", action: "Nuuvixx Labs" },
] as const;

const productIcons = [TShirt, Sneaker, TShirt, Sock];
const results: Record<ProductCheckStatus, { label: string; Icon: typeof CheckCircle }> = {
  passed_local_checks: { label: "Passed local checks", Icon: CheckCircle },
  errors_detected: { label: "Errors detected", Icon: XCircle },
  warnings_detected: { label: "Warnings detected", Icon: WarningCircle },
};

function Diagnostics() {
  const sample = SAMPLE_BROKEN_XML_FEED;
  const parsed = parseProductFeed("Shopify-Sample.xml", sample, sample.length);
  const audit = validateProductFeed("Shopify-Sample.xml", sample.length, parsed.products, parsed.errors);

  return (
    <div className={styles.catalog}>
      <header className={styles.diagramHeader}>
        <span><Cube size={16} aria-hidden /> Shopify catalog</span>
        <span className={styles.note}>Sample data</span>
      </header>
      <div className={styles.catalogBody}>
        <div className={styles.score}>
          <div className={styles.dial}>
            <svg viewBox="0 0 112 112" aria-hidden="true">
              <circle className={styles.dialTrack} cx="56" cy="56" r="48" />
              <circle className={styles.dialValue} cx="56" cy="56" r="48" pathLength="100" strokeDasharray={`${audit.complianceScore} 100`} transform="rotate(-90 56 56)" />
            </svg>
            <strong>{audit.complianceScore}%</strong>
          </div>
          <span>Local pass rate</span>
          <small>{audit.passedLocalChecks} of {audit.totalProducts} products passed</small>
        </div>
        <ol className={styles.products} role="list" aria-label="Sample product outcomes">
          {audit.findings.map(finding => {
            const Product = productIcons[finding.rowIndex - 1] ?? Cube;
            const { label, Icon } = results[finding.status];
            const issue = finding.issues.find(item => item.severity === "critical" || item.severity === "warning");
            return (
              <li key={finding.rowIndex} data-result={finding.status}>
                <Product className={styles.productIcon} size={18} aria-hidden />
                <div className={styles.productText}>
                  <b>{finding.sku}</b>
                  <small>{issue?.title ?? label}</small>
                </div>
                <span className={styles.resultIcon} role="img" aria-label={label}><Icon size={18} aria-hidden /></span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const releaseSteps = [
  { label: "Build", detail: "Versioned artifact", Icon: Code },
  { label: "Test", detail: "Critical workflow", Icon: Flask },
  { label: "Verify", detail: "Release criteria", Icon: ListChecks },
  { label: "Release", detail: "Deploy and monitor", Icon: RocketLaunch },
];

function ReleaseFlow() {
  return (
    <figure className={styles.release}>
      <figcaption className={styles.diagramCaption}>Example release workflow</figcaption>
      <ol className={styles.pipeline} role="list">
        {releaseSteps.map(({ label, detail, Icon }) => (
          <li key={label}>
            <Icon size={25} aria-hidden />
            <b>{label}</b>
            <small>{detail}</small>
          </li>
        ))}
      </ol>
      <div className={styles.rollback}>
        <ArrowCounterClockwise size={16} aria-hidden />
        <span>Rollback to the previous version</span>
      </div>
    </figure>
  );
}

function SecurityFlow() {
  return (
    <figure className={styles.security}>
      <figcaption className={styles.diagramCaption}>Example access decision</figcaption>
      <div className={styles.accessPath}>
        <div className={styles.identity}>
          <Fingerprint size={27} aria-hidden />
          <b>Signed-in user</b>
          <small>Verified identity</small>
        </div>
        <ArrowRight className={styles.connector} size={17} aria-hidden />
        <div className={styles.boundary}>
          <span className={styles.boundaryLabel}>Tenant boundary</span>
          <div className={styles.policy}>
            <TreeStructure size={23} aria-hidden />
            <b>Access policy</b>
            <small>Role + tenant scope</small>
          </div>
          <ArrowRight className={styles.connector} size={17} aria-hidden />
          <div className={styles.resource}>
            <Database size={23} aria-hidden />
            <b>Customer records</b>
            <small>Protected resource</small>
          </div>
        </div>
      </div>
    </figure>
  );
}

const projects = [
  { name: "AgentStore", role: "Discover", detail: "Find tools and manifests", Icon: MagnifyingGlass, href: "https://agentstore.nuuvixx.com" },
  { name: "AgentVerse", role: "Execute", detail: "Run agent workflows", Icon: GitCommit, href: "https://agentverse.nuuvixx.com" },
  { name: "BugPulse CLI", role: "Investigate", detail: "Triage failures in the terminal", Icon: Pulse, href: "https://github.com/Nuuvixx/BugPulse-CLI" },
];

function AgentStack() {
  return (
    <figure className={styles.agentStack}>
      <figcaption className={styles.diagramCaption}>Tools across the agent workflow</figcaption>
      <ol className={styles.projectList} role="list">
        {projects.map(({ name, role, detail, Icon, href }) => (
          <li key={name}>
            <Icon className={styles.projectIcon} size={23} aria-hidden />
            <span className={styles.projectRole}>{role}</span>
            <a href={href}>{name}<ArrowUpRight size={13} aria-hidden /></a>
            <small>{detail}</small>
          </li>
        ))}
      </ol>
    </figure>
  );
}

const illustrations = {
  diagnostics: Diagnostics,
  release: ReleaseFlow,
  security: SecurityFlow,
  agents: AgentStack,
};

export default function FeaturedWorkbench() {
  return (
    <fieldset className={styles.workbench} data-thread-node>
      <legend className={styles.legend}>Explore the workbench</legend>
      <div className={styles.controls}>
        {views.map(({ id, name, Icon }) => (
          <div key={id}>
            <input type="radio" name="workbench-view" id={`view-${id}`} value={id} defaultChecked={id === "diagnostics"} />
            <label htmlFor={`view-${id}`}><Icon size={18} aria-hidden />{name}</label>
          </div>
        ))}
      </div>
      <div className={styles.panels}>
        {views.map(({ id, title, description, href, action }) => {
          const Illustration = illustrations[id];
          return (
            <section className={styles.panel} data-view={id} aria-labelledby={`workbench-${id}-title`} key={id}>
              <div className={styles.summary}>
                <h3 id={`workbench-${id}-title`}>{title}</h3>
                <p>{description}</p>
                <Link href={href} prefetch={false}>{action} <ArrowUpRight size={15} aria-hidden /></Link>
              </div>
              <Illustration />
            </section>
          );
        })}
      </div>
    </fieldset>
  );
}
