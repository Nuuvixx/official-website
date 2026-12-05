import fs from "node:fs";
import path from "node:path";

/** Keep pg's URI options from overriding certificate verification for remote connections. */
export function postgresConnection(connectionString) {
  const uri = new URL(connectionString);
  const host = uri.searchParams.get("host") ?? uri.hostname;
  if (["localhost", "127.0.0.1", "[::1]", "::1"].includes(host)) return { connectionString };

  const file = (key) => {
    const filename = uri.searchParams.get(key);
    return filename ? fs.readFileSync(filename, "utf-8") : undefined;
  };
  const bundledCa = path.join(process.cwd(), "src", "lib", "leads", "certs", "supabase-root-ca.crt");
  const supabase = /(^|\.)supabase\.(co|com)$/.test(host);
  const ca = process.env.DATABASE_CA_CERT || file("sslrootcert") ||
    (process.env.DATABASE_CA_FILE ? fs.readFileSync(process.env.DATABASE_CA_FILE, "utf-8") : undefined) ||
    (supabase && fs.existsSync(bundledCa) ? fs.readFileSync(bundledCa, "utf-8") : undefined);
  const cert = file("sslcert");
  const key = file("sslkey");

  for (const param of ["ssl", "sslmode", "sslrootcert", "sslcert", "sslkey", "uselibpqcompat"]) {
    uri.searchParams.delete(param);
  }
  return {
    connectionString: uri.toString(),
    ssl: { rejectUnauthorized: true, ca, cert, key },
  };
}
