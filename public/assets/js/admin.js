/* ==========================================================================
   ALI HASSAN SALI — Built-in CMS Controller (Vercel Serverless API)
   ========================================================================== */

(() => {
  'use strict';

  const apiUrl = '/api/cms';

  let state = {
    site_profile: {},
    projects: [],
    achievements: [],
    experiences: [],
    skill_groups: [],
  };

  const toastEl = document.getElementById('cmsToast');
  const modalBackdrop = document.getElementById('editorModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');

  function showToast(msg, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-error', isError);
    toastEl.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('is-visible'), 3000);
  }

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveAsset(path) {
    const p = String(path || '').trim();
    if (!p) return '';
    return /^(https?:\/\/|\/|data:)/i.test(p) ? p : `/${p}`;
  }

  async function apiGet(action) {
    const res = await fetch(`${apiUrl}?action=${encodeURIComponent(action)}`, {
      credentials: 'same-origin',
    });
    return res.json();
  }

  async function apiPost(action, payload = {}) {
    const res = await fetch(apiUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    });
    return res.json();
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageFile(file) {
    const dataBase64 = await fileToBase64(file);
    const res = await fetch('/api/upload', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        dataBase64,
      }),
    });
    return res.json();
  }

  // Tabs
  document.querySelectorAll('[data-tab-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tabBtn;
      document.querySelectorAll('[data-tab-btn]').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('[data-tab-panel]').forEach((p) => {
        p.classList.toggle('is-active', p.dataset.tabPanel === target);
      });
    });
  });

  // Logout
  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    window.location.href = '/admin/login';
  });

  // Modal
  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.add('is-open');
  }

  function closeModal() {
    modalBackdrop.classList.remove('is-open');
    modalBody.innerHTML = '';
  }

  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('is-open')) closeModal();
  });

  async function loadAll() {
    const auth = await fetch('/api/auth', { credentials: 'same-origin' }).then((r) => r.json());
    if (!auth.hasAdmin) return (window.location.href = '/admin/setup');
    if (!auth.authenticated) return (window.location.href = '/admin/login');

    const signedEl = document.getElementById('signedInAs');
    if (signedEl) signedEl.textContent = `Signed in as ${auth.username}`;

    const res = await apiGet('bootstrap');
    if (!res.ok) {
      showToast(res.error || 'Failed to load CMS data.', true);
      return;
    }
    state = res.data;
    renderCounts();
    renderProjects();
    renderAchievements();
    renderExperiences();
    renderSkills();
    populateProfileForm();
    populateSiteCopyForm();
  }

  function renderCounts() {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    set('countProjects', state.projects.length);
    set('countAchievements', state.achievements.length);
    set('countExperiences', state.experiences.length);
    set('countSkills', state.skill_groups.length);
  }

  // 1. Projects
  function renderProjects() {
    const el = document.getElementById('projectsList');
    if (!state.projects.length) {
      el.innerHTML = '<div class="card">No projects yet. Click "+ New Project" to create one.</div>';
      return;
    }
    el.innerHTML = state.projects
      .map(
        (p) => `
      <div class="item-row">
        <div class="item-row-main">
          ${p.cover_image ? `<img class="item-thumb" src="${esc(resolveAsset(p.cover_image))}" alt="">` : '<div class="item-thumb"></div>'}
          <div>
            <div class="item-title">${esc(p.title)}</div>
            <div class="item-meta">
              ${esc(p.category)} · ${esc(p.year)} · Order #${esc(p.sort_order)}
              · <span class="pill ${p.status === 'published' ? 'pill-live' : ''}">${esc(p.status)}</span>
              ${p.featured ? ' · <span class="pill">Featured</span>' : ''}
            </div>
          </div>
        </div>
        <div class="item-actions">
          <a class="btn" href="/project?slug=${encodeURIComponent(p.slug)}" target="_blank">Preview ↗</a>
          <button class="btn" type="button" data-edit-project="${p.id}">Edit</button>
          <button class="btn btn-danger" type="button" data-del-project="${p.id}">Delete</button>
        </div>
      </div>`
      )
      .join('');

    el.querySelectorAll('[data-edit-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const proj = state.projects.find((x) => String(x.id) === btn.dataset.editProject);
        openProjectEditor(proj);
      });
    });
    el.querySelectorAll('[data-del-project]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this project permanently?')) return;
        const res = await apiPost('delete_project', { id: Number(btn.dataset.delProject) });
        if (res.ok) {
          showToast('Project deleted.');
          loadAll();
        } else {
          showToast(res.error || 'Delete failed.', true);
        }
      });
    });
  }

  function openProjectEditor(proj = null) {
    const p = proj || {
      id: 0,
      title: '',
      slug: '',
      category: 'Web & CMS',
      year: String(new Date().getFullYear()),
      role: '',
      summary: '',
      content: '',
      tech_stack: [],
      cover_image: '',
      gallery: [],
      live_url: '',
      repo_url: '',
      featured: 0,
      status: 'published',
      sort_order: state.projects.length + 1,
    };

    openModal(
      p.id ? 'Edit Project' : 'New Project',
      `
      <form id="projectForm" class="form-grid">
        <input type="hidden" name="id" value="${p.id}">
        <div class="field">
          <label>Project Title *</label>
          <input type="text" name="title" value="${esc(p.title)}" required>
        </div>
        <div class="field">
          <label>URL Slug (auto if blank)</label>
          <input type="text" name="slug" value="${esc(p.slug)}" placeholder="my-project-slug">
        </div>
        <div class="field">
          <label>Category</label>
          <input type="text" name="category" value="${esc(p.category)}">
        </div>
        <div class="field">
          <label>Year</label>
          <input type="text" name="year" value="${esc(p.year)}">
        </div>
        <div class="field">
          <label>Your Role</label>
          <input type="text" name="role" value="${esc(p.role)}">
        </div>
        <div class="field">
          <label>Sort Order</label>
          <input type="number" name="sort_order" value="${esc(p.sort_order)}">
        </div>
        <div class="field is-full">
          <label>Short Summary</label>
          <textarea name="summary" style="min-height:70px">${esc(p.summary)}</textarea>
        </div>
        <div class="field is-full">
          <label>Case Study Write-up (Markdown: ## Headings, - Bullets, **Bold**)</label>
          <textarea name="content" style="min-height:170px">${esc(p.content)}</textarea>
        </div>
        <div class="field is-full">
          <label>Tech Stack (comma separated)</label>
          <input type="text" name="tech_stack" value="${esc((p.tech_stack || []).join(', '))}">
        </div>
        <div class="field is-full">
          <label>Cover Image URL or Upload</label>
          <div class="upload-row">
            <input type="text" name="cover_image" id="coverImageInput" value="${esc(p.cover_image)}" placeholder="uploads/... or https://...">
            <label class="btn" style="white-space:nowrap;">
              Upload Image
              <input type="file" id="coverFileInput" accept="image/*" hidden>
            </label>
          </div>
        </div>
        <div class="field">
          <label>Live URL</label>
          <input type="url" name="live_url" value="${esc(p.live_url)}" placeholder="https://...">
        </div>
        <div class="field">
          <label>Repository URL</label>
          <input type="url" name="repo_url" value="${esc(p.repo_url)}" placeholder="https://github.com/...">
        </div>
        <div class="field">
          <label>Status</label>
          <select name="status">
            <option value="published" ${p.status === 'published' ? 'selected' : ''}>Published</option>
            <option value="draft" ${p.status === 'draft' ? 'selected' : ''}>Draft (Hidden)</option>
          </select>
        </div>
        <div class="field" style="justify-content:flex-end;">
          <label class="checkbox-row">
            <input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}>
            Mark as Featured
          </label>
        </div>
        <div class="field is-full form-actions">
          <button type="button" class="btn" id="cancelModalBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Project</button>
        </div>
      </form>`
    );

    document.getElementById('cancelModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('coverFileInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      showToast('Uploading image...');
      const res = await uploadImageFile(file);
      if (res.ok) {
        document.getElementById('coverImageInput').value = res.path;
        showToast('Image uploaded.');
      } else {
        showToast(res.error || 'Upload failed.', true);
      }
    });

    document.getElementById('projectForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await apiPost('save_project', {
        id: Number(fd.get('id')),
        title: fd.get('title'),
        slug: fd.get('slug'),
        category: fd.get('category'),
        year: fd.get('year'),
        role: fd.get('role'),
        summary: fd.get('summary'),
        content: fd.get('content'),
        tech_stack: fd.get('tech_stack'),
        cover_image: fd.get('cover_image'),
        live_url: fd.get('live_url'),
        repo_url: fd.get('repo_url'),
        status: fd.get('status'),
        featured: fd.get('featured') ? 1 : 0,
        sort_order: Number(fd.get('sort_order') || 0),
      });
      if (res.ok) {
        closeModal();
        showToast('Project saved.');
        loadAll();
      } else {
        showToast(res.error || 'Save failed.', true);
      }
    });
  }

  document.getElementById('newProjectBtn')?.addEventListener('click', () => openProjectEditor(null));

  // 2. Achievements
  function renderAchievements() {
    const el = document.getElementById('achievementsList');
    if (!state.achievements.length) {
      el.innerHTML = '<div class="card">No achievements recorded yet.</div>';
      return;
    }
    el.innerHTML = state.achievements
      .map(
        (a) => `
      <div class="item-row">
        <div>
          <div class="item-title">${esc(a.title)}</div>
          <div class="item-meta">${esc(a.year)} · ${esc(a.issuer)} · ${esc(a.category)}</div>
        </div>
        <div class="item-actions">
          <button class="btn" type="button" data-edit-ach="${a.id}">Edit</button>
          <button class="btn btn-danger" type="button" data-del-ach="${a.id}">Delete</button>
        </div>
      </div>`
      )
      .join('');

    el.querySelectorAll('[data-edit-ach]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ach = state.achievements.find((x) => String(x.id) === btn.dataset.editAch);
        openAchievementEditor(ach);
      });
    });
    el.querySelectorAll('[data-del-ach]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this achievement?')) return;
        const res = await apiPost('delete_achievement', { id: Number(btn.dataset.delAch) });
        if (res.ok) {
          showToast('Achievement deleted.');
          loadAll();
        } else {
          showToast(res.error || 'Delete failed.', true);
        }
      });
    });
  }

  function openAchievementEditor(ach = null) {
    const a = ach || {
      id: 0,
      title: '',
      issuer: '',
      category: 'Milestone',
      year: String(new Date().getFullYear()),
      description: '',
      proof_url: '',
      sort_order: state.achievements.length + 1,
    };
    openModal(
      a.id ? 'Edit Achievement' : 'New Achievement',
      `
      <form id="achForm" class="form-grid">
        <input type="hidden" name="id" value="${a.id}">
        <div class="field is-full">
          <label>Title *</label>
          <input type="text" name="title" value="${esc(a.title)}" required>
        </div>
        <div class="field">
          <label>Issuer / Context</label>
          <input type="text" name="issuer" value="${esc(a.issuer)}">
        </div>
        <div class="field">
          <label>Category</label>
          <input type="text" name="category" value="${esc(a.category)}">
        </div>
        <div class="field">
          <label>Year / Date</label>
          <input type="text" name="year" value="${esc(a.year)}">
        </div>
        <div class="field">
          <label>Sort Order</label>
          <input type="number" name="sort_order" value="${esc(a.sort_order)}">
        </div>
        <div class="field is-full">
          <label>Description</label>
          <textarea name="description">${esc(a.description)}</textarea>
        </div>
        <div class="field is-full">
          <label>Proof / Certificate URL</label>
          <input type="url" name="proof_url" value="${esc(a.proof_url)}" placeholder="https://...">
        </div>
        <div class="field is-full form-actions">
          <button type="button" class="btn" id="cancelModalBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Achievement</button>
        </div>
      </form>`
    );
    document.getElementById('cancelModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('achForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await apiPost('save_achievement', Object.fromEntries(fd.entries()));
      if (res.ok) {
        closeModal();
        showToast('Achievement saved.');
        loadAll();
      } else {
        showToast(res.error || 'Save failed.', true);
      }
    });
  }

  document.getElementById('newAchBtn')?.addEventListener('click', () => openAchievementEditor(null));

  // 3. Experience
  function renderExperiences() {
    const el = document.getElementById('experiencesList');
    if (!state.experiences.length) {
      el.innerHTML = '<div class="card">No experience entries yet.</div>';
      return;
    }
    el.innerHTML = state.experiences
      .map(
        (exp) => `
      <div class="item-row">
        <div>
          <div class="item-title">${esc(exp.role)} — ${esc(exp.organization)}</div>
          <div class="item-meta">${esc(exp.period)} · ${(exp.highlights || []).length} highlights</div>
        </div>
        <div class="item-actions">
          <button class="btn" type="button" data-edit-exp="${exp.id}">Edit</button>
          <button class="btn btn-danger" type="button" data-del-exp="${exp.id}">Delete</button>
        </div>
      </div>`
      )
      .join('');

    el.querySelectorAll('[data-edit-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exp = state.experiences.find((x) => String(x.id) === btn.dataset.editExp);
        openExperienceEditor(exp);
      });
    });
    el.querySelectorAll('[data-del-exp]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this experience entry?')) return;
        const res = await apiPost('delete_experience', { id: Number(btn.dataset.delExp) });
        if (res.ok) {
          showToast('Experience deleted.');
          loadAll();
        } else {
          showToast(res.error || 'Delete failed.', true);
        }
      });
    });
  }

  function openExperienceEditor(exp = null) {
    const x = exp || {
      id: 0,
      organization: '',
      role: '',
      period: '',
      summary: '',
      highlights: [],
      sort_order: state.experiences.length + 1,
    };
    openModal(
      x.id ? 'Edit Experience' : 'New Experience',
      `
      <form id="expForm" class="form-grid">
        <input type="hidden" name="id" value="${x.id}">
        <div class="field">
          <label>Role / Title *</label>
          <input type="text" name="role" value="${esc(x.role)}" required>
        </div>
        <div class="field">
          <label>Organization / School *</label>
          <input type="text" name="organization" value="${esc(x.organization)}" required>
        </div>
        <div class="field">
          <label>Period</label>
          <input type="text" name="period" value="${esc(x.period)}">
        </div>
        <div class="field">
          <label>Sort Order</label>
          <input type="number" name="sort_order" value="${esc(x.sort_order)}">
        </div>
        <div class="field is-full">
          <label>Summary</label>
          <textarea name="summary" style="min-height:80px">${esc(x.summary)}</textarea>
        </div>
        <div class="field is-full">
          <label>Highlights (one bullet per line)</label>
          <textarea name="highlights" style="min-height:130px">${esc((x.highlights || []).join('\n'))}</textarea>
        </div>
        <div class="field is-full form-actions">
          <button type="button" class="btn" id="cancelModalBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Experience</button>
        </div>
      </form>`
    );
    document.getElementById('cancelModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('expForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const highlights = String(fd.get('highlights') || '')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiPost('save_experience', {
        id: Number(fd.get('id')),
        organization: fd.get('organization'),
        role: fd.get('role'),
        period: fd.get('period'),
        summary: fd.get('summary'),
        highlights,
        sort_order: Number(fd.get('sort_order') || 0),
      });
      if (res.ok) {
        closeModal();
        showToast('Experience saved.');
        loadAll();
      } else {
        showToast(res.error || 'Save failed.', true);
      }
    });
  }

  document.getElementById('newExpBtn')?.addEventListener('click', () => openExperienceEditor(null));

  // 4. Skills
  function renderSkills() {
    const el = document.getElementById('skillsList');
    if (!state.skill_groups.length) {
      el.innerHTML = '<div class="card">No skill groups yet.</div>';
      return;
    }
    el.innerHTML = state.skill_groups
      .map(
        (g) => `
      <div class="item-row">
        <div>
          <div class="item-title">${esc(g.title)}</div>
          <div class="item-meta">${esc((g.skills || []).join(' · '))}</div>
        </div>
        <div class="item-actions">
          <button class="btn" type="button" data-edit-skill="${g.id}">Edit</button>
          <button class="btn btn-danger" type="button" data-del-skill="${g.id}">Delete</button>
        </div>
      </div>`
      )
      .join('');

    el.querySelectorAll('[data-edit-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.skill_groups.find((x) => String(x.id) === btn.dataset.editSkill);
        openSkillEditor(g);
      });
    });
    el.querySelectorAll('[data-del-skill]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this skill group?')) return;
        const res = await apiPost('delete_skill_group', { id: Number(btn.dataset.delSkill) });
        if (res.ok) {
          showToast('Skill group deleted.');
          loadAll();
        } else {
          showToast(res.error || 'Delete failed.', true);
        }
      });
    });
  }

  function openSkillEditor(group = null) {
    const g = group || {
      id: 0,
      title: '',
      description: '',
      skills: [],
      sort_order: state.skill_groups.length + 1,
    };
    openModal(
      g.id ? 'Edit Skill Group' : 'New Skill Group',
      `
      <form id="skillForm" class="form-grid">
        <input type="hidden" name="id" value="${g.id}">
        <div class="field">
          <label>Group Title *</label>
          <input type="text" name="title" value="${esc(g.title)}" required>
        </div>
        <div class="field">
          <label>Sort Order</label>
          <input type="number" name="sort_order" value="${esc(g.sort_order)}">
        </div>
        <div class="field is-full">
          <label>Short Description</label>
          <textarea name="description" style="min-height:70px">${esc(g.description)}</textarea>
        </div>
        <div class="field is-full">
          <label>Skills (comma or newline separated)</label>
          <textarea name="skills">${esc((g.skills || []).join(', '))}</textarea>
        </div>
        <div class="field is-full form-actions">
          <button type="button" class="btn" id="cancelModalBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Skill Group</button>
        </div>
      </form>`
    );
    document.getElementById('cancelModalBtn')?.addEventListener('click', closeModal);
    document.getElementById('skillForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await apiPost('save_skill_group', Object.fromEntries(fd.entries()));
      if (res.ok) {
        closeModal();
        showToast('Skill group saved.');
        loadAll();
      } else {
        showToast(res.error || 'Save failed.', true);
      }
    });
  }

  document.getElementById('newSkillBtn')?.addEventListener('click', () => openSkillEditor(null));

  // 5. Site Profile
  function populateProfileForm() {
    const form = document.getElementById('profileForm');
    if (!form) return;
    const p = state.site_profile || {};
    for (const [key, val] of Object.entries(p)) {
      const input = form.elements.namedItem(key);
      if (!input) continue;
      if (input.type === 'checkbox') {
        input.checked = Boolean(Number(val));
      } else {
        input.value = val ?? '';
      }
    }
  }

  document.getElementById('profileFileInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showToast('Uploading portrait...');
    const res = await uploadImageFile(file);
    if (res.ok) {
      document.getElementById('profileImageInput').value = res.path;
      showToast('Portrait uploaded. Click Save Site Profile to apply.');
    } else {
      showToast(res.error || 'Upload failed.', true);
    }
  });

  document.getElementById('profileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    payload.availability_open = e.target.elements.namedItem('availability_open').checked ? 1 : 0;
    const res = await apiPost('save_profile', payload);
    if (res.ok) {
      showToast('Site profile saved.');
      loadAll();
    } else {
      showToast(res.error || 'Failed to save profile.', true);
    }
  });

  // 5b. Site Copy & Labels
  function populateSiteCopyForm() {
    const form = document.getElementById('siteCopyForm');
    if (!form) return;
    const copy = state.site_profile?.site_copy || {};
    for (const [key, val] of Object.entries(copy)) {
      const input = form.elements.namedItem(key);
      if (input) input.value = val ?? '';
    }
  }

  document.getElementById('siteCopyForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const site_copy = Object.fromEntries(fd.entries());
    const res = await apiPost('save_site_copy', { site_copy });
    if (res.ok) {
      showToast('All site copy & labels saved.');
      loadAll();
    } else {
      showToast(res.error || 'Failed to save site copy.', true);
    }
  });

  document.getElementById('resetCopyBtn')?.addEventListener('click', async () => {
    if (!confirm('Reset all site labels and headings back to defaults?')) return;
    const res = await apiPost('reset_site_copy');
    if (res.ok) {
      showToast('Site copy reset to defaults.');
      loadAll();
    } else {
      showToast(res.error || 'Reset failed.', true);
    }
  });

  // 6. Backup Import
  document.getElementById('importJsonInput')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('Importing a backup will replace all current portfolio content. Continue?')) {
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiPost('import_json', { payload: parsed });
      if (res.ok) {
        showToast('Backup restored successfully.');
        loadAll();
      } else {
        showToast(res.error || 'Import failed.', true);
      }
    } catch {
      showToast('Invalid JSON file.', true);
    } finally {
      e.target.value = '';
    }
  });

  loadAll();
})();
