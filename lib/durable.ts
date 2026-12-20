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

/* ---------------- visitor counting ---------------- */

export type VisitRow = {
  id: string;
  path: string;
  title_id: string | null;
  session_id: string;
  kind: 'view' | 'play';
  created_at: string;
};

async function ensureVisits(p: Pool) {
  await p.query(`CREATE TABLE IF NOT EXISTS movixa_visits (
    id text PRIMARY KEY,
    path text NOT NULL,
    title_id text,
    session_id text NOT NULL,
    kind text NOT NULL,
    created_at timestamptz NOT NULL
  )`);
  await p.query('CREATE INDEX IF NOT EXISTS movixa_visits_created_idx ON movixa_visits (created_at)');
}

export async function recordVisit(row: VisitRow): Promise<boolean> {
  const p = getPool();
  if (!p) return false;
  try {
    await ensureVisits(p);
    await p.query(
      `INSERT INTO movixa_visits (id, path, title_id, session_id, kind, created_at)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [row.id, row.path, row.title_id, row.session_id, row.kind, row.created_at]
    );
    return true;
  } catch {
    return false;
  }
}

export type VisitStats = {
  todaySessions: number;
  todayViews: number;
  todayPlays: number;
  totalSessions: number;
  totalViews: number;
  totalPlays: number;
  days: { day: string; sessions: number; views: number }[];
};

export async function visitStats(): Promise<VisitStats | null> {
  const p = getPool();
  if (!p) return null;
  try {
    await ensureVisits(p);
    const totals = await p.query(`SELECT
      count(DISTINCT session_id) FILTER (WHERE created_at >= date_trunc('day', now())) AS today_sessions,
      count(*) FILTER (WHERE kind = 'view' AND created_at >= date_trunc('day', now())) AS today_views,
      count(*) FILTER (WHERE kind = 'play' AND created_at >= date_trunc('day', now())) AS today_plays,
      count(DISTINCT session_id) AS total_sessions,
      count(*) FILTER (WHERE kind = 'view') AS total_views,
      count(*) FILTER (WHERE kind = 'play') AS total_plays
      FROM movixa_visits`);
    const days = await p.query(`SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
      count(DISTINCT session_id) AS sessions, count(*) FILTER (WHERE kind='view') AS views
      FROM movixa_visits GROUP BY 1 ORDER BY 1 DESC LIMIT 14`);
    const t = totals.rows[0];
    return {
      todaySessions: Number(t.today_sessions),
      todayViews: Number(t.today_views),
      todayPlays: Number(t.today_plays),
      totalSessions: Number(t.total_sessions),
      totalViews: Number(t.total_views),
      totalPlays: Number(t.total_plays),
      days: days.rows.map((r: any) => ({ day: r.day, sessions: Number(r.sessions), views: Number(r.views) })),
    };
  } catch {
    return null;
  }
}
