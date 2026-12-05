import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { CONTACT_EMAIL } from "@/data/contact";
import styles from "./footer.module.css";

type FooterLink = { href: string; label: string };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Studio",
    links: [
      { href: "/studio/launch-rescue", label: "Launch & Rescue" },
      { href: "/studio/secure", label: "Nuuvixx Secure" },
      { href: "/studio/commerce", label: "Commerce Rescue" },
      { href: "/studio/creative", label: "Nuuvixx Creative" },
      { href: "/studio/bids", label: "Bid Intelligence" },
      { href: "/studio/trade", label: "Trade Intelligence" },
      { href: "/studio/work", label: "Proof of work" },
    ],
  },
  {
    title: "Labs",
    links: [
      { href: "/labs", label: "Labs overview" },
      { href: "/projects", label: "Products" },
      { href: "/open-source", label: "Open source" },
      { href: "/research", label: "Research" },
      { href: "https://agentverse.nuuvixx.com", label: "AgentVerse" },
      { href: "https://agentstore.nuuvixx.com", label: "AgentStore" },
      { href: "https://bugpulse.nuuvixx.com", label: "BugPulse" },
      { href: "https://github.com/ritinpaul/CareerOS", label: "CareerOS" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/manifesto", label: "Manifesto" },
      { href: "/about", label: "About" },
      { href: "/roadmap", label: "Roadmap" },
      { href: "/careers", label: "Careers" },
      { href: "/blog", label: "Blog" },
    ],
  },
  {
    title: "Connect",
    links: [
      { href: "/studio/contact", label: "Project inquiry" },
      { href: "/contact", label: "General contact" },
      { href: "/community", label: "Community" },
      { href: "https://github.com/Nuuvixx", label: "GitHub" },
    ],
  },
];

function FooterLinkItem({ href, label }: FooterLink) {
  const external = href.startsWith("http");
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
      {label} <ArrowUpRight size={12} aria-hidden /><span className={styles.srOnly}> (opens in a new tab)</span>
    </a>
  ) : (
    <Link href={href} className={styles.link}>{label}</Link>
  );
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.brand}>
          <Link href="/" className={styles.logo} aria-label="Nuuvixx home">
            <Image src="/logo.png" alt="" width={26} height={26} className={styles.logoImage} />
            <span>NUUVIXX</span>
          </Link>
          <p className={styles.tagline}>Commercial engineering and open tooling for reliable, intelligent systems.</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className={styles.email}>{CONTACT_EMAIL}</a>
        </div>

        {COLUMNS.map(column => (
          <nav key={column.title} className={styles.col} aria-label={`${column.title} links`}>
            <h2 className={styles.colTitle}>{column.title}</h2>
            <ul className={styles.links}>
              {column.links.map(link => <li key={link.href}><FooterLinkItem {...link} /></li>)}
            </ul>
          </nav>
        ))}
      </div>

      <div className={styles.bottomBar}>
        <p>© {new Date().getFullYear()} Nuuvixx. All rights reserved.</p>
        <p>Nuuvixx Studio · Nuuvixx Labs</p>
      </div>
    </footer>
  );
}
