type Package = {
  name: string;
  standard: number | null;
  december: number;
  startingAt: boolean;
  scope: string;
};

export const DECEMBER_OFFER = {
  startsAt: "2026-12-01T00:00:00+05:30",
  endsAt: "2027-01-01T00:00:00+05:30",
  deadline: "December 31, 2026 at 11:59 PM IST",
  assessmentCreditDays: 14,
} as const;

export const SERVICE_PACKAGES = {
  "launch-rescue": [
    { name: "Launch Readiness Assessment", standard: 79, december: 49, startingAt: false, scope: "An assessment of one application and one critical customer workflow, with prioritized blockers and actionable next steps." },
    { name: "MVP Rescue Sprint", standard: 249, december: 199, startingAt: true, scope: "Implement and verify one agreed critical fix or a written, bounded set of fixes. Includes handover notes." },
    { name: "Prototype-to-Production Engineering", standard: 699, december: 599, startingAt: true, scope: "An individually qualified implementation engagement. We confirm the deliverables, release checks and quote before work starts." },
  ],
  secure: [{ name: "Targeted access review", standard: 119, december: 79, startingAt: true, scope: "Review authentication or authorization in one agreed area. Broader reviews and remediation are quoted separately." }],
  commerce: [{ name: "Product-feed diagnostic", standard: 79, december: 49, startingAt: true, scope: "Diagnose one bounded product feed and prioritize the fixes. Implementation and larger catalogs are quoted separately." }],
  creative: [{ name: "Small creative deliverable", standard: 119, december: 89, startingAt: true, scope: "Produce one small agreed creative deliverable. We confirm the format, usage and revision scope in the quote." }],
  bids: [{ name: "Tender qualification brief", standard: 39, december: 29, startingAt: true, scope: "Prepare one concise qualification brief for a small tender. Complex tenders are quoted separately." }],
  trade: [{ name: "Document reconciliation pilot", standard: null, december: 49, startingAt: true, scope: "Reconcile a small, explicitly bounded sample of trade documents and summarize discrepancies. Larger engagements are scoped separately." }],
} as const satisfies Record<string, readonly Package[]>;

export type PricedService = keyof typeof SERVICE_PACKAGES;

export function decemberOfferActive(now: number) {
  return now >= Date.parse(DECEMBER_OFFER.startsAt) && now < Date.parse(DECEMBER_OFFER.endsAt);
}

export function currentAmount(offer: Package, december: boolean) {
  return december ? offer.december : offer.standard;
}

export function formatRate(amount: number | null, startingAt: boolean) {
  if (amount === null) return "Custom scope";
  return `${startingAt ? "From " : ""}$${amount} USD`;
}

export function serviceRate(service: PricedService, december: boolean) {
  const entry = SERVICE_PACKAGES[service][0];
  return formatRate(currentAmount(entry, december), entry.startingAt);
}

export const BUDGET_OPTIONS = [
  { value: "25-74 USD", label: "$25–74 USD" },
  { value: "75-149 USD", label: "$75–149 USD" },
  { value: "150-249 USD", label: "$150–249 USD" },
  { value: "250-599 USD", label: "$250–599 USD" },
  { value: "600-1499 USD", label: "$600–1,499 USD" },
  { value: "1500+ USD", label: "$1,500+ USD" },
  { value: "custom", label: "Custom / retainer" },
] as const;
