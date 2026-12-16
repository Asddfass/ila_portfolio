/* ==========================================================================
   ALI HASSAN SALI — Glinto Scroll-Storytelling Engine (Vercel Serverless API)
   Pure Vanilla ES6+ — Zero Frameworks
   ========================================================================== */

(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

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
    if (/^(https?:\/\/|\/|data:)/i.test(p)) return p;
    return `/${p}`;
  }

  function safeUrl(url) {
    const u = String(url || '').trim();
    return /^(https?:\/\/|mailto:|\/)/i.test(u) ? u : '';
  }

  function initMobileNav() {
    const menuBtn = document.querySelector('[data-menu-toggle]');
    const nav = document.querySelector('[data-site-nav]');
    if (!menuBtn || !nav) return;
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function renderPortfolio(data) {
    const profile = data.site_profile || {};
    const projects = data.projects || [];
    const achievements = data.achievements || [];
    const experiences = data.experiences || [];
    const skillGroups = data.skill_groups || [];

    const displayName = profile.display_name || 'ALI HASSAN SALI';
    const profileImg = resolveAsset(profile.profile_image || 'assets/images/profile_pic.jpg');
    const email = profile.email || 'alihassansa@gmail.com';
    const copy = profile.site_copy || {};

    // Bind every [data-copy="key"] element on the page
    document.querySelectorAll('[data-copy]').forEach((el) => {
      const k = el.getAttribute('data-copy');
      if (k && typeof copy[k] === 'string' && copy[k].trim() !== '') {
        el.textContent = copy[k];
      }
    });

    document.title = `${displayName} — Portfolio`;

    document.querySelectorAll('[data-brand-name], [data-portrait-name]').forEach((el) => {
      el.textContent = displayName;
    });
    document.querySelectorAll('[data-profile-img]').forEach((img) => {
      img.src = profileImg;
      img.alt = `${displayName} portrait`;
    });

    const roleEl = document.querySelector('[data-role-title]');
    if (roleEl && profile.role_title) roleEl.textContent = profile.role_title;

    const headlineEl = document.querySelector('[data-hero-headline]');
    if (headlineEl && profile.hero_headline) {
      const words = profile.hero_headline.trim().split(/\s+/);
      const chunk = Math.max(1, Math.ceil(words.length / 3));
      const lines = [];
      for (let i = 0; i < words.length; i += chunk) {
        lines.push(words.slice(i, i + chunk).join(' '));
      }
      headlineEl.innerHTML = lines
        .map(
          (line, idx) =>
            `<span class="hero-line-mask"><span class="hero-line hero-line-${idx + 1}">${esc(line)}</span></span>`
        )
        .join('');
    }

    const subEl = document.querySelector('[data-hero-subcopy]');
    if (subEl && profile.hero_subcopy) subEl.textContent = profile.hero_subcopy;

    const locEl = document.querySelector('[data-portrait-location]');
    if (locEl) locEl.textContent = profile.location || 'Philippines';

    const statusLabel = document.querySelector('[data-status-label]');
    const statusDot = document.querySelector('[data-status-dot]');
    if (statusLabel) statusLabel.textContent = profile.availability_label || 'Open to work';
    if (statusDot) statusDot.classList.toggle('is-offline', !Number(profile.availability_open));

    const heroCounts = document.querySelector('[data-hero-counts]');
    if (heroCounts) {
      heroCounts.textContent = `${projects.length} Selected Case Studies · ${achievements.length} Milestones`;
    }

    const manifestoEl = document.querySelector('[data-scrub-manifesto]');
    if (manifestoEl && profile.bio) {
      manifestoEl.textContent = profile.bio;
    }

    const metricProj = document.querySelector('[data-metric-projects]');
    if (metricProj) metricProj.textContent = `${projects.length} Case Studies`;
    const metricExp = document.querySelector('[data-metric-exp]');
    if (metricExp) metricExp.textContent = `${experiences.length} Core Chapters`;
    const metricStatus = document.querySelector('[data-metric-status]');
    if (metricStatus) metricStatus.textContent = profile.availability_label || 'Active';

    const bioEl = document.querySelector('[data-portrait-bio]');
    if (bioEl) bioEl.textContent = profile.bio || '';

    // Contact & Socials
    const emailBtn = document.querySelector('[data-contact-email]');
    if (emailBtn && email) {
      emailBtn.href = `mailto:${email}`;
      emailBtn.textContent = `${email} →`;
    }
    const socialsEl = document.querySelector('[data-social-links]');
    if (socialsEl) {
      const links = [];
      if (safeUrl(profile.github_url)) links.push(`<a href="${esc(profile.github_url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
      if (safeUrl(profile.linkedin_url)) links.push(`<a href="${esc(profile.linkedin_url)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`);
      if (safeUrl(profile.resume_url)) links.push(`<a href="${esc(profile.resume_url)}" target="_blank" rel="noopener noreferrer">Resume ↗</a>`);
      socialsEl.innerHTML = links.join('');
    }
    const footerCopy = document.querySelector('[data-footer-copy]');
    if (footerCopy) {
      const credit = copy.footer_credit || 'Built with Vanilla CSS & Turso SQLite.';
      footerCopy.textContent = `© ${new Date().getFullYear()} ${displayName}. ${credit}`;
    }

    // Chapter 3: Capability Pillars
    const pillarsNav = document.querySelector('[data-pillars-nav]');
    const pillarsSlides = document.querySelector('[data-pillars-slides]');
    if (pillarsNav && pillarsSlides && skillGroups.length) {
      pillarsNav.innerHTML = skillGroups
        .map(
          (g, i) => `
          <button type="button" class="pillar-step-btn ${i === 0 ? 'is-active' : ''}" data-pillar-step="${i}">
            <span class="pillar-step-num">0${i + 1}</span>
            <span class="pillar-step-title">${esc(g.title)}</span>
          </button>`
        )
        .join('');

      pillarsSlides.innerHTML = skillGroups
        .map(
          (g, i) => `
          <article class="pillar-slide ${i === 0 ? 'is-active' : ''}" data-pillar-slide="${i}">
            <span class="pillar-slide-index">PILLAR 0${i + 1} / 0${skillGroups.length}</span>
            <h3 class="pillar-slide-heading">${esc(g.title)}</h3>
            <p class="pillar-slide-desc">${esc(g.description)}</p>
            <div class="pillar-skill-tags">
              ${(g.skills || []).map((s) => `<span class="pillar-tag">${esc(s)}</span>`).join('')}
            </div>
          </article>`
        )
        .join('');
    }

    // Chapter 4: Projects + Category Filters
    const categories = [...new Set(projects.map((p) => (p.category || '').trim()).filter(Boolean))];
    const filterAllLabel = copy.work_filter_all || 'All';
    const filterBar = document.querySelector('[data-filter-bar]');
    if (filterBar) {
      if (categories.length > 1) {
        filterBar.innerHTML = [
          `<button class="filter-btn is-active" type="button" data-filter-btn="all">${esc(filterAllLabel)} (${projects.length})</button>`,
          ...categories.map(
            (cat) => `<button class="filter-btn" type="button" data-filter-btn="${esc(cat)}">${esc(cat)}</button>`
          ),
        ].join('');
      } else {
        filterBar.innerHTML = '';
      }
    }

    const hoverPill = copy.work_hover_pill || 'Read Case Study ↗';
    const cardCta = copy.work_card_cta || 'Explore Case Study →';
    const showcaseList = document.querySelector('[data-showcase-list]');
    if (showcaseList) {
      showcaseList.innerHTML = projects
        .map((p, idx) => {
          const cover = resolveAsset(p.cover_image || 'uploads/project_blindspot_cover.svg');
          const href = `/project?slug=${encodeURIComponent(p.slug)}`;
          return `
            <article class="showcase-card ${idx % 2 === 1 ? 'is-reversed' : ''} reveal" data-project-card data-category="${esc(p.category)}">
              <a href="${href}" class="showcase-media" aria-label="Open case study: ${esc(p.title)}">
                <img src="${esc(cover)}" alt="${esc(p.title)}" loading="lazy" data-parallax-img>
                <span class="showcase-hover-pill">${esc(hoverPill)}</span>
              </a>
              <div class="showcase-info">
                <div class="showcase-index">
                  <span>0${idx + 1} · ${esc(p.category)}</span>
                  <span>${esc(p.year)}</span>
                </div>
                <h3 class="showcase-title"><a href="${href}">${esc(p.title)}</a></h3>
                ${p.role ? `<div class="showcase-role">${esc(p.role)}</div>` : ''}
                <p class="showcase-summary">${esc(p.summary)}</p>
                ${
                  (p.tech_stack || []).length
                    ? `<div class="tag-list">${p.tech_stack
                        .slice(0, 6)
                        .map((t) => `<span class="tag">${esc(t)}</span>`)
                        .join('')}</div>`
                    : ''
                }
                <div style="padding-top: 0.4rem;">
                  <a href="${href}" class="btn btn-ghost">${esc(cardCta)}</a>
                </div>
              </div>
            </article>
          `;
        })
        .join('');
    }

    // Chapter 5: Achievements & Experiences
    const proofLabel = copy.achievements_proof_label || 'Proof ↗';
    const achList = document.querySelector('[data-achievements-list]');
    if (achList) {
      achList.innerHTML = achievements
        .map((a) => {
          const proof = safeUrl(a.proof_url);
          return `
            <article class="ledger-row reveal">
              <div class="ledger-year">${esc(a.year)}</div>
              <div>
                <h3 class="ledger-title">${esc(a.title)}</h3>
                ${a.description ? `<p class="ledger-desc">${esc(a.description)}</p>` : ''}
                <span class="ledger-issuer">${esc(a.issuer)} · ${esc(a.category)}</span>
              </div>
              <div>
                ${proof ? `<a href="${esc(proof)}" target="_blank" rel="noopener noreferrer" class="ledger-link">${esc(proofLabel)}</a>` : ''}
              </div>
            </article>
          `;
        })
        .join('');
    }

    const expList = document.querySelector('[data-experiences-list]');
    if (expList) {
      expList.innerHTML = experiences
        .map(
          (exp, i) => `
          <article class="exp-item ${i === 0 ? 'is-open' : ''} reveal" data-exp-item>
            <button class="exp-trigger" type="button" data-exp-trigger aria-expanded="${i === 0 ? 'true' : 'false'}">
              <span class="exp-period">${esc(exp.period)}</span>
              <span class="exp-heading">
                <span class="exp-role">${esc(exp.role)}</span>
                <span class="exp-org">— ${esc(exp.organization)}</span>
              </span>
              <span class="exp-icon" aria-hidden="true">+</span>
            </button>
            <div class="exp-body">
              ${exp.summary ? `<p class="exp-summary">${esc(exp.summary)}</p>` : ''}
              ${
                (exp.highlights || []).length
                  ? `<ul class="exp-highlights">${exp.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`
                  : ''
              }
            </div>
          </article>
        `
        )
        .join('');
    }
  }

  function initInteractiveBehaviors() {
    // Filter tabs
    const filterBtns = document.querySelectorAll('[data-filter-btn]');
    const projectCards = document.querySelectorAll('[data-project-card]');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.filterBtn;
        filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        projectCards.forEach((card) => {
          const match = category === 'all' || card.dataset.category === category;
          card.classList.toggle('is-hidden', !match);
          if (match) card.classList.add('is-visible');
        });
      });
    });

    // Experience accordions
    document.querySelectorAll('[data-exp-trigger]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('[data-exp-item]');
        if (!item) return;
        const isOpen = item.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    });

    // Word-by-word scrubbed manifesto
    const manifestoEl = document.querySelector('[data-scrub-manifesto]');
    let scrubWords = [];
    if (manifestoEl) {
      const words = manifestoEl.textContent.trim().split(/\s+/);
      manifestoEl.innerHTML = words.map((w) => `<span class="scrub-word">${esc(w)}</span>`).join(' ');
      scrubWords = Array.from(manifestoEl.querySelectorAll('.scrub-word'));
      if (reducedMotion) scrubWords.forEach((w) => w.classList.add('is-lit'));
    }

    // Pinned 4-stage capabilities
    const pillarsTrack = document.querySelector('[data-pillars-track]');
    const pillarBtns = Array.from(document.querySelectorAll('[data-pillar-step]'));
    const pillarSlides = Array.from(document.querySelectorAll('[data-pillar-slide]'));
    let activePillar = 0;

    function setActivePillar(idx) {
      if (idx === activePillar || idx < 0 || idx >= pillarBtns.length) return;
      activePillar = idx;
      pillarBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
      pillarSlides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    }

    pillarBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        setActivePillar(idx);
        if (pillarsTrack && window.innerWidth > 820 && !reducedMotion) {
          const scrollable = pillarsTrack.offsetHeight - window.innerHeight;
          if (scrollable > 0) {
            const targetY =
              pillarsTrack.offsetTop + (idx / Math.max(1, pillarBtns.length - 1)) * scrollable * 0.92;
            window.scrollTo({ top: targetY, behavior: 'smooth' });
          }
        }
      });
    });

    // rAF scroll choreography
    const progressEl = document.querySelector('[data-scroll-progress]');
    const headerEl = document.querySelector('[data-site-header]');
    const heroStage = document.querySelector('[data-hero-stage]');
    const heroInner = document.querySelector('[data-hero-inner]');
    const heroPortrait = document.querySelector('[data-hero-portrait]');
    const storyTrack = document.querySelector('[data-story-track]');
    const storyFill = document.querySelector('[data-story-fill]');
    const parallaxImgs = Array.from(document.querySelectorAll('[data-parallax-img]'));

    let ticking = false;
    function updateScrollChoreography() {
      ticking = false;
      const scrollY = window.scrollY;
      const vh = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight - vh;

      if (progressEl && docHeight > 0) {
        progressEl.style.transform = `scaleX(${clamp(scrollY / docHeight)})`;
      }

      if (headerEl && heroStage) {
        const heroBottom = heroStage.offsetTop + heroStage.offsetHeight - 80;
        const inPillars = pillarsTrack
          ? scrollY + 72 >= pillarsTrack.offsetTop &&
            scrollY + 72 < pillarsTrack.offsetTop + pillarsTrack.offsetHeight
          : false;
        headerEl.classList.toggle('is-light', !(scrollY < heroBottom || inPillars));
      }

      if (reducedMotion || window.innerWidth <= 820) return;

      if (heroStage && heroInner) {
        const p = clamp(scrollY / Math.max(1, heroStage.offsetHeight));
        heroInner.style.transform = `translateY(${p * 46}px) scale(${1 - p * 0.04})`;
        heroInner.style.opacity = String(clamp(1 - p * 1.15, 0.15, 1));
        if (heroPortrait) heroPortrait.style.transform = `translateY(${p * -28}px)`;
      }

      if (storyTrack && scrubWords.length) {
        const rect = storyTrack.getBoundingClientRect();
        const scrollable = Math.max(1, storyTrack.offsetHeight - vh);
        const progress = clamp(-rect.top / scrollable);
        if (storyFill) storyFill.style.transform = `scaleX(${progress})`;
        const litCount = Math.floor(progress * (scrubWords.length + 2));
        scrubWords.forEach((word, i) => word.classList.toggle('is-lit', i <= litCount));
      }

      if (pillarsTrack && pillarBtns.length) {
        const rect = pillarsTrack.getBoundingClientRect();
        const scrollable = Math.max(1, pillarsTrack.offsetHeight - vh);
        const progress = clamp(-rect.top / scrollable);
        const idx = Math.min(pillarBtns.length - 1, Math.floor(progress * pillarBtns.length));
        setActivePillar(idx);
      }

      parallaxImgs.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        const ratio = clamp((vh - rect.top) / (vh + rect.height));
        const offset = (ratio - 0.5) * 14;
        img.style.transform = `translateY(${(-8 + offset).toFixed(2)}%) scale(1.03)`;
      });
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollChoreography);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateScrollChoreography();

    const reveals = document.querySelectorAll('.reveal');
    if (reveals.length) {
      if (reducedMotion || !('IntersectionObserver' in window)) {
        reveals.forEach((el) => el.classList.add('is-visible'));
      } else {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
        );
        reveals.forEach((el) => observer.observe(el));
      }
    }
  }

  async function boot() {
    initMobileNav();
    try {
      const res = await fetch('/api/portfolio');
      const json = await res.json();
      if (json.ok && json.data) {
        renderPortfolio(json.data);
      }
    } catch (err) {
      console.error('Failed to load portfolio data:', err);
    }
    initInteractiveBehaviors();
  }

  boot();
})();
