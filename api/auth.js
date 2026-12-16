import {
  clearSessionCookie,
  getSession,
  hasAdminUser,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from '../lib/auth.js';
import { getDb } from '../lib/db.js';
import { readJsonBody, sendJson } from '../lib/helpers.js';

export default async function handler(req, res) {
  try {
    const db = await getDb();

    if (req.method === 'GET') {
      const [adminExists, session] = await Promise.all([hasAdminUser(db), Promise.resolve(getSession(req))]);
      return sendJson(res, {
        ok: true,
        hasAdmin: adminExists,
        authenticated: Boolean(session),
        username: session?.username || '',
      });
    }

    if (req.method !== 'POST') {
      return sendJson(res, { ok: false, error: 'Method not allowed.' }, 405);
    }

    const body = await readJsonBody(req);
    const action = String(body.action || '');

    if (action === 'logout') {
      clearSessionCookie(req, res);
      return sendJson(res, { ok: true, message: 'Signed out.' });
    }

    if (action === 'setup') {
      if (await hasAdminUser(db)) {
        return sendJson(res, { ok: false, error: 'Admin account already exists.' }, 409);
      }
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (username.length < 3) {
        return sendJson(res, { ok: false, error: 'Username must be at least 3 characters.' }, 422);
      }
      if (password.length < 8) {
        return sendJson(res, { ok: false, error: 'Password must be at least 8 characters.' }, 422);
      }

      const hash = hashPassword(password);
      const insert = await db.execute({
        sql: 'INSERT INTO users (username, password_hash) VALUES (?, ?)',
        args: [username, hash],
      });
      const userId = Number(insert.lastInsertRowid || 1);
      setSessionCookie(req, res, { id: userId, username });
      return sendJson(res, { ok: true, username, message: 'Admin account created.' });
    }

    if (action === 'login') {
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      const result = await db.execute({
        sql: 'SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1',
        args: [username],
      });
      const user = result.rows[0];
      if (!user || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, { ok: false, error: 'Invalid username or password.' }, 401);
      }

      setSessionCookie(req, res, user);
      return sendJson(res, { ok: true, username: String(user.username) });
    }

    return sendJson(res, { ok: false, error: 'Unknown auth action.' }, 400);
  } catch (err) {
    return sendJson(res, { ok: false, error: `Auth error: ${err.message}` }, 500);
  }
}
