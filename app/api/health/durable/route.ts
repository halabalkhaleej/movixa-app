import { loadSourcesSnapshot, durableEnabled } from '@/lib/durable';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = await loadSourcesSnapshot();
  return Response.json({
    envPresent: Boolean(process.env.DATABASE_URL),
    durableEnabled,
    snapshotRows: snapshot?.length ?? null,
    snapshotStopped: snapshot ? snapshot.filter((r) => Number(r.enabled) === 0).length : null,
  });
}
