(() => {
  const projects = [
    {
      slot: 'cvent',
      href: '/smarteye',
      badge: 'SmartEye & PMSP',
      badgeBg: '#006ae1',
      highlightBg: 'rgba(0, 106, 225, 0.15)',
      title: 'SmartEye · Muralha Paulista',
      highlight: 'Videomonitoramento Tático e Reconhecimento Facial',
      role: 'Desenvolvedor Front-End @ HEX360',
      note: '・Em operação na PMSP',
      video: null,
      poster: '/assets/projects/smarteye-cover.webp',
      posterPos: 'center center'
    },
    {
      slot: 'stardog',
      href: '/skyviewer',
      badge: 'Geoint & Inteligência 3D',
      badgeBg: '#4c23d8',
      highlightBg: 'rgba(76, 35, 216, 0.15)',
      title: 'Skyviewer · Monitoramento Territorial',
      highlight: 'com Mapbox 3D e Análise Espacial',
      role: 'Desenvolvedor Front-End @ HEX360',
      note: '・Entregue em produção',
      video: '/assets/projects/skyviewer.mp4',
      poster: '/assets/projects/skyviewer.webp'
    },
    {
      slot: 'snoozefest',
      href: '/cozybed',
      badge: 'E-commerce & Brand Experience',
      badgeBg: '#e05a1b',
      highlightBg: 'rgba(224, 90, 27, 0.15)',
      title: 'Cozybed · Loja Virtual Imersiva',
      highlight: 'e Customizador 3D de Roupa de Cama',
      role: 'Desenvolvedor Front-End @ Cozybed',
      note: '・Tema Shopify Customizado',
      video: '/assets/projects/cozybed.mp4',
      poster: '/assets/projects/cozybed.webp'
    },
    {
      slot: 'dishcovery',
      href: '/vertice-agro',
      badge: 'AgTech & Crédito Rural',
      badgeBg: '#0d8a4e',
      highlightBg: 'rgba(13, 138, 78, 0.15)',
      title: 'Vértice Agro · Crédito Rural',
      highlight: 'Consulta Fundiária, Agrocheck e Mapas CAR',
      role: 'Desenvolvedor Front-End @ Vértice Agro',
      note: '・Dossiê, Mapbox CAR, Contatos & CPRs',
      video: null,
      poster: '/assets/projects/vertice-agro-v5-home.webp',
      posterPos: 'center top'
    },
    {
      slot: 'sonddar',
      href: '/sonddar',
      badge: 'Rastreamento & Performance',
      badgeBg: '#0087CD',
      highlightBg: 'rgba(0, 135, 205, 0.15)',
      title: 'Sonddar Sat · Rastreamento Veicular',
      highlight: 'Site com PageSpeed 100/100',
      role: 'Desenvolvedor Front-End @ Sonddar Sat',
      note: '・LCP 0,9s · CLS zero',
      video: null,
      poster: '/assets/projects/sonddar-cover.webp',
      posterPos: 'center top'
    },
    {
      slot: 'frotaviva',
      href: '/frotaviva',
      badge: 'Painel de rastreamento · Vue 3 + TypeScript',
      badgeBg: '#0087CD',
      highlightBg: 'rgba(0, 135, 205, 0.15)',
      title: 'FrotaViva',
      highlight: 'Telemetria e Rastreamento Veicular no DF',
      role: 'Desenvolvedor Front-End · Portfólio',
      note: '・24 veículos sobre vias reais do DF · 24 testes',
      video: null,
      poster: '/assets/projects/frotaviva-cover.webp',
      posterPos: 'center top'
    },
    {
      slot: 'auditor-seo',
      href: '/auditor-seo',
      badge: 'Auditoria SEO & CWV · Vue 3 + TypeScript',
      badgeBg: '#18181B',
      highlightBg: 'rgba(24, 24, 27, 0.10)',
      title: 'Auditor de Site',
      highlight: 'PageSpeed traduzido e concorrentes do nicho',
      role: 'Desenvolvedor Front-End · Portfólio',
      note: '・API PSI v5 · WhatsApp/PDF · 27 testes',
      video: null,
      poster: '/assets/projects/auditor-seo-cover.webp',
      posterPos: 'center top'
    },
    {
      slot: 'herisca',
      href: '/herisca',
      badge: 'SaaS white label · Vue 3 + TypeScript',
      badgeBg: '#C82362',
      highlightBg: 'rgba(200, 35, 98, 0.15)',
      title: 'Herisca',
      highlight: 'Agendamento para Tatuadores com Prévia no Corpo',
      role: 'Desenvolvedor Front-End · Produto próprio',
      note: '・Sistema no ar · 83 testes · prévia realista integrada',
      video: null,
      poster: '/assets/projects/herisca-cover.webp',
      posterPos: 'center top'
    }
  ];

  const bySlot = new Map(projects.map((p) => [p.slot, p]));
  const observedVideos = new WeakSet();

  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const videoObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const vid = entry.target;
          if (entry.isIntersecting) {
            const targetSrc = vid.dataset.mfSrc;
            if (targetSrc && (!vid.src || !vid.src.includes(targetSrc))) {
              vid.src = targetSrc;
              vid.preload = 'metadata';
              vid.load();
            }
            if (!prefersReducedMotion && vid.paused) vid.play().catch(() => {});
          } else if (!vid.paused) {
            vid.pause();
          }
        }
      }, { rootMargin: '200px 0px' })
    : null;

  // Intercept before Framer React handles clicks so standalone HTML routes load directly.
  const standaloneRouteRe = /^\/(about|smarteye|muralha-paulista|skyviewer|cozybed|vertice-agro|sonddar|frotaviva|auditor-seo|herisca|playground|habilidades)\/?$/;
  window.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('download')) return;

    const slot = link.getAttribute('data-framer-name') || '';
    const href = link.getAttribute('href') || '';
    const project = bySlot.get(slot) || projects.find(p => p.href === href || p.href === link.dataset.mfApplied);
    if (project) {
      event.stopImmediatePropagation();
      event.preventDefault();
      window.location.assign(project.href);
      return;
    }

    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    try {
      const targetUrl = new URL(href, location.href);
      if (targetUrl.origin === location.origin && standaloneRouteRe.test(targetUrl.pathname)) {
        event.stopImmediatePropagation();
        event.preventDefault();
        window.location.assign(targetUrl.pathname + targetUrl.search + targetUrl.hash);
      }
    } catch {}
  }, true);

  function applyProject(card, p) {
    card.dataset.mfApplied = p.href;
    if (card.getAttribute('href') !== p.href) {
      card.setAttribute('href', p.href);
    }

    const badge = card.querySelector('.framer-1wfgy2p h6, .framer-1vpehe2 h6, .framer-dd6atx h6');
    if (badge) {
      if (badge.textContent.trim() !== p.badge) badge.textContent = p.badge;
      card.querySelectorAll('.framer-1wfgy2p, .framer-1vpehe2').forEach((badgePill) => {
        if (badgePill.style.getPropertyValue('background-color') !== p.badgeBg) {
          badgePill.style.setProperty('background-color', p.badgeBg, 'important');
        }
      });
    }

    const h2 = card.querySelector('h2');
    if (h2) {
      const h2Container = h2.closest('[data-framer-component-type="RichTextContainer"]');
      if (h2Container && h2Container.style.getPropertyValue('--extracted-dpk8ag') !== p.badgeBg) {
        h2Container.style.setProperty('--extracted-dpk8ag', p.badgeBg);
      }
      if (h2.dataset.mfTitle !== p.href) {
        h2.innerHTML = `${p.title}<br class="framer-text"><mark class="framer-text" style="--framer-text-background-color:${p.highlightBg};background-color:${p.highlightBg} !important"><span class="framer-text" style="--framer-text-color:${p.badgeBg};color:${p.badgeBg} !important">${p.highlight}</span></mark>`;
        h2.dataset.mfTitle = p.href;
      }
      // Título + nota dividem uma linha flex: a nota é flex 0 0 auto com a
      // largura do texto sem quebra, então uma nota longa (ex.: Herisca,
      // 302px) espremia a coluna do título (flex 1 0 0) até ~1px no mobile,
      // renderizando uma letra por linha. Dar base mínima ao título,
      // permitir wrap da linha e shrink/quebra da nota mantém o título
      // horizontal; no desktop nada muda (título+nota já cabem na linha).
      const titleCol = h2Container && h2Container.parentElement;
      const titleRow = titleCol && titleCol.parentElement;
      if (titleCol && titleRow) {
        titleRow.style.setProperty('flex-wrap', 'wrap', 'important');
        titleCol.style.setProperty('flex', '1 1 240px', 'important');
        titleCol.style.setProperty('min-width', '0', 'important');
        Array.from(titleRow.children).forEach((sibling) => {
          if (sibling === titleCol) return;
          sibling.style.setProperty('flex', '0 1 auto', 'important');
          sibling.style.setProperty('min-width', '0', 'important');
          sibling.style.setProperty('max-width', '100%', 'important');
          sibling.querySelectorAll('h6').forEach((note) => {
            note.style.setProperty('overflow-wrap', 'break-word', 'important');
          });
        });
      }
    }

    const h6s = card.querySelectorAll('h6');
    h6s.forEach(h6 => {
      if ((badge && h6 === badge) || h6.closest('.framer-dd6atx, .framer-1wfgy2p, .framer-1vpehe2')) return;
      const text = h6.textContent.trim();
      if (text.includes('@') || text.includes('Designer') || text.includes('Desenvolvedor') || text.includes('Intern') || text.includes('Researcher') || text.includes('Developer')) {
        if (text !== p.role) h6.textContent = p.role;
        if (h6.style.getPropertyValue('--framer-text-color') !== p.badgeBg) {
          h6.style.setProperty('--framer-text-color', p.badgeBg);
          h6.style.setProperty('color', p.badgeBg, 'important');
        }
        const roleContainer = h6.closest('[data-framer-component-type="RichTextContainer"]');
        if (roleContainer && roleContainer.style.getPropertyValue('--extracted-1w1cjl5') !== p.badgeBg) {
          roleContainer.style.setProperty('--extracted-1w1cjl5', p.badgeBg);
          roleContainer.style.setProperty('--framer-text-color', p.badgeBg);
        }
      } else if (text.startsWith('・') || text.includes('Delivered') || text.includes('Handed') || text.includes('Project') || text.includes('Entregue') || text.includes('Tema') || text.includes('Plataforma') || text.includes('Design System') || text.includes('operação') || text.includes('Demo') || text.includes('Dashboard')) {
        if (text !== p.note) h6.textContent = p.note;
        if (h6.style.getPropertyValue('--framer-text-color') !== p.badgeBg) {
          h6.style.setProperty('--framer-text-color', p.badgeBg);
          h6.style.setProperty('color', p.badgeBg, 'important');
        }
        const noteContainer = h6.closest('[data-framer-component-type="RichTextContainer"]');
        if (noteContainer && noteContainer.style.getPropertyValue('--extracted-1w1cjl5') !== p.badgeBg) {
          noteContainer.style.setProperty('--extracted-1w1cjl5', p.badgeBg);
          noteContainer.style.setProperty('--framer-text-color', p.badgeBg);
        }
      }
    });

    const vid = card.querySelector('video');
    if (vid) {
      if (!vid.hasAttribute('width')) vid.setAttribute('width', '640');
      if (!vid.hasAttribute('height')) vid.setAttribute('height', '400');
      if (!vid.hasAttribute('loading')) vid.setAttribute('loading', 'lazy');
      if (p.video) {
        vid.autoplay = !prefersReducedMotion;
        vid.loop = true;
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'none';
        const expectedPoster = p.poster ? new URL(p.poster, location.origin).href : '';
        if (p.poster && vid.poster !== expectedPoster) {
          vid.poster = p.poster;
        }
        vid.dataset.mfSrc = p.video;
        if (videoObserver) {
          if (!observedVideos.has(vid)) {
            observedVideos.add(vid);
            videoObserver.observe(vid);
          }
        } else if (!vid.src || !vid.src.includes(p.video)) {
          vid.src = p.video;
          vid.preload = 'metadata';
          vid.load();
          if (!prefersReducedMotion) vid.play().catch(() => {});
        }
      } else if (p.poster) {
        vid.autoplay = false;
        vid.loop = false;
        vid.preload = 'none';
        vid.style.objectFit = 'cover';
        vid.style.objectPosition = p.posterPos || 'top center';
        vid.style.backgroundImage = `url("${p.poster}")`;
        vid.style.backgroundSize = 'cover';
        vid.style.backgroundPosition = p.posterPos || 'center center';
        vid.style.backgroundRepeat = 'no-repeat';
        const expectedBg = `url("${p.poster}")`;
        const applyCover = () => {
          if (vid.hasAttribute('src')) {
            vid.pause();
            vid.removeAttribute('src');
            vid.load();
          }
          if (vid.getAttribute('poster') !== p.poster) {
            vid.setAttribute('poster', p.poster);
          }
          if (!vid.style.backgroundImage.includes(p.poster)) {
            vid.style.backgroundImage = expectedBg;
            vid.style.backgroundSize = 'cover';
            vid.style.backgroundPosition = p.posterPos || 'center center';
            vid.style.backgroundRepeat = 'no-repeat';
          }
        };
        applyCover();
        // Keep the real cover locked even if Framer React re-renders <video> on scroll/hover (bounded to avoid loops).
        if (!vid.dataset.mfPosterLocked) {
          vid.dataset.mfPosterLocked = '1';
          let lockFixes = 0;
          const observeOpts = { attributes: true, attributeFilter: ['poster', 'style', 'src'] };
          const lockObserver = new MutationObserver(() => {
            if (++lockFixes > 12) {
              lockObserver.disconnect();
              return;
            }
            lockObserver.disconnect();
            applyCover();
            lockObserver.observe(vid, observeOpts);
          });
          lockObserver.observe(vid, observeOpts);
        }
      }
    }
  }


  function prepareClonedCard(root, slotName) {
    const a = root.matches && root.matches('a[data-framer-name]') ? root : root.querySelector('a[data-framer-name]');
    if (!a) return;
    a.setAttribute('data-framer-name', slotName);
    a.removeAttribute('data-mf-applied');
    const h2 = a.querySelector('h2');
    if (h2) delete h2.dataset.mfTitle;
  }

  // Inject extra portfolio cards (Sonddar, FrotaViva, Auditor de Site, Herisca) without squeezing existing 2-up rows.
  function ensureExtraCards() {
    const needSlots = ['sonddar', 'frotaviva', 'auditor-seo', 'herisca'];
    if (needSlots.every((s) => document.querySelector(`a[data-framer-name="${s}"]`))) return;

    const dishAnchor = document.querySelector('a[data-framer-name="dishcovery"]');
    const refAnchor = dishAnchor || document.querySelector('a[data-framer-name="snoozefest"]');
    if (!refAnchor) return;

    const cardWrap = refAnchor.closest('.framer-1b99l1z-container') || refAnchor.parentElement;
    const row = cardWrap && cardWrap.parentElement;
    if (!cardWrap || !row || !row.parentElement) return;

    const rowDir = window.getComputedStyle(row).flexDirection;
    if (rowDir === 'row' && dishAnchor) {
      const extraRows = [
        { key: '1', slots: ['sonddar', 'frotaviva'] },
        { key: '2', slots: ['auditor-seo', 'herisca'] },
      ];
      let insertAfterRow = row;
      for (const spec of extraRows) {
        const existingRow = row.parentElement.querySelector(`[data-mf-extra-row="${spec.key}"]`);
        if (existingRow) {
          insertAfterRow = existingRow;
          continue;
        }
        const clonedRow = row.cloneNode(true);
        clonedRow.dataset.mfExtraRow = spec.key;
        clonedRow.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
        clonedRow.querySelectorAll('[data-mf-poster-locked]').forEach((el) => el.removeAttribute('data-mf-poster-locked'));
        const slotAnchors = Array.from(clonedRow.querySelectorAll('a[data-framer-name]'));
        spec.slots.forEach((slotName, idx) => {
          if (slotAnchors[idx]) prepareClonedCard(slotAnchors[idx], slotName);
        });
        for (let i = spec.slots.length; i < slotAnchors.length; i++) {
          const emptySlotWrap = slotAnchors[i].closest('.framer-1b99l1z-container') || slotAnchors[i].parentElement;
          if (i === 1 && emptySlotWrap) {
            // Mantém a largura de 2 colunas equilibrada sem esticar o card único.
            emptySlotWrap.innerHTML = '';
            emptySlotWrap.setAttribute('aria-hidden', 'true');
            emptySlotWrap.style.visibility = 'hidden';
            emptySlotWrap.style.pointerEvents = 'none';
          } else {
            emptySlotWrap?.remove();
          }
        }
        insertAfterRow.after(clonedRow);
        insertAfterRow = clonedRow;
      }
      return;
    }

    // Stacked column layout (mobile): append missing cards vertically after refAnchor's wrapper.
    const mobileSlots = dishAnchor
      ? ['sonddar', 'frotaviva', 'auditor-seo', 'herisca']
      : ['dishcovery', 'sonddar', 'frotaviva', 'auditor-seo', 'herisca'];
    let insertAfter = cardWrap;
    for (const slotName of mobileSlots) {
      const existing = document.querySelector(`a[data-framer-name="${slotName}"]`);
      if (existing) {
        insertAfter = existing.parentElement || insertAfter;
        continue;
      }
      const clone = cardWrap.cloneNode(true);
      clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      clone.querySelectorAll('[data-mf-poster-locked]').forEach((el) => el.removeAttribute('data-mf-poster-locked'));
      prepareClonedCard(clone, slotName);
      insertAfter.after(clone);
      insertAfter = clone;
    }
  }

  let rafPending = false;
  function updateCards() {
    rafPending = false;
    ensureExtraCards();
    const anchors = document.querySelectorAll('a[data-framer-name="cvent"], a[data-framer-name="stardog"], a[data-framer-name="snoozefest"], a[data-framer-name="dishcovery"], a[data-framer-name="sonddar"], a[data-framer-name="frotaviva"], a[data-framer-name="auditor-seo"], a[data-framer-name="herisca"]');
    anchors.forEach(a => {
      const slot = a.getAttribute('data-framer-name');
      const project = bySlot.get(slot);
      if (project) applyProject(a, project);
    });
  }

  function scheduleUpdate() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(updateCards);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleUpdate);
  } else {
    scheduleUpdate();
  }

  const observer = new MutationObserver(scheduleUpdate);
  observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
  window.addEventListener('load', () => {
    scheduleUpdate();
    // Disconnect subtree observer once Framer hydration has settled to keep main thread idle.
    setTimeout(() => observer.disconnect(), 2500);
  });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('pageshow', scheduleUpdate);


  // Visible GitHub link (hero/footer had none) — fixed pill matching the board UI.
  function initGithubPill() {
    if (document.querySelector('[data-mf-github-pill]')) return;
    const a = document.createElement('a');
    a.href = 'https://github.com/matheuscarvalhofarias';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.dataset.mfGithubPill = '1';
    a.setAttribute('aria-label', 'GitHub de Matheus Farias');
    a.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg><span>GitHub</span>';
    a.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9999;display:inline-flex;align-items:center;gap:7px;background:rgb(18,18,18);color:#fff;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,Inter,Helvetica Neue,Arial,sans-serif;font-size:13px;font-weight:600;padding:9px 14px;border-radius:99px;box-shadow:0 4px 14px rgba(0,0,0,0.18)';
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGithubPill);
  } else {
    initGithubPill();
  }

  // Defer AI assistant script load until the browser is idle so it never competes with LCP.
  function loadAssistant() {
    if (document.querySelector('script[src="/ai-assistant.js"]')) return;
    const aiScript = document.createElement('script');
    aiScript.src = '/ai-assistant.js';
    aiScript.defer = true;
    document.head.appendChild(aiScript);
  }
  if ('requestIdleCallback' in window) {
    requestIdleCallback(loadAssistant, { timeout: 1200 });
  } else {
    setTimeout(loadAssistant, 120);
  }

  function initPressFilters() {
    const section = document.getElementById('muralha-paulista');
    if (!section || section.dataset.mfPressReady) return;
    section.dataset.mfPressReady = '1';
    const tabs = [...section.querySelectorAll('.mf-press-tab')];
    const cards = [...section.querySelectorAll('.mf-press-card')];
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.dataset.pressFilter;
        tabs.forEach((btn) => {
          const active = btn === tab;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });
        cards.forEach((card) => {
          card.hidden = filter !== 'all' && card.dataset.pressType !== filter;
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPressFilters);
  } else {
    initPressFilters();
  }
})();
