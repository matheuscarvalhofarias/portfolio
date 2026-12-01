(() => {
  const folders = [...document.querySelectorAll('.pf-folder')];
  function setOpen(folder, open) {
    folder.toggleAttribute('data-open', open);
    folder.querySelector('.pf-trigger').setAttribute('aria-expanded', String(open));
    folder.querySelector('.pf-project').inert = !open;
  }
  for (const folder of folders) {
    const trigger = folder.querySelector('.pf-trigger');
    trigger.addEventListener('click', () => {
      const next = !folder.hasAttribute('data-open');
      for (const other of folders) setOpen(other, other === folder && next);
    });
    folder.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !folder.hasAttribute('data-open')) return;
      setOpen(folder, false);
      trigger.focus();
      event.preventDefault();
    });
  }
})();
