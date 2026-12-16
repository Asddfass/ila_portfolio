import crypto from 'node:crypto';
import { getDb } from './db.js';
import { isSecureRequest, parseCookies, serializeCookie } from './helpers.js';

const COOKIE_NAME = 'ahs_cms_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  return process.env.ADMIN_SESSION_SECRET || 'local-dev-insecure-secret-change-on-vercel';
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const str = String(storedHash || '');
  if (!str.startsWith('scrypt:')) return false;
  const [, salt, hexHash] = str.split(':');
  if (!salt || !hexHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(payloadObj) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || typeof data.exp !== 'number' || data.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function hasAdminUser(db = null) {
  const conn = db || (await getDb());
  const res = await conn.execute('SELECT COUNT(*) AS cnt FROM users');
  return Number(res.rows[0]?.cnt ?? 0) > 0;
}

export function getSession(req) {
  const cookies = parseCookies(req);
  return verifyToken(cookies[COOKIE_NAME]);
}

export function setSessionCookie(req, res, user) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const token = signToken({
    uid: Number(user.id),
    username: String(user.username),
    exp,
  });
  res.setHeader(
    'Set-Cookie',
    serializeCookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: isSecureRequest(req),
      maxAge: SESSION_TTL_SEC,
      path: '/',
    })
  );
}

export function clearSessionCookie(req, res) {
  res.setHeader(
    'Set-Cookie',
    serializeCookie(COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'Lax',
      secure: isSecureRequest(req),
      maxAge: 0,
      path: '/',
    })
  );
}
