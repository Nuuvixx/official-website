import { after, NextResponse } from "next/server";
import crypto from "node:crypto";
import type { CommercialInquiryRecord } from "@/lib/leads/types";
import { anonymizeIp, computeIdempotencyHash } from "@/lib/leads/security";
import { getLeadStorageAdapter } from "@/lib/leads/storage";
import { dispatchLeadNotification } from "@/lib/leads/webhookNotifier";
import { STUDIO_SERVICES } from "@/data/studioServices";
import { FALLBACK_EMAIL } from "@/data/contact";
import { clientIp, createFormLimiter, readFormRequest } from "@/lib/leads/form-request";

const ALLOWED_SERVICES = new Set([...STUDIO_SERVICES.map(({ id }) => id), "custom-enterprise"]);

const limitRequest = createFormLimiter();

export async function GET() {
  return NextResponse.json(
    { success: false, error: "Method not allowed. Use POST to submit commercial inquiries." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

export async function POST(request: Request) {
  try {
    const ipHash = anonymizeIp(clientIp(request));
    const retryAfter = limitRequest(ipHash);
    if (retryAfter) {
      return NextResponse.json(
        { success: false, error: `Too many inquiries from this network. Please try again later or email ${FALLBACK_EMAIL}.` },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const parsed = await readFormRequest(request);
    if ("error" in parsed) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: parsed.status });
    }
    const payload = parsed.body;

    // 4. Anti-spam Honeypot Check (Silently drop bots without processing)
    if (payload.honeypot && typeof payload.honeypot === "string" && payload.honeypot.trim() !== "") {
      return NextResponse.json(
        { success: true, message: "Inquiry received." },
        { status: 200 }
      );
    }

    // 5. Strict Input Validation & Type Boundaries
    const { name, email, companyOrWebsite, service, problem, consent } = payload;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please provide your full name (minimum 2 characters)." },
        { status: 400 }
      );
    }
    if (name.trim().length > 100) {
      return NextResponse.json(
        { success: false, error: "Name must not exceed 100 characters." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || typeof email !== "string" || !emailRegex.test(email.trim())) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid business email address." },
        { status: 400 }
      );
    }
    if (email.trim().length > 120) {
      return NextResponse.json(
        { success: false, error: "Email address must not exceed 120 characters." },
        { status: 400 }
      );
    }

    if (!companyOrWebsite || typeof companyOrWebsite !== "string" || companyOrWebsite.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please provide your company name or website URL (minimum 2 characters)." },
        { status: 400 }
      );
    }
    if (companyOrWebsite.trim().length > 150) {
      return NextResponse.json(
        { success: false, error: "Company or website URL must not exceed 150 characters." },
        { status: 400 }
      );
    }

    if (!service || typeof service !== "string" || !ALLOWED_SERVICES.has(service.trim())) {
      return NextResponse.json(
        { success: false, error: "Please select a valid commercial service division." },
        { status: 400 }
      );
    }

    if (!problem || typeof problem !== "string" || problem.trim().length < 10) {
      return NextResponse.json(
        { success: false, error: "Please provide a brief description of your technical problem or project scope (minimum 10 characters)." },
        { status: 400 }
      );
    }
    if (problem.trim().length > 5000) {
      return NextResponse.json(
        { success: false, error: "Problem description must not exceed 5,000 characters." },
        { status: 400 }
      );
    }

    if (consent !== true) {
      return NextResponse.json(
        { success: false, error: "Please give Nuuvixx permission to review and respond to your inquiry." },
        { status: 400 }
      );
    }

    // Optional fields with type assertions
    const budget = typeof payload.budget === "string" && payload.budget.trim().length > 0
      ? payload.budget.trim().slice(0, 100)
      : "Not specified";

    const timeline = typeof payload.timeline === "string" && payload.timeline.trim().length > 0
      ? payload.timeline.trim().slice(0, 100)
      : "Flexible";

    const sourceContext = typeof payload.sourceContext === "string" && payload.sourceContext.trim().length > 0
      ? payload.sourceContext.trim().slice(0, 150)
      : "Website direct";

    // 6. Compute Cryptographic Idempotency Hash & Build Record
    const idempotencyHash = computeIdempotencyHash(email, service, problem);
    const inquiryRef = `inq_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const id = crypto.randomUUID();

    const inquiryRecord: CommercialInquiryRecord = {
      id,
      inquiryRef,
      idempotencyHash,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      companyOrWebsite: companyOrWebsite.trim(),
      service: service.trim(),
      problem: problem.trim(),
      budget,
      timeline,
      sourceContext,
      ipHash,
      status: "NEW",
      createdAt: new Date().toISOString(),
      receivedAt: new Date().toISOString(),
    };

    // 7. Resolve Durable Storage Adapter
    const { adapter, mode } = getLeadStorageAdapter();

    if (!adapter || (mode === "postgres" && process.env.NODE_ENV === "production" && !process.env.LEADS_IP_SALT?.trim())) {
      console.error("[Inquiry] Durable storage or the IP hashing secret is unconfigured.");
      return NextResponse.json(
        {
          success: false,
          error: `Project intake is temporarily unavailable. Please email our engineering desk at ${FALLBACK_EMAIL}.`,
        },
        { status: 503 }
      );
    }

    // 8. Distributed Rate Limit Check (Multi-instance Cross-Container)
    const distRateCheck = await adapter.checkDistributedRateLimit(ipHash, 10, 5).catch(() => null);
    if (!distRateCheck) {
      return NextResponse.json({
        success: false,
        error: `Project intake is temporarily unavailable. Please email ${FALLBACK_EMAIL}.`,
      }, { status: 503 });
    }
    if (!distRateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many inquiries submitted from this network. Please wait a few minutes before trying again or email us directly at ${FALLBACK_EMAIL}.`,
        },
        { status: 429, headers: { "Retry-After": "600" } }
      );
    }

    // 9. Execute Durable Server-Side Persistence
    const saveResult = await adapter.saveInquiry(inquiryRecord);

    if (!saveResult.success) {
      console.error(`[Inquiry Storage Error] Failed to persist inquiry for ref: ${inquiryRecord.inquiryRef}`);
      return NextResponse.json(
        {
          success: false,
          error: `An unexpected storage failure occurred while recording your inquiry. Please email our founding engineers directly at ${FALLBACK_EMAIL}.`,
        },
        { status: 503 }
      );
    }

    // 10. Privacy-Sanitized Operational Logging (ZERO PII leaked in logs)
    console.log(`[LEAD_PROCESSED] ref=${saveResult.inquiryRef} service=${inquiryRecord.service} isDuplicate=${Boolean(saveResult.isDuplicate)} status=PERSISTED`);

    if (!saveResult.isDuplicate && process.env.LEADS_WEBHOOK_URL) {
      after(async () => {
        await dispatchLeadNotification({
          inquiryRef: saveResult.inquiryRef,
          service: inquiryRecord.service,
          createdAt: inquiryRecord.createdAt,
        });
      });
    }

    return NextResponse.json({
      success: true,
      message: "Your inquiry was recorded. Save the reference for follow-up.",
      inquiryId: saveResult.inquiryRef,
    });
  } catch {
    console.error("[Inquiry] Unexpected server error.");
    return NextResponse.json(
      {
        success: false,
        error: `An unexpected server error occurred while processing your request. Please email us directly at ${FALLBACK_EMAIL}.`,
      },
      { status: 500 }
    );
  }
}
