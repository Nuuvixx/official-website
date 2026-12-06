import { NextResponse } from "next/server";
import { FALLBACK_EMAIL } from "@/data/contact";
import { clientIp, createFormLimiter, readFormRequest } from "@/lib/leads/form-request";
import { siteOrigin } from "@/lib/site-origin";

const limitRequest = createFormLimiter();
const unavailable = () => NextResponse.json(
  { error: `Message delivery is temporarily unavailable. Please email ${FALLBACK_EMAIL} directly.` },
  { status: 503 },
);

export async function POST(request: Request) {
  const retryAfter = limitRequest(clientIp(request));
  if (retryAfter) {
    return NextResponse.json({ error: "Please wait before sending another message." }, {
      status: 429, headers: { "Retry-After": String(retryAfter) },
    });
  }

  const parsed = await readFormRequest(request);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }
  const { name, email, message, honey } = parsed.body;
  if (typeof honey === "string" && honey.trim()) return NextResponse.json({ success: true });

  if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
      typeof email !== "string" || email.trim().length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof message !== "string" || !message.trim() || message.trim().length > 5_000) {
    return NextResponse.json({ error: "Enter a name, valid email address, and message of up to 5,000 characters." }, { status: 400 });
  }

  const token = process.env.CONTACT_FORM_TOKEN?.trim();
  if (!token || !/^[a-f0-9]{32}$/i.test(token)) return unavailable();

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${token}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Referer: `${siteOrigin}/contact`,
        Origin: siteOrigin,
      },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        _subject: "New contact message for Nuuvixx",
        _template: "table",
        _captcha: "false",
      }),
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
    const result = response.ok ? await response.json() : null;
    if (result?.success === true || result?.success === "true") return NextResponse.json({ success: true });
  } catch {
    console.warn("[Contact] Delivery provider unavailable.");
  }
  return unavailable();
}
