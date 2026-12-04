"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { List, X } from "@phosphor-icons/react";
import styles from "./navigation-bar.module.css";

const links = [
  { href: "/studio", label: "Studio", highlight: true },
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
  const editorial = pathname === "/" || pathname === "/studio/launch-rescue";

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileNav.current?.querySelector("a")?.focus();
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  return (
    <>
      <div className={`${styles.navWrapper} ${editorial ? styles.editorial : ""}`}>
        <nav className={styles.nav} aria-label="Main navigation">
          <div className={styles.container}>
            <Link href="/" className={styles.logo}>
              <Image
                src="/logo.png"
                alt=""
                width={28}
                height={28}
                className={styles.logoImage}
                priority
              />
              <span className={styles.logoText}>NUUVIXX</span>
            </Link>

            {/* Desktop nav links */}
            <div className={styles.links}>
              {links.map((link) => {
                const isActive = pathname === link.href || (link.href === "/studio" && pathname.startsWith("/studio"));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={`${styles.link} ${isActive ? styles.activeLink : ""} ${link.highlight ? styles.studioHighlight : ""}`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {/* Mobile hamburger button */}
            <button
              className={styles.hamburger}
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Full-screen mobile overlay menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className={styles.mobileMenu}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <nav className={styles.mobileNav} aria-label="Mobile navigation" ref={mobileNav}>
              {links.map((link, i) => {
                const isActive = pathname === link.href || (link.href === "/studio" && pathname.startsWith("/studio"));
                return (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={link.href}
                      aria-current={pathname === link.href ? "page" : undefined}
                      className={`${styles.mobileLink} ${isActive ? styles.mobileLinkActive : ""}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                );
              })}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  href="/studio/work"
                  className={styles.mobileLink}
                  onClick={() => setMenuOpen(false)}
                >
                  Proof of Work &amp; Tools
                </Link>
              </motion.div>
            </nav>

            {/* Bottom tagline */}
            <motion.p
              className={styles.mobileMenuTagline}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45, duration: 0.4 }}
            >
              Infrastructure for the machines that think.
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
