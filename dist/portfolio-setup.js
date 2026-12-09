(() => {
  const projects = [
    {
      match: ['cvent-pass', 'cvent', 'Reducing Cognitive Load', 'skyviewer'],
      href: '/skyviewer',
      badge: 'Geoint & Inteligência 3D',
      badgeBg: '#006ae1',
      highlightBg: 'rgba(0, 106, 225, 0.15)',
      title: 'Skyviewer · Monitoramento Territorial',
      highlight: 'com Mapbox 3D e Análise Espacial',
      role: 'Product Designer & Front-End @ HEX360',
      note: '・Entregue em produção',
      video: '/assets/projects/skyviewer.mp4'
    },
    {
      match: ['stardog', 'Who are you', 'cozybed'],
      href: '/cozybed',
      badge: 'E-commerce & Brand Experience',
      badgeBg: '#e05a1b',
      highlightBg: 'rgba(224, 90, 27, 0.15)',
      title: 'Cozybed · Loja Virtual Imersiva',
      highlight: 'e Customizador 3D de Roupa de Cama',
      role: 'UI/UX Designer & Web Developer @ Cozybed',
      note: '・Tema Shopify Customizado',
      video: '/assets/projects/cozybed.mp4'
    },
    {
      match: ['snoozefest', 'Sleeping Habits', 'vertice-agro'],
      href: '/vertice-agro',
      badge: 'AgTech & Finanças Rurais',
      badgeBg: '#0d8a4e',
      highlightBg: 'rgba(13, 138, 78, 0.15)',
      title: 'Vértice Agro · Crédito Rural',
      highlight: 'e Análise de Risco Climático',
      role: 'Product Designer @ Vértice Agro',
      note: '・Plataforma Analítica Web',
      video: '/assets/projects/vertice-agro.mp4'
    },
    {
      match: ['dishcovery', 'Meal Kits', 'skynet'],
      href: '/skynet',
      badge: 'Cybersecurity & Operations UI',
      badgeBg: '#4c23d8',
      highlightBg: 'rgba(76, 35, 216, 0.15)',
      title: 'Skynet Tech · Dashboard Cibersegurança',
      highlight: 'para Monitoramento de Alta Densidade',
      role: 'UI Designer & Component System @ Skynet',
      note: '・Design System & UI Kit',
      video: '/assets/projects/skynet.mp4'
    }
  ];

  // These cases are standalone HTML pages. Framer's original React click
  // handlers retain the old routes even after the card href is updated.
  // Intercept before React handles the event and use the real document route.
  window.addEventListener('click', event => {
    const card = event.target instanceof Element ? event.target.closest('a') : null;
    if (!card) return;
    const href = card.getAttribute('href') || '';
    const project = projects.find(p => p.href === href || p.href === card.dataset.mfApplied);
    if (!project) return;
    event.stopImmediatePropagation();
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || card.target === '_blank' || card.hasAttribute('download')) return;
    event.preventDefault();
    window.location.assign(project.href);
  }, true);

  function applyProject(card, p) {
    card.dataset.mfApplied = p.href;
    if (card.getAttribute('href') !== p.href) {
      card.setAttribute('href', p.href);
    }

    // Leave the badge chip (.framer-1wfgy2p / .framer-1vpehe2) to Framer Motion's
    // native idle/hover variant animation so hover expansion stays smooth.
    const badge = card.querySelector('.framer-1wfgy2p h6, .framer-1vpehe2 h6, .framer-dd6atx h6');

    // Update Title H2 with matching highlight text color and background tint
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
    }

    // Update Role & Note H6 (match role color to the project's exact color)
    const h6s = card.querySelectorAll('h6');
    h6s.forEach(h6 => {
      if ((badge && h6 === badge) || h6.closest('.framer-dd6atx, .framer-1wfgy2p, .framer-1vpehe2')) return;
      const text = h6.textContent.trim();
      if (text.includes('@') || text.includes('Designer') || text.includes('Intern') || text.includes('Researcher') || text.includes('Developer')) {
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
      } else if (text.startsWith('・') || text.includes('Delivered') || text.includes('Handed') || text.includes('Project') || text.includes('Entregue') || text.includes('Tema') || text.includes('Plataforma') || text.includes('Design System')) {
        if (text !== p.note) h6.textContent = p.note;
      }
    });

    // Ensure Video plays smoothly
    const vid = card.querySelector('video');
    if (vid) {
      if (vid.hasAttribute('preload')) vid.removeAttribute('preload');
      vid.autoplay = true;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      if (vid.src && !vid.src.includes(p.video)) {
        vid.src = p.video;
      }
      if (vid.paused) {
        vid.play().catch(() => {});
      }
    }
  }

  function updateCards() {
    const anchors = document.querySelectorAll('a[href*="cvent"], a[href*="stardog"], a[href*="snoozefest"], a[href*="dishcovery"], a[href*="skyviewer"], a[href*="cozybed"], a[href*="vertice-agro"], a[href*="skynet"], a[data-mf-applied]');
    anchors.forEach(a => {
      const href = a.getAttribute('href') || '';
      for (const p of projects) {
        if (p.match.some(m => href.includes(m) || a.textContent.includes(m)) || a.dataset.mfApplied === p.href) {
          applyProject(a, p);
          break;
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateCards);
  } else {
    updateCards();
  }

  const observer = new MutationObserver(updateCards);
  observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
  window.addEventListener('load', updateCards);
  setInterval(updateCards, 500);

  if (!document.querySelector('script[src="/ai-assistant.js"]')) {
    const aiScript = document.createElement('script');
    aiScript.src = '/ai-assistant.js';
    aiScript.defer = true;
    document.head.appendChild(aiScript);
  }
})();
