"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, CaretDown, List, MagnifyingGlass, X } from "@phosphor-icons/react";
import { INQUIRY, NAV_GROUPS, NAV_LINKS, isCurrent, type NavGroup } from "@/data/navigation";
import { subscribe } from "@/components/motion/conductor";
import { openSearch } from "./search-events";
import styles from "./navigation-bar.module.css";

type GroupId = NavGroup["id"];

/**
 * Site navigation following the WAI-ARIA disclosure navigation pattern
 * (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/):
 * Studio and Labs are buttons that reveal a list of links; everything else is a plain link.
 */
export default function NavigationBar() {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = useState<GroupId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const triggers = useRef<Partial<Record<GroupId, HTMLButtonElement | null>>>({});
  const panels = useRef<Partial<Record<GroupId, HTMLDivElement | null>>>({});
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const hoverTimer = useRef<number>(0);
  const focusOnOpen = useRef<GroupId | null>(null);

  useLayoutEffect(() => {
    if (openGroup && focusOnOpen.current === openGroup) {
      focusOnOpen.current = null;
      panels.current[openGroup]?.querySelector("a")?.focus();
    }
  }, [openGroup]);

  // Close everything on navigation (also covers browser back and forward).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset UI state when the route changes
    setOpenGroup(null);
    setMenuOpen(false);
  }, [pathname]);

  // The same scroll clock that drives the hero settles the header into its fixed position.
  useEffect(() => {
    const header = bar.current;
    if (!header) return;
    let settled = false;
    return subscribe(({ scrollY }) => {
      const next = scrollY > 12;
      if (next === settled) return;
      settled = next;
      header.toggleAttribute("data-scrolled", settled);
    });
  }, []);

  // Escape closes an open dropdown and returns focus to its trigger.
  useEffect(() => {
    if (!openGroup) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      window.clearTimeout(hoverTimer.current);
      const id = openGroup!;
      setOpenGroup(null);
      triggers.current[id]?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openGroup]);

  // Mobile drawer: focus the first link, Escape closes, the page behind does not scroll.
  useEffect(() => {
    if (!menuOpen) return;
    mobileNav.current?.querySelector("a")?.focus();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); root.style.overflow = previous; };
  }, [menuOpen]);

  function hoverOpen(id: GroupId | null) {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpenGroup(id), id ? 70 : 160);
  }

  function onTriggerKey(event: React.KeyboardEvent, id: GroupId) {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    window.clearTimeout(hoverTimer.current);
    if (openGroup === id) {
      panels.current[id]?.querySelector("a")?.focus();
    } else {
      focusOnOpen.current = id;
      setOpenGroup(id);
    }
  }

  // Arrow keys move between links inside an open panel.
  function onPanelKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [...event.currentTarget.querySelectorAll("a")];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (index < 0) return;
    event.preventDefault();
    links[(index + (event.key === "ArrowDown" ? 1 : links.length - 1)) % links.length]?.focus();
  }

  const current = (href: string) => (pathname === href ? "page" : undefined);
  const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  return (
    <header ref={bar} className={styles.navWrapper} data-menu-open={menuOpen || undefined}>
      <div className={styles.nav}>
        <Link href="/" className={styles.logo} aria-label="Nuuvixx home">
          <Image src="/logo.png" alt="" width={28} height={28} priority />
          <span>NUUVIXX</span>
        </Link>

        <nav className={styles.links} aria-label="Main navigation">
          <ul>
            {NAV_GROUPS.map(group => {
              const open = openGroup === group.id;
              const active = isCurrent(pathname, group.match);
              return (
                <li
                  key={group.id}
                  className={styles.group}
                  onPointerEnter={() => fine() && hoverOpen(group.id)}
                  onPointerLeave={() => fine() && hoverOpen(null)}
                  onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpenGroup(null); }}
                >
                  <button
                    type="button"
                    ref={element => { triggers.current[group.id] = element; }}
                    className={styles.item}
                    aria-expanded={open}
                    aria-controls={`nav-${group.id}`}
                    data-active={active || undefined}
                    onClick={() => { window.clearTimeout(hoverTimer.current); setOpenGroup(open ? null : group.id); }}
                    onKeyDown={event => onTriggerKey(event, group.id)}
                  >
                    {group.label}
                    <CaretDown size={12} weight="bold" aria-hidden className={styles.caret} />
                  </button>
                  <div
                    id={`nav-${group.id}`}
                    ref={element => { panels.current[group.id] = element; }}
                    className={styles.panel}
                    data-open={open || undefined}
                    data-columns={group.items.length > 3 ? 2 : 1}
                    onKeyDown={onPanelKey}
                    onClick={event => { if ((event.target as HTMLElement).closest("a")) setOpenGroup(null); }}
                  >
                    <Link href={group.overview.href} className={styles.overview} aria-current={current(group.overview.href)}>
                      <strong>{group.overview.label}</strong>
                      <span>{group.overview.note}</span>
                    </Link>
                    <ul className={styles.panelList}>
                      {group.items.map(item => (
                        <li key={item.href}>
                          <Link href={item.href} aria-current={current(item.href)}>
                            <strong>{item.label}</strong>
                            <span>{item.note}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {group.extra && (
                      <Link href={group.extra.href} className={styles.panelExtra} aria-current={current(group.extra.href)}>
                        {group.extra.label} <span>{group.extra.note}</span>
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
            {NAV_LINKS.map(link => (
              <li key={link.href}>
                <Link href={link.href} className={styles.item} aria-current={current(link.href)}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.end}>
          <button type="button" className={styles.search} onClick={openSearch} aria-label="Search the site" aria-keyshortcuts="Control+K Meta+K">
            <MagnifyingGlass size={17} aria-hidden />
            <span className={styles.searchLabel}>Search</span>
          </button>
          <Link href={INQUIRY.href} className={styles.inquiry} aria-current={current(INQUIRY.href)}>
            {INQUIRY.label} <ArrowUpRight size={15} aria-hidden />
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
            {menuOpen ? <X size={22} aria-hidden /> : <List size={22} aria-hidden />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        className={styles.mobileNav}
        aria-label="Mobile navigation"
        ref={mobileNav}
        hidden={!menuOpen}
        onClick={event => { if ((event.target as HTMLElement).closest("a")) setMenuOpen(false); }}
      >
        {NAV_GROUPS.map(group => (
          <section key={group.id} className={styles.mobileGroup} aria-labelledby={`mobile-${group.id}`}>
            <Link id={`mobile-${group.id}`} href={group.overview.href} className={styles.mobileHeading} aria-current={current(group.overview.href)}>
              {group.label}
            </Link>
            <ul>
              {[...group.items, ...(group.extra ? [group.extra] : [])].map(item => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={current(item.href)}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <ul className={styles.mobileLinks}>
          {NAV_LINKS.map(link => (
            <li key={link.href}><Link href={link.href} aria-current={current(link.href)}>{link.label}</Link></li>
          ))}
        </ul>
        <div className={styles.mobileActions}>
          <Link href={INQUIRY.href} className={styles.mobileInquiry}>{INQUIRY.label} <ArrowUpRight size={16} aria-hidden /></Link>
          <button type="button" className={styles.mobileSearch} onClick={() => { setMenuOpen(false); openSearch(); }}>
            <MagnifyingGlass size={17} aria-hidden /> Search
          </button>
        </div>
      </nav>
      {menuOpen && (
        <button
          className={styles.mobileBackdrop}
          type="button"
          tabIndex={-1}
          aria-label="Dismiss navigation"
          onClick={() => { setMenuOpen(false); menuButton.current?.focus(); }}
        />
      )}
    </header>
  );
}
