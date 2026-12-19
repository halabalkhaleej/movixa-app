import { NextResponse } from 'next/server';
import { db, type SourceRow } from '@/lib/db';
import { currentAdmin } from '@/lib/auth';
import { verifySource, type LicenseBasis } from '@/lib/sources';

/** POST /api/sources/[id]/recheck — re-tests one stored source and updates its status and rank. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });

  const { id } = await ctx.params;
  const row = db().prepare('SELECT * FROM sources WHERE id = ?').get(id) as SourceRow | undefined;
  if (!row) return NextResponse.json({ error: 'المصدر غير موجود' }, { status: 404 });

  const result = await verifySource(row.url, row.license_basis as LicenseBasis, row.license_note ?? undefined);
  const status = result.ok ? 'ok' : 'broken';

  db()
    .prepare(
      `UPDATE sources SET status=?, http_status=?, content_type=?, latency_ms=?, quality=?, rank=?, last_error=?,
       last_checked_at=datetime('now') WHERE id=?`
    )
    .run(status, result.httpStatus ?? null, result.contentType ?? null, result.latencyMs ?? null, result.quality ?? null, result.rank, result.error ?? null, id);
  db()
    .prepare('INSERT INTO source_checks (source_id, ok, http_status, latency_ms, error) VALUES (?,?,?,?,?)')
    .run(id, result.ok ? 1 : 0, result.httpStatus ?? null, result.latencyMs ?? null, result.error ?? null);

  return NextResponse.json({ id, status, result });
}
