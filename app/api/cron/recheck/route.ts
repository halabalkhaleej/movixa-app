import { NextResponse } from 'next/server';
import { db, persistSources, type SourceRow } from '@/lib/db';
import { verifySource, type LicenseBasis } from '@/lib/sources';

/**
 * Scheduled re-review of every stored source. Call with the cron token:
 *   curl -X POST -H "x-cron-token: $MOVIXA_CRON_TOKEN" https://<host>/api/cron/recheck
 * Broken sources are demoted automatically; recovered ones return to the pool.
 * A batch is deliberately small: 47 sources verified in one request ran past the caller's timeout on
 * a slow day, so each call re-checks the ten least-recently-checked sources and the scheduler loops.
 */
export async function POST(req: Request) {
  const token = process.env.MOVIXA_CRON_TOKEN;
  if (!token || req.headers.get('x-cron-token') !== token) {
    return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });
  }
  const rows = db()
    .prepare("SELECT * FROM sources WHERE status IN ('ok','broken') ORDER BY last_checked_at IS NULL DESC, last_checked_at ASC LIMIT 10")
    .all() as SourceRow[];

  let ok = 0;
  let broken = 0;
  const brokenIds: string[] = [];
  for (const row of rows) {
    const r = await verifySource(row.url, row.license_basis as LicenseBasis, row.license_note ?? undefined);
    // One failed probe is often a slow or rate-limited host, not a dead source: only demote after
    // two consecutive failures, and put a source straight back on the first success.
    const streak = (row as SourceRow & { fail_streak?: number }).fail_streak ?? 0;
    const nextStreak = r.ok ? 0 : streak + 1;
    const status = r.ok ? 'ok' : nextStreak >= 2 ? 'broken' : row.status;
    db()
      .prepare(
        `UPDATE sources SET status=?, http_status=?, content_type=?, latency_ms=?, quality=?, rank=?, last_error=?,
         fail_streak=?, last_checked_at=datetime('now') WHERE id=?`
      )
      .run(status, r.httpStatus ?? null, r.contentType ?? null, r.latencyMs ?? null, r.quality ?? null, r.rank, r.error ?? null, nextStreak, row.id);
    db()
      .prepare('INSERT INTO source_checks (source_id, ok, http_status, latency_ms, error) VALUES (?,?,?,?,?)')
      .run(row.id, r.ok ? 1 : 0, r.httpStatus ?? null, r.latencyMs ?? null, r.error ?? null);
    if (status === 'broken') {
      broken++;
      brokenIds.push(row.id);
    } else ok++;
  }
  // The verdicts only matter if they survive a redeploy: mirror the set to Postgres.
  const persisted = await persistSources();
  return NextResponse.json({ checked: rows.length, ok, broken, brokenIds, persisted });
}
