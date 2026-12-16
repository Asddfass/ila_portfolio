import { getSession } from '../lib/auth.js';
import { fetchAllPortfolioData, getDb, importPortfolioPayload } from '../lib/db.js';
import { getQueryParam, normalizeList, readJsonBody, sendJson, slugify } from '../lib/helpers.js';
import { DEFAULT_SITE_COPY } from '../lib/seed.js';

export default async function handler(req, res) {
  const session = getSession(req);
  if (!session) {
    return sendJson(res, { ok: false, error: 'Authentication required.' }, 401);
  }

  try {
    const db = await getDb();

    if (req.method === 'GET') {
      const action = getQueryParam(req, 'action');
      if (action === 'bootstrap') {
        const data = await fetchAllPortfolioData(db, true);
        return sendJson(res, { ok: true, data, username: session.username });
      }
      if (action === 'export_json') {
        const data = await fetchAllPortfolioData(db, true);
        const filename = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.end(JSON.stringify(data, null, 2));
        return;
      }
      return sendJson(res, { ok: false, error: 'Unknown GET action.' }, 400);
    }

    if (req.method !== 'POST') {
      return sendJson(res, { ok: false, error: 'Method not allowed.' }, 405);
    }

    const body = await readJsonBody(req);
    const action = String(body.action || '');

    switch (action) {
      case 'save_profile': {
        await db.execute({
          sql: `
            UPDATE site_profile SET
              display_name = ?, brand_mark = ?, role_title = ?, hero_headline = ?,
              hero_subcopy = ?, bio = ?, profile_image = ?, location = ?,
              availability_open = ?, availability_label = ?, email = ?,
              github_url = ?, linkedin_url = ?, resume_url = ?, updated_at = datetime('now')
            WHERE id = 1
          `,
          args: [
            String(body.display_name ?? '').trim(),
            String(body.brand_mark ?? 'AHS').trim(),
            String(body.role_title ?? '').trim(),
            String(body.hero_headline ?? '').trim(),
            String(body.hero_subcopy ?? '').trim(),
            String(body.bio ?? '').trim(),
            String(body.profile_image ?? 'assets/images/profile_pic.jpg').trim(),
            String(body.location ?? '').trim(),
            body.availability_open ? 1 : 0,
            String(body.availability_label ?? '').trim(),
            String(body.email ?? '').trim(),
            String(body.github_url ?? '').trim(),
            String(body.linkedin_url ?? '').trim(),
            String(body.resume_url ?? '').trim(),
          ],
        });
        return sendJson(res, { ok: true, message: 'Profile saved.' });
      }

      case 'save_site_copy': {
        const incoming = body.site_copy && typeof body.site_copy === 'object' ? body.site_copy : {};
        const clean = {};
        for (const key of Object.keys(DEFAULT_SITE_COPY)) {
          const val = incoming[key];
          clean[key] = typeof val === 'string' && val.trim() !== '' ? val.trim() : DEFAULT_SITE_COPY[key];
        }
        await db.execute({
          sql: "UPDATE site_profile SET site_copy = ?, updated_at = datetime('now') WHERE id = 1",
          args: [JSON.stringify(clean)],
        });
        return sendJson(res, { ok: true, site_copy: clean, message: 'Site copy & labels saved.' });
      }

      case 'reset_site_copy': {
        await db.execute({
          sql: "UPDATE site_profile SET site_copy = ?, updated_at = datetime('now') WHERE id = 1",
          args: [JSON.stringify(DEFAULT_SITE_COPY)],
        });
        return sendJson(res, { ok: true, site_copy: DEFAULT_SITE_COPY, message: 'Site copy reset to defaults.' });
      }

      case 'save_project': {
        const id = Number(body.id || 0);
        const title = String(body.title ?? '').trim();
        if (!title) {
          return sendJson(res, { ok: false, error: 'Project title is required.' }, 422);
        }
        const baseSlug = slugify(String(body.slug || '').trim() || title);
        const slug = await ensureUniqueSlug(db, baseSlug, id);
        const techStack = normalizeList(body.tech_stack);
        const gallery = normalizeList(body.gallery);

        const commonArgs = [
          slug,
          title,
          String(body.category ?? 'Software').trim() || 'Software',
          String(body.year ?? new Date().getFullYear()).trim(),
          String(body.role ?? '').trim(),
          String(body.summary ?? '').trim(),
          String(body.content ?? '').trim(),
          JSON.stringify(techStack),
          String(body.cover_image ?? '').trim(),
          JSON.stringify(gallery),
          String(body.live_url ?? '').trim(),
          String(body.repo_url ?? '').trim(),
          body.featured ? 1 : 0,
          body.status === 'draft' ? 'draft' : 'published',
          Number(body.sort_order || 0),
        ];

        if (id > 0) {
          await db.execute({
            sql: `
              UPDATE projects SET
                slug = ?, title = ?, category = ?, year = ?, role = ?, summary = ?, content = ?,
                tech_stack = ?, cover_image = ?, gallery = ?, live_url = ?, repo_url = ?,
                featured = ?, status = ?, sort_order = ?, updated_at = datetime('now')
              WHERE id = ?
            `,
            args: [...commonArgs, id],
          });
          return sendJson(res, { ok: true, id, slug, message: 'Project saved.' });
        }

        const ins = await db.execute({
          sql: `
            INSERT INTO projects (
              slug, title, category, year, role, summary, content,
              tech_stack, cover_image, gallery, live_url, repo_url,
              featured, status, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          args: commonArgs,
        });
        return sendJson(res, {
          ok: true,
          id: Number(ins.lastInsertRowid || 0),
          slug,
          message: 'Project saved.',
        });
      }

      case 'delete_project': {
        await db.execute({ sql: 'DELETE FROM projects WHERE id = ?', args: [Number(body.id || 0)] });
        return sendJson(res, { ok: true, message: 'Project deleted.' });
      }

      case 'save_achievement': {
        const id = Number(body.id || 0);
        const title = String(body.title ?? '').trim();
        if (!title) {
          return sendJson(res, { ok: false, error: 'Achievement title is required.' }, 422);
        }
        const args = [
          title,
          String(body.issuer ?? '').trim(),
          String(body.category ?? 'Milestone').trim() || 'Milestone',
          String(body.year ?? new Date().getFullYear()).trim(),
          String(body.description ?? '').trim(),
          String(body.proof_url ?? '').trim(),
          Number(body.sort_order || 0),
        ];
        if (id > 0) {
          await db.execute({
            sql: `
              UPDATE achievements SET
                title = ?, issuer = ?, category = ?, year = ?, description = ?, proof_url = ?, sort_order = ?
              WHERE id = ?
            `,
            args: [...args, id],
          });
          return sendJson(res, { ok: true, id, message: 'Achievement saved.' });
        }
        const ins = await db.execute({
          sql: `
            INSERT INTO achievements (title, issuer, category, year, description, proof_url, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          args,
        });
        return sendJson(res, { ok: true, id: Number(ins.lastInsertRowid || 0), message: 'Achievement saved.' });
      }

      case 'delete_achievement': {
        await db.execute({ sql: 'DELETE FROM achievements WHERE id = ?', args: [Number(body.id || 0)] });
        return sendJson(res, { ok: true, message: 'Achievement deleted.' });
      }

      case 'save_experience': {
        const id = Number(body.id || 0);
        const org = String(body.organization ?? '').trim();
        const role = String(body.role ?? '').trim();
        if (!org || !role) {
          return sendJson(res, { ok: false, error: 'Organization and role are required.' }, 422);
        }
        const highlights = Array.isArray(body.highlights)
          ? body.highlights.map((x) => String(x).trim()).filter(Boolean)
          : String(body.highlights ?? '')
              .split(/\r?\n/)
              .map((x) => x.trim())
              .filter(Boolean);
        const args = [
          org,
          role,
          String(body.period ?? '').trim(),
          String(body.summary ?? '').trim(),
          JSON.stringify(highlights),
          Number(body.sort_order || 0),
        ];
        if (id > 0) {
          await db.execute({
            sql: `
              UPDATE experiences SET
                organization = ?, role = ?, period = ?, summary = ?, highlights = ?, sort_order = ?
              WHERE id = ?
            `,
            args: [...args, id],
          });
          return sendJson(res, { ok: true, id, message: 'Experience saved.' });
        }
        const ins = await db.execute({
          sql: `
            INSERT INTO experiences (organization, role, period, summary, highlights, sort_order)
            VALUES (?, ?, ?, ?, ?, ?)
          `,
          args,
        });
        return sendJson(res, { ok: true, id: Number(ins.lastInsertRowid || 0), message: 'Experience saved.' });
      }

      case 'delete_experience': {
        await db.execute({ sql: 'DELETE FROM experiences WHERE id = ?', args: [Number(body.id || 0)] });
        return sendJson(res, { ok: true, message: 'Experience deleted.' });
      }

      case 'save_skill_group': {
        const id = Number(body.id || 0);
        const title = String(body.title ?? '').trim();
        if (!title) {
          return sendJson(res, { ok: false, error: 'Skill group title is required.' }, 422);
        }
        const skills = normalizeList(body.skills);
        const args = [
          title,
          String(body.description ?? '').trim(),
          JSON.stringify(skills),
          Number(body.sort_order || 0),
        ];
        if (id > 0) {
          await db.execute({
            sql: 'UPDATE skill_groups SET title = ?, description = ?, skills = ?, sort_order = ? WHERE id = ?',
            args: [...args, id],
          });
          return sendJson(res, { ok: true, id, message: 'Skill group saved.' });
        }
        const ins = await db.execute({
          sql: 'INSERT INTO skill_groups (title, description, skills, sort_order) VALUES (?, ?, ?, ?)',
          args,
        });
        return sendJson(res, { ok: true, id: Number(ins.lastInsertRowid || 0), message: 'Skill group saved.' });
      }

      case 'delete_skill_group': {
        await db.execute({ sql: 'DELETE FROM skill_groups WHERE id = ?', args: [Number(body.id || 0)] });
        return sendJson(res, { ok: true, message: 'Skill group deleted.' });
      }

      case 'import_json': {
        const payload = body.payload;
        if (!payload || typeof payload !== 'object' || !payload.site_profile) {
          return sendJson(res, { ok: false, error: 'Invalid backup JSON structure.' }, 422);
        }
        await importPortfolioPayload(db, payload, true);
        return sendJson(res, { ok: true, message: 'Backup imported successfully.' });
      }

      default:
        return sendJson(res, { ok: false, error: 'Unknown action.' }, 400);
    }
  } catch (err) {
    return sendJson(res, { ok: false, error: `Server error: ${err.message}` }, 500);
  }
}

async function ensureUniqueSlug(db, baseSlug, ignoreId) {
  let slug = baseSlug;
  let suffix = 2;
  while (true) {
    const res = await db.execute({
      sql: 'SELECT id FROM projects WHERE slug = ? AND id != ? LIMIT 1',
      args: [slug, ignoreId],
    });
    if (res.rows.length === 0) return slug;
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }
}
