import { fetchAllPortfolioData, getDb } from '../lib/db.js';
import { decodeJsonList, getQueryParam, sendJson } from '../lib/helpers.js';
import { DEFAULT_SITE_COPY } from '../lib/seed.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, { ok: false, error: 'Method not allowed.' }, 405);
  }

  try {
    const db = await getDb();
    const slug = getQueryParam(req, 'slug').trim();

    if (slug) {
      const [profRes, projRes, allRes] = await Promise.all([
        db.execute('SELECT * FROM site_profile WHERE id = 1 LIMIT 1'),
        db.execute({
          sql: "SELECT * FROM projects WHERE slug = ? AND status = 'published' LIMIT 1",
          args: [slug],
        }),
        db.execute(
          "SELECT id, slug, title, category FROM projects WHERE status = 'published' ORDER BY sort_order ASC, id DESC"
        ),
      ]);

      const row = projRes.rows[0];
      if (!row) {
        return sendJson(res, { ok: false, error: 'Project not found.' }, 404);
      }

      const project = {
        ...row,
        id: Number(row.id),
        featured: Number(row.featured),
        sort_order: Number(row.sort_order),
        tech_stack: decodeJsonList(row.tech_stack),
        gallery: decodeJsonList(row.gallery),
      };

      const allPublished = allRes.rows.map((r) => ({ ...r, id: Number(r.id) }));
      let nextProject = null;
      const idx = allPublished.findIndex((p) => p.id === project.id);
      if (idx !== -1 && allPublished.length > 1) {
        nextProject = allPublished[(idx + 1) % allPublished.length];
      }

      const rawProfile = profRes.rows[0] ? { ...profRes.rows[0] } : {};
      let parsedCopy = {};
      if (rawProfile.site_copy) {
        try {
          const dec = JSON.parse(String(rawProfile.site_copy));
          if (dec && typeof dec === 'object') parsedCopy = dec;
        } catch {
          parsedCopy = {};
        }
      }

      return sendJson(res, {
        ok: true,
        data: {
          site_profile: { ...rawProfile, site_copy: { ...DEFAULT_SITE_COPY, ...parsedCopy } },
          project,
          nextProject,
        },
      });
    }

    const data = await fetchAllPortfolioData(db, false);
    return sendJson(res, { ok: true, data });
  } catch (err) {
    return sendJson(res, { ok: false, error: `Server error: ${err.message}` }, 500);
  }
}
