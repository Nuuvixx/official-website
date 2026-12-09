import type { CommercialInquiryRecord } from "./types";
import { signWebhookPayload } from "./security";

export interface WebhookResult {
  delivered: boolean;
  attempts: number;
  statusCode?: number;
  error?: string;
}

type InquiryNotice = Pick<CommercialInquiryRecord, "inquiryRef" | "service" | "createdAt">;

function formatPayload(destination: URL, notice: InquiryNotice) {
  const { inquiryRef, service, createdAt } = notice;
  const title = `New Nuuvixx inquiry: ${service}`;
  const summary = `${title}\nReference: ${inquiryRef}\nReceived: ${createdAt}`;

  if (destination.hostname === "discord.com" && destination.pathname.startsWith("/api/webhooks/")) {
    return { content: summary, allowed_mentions: { parse: [] } };
  }
  if (destination.hostname === "hooks.slack.com") {
    return { text: summary, unfurl_links: false, unfurl_media: false };
  }
  return { event: "lead.created", timestamp: createdAt, inquiryRef, service };
}

/**
 * Dispatches an asynchronous notification to configured webhook.
 * - Enforces a 4,000ms timeout.
 * - Implements 1 automatic retry on transient failures.
 * - Logs without leaking sensitive customer PII.
 * - Never throws; failures do not disrupt stored leads.
 */
export async function dispatchLeadNotification(
  record: InquiryNotice
): Promise<WebhookResult> {
  const webhookUrl = process.env.LEADS_WEBHOOK_URL;
  if (!webhookUrl) {
    return { delivered: false, attempts: 0 };
  }

  let destination: URL;
  try {
    destination = new URL(webhookUrl);
    if (destination.protocol !== "https:" || destination.username || destination.password) {
      throw new Error("Invalid webhook destination");
    }
  } catch {
    console.warn("[Webhook] Expected an HTTPS destination without embedded credentials.");
    return { delivered: false, attempts: 0 };
  }

  const body = JSON.stringify(formatPayload(destination, record));
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "Nuuvixx-Lead-Notifier/2.0",
  };

  const secret = process.env.LEADS_WEBHOOK_SECRET;
  if (secret) {
    headers["X-Nuuvixx-Signature-256"] = signWebhookPayload(body, secret);
    headers["X-Nuuvixx-Timestamp"] = String(Date.now());
  }

  let attempts = 0;
  const maxAttempts = 2; // 1 initial + 1 retry

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const response = await fetch(destination, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(4000),
        redirect: "error",
      });
      await response.body?.cancel();

      if (response.ok) {
        return { delivered: true, attempts, statusCode: response.status };
      }

      // Non-2xx response: only retry on 5xx server errors
      if (response.status < 500) {
        console.warn(`[Webhook Notification] Remote rejected with status ${response.status} (no retry). Ref: ${record.inquiryRef}`);
        return { delivered: false, attempts, statusCode: response.status };
      }
    } catch {
      console.warn(`[Webhook Notification] Attempt ${attempts} could not reach provider. Ref: ${record.inquiryRef}`);
    }

    if (attempts < maxAttempts) {
      // Short backoff before retry (1000ms)
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  console.error(`[Webhook Notification] All ${maxAttempts} notification attempts failed for ref ${record.inquiryRef}. Lead is preserved.`);
  return { delivered: false, attempts };
}
