import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import system from "../systems.module.css";
import styles from "./labs.module.css";

export const metadata: Metadata = pageMetadata("/labs", {
  title: "Nuuvixx Labs — Open-Source Agent Infrastructure",
  description: "Explore Nuuvixx projects for agent execution, tool discovery, and telemetry, alongside research into agent reliability.",
});

const projects = [
  {
    name: "AgentVerse",
    layer: "Execution",
    description: "An agent runtime and console project for designing and running workflows.",
    href: "https://agentverse.nuuvixx.com",
    status: "Public site",
  },
  {
    name: "AgentStore",
    layer: "Discovery",
    description: "A project for finding agent tools and manifests.",
    href: "https://agentstore.nuuvixx.com",
    status: "Public site",
  },
  {
    name: "BugPulse",
    layer: "Observability",
    description: "A telemetry project for tracing failures and making them easier to investigate.",
    href: "https://bugpulse.nuuvixx.com",
    status: "Public site",
  },
];

export default function LabsPage() {
  return (
    <div className={`${system.page} ${system.labs}`}>
      <header className={system.hero}>
        <div>
          <span className={system.label}>Nuuvixx Labs</span>
          <h1>Tools for <em>agent infrastructure.</em></h1>
        </div>
        <div>
          <p>We explore what it takes to run intelligent software reliably, from how agents find tools to how engineers see what happened after execution.</p>
          <div className={system.actions}>
            <a href="#labs-projects" className={system.button}>Explore the projects <ArrowRight aria-hidden size={16} /></a>
            <a href="https://github.com/Nuuvixx" className={system.buttonOutline}>Browse GitHub <ArrowUpRight aria-hidden size={16} /></a>
          </div>
        </div>
      </header>

      <section id="labs-projects" className={`${system.section} ${system.split}`} aria-labelledby="labs-projects-title">
        <div className={system.sideRail}>
          <h2 id="labs-projects-title">What an agent stack needs.</h2>
          <p>An agent must run somewhere, find the tools it needs, and leave enough evidence for an engineer to trace a failure. These projects explore those three parts.</p>
        </div>
        <ol className={styles.layers}>
          {projects.map(project => (
            <li key={project.name}>
              <a href={project.href} className={styles.layer}>
                <span className={styles.layerLabel}>{project.layer}</span>
                <div>
                  <h3>{project.name}</h3>
                  <p>{project.description}</p>
                  <span className={styles.status}>{project.status}</span>
                </div>
                <ArrowUpRight aria-hidden size={18} />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${system.section} ${system.split}`} aria-labelledby="labs-research-title">
        <h2 id="labs-research-title">Make failures visible.</h2>
        <div>
          <p>How can an engineer tell where a workflow diverged? We’re interested in tools that make distributed systems easier to inspect, test, and repair.</p>
          <ul className={styles.research}>
            <li>
              <span className={styles.status}>Public source</span>
              <h3>BugPulse CLI</h3>
              <p>Public command-line tooling for investigating and triaging software issues.</p>
              <a href="https://github.com/Nuuvixx/BugPulse-CLI" className={system.link}>Inspect the CLI source <ArrowUpRight aria-hidden size={16} /></a>
            </li>
            <li>
              <span className={styles.status}>Research repository</span>
              <h3>AgentChaos</h3>
              <p>Public repository for exploring failure injection and resilience testing in multi-agent workflows.</p>
              <a href="https://github.com/Nuuvixx/AgentChaos" className={system.link}>Inspect the repository <ArrowUpRight aria-hidden size={16} /></a>
            </li>
            <li>
              <span className={styles.status} data-kind="concept">Concept</span>
              <h3>Codebase Constellation</h3>
              <p>An experimental concept for visualizing the relationships between modules in a codebase.</p>
              <a href="https://github.com/Nuuvixx" className={system.link}>Browse organization repositories <ArrowUpRight aria-hidden size={16} /></a>
            </li>
          </ul>
        </div>
      </section>

      <section className={`${system.section} ${system.split}`} aria-labelledby="labs-collaboration-title">
        <h2 id="labs-collaboration-title">Build with us.</h2>
        <div>
          <p>Read the code, open an issue, or start a conversation about a problem you’re investigating. For project delivery and remediation, work with Nuuvixx Studio.</p>
          <div className={system.actions}>
            <Link href="/open-source" className={system.button}>Explore open source <ArrowRight aria-hidden size={16} /></Link>
            <Link href="/contact" className={system.buttonOutline}>Discuss a collaboration <ArrowUpRight aria-hidden size={16} /></Link>
            <Link href="/studio" className={system.link}>Visit Studio <ArrowUpRight aria-hidden size={16} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
