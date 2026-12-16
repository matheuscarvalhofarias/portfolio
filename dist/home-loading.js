(() => {
  const loader = document.getElementById('home-loading');
  if (!loader) return;
  if (document.documentElement.classList.contains('returning-home')) {
    loader.remove();
    return;
  }
  const started = performance.now();
  let visibleSince = 0;
  let rafId = 0;
  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    loader.classList.add('is-ready');
    setTimeout(() => loader.remove(), 110);
  }
  function isVisible(element) {
    if (!element || !element.getBoundingClientRect().width) return false;
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.85) return false;
    }
    return true;
  }
  function check() {
    if (finished) return;
    const heroes = document.querySelectorAll('.framer-1nt41a1-container, .framer-kx9slv-container');
    const covered = [...document.querySelectorAll('[style*="2147483001"]')]
      .some(element => Number(getComputedStyle(element).opacity) > 0.15);
    const ready = [...heroes].some(isVisible) && !covered;
    if (ready) {
      visibleSince ||= performance.now();
      if (performance.now() - visibleSince > 16) return finish();
    } else visibleSince = 0;
    if (performance.now() - started > 9000) {
      loader.querySelector('[role="status"]').textContent = 'Está demorando um pouco mais…';
      loader.querySelector('.home-loading-actions').hidden = false;
    }
    rafId = requestAnimationFrame(check);
  }
  loader.querySelector('[data-loading-retry]').addEventListener('click', () => location.reload());
  loader.querySelector('[data-loading-dismiss]').addEventListener('click', finish);
  window.addEventListener('pageshow', event => { if (event.persisted) finish(); });
  check();
})();
