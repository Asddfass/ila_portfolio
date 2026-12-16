# ILA Portfolio & Built-in CMS — Design Specification

**Date:** 2026-12-16  
**Owner:** Ali Hassan Sali (`buh`)  
**Workspace:** `e:\cs stuffs\PERSONAL\ila_portfolio`  
**Reference Inspiration:** [glinto.co.kr/en](https://glinto.co.kr/en) (Crisp Light Editorial Seoul Studio)

---

## 1. Goals & Constraints
- **Zero Frameworks:** Pure HTML5, modular vanilla CSS3 (`tokens.css`, `main.css`, `admin.css`), vanilla ES6+ JS, and vanilla PHP 8+.
- **Host-Anywhere Persistence:** Uses embedded SQLite (`data/portfolio.sqlite`) via PHP's built-in `PDO_SQLITE` — no XAMPP/MySQL server required. Works identically on local `php -S`, XAMPP, shared cPanel/Hostinger PHP hosting, Railway, Render, or VPS.
- **Built-in CMS:** Full CRUD + ordering + media upload + JSON backup/restore for all 5 content modules:
  1. Projects & Case Studies
  2. Achievements & Milestones
  3. Experience / Timeline
  4. Site Profile & Copy
  5. Skills & Tech Stack Matrix
- **Real Content Seeded:** Auto-bootstraps from `includes/seed_data.php` using real projects and experience from `C:\Users\User's\Documents\GodMode-Brain`.

---

## 2. Visual Design System
- **Canvas Primary:** `#FAF9F7` (warm gallery alabaster)
- **Surface Elevated:** `#FFFFFF`
- **Surface Tint / Pill:** `#F1EFEA`
- **Ink Primary:** `#111111`
- **Ink Secondary:** `#5A5854`
- **Hairline Rule:** `#E5E2DC`
- **Functional Accent:** `#1F6F50` (live availability status & published indicators)
- **Typography:**
  - Display & Headings: `Plus Jakarta Sans` (tight `-0.03em` tracking)
  - Body Copy: `Inter` (`1.65` line-height)
  - Metadata / Tags / Years: `JetBrains Mono` (tabular numerals)

---

## 3. Architecture & Data Model
### SQLite Tables (`data/portfolio.sqlite`)
- `site_profile`: singleton (`id = 1`) holding display name, brand mark, role, hero headline, hero subcopy, bio, location, availability flag/text, email, GitHub, LinkedIn, website/resume URLs.
- `projects`: `id`, `slug` (UNIQUE), `title`, `category`, `year`, `role`, `summary`, `content` (Markdown-lite), `tech_stack` (JSON array), `cover_image`, `gallery` (JSON array), `live_url`, `repo_url`, `featured` (0/1), `status` (`published`/`draft`), `sort_order`, `created_at`, `updated_at`.
- `achievements`: `id`, `title`, `issuer`, `category`, `year`, `description`, `proof_url`, `sort_order`.
- `experiences`: `id`, `organization`, `role`, `period`, `summary`, `highlights` (JSON array), `sort_order`.
- `skill_groups`: `id`, `title`, `description`, `skills` (JSON array), `sort_order`.
- `users`: `id`, `username` (UNIQUE), `password_hash`, `created_at`.

### Security Model
- First-run `/admin/setup.php` creates the sole admin account using `password_hash(..., PASSWORD_DEFAULT)`. Once an admin exists, `setup.php` redirects to `login.php`.
- Session cookies configured with `HttpOnly`, `SameSite=Lax`, and session ID regeneration on login.
- CSRF token required on all state-changing `/api/cms.php` requests.
- Prepared PDO statements on all queries; `htmlspecialchars(..., ENT_QUOTES, 'UTF-8')` on all rendered output.
- Strict upload validation: `finfo` MIME check (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), extension whitelist, 5 MB limit, randomized filenames into `uploads/`.
- `.htaccess` denies direct HTTP access to `data/` and `includes/`; `data/index.php` and `includes/index.php` return `403 Forbidden` as defense-in-depth on non-Apache servers.

---

## 4. Public Pages & CMS Routes
- `index.php` — Editorial homepage: sticky header, asymmetric hero + metadata strip, filterable Selected Work grid, Achievements hairline ledger, expandable Experience timeline, 4-column Skills matrix, editorial contact footer.
- `project.php?slug=...` — Full editorial case study page with metadata strip, cover visual, structured write-up, gallery, links, and next-project navigation.
- `admin/setup.php` — One-time admin creation.
- `admin/login.php` & `admin/logout.php` — Auth flow.
- `admin/index.php` — Single-dashboard CMS managing all 5 modules, image uploads, sort ordering, and 1-click JSON Export/Import.
- `api/cms.php` — Authenticated JSON API powering the CMS dashboard.
