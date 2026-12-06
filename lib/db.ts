import type { Pool, QueryResultRow } from "pg";
import { SCHEMA_SQL } from "./schema";

// One pool per server instance. Serverless functions are short-lived, so keep it small
// and point DATABASE_URL at a transaction pooler (Supabase: port 6543).
let ready: Promise<Pool> | null = null;

async function initializePool(): Promise<Pool> {
  const { Pool } = await import("pg");
  // Hosted Postgres (Supabase) signs server certs with its own CA; pass it via
  // DATABASE_CA_CERT so TLS stays fully verified.
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
  });
  // The schema is idempotent; running it once per instance keeps fresh databases
  // (local dev, preview branches) working without a separate migration step.
  try {
    // A single simple-query message runs in one implicit transaction. Serialize
    // concurrent cold-start migrations, including workers using a transaction pooler.
    await pool.query("select pg_advisory_xact_lock(94702132);\n" + SCHEMA_SQL);
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

function getPool(): Promise<Pool> {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  ready ??= initializePool().catch((error: unknown) => {
    ready = null;
    throw error;
  });
  return ready;
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const p = await getPool();
  return p.query<T>(text, params);
}

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);
