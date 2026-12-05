import pg from "pg";
import { postgresConnection } from "../src/lib/leads/postgres-config.mjs";
const { Client } = pg;

async function runRetentionCleanup() {
  const connectionString = process.env.RETENTION_DATABASE_URL;
  if (!connectionString) {
    console.error("[RETENTION] RETENTION_DATABASE_URL is required.");
    process.exitCode = 1;
    return;
  }

  let client;
  try {
    client = new Client(postgresConnection(connectionString));
    console.log("[RETENTION] Connecting to PostgreSQL with strict TLS validation...");
    await client.connect();

    // Query records eligible for anonymization (resolved/archived and > 90 days old)
    const countCheck = await client.query(`
      SELECT COUNT(*)::int AS count
      FROM commercial_inquiries
      WHERE created_at < NOW() - INTERVAL '90 days'
        AND status IN ('RESOLVED', 'ARCHIVED')
        AND (name != 'REDACTED' OR email != 'redacted@nuuvixx.internal')
    `);

    const eligibleCount = countCheck.rows[0].count;
    console.log(`[RETENTION] Found ${eligibleCount} resolved/archived inquiries older than 90 days.`);

    if (eligibleCount > 0) {
      const purgeRes = await client.query(`
        UPDATE commercial_inquiries
        SET name = 'REDACTED',
            email = 'redacted@nuuvixx.internal',
            company_or_website = 'REDACTED',
            problem = '[RETENTION PURGED]'
        WHERE created_at < NOW() - INTERVAL '90 days'
          AND status IN ('RESOLVED', 'ARCHIVED')
          AND (name != 'REDACTED' OR email != 'redacted@nuuvixx.internal')
        RETURNING id, inquiry_ref;
      `);
      console.log(`[RETENTION] Successfully anonymized ${purgeRes.rows.length} inquiries.`);
    } else {
      console.log("[RETENTION] Zero inquiries require retention redaction at this time.");
    }

  } catch {
    console.error("[RETENTION] Cleanup failed. Check the restricted role, database connectivity and CA configuration.");
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}

runRetentionCleanup();
