import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { FALLBACK_EMAIL } from "@/data/contact";
import styles from "./footer.module.css";

const columns = [
  {
    title: "Studio",
    links: [
      { href: "/studio/launch-rescue", label: "Launch & Rescue" },
      { href: "/studio/secure", label: "Nuuvixx Secure" },
      { href: "/studio/commerce", label: "Commerce Rescue" },
      { href: "/studio", label: "Explore Studio" },
    ],
  },
  {
    title: "Labs",
    links: [
      { href: "/labs", label: "Labs overview" },
      { href: "/projects", label: "Products" },
      { href: "/open-source", label: "Open source" },
      { href: "https://github.com/Nuuvixx", label: "GitHub" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/manifesto", label: "Manifesto" },
      { href: "/studio/work", label: "Proof of work" },
    ],
  },
  {
    title: "Connect",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/community", label: "Community" },
      { href: `mailto:${FALLBACK_EMAIL}`, label: FALLBACK_EMAIL },
    ],
  },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <Link href="/" className={styles.logo} aria-label="Nuuvixx home" prefetch={false}>
          <Image src="/logo.png" alt="" width={32} height={32} className={styles.logoImage} />
          <span>Nuuvixx</span>
        </Link>

        <nav className={styles.navigation} aria-label="Footer">
          {columns.map(({ title, links }) => (
            <div key={title}>
              <h2 className={styles.colTitle}>{title}</h2>
              <ul className={styles.links} role="list">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    {href.startsWith("/") ? (
                      <Link href={href} className={styles.link} prefetch={false}>{label}</Link>
                    ) : (
                      <a href={href} className={styles.link}>
                        {label}{href.startsWith("https:") && <ArrowUpRight size={14} aria-hidden />}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={styles.bottomBar}>
        <p>© {new Date().getFullYear()} Nuuvixx</p>
        <Link href="/contact#privacy" className={styles.link} prefetch={false}>Inquiry privacy</Link>
      </div>
    </footer>
  );
}
