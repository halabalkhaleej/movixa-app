import { db, hydrateSources } from '@/lib/db';
import { loadSourcesSnapshot, durableEnabled } from '@/lib/durable';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = await loadSourcesSnapshot();
  const before = db().prepare('SELECT count(*) AS c, sum(CASE WHEN enabled = 1 THEN 1 ELSE 0 END) AS on_ FROM sources').get();
  let error: string | null = null;
  try {
    await hydrateSources();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const after = db().prepare('SELECT count(*) AS c, sum(CASE WHEN enabled = 1 THEN 1 ELSE 0 END) AS on_ FROM sources').get();
  return Response.json({
    envPresent: Boolean(process.env.DATABASE_URL),
    durableEnabled,
    snapshotRows: snapshot?.length ?? null,
    snapshotStopped: snapshot ? snapshot.filter((r) => Number(r.enabled) === 0).length : null,
    before,
    after,
    error,
  });
}
