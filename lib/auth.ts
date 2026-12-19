import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';

const COOKIE = 'movixa_admin';
const DAY = 24 * 60 * 60 * 1000;

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(candidate, 'hex'));
}

/** Creates the single admin account on first boot from MOVIXA_ADMIN_USER / MOVIXA_ADMIN_PASSWORD. */
export function ensureAdmin() {
  const d = db();
  const user = process.env.MOVIXA_ADMIN_USER || 'admin';
  const pass = process.env.MOVIXA_ADMIN_PASSWORD;
  const existing = d.prepare('SELECT id FROM admin_users WHERE username = ?').get(user);
  if (existing) return;
  if (!pass) return; // no password configured: admin stays locked
  d.prepare('INSERT INTO admin_users (id, username, password_hash) VALUES (?,?,?)').run(
    crypto.randomUUID(),
    user,
    hashPassword(pass)
  );
}

export async function currentAdmin() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const row = db()
    .prepare(
      `SELECT u.id, u.username FROM sessions s JOIN admin_users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > datetime('now')`
    )
    .get(token) as { id: string; username: string } | undefined;
  return row ?? null;
}

export function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 7 * DAY).toISOString().replace('T', ' ').slice(0, 19);
  db().prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)').run(token, userId, expires);
  return { token, maxAge: 7 * 24 * 60 * 60 };
}

export const SESSION_COOKIE = COOKIE;
