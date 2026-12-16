import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { decodeJsonList, slugify } from './helpers.js';
import { DEFAULT_SITE_COPY, getInitialSeedData } from './seed.js';

let client = null;
let initialized = false;

export async function getDb() {
  if (!client) {
    const tursoUrl = process.env.TURSO_DATABASE_URL;
    if (tursoUrl) {
      client = createClient({
        url: tursoUrl,
        authToken: process.env.TURSO_AUTH_TOKEN,
      });
    } else {
      const dataDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      client = createClient({
        url: `file:${path.join(dataDir, 'portfolio.sqlite')}`,
      });
    }
  }

  if (!initialized) {
    await initSchema(client);
    await seedIfEmpty(client);
    initialized = true;
  }

  return client;
}

async function initSchema(db) {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      display_name TEXT NOT NULL DEFAULT '',
      brand_mark TEXT NOT NULL DEFAULT 'AHS',
      role_title TEXT NOT NULL DEFAULT '',
      hero_headline TEXT NOT NULL DEFAULT '',
      hero_subcopy TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      profile_image TEXT NOT NULL DEFAULT 'assets/images/profile_pic.jpg',
      location TEXT NOT NULL DEFAULT '',
      availability_open INTEGER NOT NULL DEFAULT 1,
      availability_label TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      github_url TEXT NOT NULL DEFAULT '',
      linkedin_url TEXT NOT NULL DEFAULT '',
      resume_url TEXT NOT NULL DEFAULT '',
      site_copy TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Software',
      year TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      tech_stack TEXT NOT NULL DEFAULT '[]',
      cover_image TEXT NOT NULL DEFAULT '',
      gallery TEXT NOT NULL DEFAULT '[]',
      live_url TEXT NOT NULL DEFAULT '',
      repo_url TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      issuer TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Milestone',
      year TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      proof_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization TEXT NOT NULL,
      role TEXT NOT NULL,
      period TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      highlights TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS skill_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      skills TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0
    );
  `);

  const info = await db.execute('PRAGMA table_info(site_profile)');
  const cols = info.rows.map((r) => String(r.name));
  if (!cols.includes('profile_image')) {
    await db.execute(
      "ALTER TABLE site_profile ADD COLUMN profile_image TEXT NOT NULL DEFAULT 'assets/images/profile_pic.jpg'"
    );
  }
  if (!cols.includes('site_copy')) {
    await db.execute("ALTER TABLE site_profile ADD COLUMN site_copy TEXT NOT NULL DEFAULT '{}'");
  }
}

async function seedIfEmpty(db) {
  const res = await db.execute('SELECT COUNT(*) AS cnt FROM site_profile');
  const count = Number(res.rows[0]?.cnt ?? 0);
  if (count > 0) return;
  await importPortfolioPayload(db, getInitialSeedData(), false);
}

export async function importPortfolioPayload(db, data, clearExisting = true) {
  const stmts = [];
  if (clearExisting) {
    stmts.push('DELETE FROM site_profile');
    stmts.push('DELETE FROM projects');
    stmts.push('DELETE FROM achievements');
    stmts.push('DELETE FROM experiences');
    stmts.push('DELETE FROM skill_groups');
  }

  if (data.site_profile && typeof data.site_profile === 'object') {
    const p = data.site_profile;
    const copyObj =
      p.site_copy && typeof p.site_copy === 'object'
        ? { ...DEFAULT_SITE_COPY, ...p.site_copy }
        : { ...DEFAULT_SITE_COPY };
    stmts.push({
      sql: `
        INSERT OR REPLACE INTO site_profile (
          id, display_name, brand_mark, role_title, hero_headline, hero_subcopy,
          bio, profile_image, location, availability_open, availability_label,
          email, github_url, linkedin_url, resume_url, site_copy, updated_at
        ) VALUES (
          1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now')
        )
      `,
      args: [
        String(p.display_name ?? 'ALI HASSAN SALI'),
        String(p.brand_mark ?? 'AHS'),
        String(p.role_title ?? ''),
        String(p.hero_headline ?? ''),
        String(p.hero_subcopy ?? ''),
        String(p.bio ?? ''),
        String(p.profile_image ?? 'assets/images/profile_pic.jpg'),
        String(p.location ?? ''),
        p.availability_open ? 1 : 0,
        String(p.availability_label ?? ''),
        String(p.email ?? ''),
        String(p.github_url ?? ''),
        String(p.linkedin_url ?? ''),
        String(p.resume_url ?? ''),
        JSON.stringify(copyObj),
      ],
    });
  }

  if (Array.isArray(data.projects)) {
    data.projects.forEach((proj, idx) => {
      const title = String(proj.title ?? 'Untitled Project');
      const slug = slugify(proj.slug || title);
      const tech = Array.isArray(proj.tech_stack) ? proj.tech_stack : decodeJsonList(proj.tech_stack);
      const gallery = Array.isArray(proj.gallery) ? proj.gallery : decodeJsonList(proj.gallery);
      stmts.push({
        sql: `
          INSERT INTO projects (
            slug, title, category, year, role, summary, content,
            tech_stack, cover_image, gallery, live_url, repo_url,
            featured, status, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          slug,
          title,
          String(proj.category ?? 'Software'),
          String(proj.year ?? new Date().getFullYear()),
          String(proj.role ?? ''),
          String(proj.summary ?? ''),
          String(proj.content ?? ''),
          JSON.stringify(tech),
          String(proj.cover_image ?? ''),
          JSON.stringify(gallery),
          String(proj.live_url ?? ''),
          String(proj.repo_url ?? ''),
          proj.featured ? 1 : 0,
          proj.status === 'draft' ? 'draft' : 'published',
          Number(proj.sort_order ?? idx + 1),
        ],
      });
    });
  }

  if (Array.isArray(data.achievements)) {
    data.achievements.forEach((a, idx) => {
      stmts.push({
        sql: `
          INSERT INTO achievements (title, issuer, category, year, description, proof_url, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          String(a.title ?? ''),
          String(a.issuer ?? ''),
          String(a.category ?? 'Milestone'),
          String(a.year ?? new Date().getFullYear()),
          String(a.description ?? ''),
          String(a.proof_url ?? ''),
          Number(a.sort_order ?? idx + 1),
        ],
      });
    });
  }

  if (Array.isArray(data.experiences)) {
    data.experiences.forEach((e, idx) => {
      const highlights = Array.isArray(e.highlights) ? e.highlights : decodeJsonList(e.highlights);
      stmts.push({
        sql: `
          INSERT INTO experiences (organization, role, period, summary, highlights, sort_order)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        args: [
          String(e.organization ?? ''),
          String(e.role ?? ''),
          String(e.period ?? ''),
          String(e.summary ?? ''),
          JSON.stringify(highlights),
          Number(e.sort_order ?? idx + 1),
        ],
      });
    });
  }

  if (Array.isArray(data.skill_groups)) {
    data.skill_groups.forEach((g, idx) => {
      const skills = Array.isArray(g.skills) ? g.skills : decodeJsonList(g.skills);
      stmts.push({
        sql: `
          INSERT INTO skill_groups (title, description, skills, sort_order)
          VALUES (?, ?, ?, ?)
        `,
        args: [
          String(g.title ?? ''),
          String(g.description ?? ''),
          JSON.stringify(skills),
          Number(g.sort_order ?? idx + 1),
        ],
      });
    });
  }

  if (stmts.length > 0) {
    await db.batch(stmts, 'write');
  }
}

