import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { put } from '@vercel/blob';
import { getSession } from '../lib/auth.js';
import { readJsonBody, sendJson } from '../lib/helpers.js';

const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};

export default async function handler(req, res) {
  const session = getSession(req);
  if (!session) {
    return sendJson(res, { ok: false, error: 'Authentication required.' }, 401);
  }
  if (req.method !== 'POST') {
    return sendJson(res, { ok: false, error: 'Method not allowed.' }, 405);
  }

  try {
    const body = await readJsonBody(req);
    const mime = String(body.contentType || '').toLowerCase();
    const ext = ALLOWED_MIME[mime];
    if (!ext) {
      return sendJson(res, { ok: false, error: 'Only JPG, PNG, WebP, GIF, and SVG images are allowed.' }, 400);
    }

    const base64 = String(body.dataBase64 || '');
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      return sendJson(res, { ok: false, error: 'Image must be between 1 byte and 4 MB.' }, 400);
    }

    const filename = `media_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;

    // On Vercel (or whenever BLOB_READ_WRITE_TOKEN is set), store permanently in Vercel Blob
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`uploads/${filename}`, buffer, {
        access: 'public',
        contentType: mime,
      });
      return sendJson(res, { ok: true, path: blob.url, name: filename });
    }

    // Local dev fallback: write to public/uploads/
    if (process.env.VERCEL !== '1') {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadsDir, filename), buffer);
      return sendJson(res, { ok: true, path: `uploads/${filename}`, name: filename });
    }

    return sendJson(
      res,
      {
        ok: false,
        error: 'Connect Vercel Blob (BLOB_READ_WRITE_TOKEN) in your Vercel project to upload images, or paste an image URL.',
      },
      400
    );
  } catch (err) {
    return sendJson(res, { ok: false, error: `Upload failed: ${err.message}` }, 500);
  }
}
