import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import styles from "./public-page.module.css";

interface PublicPageProps {
  group?: ReactNode;
  title: ReactNode;
  intro: string;
  actions?: ReactNode;
  theme?: "company" | "labs";
  /** "editorial" sets long-form pages in a single reading column. */
  variant?: "index" | "editorial";
  children?: ReactNode;
}

interface DirectoryItem {
  name: string;
  description: string;
  href: string;
  category?: string;
}

function PublicLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return href.startsWith("/")
    ? <Link className={className} href={href}>{children}</Link>
    : <a className={className} href={href}>{children}</a>;
}

export function PublicAction({ href, children }: { href: string; children: ReactNode }) {
  const Arrow = href.startsWith("/") ? ArrowRight : ArrowUpRight;

  return (
    <PublicLink href={href} className={styles.action}>
      {children}
      <Arrow aria-hidden size={17} />
    </PublicLink>
  );
}

export function PublicSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      <div className={styles.sectionContent}>{children}</div>
    </section>
  );
}

export function PublicDirectory({ items }: { items: DirectoryItem[] }) {
  return (
    <ul className={styles.directory}>
      {items.map(({ name, description, href, category }) => {
        const Arrow = href.startsWith("/") ? ArrowRight : ArrowUpRight;

        return (
          <li key={name}>
            <PublicLink href={href} className={styles.directoryLink}>
              <div>
                {category && <span className={styles.category}>{category}</span>}
                <h3>{name}</h3>
              </div>
              <p>{description}</p>
              <Arrow aria-hidden size={19} />
            </PublicLink>
          </li>
        );
      })}
    </ul>
  );
}

export default function PublicPage({ group, title, intro, actions, theme = "company", variant = "index", children }: PublicPageProps) {
  const className = [styles.page, theme === "labs" && styles.labs, variant === "editorial" && styles.editorial].filter(Boolean).join(" ");
  return (
    <div className={className}>
      <header className={styles.hero}>
        <div className={styles.inner}>
          {group && <div className={styles.group}>{group}</div>}
          <div className={styles.introduction}>
            <h1>{title}</h1>
            <div>
              <p>{intro}</p>
              {actions && <div className={styles.actions}>{actions}</div>}
            </div>
          </div>
        </div>
      </header>
      {children && <div className={`${styles.inner} ${styles.content}`}>{children}</div>}
    </div>
  );
}
