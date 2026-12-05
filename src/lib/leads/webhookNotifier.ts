import type { CommercialInquiryRecord } from "./types";
import { signWebhookPayload } from "./security";

export interface WebhookResult {
  delivered: boolean;
  attempts: number;
  statusCode?: number;
  error?: string;
}

function formatPayload(webhookUrl: URL, record: CommercialInquiryRecord): { body: string; headers: Record<string, string> } {
  const isDiscord = webhookUrl.hostname === "discord.com" && webhookUrl.pathname.startsWith("/api/webhooks/");
  const isSlack = webhookUrl.hostname === "hooks.slack.com";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "Nuuvixx-Lead-Notifier/2.0",
  };

  if (isDiscord) {
    const discordPayload = {
      username: "Nuuvixx Commercial Desk",
      allowed_mentions: { parse: [] },
      embeds: [
        {
          title: `New Commercial Brief: ${record.service}`,
          color: record.service === "nuuvixx-secure" ? 0xe5252a : 0xccff00,
          fields: [
            { name: "Client", value: `${record.name} (${record.companyOrWebsite})`, inline: true },
            { name: "Email", value: record.email, inline: true },
            { name: "Budget", value: record.budget, inline: true },
            { name: "Timeline", value: record.timeline, inline: true },
            { name: "Ref ID", value: `\`${record.inquiryRef}\``, inline: true },
            { name: "Source", value: record.sourceContext, inline: true },
            { name: "Scope Summary", value: record.problem.slice(0, 350) + (record.problem.length > 350 ? "..." : "") },
          ],
          footer: { text: "Nuuvixx Studio Commercial Ingestion" },
          timestamp: record.createdAt,
        },
      ],
    };
    return { body: JSON.stringify(discordPayload), headers };
  }

  if (isSlack) {
    const slackPayload = {
      text: `New Nuuvixx commercial brief: ${record.service}`,
      unfurl_links: false,
      unfurl_media: false,
      blocks: [
        {
          type: "header",
          text: {
            type: "plain_text",
            text: `🚨 New Commercial Brief: ${record.service}`,
            emoji: true,
          },
        },
        {
          type: "section",
          fields: [
            { type: "plain_text", text: `Client:\n${record.name}` },
            { type: "plain_text", text: `Company:\n${record.companyOrWebsite}` },
            { type: "plain_text", text: `Email:\n${record.email}` },
            { type: "plain_text", text: `Budget:\n${record.budget}` },
            { type: "plain_text", text: `Ref ID:\n\`${record.inquiryRef}\`` },
            { type: "plain_text", text: `Timeline:\n${record.timeline}` },
          ],
        },
        {
          type: "section",
          text: {
            type: "plain_text",
            text: `Scope Description:\n${record.problem.slice(0, 400)}`,
          },
        },
      ],
    };
    return { body: JSON.stringify(slackPayload), headers };
  }

  // Generic Webhook Payload
  const genericPayload = {
    event: "lead.created",
    timestamp: record.createdAt,
    inquiryRef: record.inquiryRef,
    id: record.id,
    service: record.service,
    name: record.name,
    email: record.email,
    companyOrWebsite: record.companyOrWebsite,
    client: {
      name: record.name,
      email: record.email,
      companyOrWebsite: record.companyOrWebsite,
    },
    scope: {
      problem: record.problem,
      budget: record.budget,
      timeline: record.timeline,
      sourceContext: record.sourceContext,
    },
  };
  return { body: JSON.stringify(genericPayload), headers };
}

/**
 * Dispatches an asynchronous notification to configured webhook.
 * - Enforces a 4,000ms timeout.
 * - Implements 1 automatic retry on transient failures.
 * - Logs without leaking sensitive customer PII.
 * - Never throws; failures do not disrupt stored leads.
 */
export async function dispatchLeadNotification(
  record: CommercialInquiryRecord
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

  const { body, headers } = formatPayload(destination, record);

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
