/* ==========================================================================
   ALI HASSAN SALI — Glinto Scroll-Storytelling Engine (Pure Vanilla ES6+)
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
    return /^(https?:\/\/|\/|data:)/i.test(p) ? p : `/${p}`;
  }

  function safeUrl(url) {
    const u = String(url || '').trim();
    return /^(https?:\/\/|mailto:|\/)/i.test(u) ? u : '';
  }

  // 1. Live Clock + Theme Toggle + Mobile Menu + Mascot Eyes
  function initChrome() {
    // Live Clock (Manila / PHT)
    const clockEl = document.querySelector('[data-live-clock]');
    const updateClock = () => {
      if (!clockEl) return;
      const now = new Date();
      const str = now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      clockEl.textContent = `${str} LOCAL`;
    };
    updateClock();
    setInterval(updateClock, 15000);

    // Light / Dark Theme Toggle (defaults to Glinto #101114 dark)
    const themeBtn = document.querySelector('[data-theme-toggle]');
    const savedTheme = localStorage.getItem('ahs_theme') || 'dark';
    const applyTheme = (t) => {
      document.documentElement.setAttribute('data-theme', t);
      if (themeBtn) themeBtn.textContent = t === 'light' ? '☾' : '☀';
    };
    applyTheme(savedTheme);
    themeBtn?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      localStorage.setItem('ahs_theme', next);
      applyTheme(next);
    });

    // Mobile Nav
    const menuBtn = document.querySelector('[data-menu-toggle]');
    const nav = document.querySelector('[data-site-nav]');
    if (menuBtn && nav) {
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

    // Subtle Mouse-Tracking Eyes on Floating Glinto Contact Orb
    const orb = document.querySelector('[data-floating-orb]');
    const eyes = Array.from(document.querySelectorAll('[data-orb-eye]'));
    if (orb && eyes.length && !reducedMotion) {
      window.addEventListener(
        'mousemove',
        (e) => {
          const rect = orb.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = clamp((e.clientX - cx) / 260, -1, 1) * 4;
          const dy = clamp((e.clientY - cy) / 260, -1, 1) * 4;
          eyes.forEach((eye) => {
            eye.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
          });
        },
        { passive: true }
      );
    }
  }

  // 2. Render CMS Data into Glinto Layout
  function renderPortfolio(data) {
    const profile = data.site_profile || {};
    const projects = data.projects || [];
    const achievements = data.achievements || [];
    const experiences = data.experiences || [];
    const skillGroups = data.skill_groups || [];
    const copy = profile.site_copy || {};

    const displayName = profile.display_name || 'ALI HASSAN SALI';
    const profileImg = resolveAsset(profile.profile_image || 'assets/images/profile_pic.jpg');
    const email = profile.email || 'alihassansa@gmail.com';

    document.title = `${displayName} — Portfolio`;

    // Bind all 35 editable site_copy strings
    document.querySelectorAll('[data-copy]').forEach((el) => {
      const k = el.getAttribute('data-copy');
      if (k && typeof copy[k] === 'string' && copy[k].trim() !== '') {
        el.textContent = copy[k];
      }
    });

    // Brand wordmark
    document.querySelectorAll('[data-brand-name]').forEach((el) => {
      el.textContent = displayName;
    });

    const wordmarkEl = document.querySelector('[data-hero-wordmark]');
    if (wordmarkEl) {
      const parts = displayName.trim().split(/\s+/);
      const line1 = parts.length > 2 ? parts.slice(0, 2).join(' ') : parts[0] || displayName;
      const line2 = parts.length > 2 ? parts.slice(2).join(' ') : parts.slice(1).join(' ');
      wordmarkEl.innerHTML = line2
        ? `<span class="hero-line-mask"><span class="hero-line hero-line-1">${esc(line1)}</span></span>
           <span class="hero-line-mask"><span class="hero-line hero-line-2">${esc(line2)}</span></span>`
        : `<span class="hero-line-mask"><span class="hero-line hero-line-1">${esc(line1)}</span></span>`;
    }

    const headlineEl = document.querySelector('[data-hero-headline]');
    if (headlineEl && profile.hero_headline) headlineEl.textContent = profile.hero_headline;

    document.querySelectorAll('[data-profile-img]').forEach((img) => {
      img.src = profileImg;
      img.alt = `${displayName} portrait`;
    });

    const statusLabel = document.querySelector('[data-status-label]');
    const statusDot = document.querySelector('[data-status-dot]');
    if (statusLabel) statusLabel.textContent = profile.availability_label || 'Open to work';
    if (statusDot) statusDot.classList.toggle('is-offline', !Number(profile.availability_open));

    const bioEl = document.querySelector('[data-portrait-bio]');
    if (bioEl && profile.bio) bioEl.textContent = profile.bio;

    const locEl = document.querySelector('[data-portrait-location]');
    if (locEl) locEl.textContent = profile.location || 'Philippines';

    // Contact & Footer
    const emailBtn = document.querySelector('[data-contact-email]');
    if (emailBtn && email) {
      emailBtn.href = `mailto:${email}`;
      emailBtn.textContent = `${email} →`;
    }
    const footerEmail = document.querySelector('[data-footer-email]');
    if (footerEmail) footerEmail.textContent = email;

    const copyBtn = document.querySelector('[data-copy-email]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(email);
          copyBtn.textContent = 'copied!';
          setTimeout(() => (copyBtn.textContent = 'copy'), 1800);
        } catch {
          window.location.href = `mailto:${email}`;
        }
      });
    }

    const socialsEl = document.querySelector('[data-social-links]');
    if (socialsEl) {
      const links = [];
      if (safeUrl(profile.github_url)) links.push(`<a href="${esc(profile.github_url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
      if (safeUrl(profile.linkedin_url)) links.push(`<a href="${esc(profile.linkedin_url)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>`);
      if (safeUrl(profile.resume_url)) links.push(`<a href="${esc(profile.resume_url)}" target="_blank" rel="noopener noreferrer">Resume ↗</a>`);
      socialsEl.innerHTML = links.join('') || '<a href="#contact">Email ↗</a>';
    }

    const footerCopy = document.querySelector('[data-footer-copy]');
    if (footerCopy) {
      const credit = copy.footer_credit || 'Built with Vanilla CSS & Turso SQLite.';
      footerCopy.textContent = `© ${new Date().getFullYear()} ${displayName}. ${credit}`;
    }

    // Hero Pale-Lime Marquee (duplicated seamlessly for infinite scroll)
    const marqueeTrack = document.querySelector('[data-marquee-track]');
    if (marqueeTrack) {
      const verbs = ['Plan it', 'Build it', 'Sense it', 'Ship it'];
      const items = (skillGroups.length ? skillGroups : [{ title: 'Engineering' }]).map((g, i) => {
        const v = verbs[i % verbs.length];
        return `<span class="marquee-item"><span>${esc(v)}</span><strong>${esc(g.title)}</strong></span>`;
      });
      const single = items.join('');
      marqueeTrack.innerHTML = single + single + single + single;
    }

    // Chapter 2: Glinto Pinned 4-Stage Capabilities
    const slidesWrap = document.querySelector('[data-pillars-slides]');
    const barWrap = document.querySelector('[data-pillars-bar]');
    const floatLeftImg = document.querySelector('[data-float-left] img');
    const floatRightImg = document.querySelector('[data-float-right] img');
    if (projects[0]?.cover_image && floatLeftImg) floatLeftImg.src = resolveAsset(projects[0].cover_image);
    if (projects[1]?.cover_image && floatRightImg) floatRightImg.src = resolveAsset(projects[1].cover_image);

    if (slidesWrap && barWrap && skillGroups.length) {
      const verbs = ['Plan it', 'Build it', 'Sense it', 'Ship it'];
      slidesWrap.innerHTML = skillGroups
        .map(
          (g, i) => `
          <article class="pillar-slide ${i === 0 ? 'is-active' : ''}" data-pillar-slide="${i}">
            <p class="pillar-eyebrow">${esc(verbs[i % verbs.length])}</p>
            <h2 class="pillar-title">${esc(g.title)}</h2>
            <ul class="pillar-skills-stack">
              ${(g.skills || []).slice(0, 5).map((s) => `<li>${esc(s)}</li>`).join('')}
            </ul>
            <span class="pillar-dot" aria-hidden="true"></span>
            <p class="pillar-desc">${esc(g.description)}</p>
          </article>`
        )
        .join('');

      barWrap.innerHTML = skillGroups
        .map(
          (g, i) => `
          <button type="button" class="pillar-bar-seg ${i === 0 ? 'is-active' : ''}" data-pillar-step="${i}">
            <strong>${esc(g.title)}</strong>
            <span>${esc(verbs[i % verbs.length])}</span>
          </button>`
        )
        .join('');
    }

    // Chapter 3: Horizontal Pale-Lime Cards (Achievements + Key Milestones)
    const cardsTrack = document.querySelector('[data-hscroll-cards]');
    if (cardsTrack) {
      const proofLabel = copy.achievements_proof_label || 'Proof ↗';
      const cardData = [
        ...achievements.map((a) => ({
          title: a.title,
          body: a.description,
          meta: `${a.year} · ${a.issuer}`,
          link: safeUrl(a.proof_url),
        })),
        ...experiences.map((e) => ({
          title: `${e.role} — ${e.organization}`,
          body: e.summary,
          meta: e.period,
          link: '',
        })),
      ];
      cardsTrack.innerHTML = cardData
        .map(
          (c, i) => `
          <article class="glinto-lime-card">
            <div class="lime-card-head">
              <span class="lime-card-num">${String(i + 1).padStart(2, '0')}</span>
              <h3 class="lime-card-title">${esc(c.title)}</h3>
            </div>
            <p class="lime-card-body">${esc(c.body)}</p>
            <div class="lime-card-meta">
              <span>${esc(c.meta)}</span>
              ${c.link ? `<a href="${esc(c.link)}" target="_blank" rel="noopener noreferrer" class="lime-card-link">${esc(proofLabel)}</a>` : ''}
            </div>
          </article>`
        )
        .join('');
    }

    // Chapter 4: Selected Work Showcases
    const categories = [...new Set(projects.map((p) => (p.category || '').trim()).filter(Boolean))];
    const filterAllLabel = copy.work_filter_all || 'All';
    const filterBar = document.querySelector('[data-filter-bar]');
    if (filterBar) {
      filterBar.innerHTML =
        categories.length > 1
          ? [
              `<button class="filter-btn is-active" type="button" data-filter-btn="all">${esc(filterAllLabel)} (${projects.length})</button>`,
              ...categories.map(
                (cat) => `<button class="filter-btn" type="button" data-filter-btn="${esc(cat)}">${esc(cat)}</button>`
              ),
            ].join('')
          : '';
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
                  <a href="${href}" class="underlined-link" style="font-size:0.98rem;">${esc(cardCta)}</a>
                </div>
              </div>
            </article>`;
        })
        .join('');
    }

    // Chapter 5: Experience Accordion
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
          </article>`
        )
        .join('');
    }
  }

  // 3. Scroll-Scrubbed Choreography (Pure Vanilla rAF)
  function initScrollChoreography() {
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

    // Pinned 4-stage capabilities
    const pillarsTrack = document.querySelector('[data-pillars-track]');
    const pillarBtns = Array.from(document.querySelectorAll('[data-pillar-step]'));
    const pillarSlides = Array.from(document.querySelectorAll('[data-pillar-slide]'));
    const floatLeft = document.querySelector('[data-float-left]');
    const floatRight = document.querySelector('[data-float-right]');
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
              pillarsTrack.offsetTop + (idx / Math.max(1, pillarBtns.length - 1)) * scrollable * 0.9;
            window.scrollTo({ top: targetY, behavior: 'smooth' });
          }
        }
      });
    });

    const progressEl = document.querySelector('[data-scroll-progress]');
    const headerEl = document.querySelector('[data-site-header]');
    const heroStage = document.querySelector('[data-hero-stage]');
    const heroInner = document.querySelector('[data-hero-inner]');
    const hscrollTrack = document.querySelector('[data-hscroll-track]');
    const hscrollCards = document.querySelector('[data-hscroll-cards]');
    const parallaxImgs = Array.from(document.querySelectorAll('[data-parallax-img]'));

    let ticking = false;
    function tick() {
      ticking = false;
      const scrollY = window.scrollY;
      const vh = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight - vh;

      if (progressEl && docHeight > 0) {
        progressEl.style.transform = `scaleX(${clamp(scrollY / docHeight)})`;
      }

      // Show brand wordmark in header once scrolled past Hero wordmark
      if (headerEl) {
        headerEl.classList.toggle('show-brand', scrollY > 260);
      }

      if (reducedMotion || window.innerWidth <= 820) return;

      // Hero gentle depth fade on scroll
      if (heroStage && heroInner) {
        const p = clamp(scrollY / Math.max(1, heroStage.offsetHeight));
        heroInner.style.transform = `translateY(${p * 36}px)`;
        heroInner.style.opacity = String(clamp(1 - p * 1.1, 0.2, 1));
      }

      // Chapter 2: Pinned 4-stage capabilities + opposing floating image parallax
      if (pillarsTrack && pillarBtns.length) {
        const rect = pillarsTrack.getBoundingClientRect();
        const scrollable = Math.max(1, pillarsTrack.offsetHeight - vh);
        const progress = clamp(-rect.top / scrollable);
        const idx = Math.min(pillarBtns.length - 1, Math.floor(progress * pillarBtns.length));
        setActivePillar(idx);

        if (floatLeft) floatLeft.style.transform = `translateY(${(0.5 - progress) * 140}px)`;
        if (floatRight) floatRight.style.transform = `translateY(${(progress - 0.5) * 140}px)`;
      }

      // Chapter 3: Horizontal scroll-scrubbed pale-lime cards
      if (hscrollTrack && hscrollCards) {
        const rect = hscrollTrack.getBoundingClientRect();
        const scrollable = Math.max(1, hscrollTrack.offsetHeight - vh);
        const progress = clamp(-rect.top / scrollable);
        const overflow = Math.max(0, hscrollCards.scrollWidth - hscrollCards.parentElement.clientWidth);
        hscrollCards.style.transform = `translateX(${-progress * overflow}px)`;
      }

      // Chapter 4: Project image parallax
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
        window.requestAnimationFrame(tick);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    tick();

    // IntersectionObserver reveals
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
          { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
        );
        reveals.forEach((el) => observer.observe(el));
      }
    }
  }

  async function boot() {
    initChrome();
    try {
      const res = await fetch('/api/portfolio');
      const json = await res.json();
      if (json.ok && json.data) {
        renderPortfolio(json.data);
      }
    } catch (err) {
      console.error('Failed to load portfolio data:', err);
    }
    initScrollChoreography();
  }

  boot();
})();
