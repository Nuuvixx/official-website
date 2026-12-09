import type { PricedService } from "./commercialPricing";

export interface CommercialService {
  id: string;
  slug: PricedService;
  name: string;
  division: string;
  tagline: string;
  description: string;
  targetAudience: string[];
  primaryProblems: string[];
  deliverables: string[];
  scopeAndExclusions: {
    included: string[];
    excluded: string[];
  };
  processSteps: {
    step: string;
    title: string;
    description: string;
  }[];
  futureRoadmap: string;
  faqs: {
    question: string;
    answer: string;
  }[];
  badge: string;
  accentColor: string;
}

export const LAUNCH_RESCUE = {
  id: "launch-rescue",
  slug: "launch-rescue",
  name: "Launch & Rescue",
  division: "Application Launch & Recovery",
  tagline: "Turn an unfinished or unreliable application into software you can ship with confidence.",
  description: "For founders and small teams with a working prototype, an AI-built application, or a product stalled by reliability, deployment, or handover problems.",
  targetAudience: [
    "Founders preparing a prototype or MVP for its first customers",
    "Small teams with an application that is hard to deploy or maintain",
    "Agencies handing over an inherited or AI-generated codebase",
  ],
  primaryProblems: [
    "Critical user flows that break under realistic conditions",
    "Unclear environment setup or unreliable deployments",
    "Authentication, permission, data integrity, and recovery gaps",
  ],
  deliverables: [
    "A prioritized launch assessment with evidence, risks, and next steps",
    "Reviewed changes and regression checks for agreed remediation work",
    "Deployment and rollback notes your team can use",
  ],
  scopeAndExclusions: {
    included: [
      "Review the existing application, deployment configuration, and agreed critical flows",
      "Reproduce reported failures and define acceptance checks in a development or staging environment",
      "Repair agreed blockers and verify fixes when implementation is in scope",
    ],
    excluded: [
      "Third-party approvals, certification, or launch guarantees",
      "Unscoped rewrites, ongoing operations, or work on systems you cannot authorize",
    ],
  },
  processSteps: [
    { step: "01", title: "Assess", description: "Review the current build, staging setup, and the flows your first customers need." },
    { step: "02", title: "Scope", description: "Agree on the blockers to resolve, the deliverables, and how each fix will be checked." },
    { step: "03", title: "Repair", description: "Implement the agreed changes and run focused checks on the affected flows." },
    { step: "04", title: "Hand over", description: "Share the evidence, remaining risks, and instructions for deploying or rolling back." },
  ],
  futureRoadmap: "",
  faqs: [],
  badge: "APPLICATION LAUNCH",
  accentColor: "#FF6B2C",
} satisfies CommercialService;

