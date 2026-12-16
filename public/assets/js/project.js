(() => {
  'use strict';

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

  function safeUrl(url) {
    const u = String(url || '').trim();
    return /^(https?:\/\/|mailto:|\/)/i.test(u) ? u : '';
  }

  function formatInline(text) {
    return esc(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  function renderMarkdown(md) {
    const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
    const html = [];
    let inList = false;
    let para = [];

    const flushPara = () => {
      if (para.length) {
        html.push(`<p>${formatInline(para.join(' '))}</p>`);
        para = [];
      }
    };
    const closeList = () => {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
    };

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {
        flushPara();
        closeList();
        continue;
      }
      const h = line.match(/^(#{1,3})\s+(.+)$/);
      if (h) {
        flushPara();
        closeList();
        const lvl = Math.min(4, h[1].length + 1);
        html.push(`<h${lvl}>${formatInline(h[2])}</h${lvl}>`);
        continue;
      }
      const li = line.match(/^[-*]\s+(.+)$/);
      if (li) {
        flushPara();
        if (!inList) {
          html.push('<ul>');
          inList = true;
        }
        html.push(`<li>${formatInline(li[1])}</li>`);
        continue;
      }
      closeList();
      para.push(line);
    }
    flushPara();
    closeList();
    return html.join('\n');
  }

  async function boot() {
    const slug = new URLSearchParams(window.location.search).get('slug') || '';
    if (!slug) {
      document.getElementById('caseTitle').textContent = 'Case study not found.';
      return;
    }

    const res = await fetch(`/api/portfolio?slug=${encodeURIComponent(slug)}`);
    const json = await res.json();
    if (!json.ok || !json.data?.project) {
      document.getElementById('caseTitle').textContent = 'Case study not found.';
      return;
    }

    const { site_profile: profile, project, nextProject } = json.data;
    const displayName = profile?.display_name || 'ALI HASSAN SALI';
    const copy = profile?.site_copy || {};
    document.title = `${project.title} — ${displayName}`;
    document.querySelectorAll('[data-brand-name]').forEach((el) => (el.textContent = displayName));
    document.querySelectorAll('[data-copy]').forEach((el) => {
      const k = el.getAttribute('data-copy');
      if (k && typeof copy[k] === 'string' && copy[k].trim() !== '') el.textContent = copy[k];
    });
    const footerCopy = document.querySelector('[data-footer-copy]');
    if (footerCopy) footerCopy.textContent = `© ${new Date().getFullYear()} ${displayName}.`;

    document.getElementById('caseTitle').textContent = project.title;
    document.getElementById('caseSummary').textContent = project.summary || '';

    const liveUrl = safeUrl(project.live_url);
    const repoUrl = safeUrl(project.repo_url);
    document.getElementById('caseMeta').innerHTML = `
      <div><span class="meta-cell-label">Category</span><span class="meta-cell-value">${esc(project.category)}</span></div>
      <div><span class="meta-cell-label">Year</span><span class="meta-cell-value mono">${esc(project.year)}</span></div>
      <div><span class="meta-cell-label">Role</span><span class="meta-cell-value">${esc(project.role || 'Developer')}</span></div>
      <div>
        <span class="meta-cell-label">Links</span>
        <span class="meta-cell-value">
          ${liveUrl ? `<a href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer" class="ledger-link" style="margin-right:0.75rem;">Live Site ↗</a>` : ''}
          ${repoUrl ? `<a href="${esc(repoUrl)}" target="_blank" rel="noopener noreferrer" class="ledger-link">Source ↗</a>` : ''}
          ${!liveUrl && !repoUrl ? '<span style="color:var(--ink-tertiary);">Internal / Local</span>' : ''}
        </span>
      </div>
    `;

    const coverSrc = resolveAsset(project.cover_image || 'uploads/project_blindspot_cover.svg');
    document.getElementById('caseCover').innerHTML = `<img src="${esc(coverSrc)}" alt="${esc(project.title)}">`;

    document.getElementById('caseSidebar').innerHTML = `
      <div>
        <span class="meta-cell-label">Technologies</span>
        <div class="tag-list" style="margin-top:0.65rem;">
          ${(project.tech_stack || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
        </div>
      </div>
      ${
        liveUrl || repoUrl
          ? `<div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${liveUrl ? `<a href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Visit Live Project ↗</a>` : ''}
              ${repoUrl ? `<a href="${esc(repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">View Repository ↗</a>` : ''}
            </div>`
          : ''
      }
    `;

    document.getElementById('caseProse').innerHTML = renderMarkdown(project.content);

    const gallery = project.gallery || [];
    document.getElementById('caseGallery').innerHTML = gallery
      .map((img) => `<img src="${esc(resolveAsset(img))}" alt="${esc(project.title)} screenshot" loading="lazy">`)
      .join('');

    if (nextProject) {
      document.getElementById('nextProjectWrap').innerHTML = `
        <a href="/project?slug=${encodeURIComponent(nextProject.slug)}" class="next-project">
          <div>
            <span class="meta-cell-label">${esc(copy.case_next_kicker || 'Next Case Study')}</span>
            <div class="section-title" style="font-size:var(--text-2xl);">${esc(nextProject.title)}</div>
          </div>
          <span class="btn btn-ghost">${esc(copy.case_next_cta || 'Read Next →')}</span>
        </a>
      `;
    }
  }

  boot();
})();
