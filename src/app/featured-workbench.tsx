import Link from "next/link";
import { ArrowUpRight, Cube, ShieldCheck, Terminal, ListChecks } from "@phosphor-icons/react/dist/ssr";
import { parseProductFeed } from "@/lib/commerce/parsers";
import { validateProductFeed } from "@/lib/commerce/validator";
import { SAMPLE_BROKEN_XML_FEED } from "@/lib/commerce/sampleFeeds";
import styles from "./page.module.css";

const views = [
  { id: "diagnostics", name: "Diagnostics", Icon: Terminal },
  { id: "release", name: "Release check", Icon: ListChecks },
  { id: "security", name: "Security review", Icon: ShieldCheck },
  { id: "agents", name: "Agent tooling", Icon: Cube },
];

const guides = [
  {
    id: "release",
    description: "Choose a critical workflow, agree how to check it, record what passes, and document rollback.",
    title: "Launch & Rescue",
    href: "/studio/launch-rescue",
  },
  {
    id: "security",
    description: "Review access rules and confirm who should be able to reach customer data before release.",
    title: "Nuuvixx Secure",
    href: "/studio/secure",
  },
  {
    id: "agents",
    description: "Explore the public projects behind agent execution, discovery, and failure triage.",
    title: "Nuuvixx Labs",
    href: "/labs",
  },
];

function DiagnosticSummary() {
  const sample = SAMPLE_BROKEN_XML_FEED;
  const parsed = parseProductFeed("Shopify-Sample.xml", sample, sample.length);
  const result = validateProductFeed("Shopify-Sample.xml", sample.length, parsed.products, parsed.errors);

  return (
    <div className={`${styles.workbenchPanel} ${styles.diagnostics}`} data-view="diagnostics">
      <div className={styles.terminal}>
        <p>Synthetic Shopify feed</p>
        <ol>
          <li>Parse sample catalog</li>
          <li>Check availability, price, and product links</li>
          <li>Flag failed checks by product</li>
          <li>Export findings as CSV or JSON</li>
        </ol>
        <Link href="/studio/commerce">Run the diagnostic <ArrowUpRight size={14} aria-hidden /></Link>
      </div>
      <dl className={styles.metrics}>
        <div><dt>Products checked</dt><dd>{result.totalProducts}</dd></div>
        <div><dt>Local pass rate</dt><dd>{result.complianceScore}%</dd></div>
      </dl>
    </div>
  );
}

export default function FeaturedWorkbench() {
  return (
    <fieldset className={styles.workbench} data-thread-node>
      <legend className={styles.srOnly}>Explore the workbench</legend>
      <div className={styles.workbenchControls}>
        {views.map(({ id, name, Icon }) => (
          <div key={id}>
            <input type="radio" name="workbench-view" id={`view-${id}`} value={id} defaultChecked={id === "diagnostics"} />
            <label htmlFor={`view-${id}`}><Icon size={17} aria-hidden />{name}</label>
          </div>
        ))}
      </div>
      <DiagnosticSummary />
      {guides.map(({ id, title, href, description }) => (
        <div className={`${styles.workbenchPanel} ${styles.guide}`} data-view={id} key={id}>
          <p>{description}</p>
          <Link href={href}>{title} <ArrowUpRight size={14} aria-hidden /></Link>
        </div>
      ))}
      <svg viewBox="0 0 780 66" className={styles.workbenchTrace} aria-hidden="true" preserveAspectRatio="none">
        <path d="M0 53C135 51 146 18 232 23S375 58 459 41 542 14 634 29 705 55 780 31" />
        <path d="M0 59C135 57 146 23 232 28S375 63 459 46 542 19 634 34 705 61 780 36" />
        <path d="M0 47C135 45 146 12 232 17S375 52 459 35 542 8 634 23 705 49 780 25" />
        <circle cx="232" cy="23" r="3" /><circle cx="459" cy="41" r="3" /><circle cx="634" cy="29" r="3" />
      </svg>
    </fieldset>
  );
}
