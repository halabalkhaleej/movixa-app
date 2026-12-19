import { NextResponse } from 'next/server';
import { currentAdmin } from '@/lib/auth';
import { verifySource, type LicenseBasis } from '@/lib/sources';

/** POST /api/sources/verify — dry run: check policy + reachability without storing anything. */
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { url?: string; basis?: LicenseBasis; licenseNote?: string } | null;
  if (!body?.url || !body.basis) return NextResponse.json({ error: 'url و basis مطلوبان' }, { status: 400 });
  const result = await verifySource(body.url, body.basis, body.licenseNote);
  return NextResponse.json({ result }, { status: result.ok ? 200 : 422 });
}
