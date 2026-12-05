// Client-safe navigation data. Kept separate from studioServices.ts so the navbar does not ship service copy.
export interface NavItem {
  href: string;
  label: string;
  note?: string;
}

export interface NavGroup {
  id: "studio" | "labs";
  label: string;
  /** Route prefixes that mark this group as the current section. */
  match: string[];
  overview: NavItem;
  items: NavItem[];
  extra?: NavItem;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "studio",
    label: "Studio",
    match: ["/studio"],
    overview: { href: "/studio", label: "Studio overview", note: "Commercial engineering services" },
    items: [
      { href: "/studio/launch-rescue", label: "Launch & Rescue", note: "Get an unfinished app ready to ship" },
      { href: "/studio/secure", label: "Nuuvixx Secure", note: "Access-control and code security review" },
      { href: "/studio/commerce", label: "Commerce Rescue", note: "Product-feed diagnostics and repair" },
      { href: "/studio/creative", label: "Creative", note: "Commercial video and campaign variants" },
      { href: "/studio/bids", label: "Bid Intelligence", note: "Tender requirement briefs" },
      { href: "/studio/trade", label: "Trade Intelligence", note: "Shipping-document reconciliation" },
    ],
    extra: { href: "/studio/work", label: "Proof of work", note: "Working demos with sample data" },
  },
  {
    id: "labs",
    label: "Labs",
    match: ["/labs", "/projects", "/products", "/open-source", "/research"],
    overview: { href: "/labs", label: "Labs overview", note: "Agent infrastructure and research" },
    items: [
      { href: "/projects", label: "Products", note: "AgentVerse, AgentStore and BugPulse" },
      { href: "/open-source", label: "Open source", note: "Public repositories and tools" },
      { href: "/research", label: "Research", note: "How agents behave when things fail" },
    ],
  },
];

export const NAV_LINKS: NavItem[] = [
  { href: "/manifesto", label: "Manifesto" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export const INQUIRY: NavItem = { href: "/studio/contact", label: "Project inquiry" };

/** Destinations offered by the site search palette. */
export const SEARCH_DESTINATIONS: (NavItem & { group: string })[] = [
  ...NAV_GROUPS.flatMap(group => [group.overview, ...group.items, ...(group.extra ? [group.extra] : [])].map(item => ({ ...item, group: group.label }))),
  { href: "/studio/contact", label: "Project inquiry", note: "Tell us what needs fixing or building", group: "Company" },
  { href: "/manifesto", label: "Manifesto", note: "How we think about engineering", group: "Company" },
  { href: "/about", label: "About", note: "Who we are", group: "Company" },
  { href: "/roadmap", label: "Roadmap", note: "What we are working on next", group: "Company" },
  { href: "/blog", label: "Blog", note: "Writing and updates", group: "Company" },
  { href: "/careers", label: "Careers", note: "Working with Nuuvixx", group: "Company" },
  { href: "/community", label: "Community", note: "Ways to take part", group: "Company" },
  { href: "/contact", label: "Contact", note: "General contact", group: "Company" },
];

export function isCurrent(pathname: string, prefixes: string[]) {
  return prefixes.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
