(() => {
  const homePaths = new Set(['/', '/index.html']);
  const isHome = homePaths.has(location.pathname);
  const returnKey = 'portfolio:return-home';
  const departureKey = 'portfolio:case-departure';
  const read = key => {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
  };
  const remove = key => { try { sessionStorage.removeItem(key); } catch {} };
  const write = (key, value) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} };
  if (isHome) {
    const returning = read(returnKey);
    remove(returnKey);
    if (returning && Date.now() - returning.at < 30000) {
      document.documentElement.classList.add('returning-home');
    }
    // Run before the Framer/card handlers so every real same-tab departure is recorded.
    window.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !/^\/(smarteye|muralha-paulista|cozybed|skyviewer|vertice-agro|sonddar|frotaviva|auditor-seo|herisca|about|playground|habilidades)\/?$/.test(url.pathname)) return;
      write(departureKey, { path: url.pathname, from: location.href, at: Date.now() });
    }, true);
    window.addEventListener('pageshow', event => {
      remove(returnKey);
      if (event.persisted) document.getElementById('home-loading')?.remove();
    });
    return;
  }
  const departure = read(departureKey);
  remove(departureKey);
  if (departure && departure.path === location.pathname && Date.now() - departure.at < 30000 && document.referrer === departure.from && history.length > 1) {
    history.replaceState({ ...history.state, portfolioHomePrevious: true }, '');
  }
  // Bypass Framer SPA router on pages like /playground when navigating to standalone HTML pages.
  const standaloneRouteRe = /^\/(about|smarteye|muralha-paulista|skyviewer|cozybed|vertice-agro|sonddar|frotaviva|auditor-seo|herisca|playground|habilidades)\/?$/;
  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    try {
      const url = new URL(href, location.href);
      if (url.origin === location.origin && standaloneRouteRe.test(url.pathname) && url.pathname !== location.pathname) {
        event.stopImmediatePropagation();
        event.preventDefault();
        window.location.assign(url.pathname + url.search + url.hash);
      }
    } catch {}
  }, true);

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !homePaths.has(url.pathname) || url.hash) return;
    write(returnKey, { at: Date.now() });
    // Only go back when this specific history entry was reached from our home.
    // Direct links and new tabs retain their normal, safe home destination.
    if (history.state?.portfolioHomePrevious && history.length > 1) {
      event.preventDefault();
      history.back();
    }
  });

  // Mount the shared "quadro do Matheus" FigJam topbar on standalone project case pages
  // so it sits right above the Voltar button, matching all other internal pages.
  function mountCaseTopbar() {
    if (!document.querySelector('.case-navigation') || document.querySelector('.mf-topbar')) return;
    const bar = document.createElement('div');
    bar.className = 'mf-topbar';
    bar.innerHTML = `
      <div class="mf-topbar-menu" data-figjam-menu="true">
        <div class="mf-topbar-pill">
          <button type="button" class="mf-board-trigger" aria-expanded="false" aria-haspopup="true">
            <span class="mf-board-bars" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>quadro do Matheus</span>
            <span class="mf-board-chevron" aria-hidden="true">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M2.5 4L5.5 7L8.5 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </span>
          </button>
          <div class="mf-topbar-divider" aria-hidden="true"></div>
          <span class="mf-board-pages">3 páginas</span>
        </div>
        <div class="mf-topbar-dropdown" role="menu">
          <a href="/" role="menuitem">projetos</a>
          <a href="/about" role="menuitem">sobre</a>
          <a href="/playground" role="menuitem">habilidades</a>
        </div>
      </div>
      <div class="mf-topbar-right">
        <div class="mf-topbar-avatar" aria-hidden="true">M</div>
        <div class="mf-contact-wrap" data-figjam-contact-menu="true">
          <button type="button" class="mf-topbar-btn" aria-expanded="false" aria-haspopup="true">
            Contato
            <svg width="9" height="9" viewBox="0 0 11 11" fill="none" aria-hidden="true"><path d="M2.5 4L5.5 7L8.5 4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="mf-topbar-dropdown" role="menu">
            <a href="mailto:matheusffarias.98@gmail.com" role="menuitem">E-mail ↗</a>
            <a href="https://web.whatsapp.com/send?phone=5561996488260" target="_blank" rel="noopener noreferrer" role="menuitem">WhatsApp ↗</a>
            <a href="https://www.linkedin.com/in/matheusfariasdecarvalho/" target="_blank" rel="noopener noreferrer" role="menuitem">LinkedIn ↗</a>
          </div>
        </div>
        <a class="mf-topbar-btn mf-topbar-resume" href="/curriculo-matheus-farias.pdf" target="_blank" rel="noopener noreferrer">Currículo</a>
      </div>
    `;
    document.body.insertBefore(bar, document.body.firstChild);

    const boardWrap = bar.querySelector('.mf-topbar-menu');
    const boardBtn = bar.querySelector('.mf-board-trigger');
    const contactWrap = bar.querySelector('.mf-contact-wrap');
    const contactBtn = contactWrap.querySelector('button');

    function setMenu(wrap, btn, open) {
      wrap.toggleAttribute('data-open', open);
      btn.setAttribute('aria-expanded', String(open));
    }

    boardBtn.addEventListener('click', () => {
      const next = !boardWrap.hasAttribute('data-open');
      setMenu(boardWrap, boardBtn, next);
      setMenu(contactWrap, contactBtn, false);
    });

    contactBtn.addEventListener('click', () => {
      const next = !contactWrap.hasAttribute('data-open');
      setMenu(contactWrap, contactBtn, next);
      setMenu(boardWrap, boardBtn, false);
    });

    document.addEventListener('mousedown', event => {
      if (!boardWrap.contains(event.target)) setMenu(boardWrap, boardBtn, false);
      if (!contactWrap.contains(event.target)) setMenu(contactWrap, contactBtn, false);
    });

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      setMenu(boardWrap, boardBtn, false);
      setMenu(contactWrap, contactBtn, false);
    });
  }

  function initCasePressFilters() {
    const section = document.getElementById('imprensa');
    if (!section || section.dataset.mfPressReady) return;
    const tabs = [...section.querySelectorAll('.cs-press-tab')];
    const cards = [...section.querySelectorAll('.cs-press-card')];
    if (!tabs.length || !cards.length) return;
    section.dataset.mfPressReady = '1';
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const filter = tab.dataset.pressFilter;
        tabs.forEach(btn => {
          const active = btn === tab;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });
        cards.forEach(card => {
          card.hidden = filter !== 'all' && card.dataset.pressType !== filter;
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      mountCaseTopbar();
      initCasePressFilters();
    });
  } else {
    mountCaseTopbar();
    initCasePressFilters();
  }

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
})();
