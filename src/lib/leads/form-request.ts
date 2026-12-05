import { isIP } from "node:net";
import { siteOrigin } from "../site-origin";

type FormRequest = { body: Record<string, unknown> } | { status: number; error: string };

const MAX_BODY_BYTES = 64 * 1024;
const RATE_WINDOW = 10 * 60 * 1000;

export function clientIp(request: Request): string {
  // On Vercel these headers are written by the hosting edge. An unconfigured local or custom
  // host uses one bounded bucket rather than trusting arbitrary client-supplied addresses.
  if (process.env.VERCEL !== "1") return "local";
  const supplied = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-forwarded-for");
  const ip = supplied?.split(",")[0].trim() ?? "";
  return isIP(ip) ? ip : "unknown";
}

export function createFormLimiter() {
  const buckets = new Map<string, { count: number; until: number }>();
  let sweepAt = 0;

  return (key: string) => {
    const now = Date.now();
    if (now >= sweepAt) {
      for (const [id, bucket] of buckets) if (bucket.until <= now) buckets.delete(id);
      sweepAt = now + 60_000;
    }
    const current = buckets.get(key);
    if (current && current.until > now) {
      if (current.count >= 5) return Math.ceil((current.until - now) / 1000);
      current.count++;
      return 0;
    }
    if (buckets.size >= 4096 && !current) return 60;
    buckets.set(key, { count: 1, until: now + RATE_WINDOW });
    return 0;
  };
}

export async function readFormRequest(request: Request): Promise<FormRequest> {
  const origin = request.headers.get("origin");
  const previewOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
  const requestUrl = new URL(request.url);
  // Next can normalize its internal URL to localhost behind a proxy. Browsers set Host from the
  // actual destination, while an HTTPS preview may be forwarded to Next over HTTP.
  const host = request.headers.get("host");
  const allowedOrigins = [requestUrl.origin, siteOrigin, previewOrigin];
  if (host) allowedOrigins.push(`${requestUrl.protocol}//${host}`, `https://${host}`);
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (origin && !allowedOrigins.includes(origin))) {
    return { status: 403, error: "Submit the form from the Nuuvixx website." };
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return { status: 415, error: "Content-Type must be application/json." };
  }
  const tooLarge = { status: 413, error: "Submissions must not exceed 64 KB." };
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) return tooLarge;
  const reader = request.body?.getReader();
  if (!reader) return { status: 400, error: "Request payload must be a JSON object." };
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        return tooLarge;
      }
      text += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return { body: body as Record<string, unknown> };
    }
  } catch {
    void reader.cancel().catch(() => {});
  } finally {
    reader.releaseLock();
  }
  return { status: 400, error: "Request payload must be a valid JSON object." };
}