export async function fetchAllPortfolioData(db, includeDrafts = false) {
  const [profRes, projRes, achRes, expRes, skillRes] = await Promise.all([
    db.execute('SELECT * FROM site_profile WHERE id = 1 LIMIT 1'),
    db.execute(
      includeDrafts
        ? 'SELECT * FROM projects ORDER BY sort_order ASC, id DESC'
        : "SELECT * FROM projects WHERE status = 'published' ORDER BY sort_order ASC, id DESC"
    ),
    db.execute('SELECT * FROM achievements ORDER BY sort_order ASC, id DESC'),
    db.execute('SELECT * FROM experiences ORDER BY sort_order ASC, id DESC'),
    db.execute('SELECT * FROM skill_groups ORDER BY sort_order ASC, id ASC'),
  ]);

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
  const site_profile = {
    ...rawProfile,
    site_copy: { ...DEFAULT_SITE_COPY, ...parsedCopy },
  };
  const projects = projRes.rows.map((r) => ({
    ...r,
    id: Number(r.id),
    featured: Number(r.featured),
    sort_order: Number(r.sort_order),
    tech_stack: decodeJsonList(r.tech_stack),
    gallery: decodeJsonList(r.gallery),
  }));
  const achievements = achRes.rows.map((r) => ({
    ...r,
    id: Number(r.id),
    sort_order: Number(r.sort_order),
  }));
  const experiences = expRes.rows.map((r) => ({
    ...r,
    id: Number(r.id),
    sort_order: Number(r.sort_order),
    highlights: decodeJsonList(r.highlights),
  }));
  const skill_groups = skillRes.rows.map((r) => ({
    ...r,
    id: Number(r.id),
    sort_order: Number(r.sort_order),
    skills: decodeJsonList(r.skills),
  }));

  return { site_profile, projects, achievements, experiences, skill_groups };
}
