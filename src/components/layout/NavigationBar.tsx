"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, List, X } from "@phosphor-icons/react";
import styles from "./navigation-bar.module.css";

const links = [
  { href: "/studio", label: "Studio" },
  { href: "/labs", label: "Labs" },
  { href: "/projects", label: "Products" },
  { href: "/manifesto", label: "Manifesto" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function NavigationBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    mobileNav.current?.querySelector("a")?.focus();
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  function navLinks(onClick?: () => void) {
    return links.map(({ href, label }) => (
      <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={onClick}>
        {label}
      </Link>
    ));
  }

  return (
    <header className={styles.navWrapper} onBlur={event => {
      if (menuOpen && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
    }}>
      <div className={styles.nav}>
        <Link href="/" className={styles.logo}>
          <Image src="/logo.png" alt="" width={30} height={30} priority />
          <span>NUUVIXX</span>
        </Link>

        <nav className={styles.links} aria-label="Main navigation">{navLinks()}</nav>

        <Link href="/studio/contact" className={styles.inquiry}>
          Project inquiry <ArrowUpRight size={16} aria-hidden />
        </Link>

        <button
          className={styles.hamburger}
          ref={menuButton}
          type="button"
          onClick={() => setMenuOpen(open => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          {menuOpen ? <X size={23} aria-hidden /> : <List size={23} aria-hidden />}
        </button>
      </div>

      <nav id="mobile-navigation" className={styles.mobileNav} aria-label="Mobile navigation" ref={mobileNav} hidden={!menuOpen}>
        {navLinks(() => setMenuOpen(false))}
        <Link href="/studio/work" onClick={() => setMenuOpen(false)}>Proof of Work &amp; Tools</Link>
        <Link href="/studio/contact" className={styles.mobileInquiry} onClick={() => setMenuOpen(false)}>Project inquiry <ArrowUpRight size={16} aria-hidden /></Link>
      </nav>
      {menuOpen && (
        <button
          className={styles.mobileBackdrop}
          type="button"
          tabIndex={-1}
          aria-label="Dismiss navigation"
          onClick={() => {
            setMenuOpen(false);
            menuButton.current?.focus();
          }}
        />
      )}
    </header>
  );
}
