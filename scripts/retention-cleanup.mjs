import { pathToFileURL } from "node:url";
import pg from "pg";
import { postgresConnection } from "../src/lib/leads/postgres-config.mjs";

const failureCategories = new Map([
  ["ERR_INVALID_URL", "invalid-url"],
  ["ENOTFOUND", "destination-or-pooler-identity"],
  ["EAI_AGAIN", "dns"],
  ["ECONNREFUSED", "connection"],
  ["ECONNRESET", "connection"],
  ["ETIMEDOUT", "connection-timeout"],
  ["UNABLE_TO_VERIFY_LEAF_SIGNATURE", "tls"],
  ["SELF_SIGNED_CERT_IN_CHAIN", "tls"],
  ["DEPTH_ZERO_SELF_SIGNED_CERT", "tls"],
  ["ERR_TLS_CERT_ALTNAME_INVALID", "tls"],
  ["CERT_HAS_EXPIRED", "tls"],
  ["28P01", "authentication"],
  ["28000", "authorization"],
  ["42501", "permission"],
  ["42P01", "schema"],
  ["42703", "schema"],
]);

export async function redactExpiredInquiries(client) {
  const result = await client.query(`
    UPDATE commercial_inquiries
    SET name = 'REDACTED',
        email = 'redacted@nuuvixx.internal',
        company_or_website = 'REDACTED',
        problem = '[RETENTION PURGED]'
    WHERE created_at < NOW() - INTERVAL '90 days'
      AND status IN ('RESOLVED', 'ARCHIVED')
      AND (
        name IS DISTINCT FROM 'REDACTED'
        OR email IS DISTINCT FROM 'redacted@nuuvixx.internal'
        OR company_or_website IS DISTINCT FROM 'REDACTED'
        OR problem IS DISTINCT FROM '[RETENTION PURGED]'
      )
  `);
  return result.rowCount;
}

async function runRetentionCleanup() {
  const connectionString = process.env.RETENTION_DATABASE_URL?.trim();
  if (!connectionString) {
    console.error("[RETENTION] Cleanup failed stage=configuration category=missing-url.");
    process.exitCode = 1;
    return;
  }

  let client;
  let stage = "configuration";
  try {
    client = new pg.Client({ ...postgresConnection(connectionString), connectionTimeoutMillis: 15_000 });
    stage = "connect";
    await client.connect();
    stage = "redact";
    const count = await redactExpiredInquiries(client);
    console.log(`[RETENTION] Redacted ${count} eligible inquiries.`);
  } catch (error) {
    const category = failureCategories.get(error?.code) ?? "unclassified";
    console.error(`[RETENTION] Cleanup failed stage=${stage} category=${category}.`);
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runRetentionCleanup();
}