export const STUDIO_SERVICES: CommercialService[] = [
  LAUNCH_RESCUE,
  {
    id: "commerce-rescue",
    slug: "commerce",
    name: "Commerce Rescue",
    division: "Ecommerce Systems & Catalog Engineering",
    tagline: "Diagnose product-feed errors and scope repairs for Google Merchant Center.",
    description: "Find missing attributes, variant mapping errors and inconsistent catalog data in a bounded product feed. We report what to fix and quote implementation separately.",
    targetAudience: [
      "Shopify store owners reviewing a catalog export or product feed",
      "Teams investigating Merchant Center product errors",
      "Multi-channel ecommerce retailers managing complex variant matrices",
      "Direct-to-consumer brands migrating catalog architecture"
    ],
    primaryProblems: [
      "Google Merchant Center disapprovals (GTIN, MPN, brand, availability)",
      "Broken Google Shopping and Meta Catalog XML/RSS/JSON feeds",
      "Variant mapping errors and missing attribute mismatches",
      "Inventory synchronization failures between ERP/WMS and storefront",
      "Truncated titles, policy compliance violations, and bad structured data"
    ],
    deliverables: [
      "Diagnostic report for the agreed feed or product sample",
      "Prioritized attribute and mapping corrections",
      "Suggested fixes and checks for the agreed attributes",
      "Separately scoped feed repair where access and platform fit are confirmed",
      "Post-resolution feed audit and re-crawl verification guidance"
    ],
    scopeAndExclusions: {
      included: [
        "Local checks for supported CSV, TSV and XML feed attributes",
        "Review of feed templates or mapping in an agreed repair scope",
        "Handover of checks your team can repeat"
      ],
      excluded: [
        "Ad account management or PPC campaign optimization",
        "Legal dispute of trademark or counterfeit policy suspensions",
        "Shopify checkout, discounts, or advertising attribution under the feed diagnostic"
      ]
    },
    processSteps: [
      {
        step: "01",
        title: "Feed Ingestion & Audit",
        description: "Share the agreed export and any relevant redacted Merchant Center diagnostics."
      },
      {
        step: "02",
        title: "Root Cause Localization",
        description: "We isolate schema violations, missing mandatory attributes, invalid barcode checksums, and inventory delta bugs."
      },
      {
        step: "03",
        title: "Remediation & Testing",
        description: "If remediation is in scope, implement the agreed feed fix and rerun the relevant checks."
      },
      {
        step: "04",
        title: "Handover",
        description: "Receive findings, verification evidence and next steps for your Merchant Center account."
      }
    ],
    futureRoadmap: "Continuous automated feed validation, real-time inventory anomaly alerts, and automated policy linting SaaS.",
    faqs: [
      {
        question: "How long does a Commerce Rescue diagnostic and fix take?",
        answer: "We agree on timing after reviewing the catalog size, the feed issues and the access you can provide. An audit can identify the fixes and dependencies before remediation begins."
      },
      {
        question: "Do you need full store admin credentials?",
        answer: "The diagnostic starts with a feed export or authorized read access. For a separately scoped repair, we agree the minimum collaborator permissions required."
      },
      {
        question: "Can you guarantee Google will reinstate my account?",
        answer: "Google decides approval and reinstatement. We can identify and, where scoped, help correct feed-data issues and document what to verify."
      }
    ],
    badge: "ECOMMERCE RESCUE",
    accentColor: "#FF6B2C"
  },
  {
    id: "nuuvixx-secure",
    slug: "secure",
    name: "Nuuvixx Secure",
    division: "AI Application & Full-Stack Security",
    tagline: "Targeted access-control and permissioned static code reviews.",
    description: "Review authentication or authorization in one agreed area of your application. Broader static and architecture reviews and implementation of fixes are quoted separately.",
    targetAudience: [
      "AI SaaS founders and indie hackers building with modern vibe-coding tools",
      "Early-stage engineering teams deploying Supabase, Next.js Server Actions, or FastAPI",
      "Startups preparing for customer data onboarding or investor technical due diligence",
      "Agencies delivering AI applications requiring third-party security verification"
    ],
    primaryProblems: [
      "Permissive or missing Supabase Row Level Security (RLS) policies",
      "Exposed backend API keys and client-side secret leakage",
      "Insecure Server Actions and missing role-based access control (RBAC)",
      "Unrestricted AI prompt endpoints prone to SSRF or data exfiltration",
      "Database tenant isolation breaches in multi-tenant architectures"
    ],
    deliverables: [
      "Written findings, evidence and priorities for the agreed access boundary",
      "Row-level security policy review when included in scope",
      "Server Action & API authorization matrix review",
      "Secret exposure and environment configuration analysis",
      "Implementation of fixes only when separately scoped"
    ],
    scopeAndExclusions: {
      included: [
        "Permissioned static & architectural code review of auth, RLS, and APIs",
        "Analysis of AI endpoint boundaries and model input validation",
        "Actionable code snippets and configuration fixes"
      ],
      excluded: [
        "Comprehensive network penetration testing or red-team infrastructure hacking",
        "SOC2 / ISO27001 formal regulatory compliance certification",
        "Guarantees of absolute security (we focus on high-impact code vulnerabilities)"
      ]
    },
    processSteps: [
      {
        step: "01",
        title: "Permissioned Scope Definition",
        description: "We define review boundaries (frontend, server actions, database schema, RLS policies) under mutual confidentiality."
      },
      {
        step: "02",
        title: "Static & Architecture Audit",
        description: "We inspect access control models, tenant boundaries, environment variable handling, and AI call flows."
      },
      {
        step: "03",
        title: "Evidence Review",
        description: "We trace the relevant decisions in the agreed code or configuration and assign severity from the evidence."
      },
      {
        step: "04",
        title: "Findings and Handover",
        description: "We deliver prioritized findings and recommended corrections. A separately scoped repair includes verification evidence."
      }
    ],
    futureRoadmap: "Automated GitHub Action security linter for AI-generated code, continuous Supabase RLS posture monitoring, and API boundary probes.",
    faqs: [
      {
        question: "Do you perform invasive penetration testing against live production?",
        answer: "No. Nuuvixx Secure is a code-level and architecture-level security review. We do not perform destructive denial-of-service or external network penetration testing. We review repository code, configurations, and authorization rules."
      },
      {
        question: "Why do AI-generated apps specifically need this?",
        answer: "LLMs frequently generate functional code that works for the happy path but defaults to public database policies ('true' for all users) or leaves server mutations unauthenticated. We specialize in catching these exact patterns."
      },
      {
        question: "How do you protect our proprietary codebase during the audit?",
        answer: "Before you share code, we agree who may access it, which tools may process it, and how it will be stored and deleted. We use AI-assisted tools on private code only with your written authorization and agreed data handling terms. We can agree an NDA where needed."
      }
    ],
    badge: "CODE SECURITY",
    accentColor: "#E5252A"
  },
  {
    id: "nuuvixx-creative",
    slug: "creative",
    name: "Creative",
    division: "AI-Augmented Commercial Video & Motion",
    tagline: "Scoped product videos, storyboard work and campaign variations.",
    description: "We help teams produce a scoped creative deliverable or set up a repeatable workflow for briefs, storyboards and campaign variants.",
    targetAudience: [
      "Direct-to-consumer ecommerce brands scaling TikTok, Reels, and YouTube Shorts",
      "Marketing agencies requiring rapid creative testing variations",
      "B2B SaaS companies seeking clear, high-impact product announcement videos",
      "App founders needing conversion-focused app store and social previews"
    ],
    primaryProblems: [
      "High production costs and slow turnaround of traditional video agencies",
      "Creative fatigue in paid media requiring constant new ad variations",
      "Incoherent AI video outputs with artifacting, weird physics, or inconsistent branding",
      "Lack of sound design, punchy captions, and editorial pacing in raw generative clips"
    ],
    deliverables: [
      "One small agreed creative deliverable at the entry scope",
      "A/B creative hooks and tailored script variations for performance testing",
      "Professional motion graphics, animated captions, and licensed sound design",
      "Brand-aligned color grading and product asset compositing",
      "Ready-to-launch MP4 export packages optimized for Meta and TikTok ad networks"
    ],
    scopeAndExclusions: {
      included: [
        "AI-assisted video generation, professional human editing, kinetic typography, audio mixing",
        "Compositing customer-supplied high-res logos, product packshots, and brand guidelines",
        "Editorial revisions as agreed in the quote"
      ],
      excluded: [
        "Physical on-location film crews or physical talent scouting",
        "Creation of deceptive or synthetic deepfakes of real public figures",
        "Fabrication of false testimonials or unverified product performance claims"
      ]
    },
    processSteps: [
      {
        step: "01",
        title: "Creative Brief & Brand Ingestion",
        description: "You share your product details, key value propositions, brand visual assets, and target audience hooks."
      },
      {
        step: "02",
        title: "Scripting & Storyboard Pipeline",
        description: "We agree on the hook, script or storyboard needed for the scoped asset."
      },
      {
        step: "03",
        title: "Synthesis & Human Motion Design",
        description: "We generate video elements, composite your genuine product assets, animate dynamic typography, and sync custom audio."
      },
      {
        step: "04",
        title: "Review & Delivery",
        description: "You review the drafts via interactive preview, request refinements, and receive production ad packages."
      }
    ],
    futureRoadmap: "Cloud creative workflow platform allowing brands to self-generate variations based on approved master brand guidelines.",
    faqs: [
      {
        question: "Do you use licensed assets?",
        answer: "We agree on rights and intended use for your assets, fonts, audio and other media before production."
      },
      {
        question: "How do you ensure the product looks like our actual product?",
        answer: "Share approved, high-resolution product images and brand references. We agree how the product should appear before editing."
      },
      {
        question: "What is the turnaround time?",
        answer: "Turnaround depends on the package and the number of revisions. We confirm the schedule in the scope, before production starts."
      }
    ],
    badge: "CREATIVE PRODUCTION",
    accentColor: "#FF6B47"
  },
  {
    id: "trade-intelligence",
    slug: "trade",
    name: "Trade Intelligence",
    division: "Cross-Border Logistics & Documentation Systems",
    tagline: "Bounded reconciliation and discrepancy reporting for trade documents.",
    description: "Compare a small agreed set of invoices, packing lists or other shipping records. We document discrepancies for your operations team to review.",
    targetAudience: [
      "Export & import documentation teams handling 20+ shipments per month",
      "Freight forwarders and customs clearance brokers",
      "Global manufacturing suppliers coordinating cross-border container loads",
      "Trade financing companies auditing commercial paper"
    ],
    primaryProblems: [
      "Discrepancies in total gross vs net weight across packing list and commercial invoice",
      "Mismatched Harmonized System (HS) codes and inconsistent tariff descriptions",
      "Purchase order line-item quantity variances against shipment container manifests",
      "Costly manual multi-hour document cross-checking by junior operations staff",
      "Port customs holds caused by typographical or currency code inconsistencies"
    ],
    deliverables: [
      "Multi-document side-by-side reconciliation matrix",
      "Discrepancy findings for fields agreed in the pilot",
      "Agreed report or export format",
      "Prioritized findings for your team to verify",
      "Executive summary of exceptions requiring customs attention"
    ],
    scopeAndExclusions: {
      included: [
        "Structured comparison of commercial invoices, packing lists, and purchase orders",
        "Mathematical checksum validation (unit price x quantity = line total = invoice grand total)",
        "Party name, Incoterm, currency, and container number alignment checks"
      ],
      excluded: [
        "Legal customs brokerage representation or filing on your behalf",
        "Official tariff classification legal counsel or binding government rulings",
        "Guarantee against random customs inspection or customs authority physical seizures"
      ]
    },
    processSteps: [
      {
        step: "01",
        title: "Document Ingestion",
        description: "Start with a redacted, machine-readable sample of your shipment documents."
      },
      {
        step: "02",
        title: "Field Selection",
        description: "Agree the fields, formats and comparison tolerances before work starts."
      },
      {
        step: "03",
        title: "Cross-Reconciliation",
        description: "Compare agreed fields across the documents and record any discrepancies."
      },
      {
        step: "04",
        title: "Exception Report Handover",
        description: "Receive a brief with discrepancies, source references and items needing human review."
      }
    ],
    futureRoadmap: "Cloud-native trade document validation SaaS with direct integration into CargoWise, Flexport, and enterprise ERPs.",
    faqs: [
      {
        question: "Can your system handle scanned or messy PDF invoices?",
        answer: "Machine-readable files are the starting scope. Share a redacted sample so we can assess whether scans or complex layouts can be included."
      },
      {
        question: "Does Nuuvixx provide legal customs clearance advice?",
        answer: "No. Nuuvixx provides software and engineering tools for document consistency and mathematical reconciliation. We do not act as licensed customs brokers or legal attorneys."
      },
      {
        question: "Is our shipping data kept confidential?",
        answer: "Share a redacted sample first. We agree authorized access, tools, storage and deletion before receiving any private documents."
      }
    ],
    badge: "TRADE SYSTEMS",
    accentColor: "#7ECFF4"
  },
  {
    id: "bid-intelligence",
    slug: "bids",
    name: "Bid Intelligence",
    division: "Procurement Technology & Tender Analysis",
    tagline: "Identify mandatory requirements and uncertainties in one scoped tender.",
    description: "Get a concise qualification brief for one small tender. We map mandatory requirements to their source clauses and flag uncertainties your team should resolve before it bids.",
    targetAudience: [
      "Small-to-medium enterprise (SME) contractors and technology suppliers",
      "Specialized engineering, IT, and maintenance consulting firms",
      "Bid managers handling tight submission deadlines across municipal and federal portals",
      "Subcontractors seeking to qualify partnership eligibility"
    ],
    primaryProblems: [
      "Hundreds of pages of dense legalese hiding strict mandatory eligibility traps",
      "Missed submission deadlines, tender amendments, and technical Q&A addenda",
      "Wasted dozens of engineering hours bidding on contracts with disqualifying clauses",
      "Manual drafting of compliance matrices and document checklists",
      "Disorganized tender document discovery across scattered public portals"
    ],
    deliverables: [
      "Structured Executive Opportunity Brief (scope, value, timeline, evaluation criteria)",
      "Mandatory Qualification & Eligibility Checklist (pass/fail criteria)",
      "Technical Compliance Matrix template mapped to RFP clauses",
      "Risk analysis highlighting uncapped liabilities, SLA penalties, and submission traps",
      "Addendum review when included in scope"
    ],
    scopeAndExclusions: {
      included: [
        "In-depth analysis of provided tender and RFP PDFs/DOCXs",
        "Extraction of explicit technical, financial, and certification requirements",
        "Human-verified summary brief and actionable submission checklist"
      ],
      excluded: [
        "Writing your technical proposal or marketing narrative from scratch",
        "Legal opinion on procurement disputes or bid protest representation",
        "Guarantee of tender award or selection by the issuing authority"
      ]
    },
    processSteps: [
      {
        step: "01",
        title: "Tender Ingestion",
        description: "Submit the tender URL, RFP PDF, or tender specification bundle you are considering bidding on."
      },
      {
        step: "02",
        title: "Clause Parsing & Risk Extraction",
        description: "We read the agreed documents and record the requirements, criteria and deadlines with source references."
      },
      {
        step: "03",
        title: "Engineering Verification",
        description: "We review ambiguous clauses against the supplied documents and record unresolved questions."
      },
      {
        step: "04",
        title: "Brief & Matrix Delivery",
        description: "Receive an agreed brief or matrix for your team to use when making its bid decision."
      }
    ],
    futureRoadmap: "Automated municipal and national portal opportunity discovery with personalized relevance scoring and automated addendum delta alerts.",
    faqs: [
      {
        question: "Can Nuuvixx guarantee that we will win the contract?",
        answer: "Awards depend on your pricing, past performance and the agency’s evaluation. We map requirements to the source documents and flag gaps and uncertainties for your team to verify before it decides whether to bid."
      },
      {
        question: "How fast can you process a tender?",
        answer: "We confirm the turnaround for each tender once we have reviewed its documents and deadline, so your bid team knows the timing before work starts."
      },
      {
        question: "Do you write our bid responses?",
        answer: "Our primary service provides analysis, requirement extraction, compliance checklists, and risk mapping. We do not write entire custom proposal narratives, though our matrices form the foundation of your response."
      }
    ],
    badge: "PROCUREMENT INTELLIGENCE",
    accentColor: "#CCFF00"
  }
];
