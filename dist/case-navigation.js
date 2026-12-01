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
      if (url.origin !== location.origin || !/^\/(cozybed|skyviewer|vertice-agro|skynet)\/?$/.test(url.pathname)) return;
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
})();
