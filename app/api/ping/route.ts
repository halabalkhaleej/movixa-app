/** Cheapest possible liveness answer: no database, no rendering. Used by the keep-alive schedule. */
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, at: new Date().toISOString() });
}
