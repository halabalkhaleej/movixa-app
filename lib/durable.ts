/**
 * Durable persistence for the source set.
 *
 * The app keeps its working store locally (SQLite), but a host with an ephemeral disk loses it on
 * every redeploy. When DATABASE_URL points at Postgres, the full source set is mirrored there after
 * every change and restored on boot, so an admin decision survives a redeploy.
 */
import { Pool } from 'pg';

const url = process.env.DATABASE_URL;
let pool: Pool | null = null;

function getPool(): Pool | null {
  if (!url) return null;
  if (!pool)
    pool = new Pool({
      connectionString: url,
      max: 3,
      ssl: url.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
    });
  return pool;
}

async function ensureTable(p: Pool) {
  await p.query(`CREATE TABLE IF NOT EXISTS movixa_state (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`);
}

export type SourceSnapshotRow = {
  id: string;
  title_id: string;
  episode_id: string | null;
  kind: string;
  url: string;
  provider: string | null;
  license_basis: string;
  license_note: string | null;
  rights_evidence: string | null;
  rights_url: string | null;
  enabled: number;
  role: string;
  check_status: string;
  status: string;
  quality: number | null;
  latency_ms: number | null;
  rank: number;
  last_error: string | null;
  last_checked_at: string | null;
};

export async function saveSourcesSnapshot(rows: SourceSnapshotRow[]): Promise<boolean> {
  const p = getPool();
  if (!p) return false;
  try {
    await ensureTable(p);
    await p.query(
      `INSERT INTO movixa_state (key, value, updated_at) VALUES ('sources', $1::jsonb, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [JSON.stringify(rows)]
    );
    return true;
  } catch {
    return false;
  }
}

export async function loadSourcesSnapshot(): Promise<SourceSnapshotRow[] | null> {
  const p = getPool();
  if (!p) return null;
  try {
    await ensureTable(p);
    const res = await p.query("SELECT value FROM movixa_state WHERE key = 'sources'");
    if (!res.rowCount) return null;
    const value = res.rows[0].value;
    return Array.isArray(value) ? (value as SourceSnapshotRow[]) : null;
  } catch {
    return null;
  }
}

export const durableEnabled = Boolean(url);
