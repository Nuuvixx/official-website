import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import system from "../systems.module.css";
import styles from "./labs.module.css";

export const metadata: Metadata = pageMetadata("/labs", {
  title: "Nuuvixx Labs | Open-Source Agent Infrastructure",
  description: "Explore Nuuvixx projects for agent execution, tool discovery, and telemetry, alongside research into agent reliability.",
});

const projects = [
  {
    name: "AgentChaos",
    layer: "Simulation",
    description: "Run controlled fault experiments on sample agent workflows.",
    href: "https://github.com/Nuuvixx/agentchaos",
    status: "Research repository",
  },
  {
    name: "Reliability research",
    layer: "Recovery",
    description: "Study how interruptions affect state and what a workflow can recover.",
    href: "/research",
    status: "Research notes",
  },
  {
    name: "Open-source directory",
    layer: "Tooling",
    description: "Find public source and check the status of each experiment.",
    href: "/open-source",
    status: "Source directory",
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
          <h2 id="labs-projects-title">What we can inspect.</h2>
          <p>Start with the simulation, review the methodology, and check which experiments have public source.</p>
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
              <span className={styles.status}>Experimental client</span>
              <h3>BugPulse CLI</h3>
              <p>A command-line experiment that requires a compatible BugPulse server. The current client and reviewed backend disagree on the report-submission contract.</p>
              <a href="https://github.com/Nuuvixx/BugPulse-CLI" className={system.link}>Inspect the CLI source <ArrowUpRight aria-hidden size={16} /></a>
            </li>
            <li>
              <span className={styles.status}>Research repository</span>
              <h3>AgentChaos</h3>
              <p>Simulated reliability experiments on sample agent workflows. Live-provider results depend on model and setup.</p>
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
