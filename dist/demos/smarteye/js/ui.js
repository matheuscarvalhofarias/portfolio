/**
 * UI builders for camera tiles, tactical widgets, sidebar drawers,
 * popover context menus, and accessible toast notifications.
 */

export function announce(message) {
  const el = document.getElementById('live-announcer');
  if (!el) return;
  el.textContent = '';
  requestAnimationFrame(() => {
    el.textContent = message;
  });
}

export function showToast(message, durationMs = 4500) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.setAttribute('popover', 'manual');

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.setAttribute('aria-label', 'Fechar notificação');
  closeBtn.textContent = '✕';

  toast.append(textSpan, closeBtn);
  region.appendChild(toast);

  if (typeof toast.showPopover === 'function') {
    toast.showPopover();
  }

  let timer = null;
  const dismiss = () => {
    clearTimeout(timer);
    if (typeof toast.hidePopover === 'function') {
      try { toast.hidePopover(); } catch { /* noop */ }
    }
    toast.remove();
  };

  closeBtn.addEventListener('click', dismiss);

  const scheduleDismiss = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!toast.contains(document.activeElement)) {
        dismiss();
      }
    }, durationMs);
  };

  toast.addEventListener('focusin', () => clearTimeout(timer));
  toast.addEventListener('focusout', scheduleDismiss);
  scheduleDismiss();

  if (typeof document.ariaNotify === 'function') {
    document.ariaNotify(message);
  } else {
    announce(message);
  }
}

export function createCameraTileElement(item, camera, handlers) {
  const tile = document.createElement('article');
  tile.className = 'grid-tile';
  tile.dataset.itemId = item.itemId;
  tile.style.gridColumn = `${item.col} / span ${item.colSpan}`;
  tile.style.gridRow = `${item.row} / span ${item.rowSpan}`;
  if (camera.alertText && camera.alertText.includes('ALERTA')) {
    tile.classList.add('has-alert');
  }

  const header = document.createElement('div');
  header.className = 'tile-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'tile-title-group';

  const dragBtn = document.createElement('button');
  dragBtn.type = 'button';
  dragBtn.className = 'tile-drag-handle';
  dragBtn.setAttribute(
    'aria-label',
    `Mover ${camera.code} ${camera.name}. Use as setas para mover ou Shift mais setas para redimensionar.`
  );
  dragBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm9-14a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/></svg>`;

  const codeEl = document.createElement('span');
  codeEl.className = 'tile-code';
  codeEl.textContent = camera.code;

  const nameEl = document.createElement('h2');
  nameEl.className = 'tile-name';
  nameEl.textContent = camera.name;

  const sectorEl = document.createElement('span');
  sectorEl.className = 'tile-sector-badge';
  sectorEl.textContent = camera.sector;

  titleGroup.append(dragBtn, codeEl, nameEl, sectorEl);

  const actions = document.createElement('div');
  actions.className = 'tile-actions';

  const shrinkBtn = document.createElement('button');
  shrinkBtn.type = 'button';
  shrinkBtn.className = 'tile-btn tile-size-btn';
  shrinkBtn.setAttribute('aria-label', `Diminuir ${camera.code}`);
  shrinkBtn.textContent = '−';
  shrinkBtn.addEventListener('click', () => handlers.onShrink(item.itemId));

  const growBtn = document.createElement('button');
  growBtn.type = 'button';
  growBtn.className = 'tile-btn tile-size-btn';
  growBtn.setAttribute('aria-label', `Aumentar ${camera.code}`);
  growBtn.textContent = '+';
  growBtn.addEventListener('click', () => handlers.onGrow(item.itemId));

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'tile-btn';
  expandBtn.setAttribute('aria-label', `Inspecionar ${camera.code} em tela cheia`);
  expandBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>`;
  expandBtn.addEventListener('click', () => handlers.onSpotlight(camera.id));

  const menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.className = 'tile-btn';
  menuBtn.setAttribute('aria-haspopup', 'menu');
  menuBtn.setAttribute('aria-label', `Ações para ${camera.code}`);
  menuBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z"/></svg>`;
  menuBtn.addEventListener('click', (e) => handlers.onOpenMenu(item.itemId, menuBtn, e));

  actions.append(shrinkBtn, growBtn, expandBtn, menuBtn);
  header.append(titleGroup, actions);

  // Feed Video + AI Overlay Canvas + OSD
  const feed = document.createElement('div');
  feed.className = 'tile-feed';
  feed.dataset.vis = camera.visualMode || 'normal';

  let videoEl = null;
  if (camera.videoSrc) {
    videoEl = document.createElement('video');
    videoEl.className = 'tile-video';
    videoEl.width = 640;
    videoEl.height = 360;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.loop = true;
    videoEl.playsInline = true;
    videoEl.autoplay = true;
    videoEl.preload = 'auto';
    videoEl.setAttribute('muted', '');
    videoEl.setAttribute('loop', '');
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('autoplay', '');
    if (camera.posterSrc) videoEl.poster = camera.posterSrc;
    videoEl.src = camera.videoSrc;
    videoEl.setAttribute('aria-label', `Vídeo de monitoramento ${camera.code} ${camera.name}`);
    videoEl.addEventListener('canplay', () => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        videoEl.play().catch(() => {});
      }
    }, { once: true });
    feed.appendChild(videoEl);
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'tile-ai-overlay';
  canvas.width = 640;
  canvas.height = 360;
  canvas.setAttribute('aria-hidden', 'true');

  feed.addEventListener('dblclick', () => handlers.onSpotlight(camera.id));
  feed.addEventListener('wheel', (e) => {
    e.preventDefault();
    handlers.onWheelZoom(camera.id, e.deltaY < 0 ? 0.2 : -0.2);
  }, { passive: false });

  const osdTop = document.createElement('div');
  osdTop.className = 'tile-osd-top';
  osdTop.innerHTML = `
    <span class="osd-pill osd-rec"><span class="osd-rec-dot" aria-hidden="true"></span> REC</span>
    <span class="osd-pill osd-telemetry">${camera.type} · ${camera.fps} FPS · ${camera.bitrate}</span>
  `;

  const osdBottom = document.createElement('div');
  osdBottom.className = 'tile-osd-bottom';
  const modeLabel =
    camera.visualMode === 'night'
      ? 'IR NOTURNO'
      : camera.visualMode === 'thermal'
        ? 'TÉRMICO'
        : 'RGB AO VIVO';
  const alertHtml = camera.alertText
    ? `<button type="button" class="osd-pill osd-alert-banner osd-alert-btn" data-cam-alert="${camera.id}" aria-label="Visualizar alerta de ${camera.code}">${camera.alertText} · VER</button>`
    : `<span class="osd-pill osd-mode-badge">${modeLabel}${camera.zoom > 1 ? ` · ${camera.zoom.toFixed(1)}×` : ''}</span>`;

  osdBottom.innerHTML = `
    <span class="osd-pill live-tile-clock">--:--:--</span>
    ${alertHtml}
  `;

  const alertBtn = osdBottom.querySelector('[data-cam-alert]');
  if (alertBtn) {
    alertBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      handlers.onInspectAlertByCamera(camera.id);
    });
  }

  // Quick hover/focus action bar for instant zoom & snapshot
  const quickBar = document.createElement('div');
  quickBar.className = 'tile-quick-bar';
  quickBar.innerHTML = `
    <button type="button" data-q="zoom-in" aria-label="Zoom mais em ${camera.code}">Zoom +</button>
    <button type="button" data-q="zoom-out" aria-label="Zoom menos em ${camera.code}">Zoom −</button>
    <button type="button" data-q="snap" aria-label="Capturar imagem de ${camera.code}">Foto</button>
    <button type="button" data-q="mode" aria-label="Alternar espectro de ${camera.code}">IR/Térm</button>
  `;
  quickBar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const action = btn.dataset.q;
    if (action === 'zoom-in') handlers.onWheelZoom(camera.id, 0.25);
    if (action === 'zoom-out') handlers.onWheelZoom(camera.id, -0.25);
    if (action === 'snap') handlers.onSnapshot(camera.id, canvas, videoEl);
    if (action === 'mode') handlers.onCycleMode(camera.id);
  });

  feed.append(canvas, osdTop, quickBar, osdBottom);

  tile.append(header, feed, ...createResizeHandles(camera.code));

  // Right-click context menu on tile
  const anchor = document.createElement('span');
  anchor.className = 'menu-anchor';
  tile.appendChild(anchor);
  tile.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    handlers.onOpenMenu(item.itemId, null, e);
  });

  return { tile, canvas, videoEl };
}

export function createWidgetTileElement(item, widgetDef, state, handlers) {
  const tile = document.createElement('article');
  tile.className = 'grid-tile';
  tile.dataset.itemId = item.itemId;
  tile.style.gridColumn = `${item.col} / span ${item.colSpan}`;
  tile.style.gridRow = `${item.row} / span ${item.rowSpan}`;

  const header = document.createElement('div');
  header.className = 'tile-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'tile-title-group';

  const dragBtn = document.createElement('button');
  dragBtn.type = 'button';
  dragBtn.className = 'tile-drag-handle';
  dragBtn.setAttribute(
    'aria-label',
    `Mover módulo ${widgetDef.name}. Use as setas para mover ou Shift mais setas para redimensionar.`
  );
  dragBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm9-14a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 7a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/></svg>`;

  const codeEl = document.createElement('span');
  codeEl.className = 'tile-code';
  codeEl.textContent = widgetDef.code;

  const nameEl = document.createElement('h2');
  nameEl.className = 'tile-name';
  nameEl.textContent = widgetDef.name;

  titleGroup.append(dragBtn, codeEl, nameEl);

  const actions = document.createElement('div');
  actions.className = 'tile-actions';

  const shrinkBtn = document.createElement('button');
  shrinkBtn.type = 'button';
  shrinkBtn.className = 'tile-btn tile-size-btn';
  shrinkBtn.setAttribute('aria-label', `Diminuir ${widgetDef.code}`);
  shrinkBtn.textContent = '−';
  shrinkBtn.addEventListener('click', () => handlers.onShrink(item.itemId));

  const growBtn = document.createElement('button');
  growBtn.type = 'button';
  growBtn.className = 'tile-btn tile-size-btn';
  growBtn.setAttribute('aria-label', `Aumentar ${widgetDef.code}`);
  growBtn.textContent = '+';
  growBtn.addEventListener('click', () => handlers.onGrow(item.itemId));

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'tile-btn';
  removeBtn.setAttribute('aria-label', `Remover ${widgetDef.name}`);
  removeBtn.textContent = '✕';
  removeBtn.addEventListener('click', () => handlers.onRemove(item.itemId));

  actions.append(shrinkBtn, growBtn, removeBtn);
  header.append(titleGroup, actions);

  const body = document.createElement('div');
  body.className = 'widget-body';

  if (widgetDef.widgetType === 'map') {
    body.appendChild(renderTacticalMap(state.cameras, handlers));
  } else if (widgetDef.widgetType === 'lpr') {
    body.appendChild(renderLprFeed(state.events, handlers));
  } else {
    body.appendChild(renderTelemetryPanel(state));
  }

  tile.append(header, body, ...createResizeHandles(widgetDef.code));
  return tile;
}

function createResizeHandles(label) {
  const se = document.createElement('div');
  se.className = 'tile-resize-handle tile-resize-se';
  se.dataset.resizeAxis = 'se';
  se.setAttribute('aria-hidden', 'true');
  se.title = `Arraste para redimensionar ${label}`;
  se.innerHTML = `<svg viewBox="0 0 16 16"><path d="M14 2v12H2l12-12zm-3 5l-4 4h4V7z"/></svg>`;

  const e = document.createElement('div');
  e.className = 'tile-resize-handle tile-resize-e';
  e.dataset.resizeAxis = 'e';
  e.setAttribute('aria-hidden', 'true');

  const w = document.createElement('div');
  w.className = 'tile-resize-handle tile-resize-w';
  w.dataset.resizeAxis = 'w';
  w.setAttribute('aria-hidden', 'true');

  const s = document.createElement('div');
  s.className = 'tile-resize-handle tile-resize-s';
  s.dataset.resizeAxis = 's';
  s.setAttribute('aria-hidden', 'true');

  return [se, e, w, s];
}

function renderTacticalMap(cameras, handlers) {
  const wrap = document.createElement('div');
  wrap.style.height = '100%';
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '6px';

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 72');
  svg.setAttribute('class', 'df-map-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Mapa tático do Distrito Federal com localização das câmeras');

  // Stylized DF rectangle & Lago Paranoá / Eixos
  svg.innerHTML = `
    <rect x="6" y="8" width="88" height="56" rx="4" fill="rgba(17,24,39,0.72)" stroke="rgba(148,163,184,0.22)" stroke-width="0.6"/>
    <path d="M62 24 C68 32, 72 44, 65 54" fill="none" stroke="rgba(91,130,184,0.38)" stroke-width="3" stroke-linecap="round"/>
    <line x1="12" y1="45" x2="80" y2="45" stroke="rgba(148,163,184,0.28)" stroke-width="0.9" stroke-dasharray="2 1.5"/>
    <line x1="55" y1="14" x2="55" y2="62" stroke="rgba(148,163,184,0.28)" stroke-width="0.9"/>
    <text x="14" y="42" fill="#8896ab" font-size="3.2">Ceilândia</text>
    <text x="24" y="59" fill="#8896ab" font-size="3.2">Taguatinga / Á. Claras</text>
    <text x="57" y="21" fill="#8896ab" font-size="3.2">Plano Piloto</text>
  `;

  for (const cam of cameras) {
    if (!cam.mapPos) continue;
    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'map-pin');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `Inspecionar ${cam.code} ${cam.name}`);

    const isAlert = Boolean(cam.alertText && (cam.alertText.includes('ALERTA') || cam.alertText.includes('MATCH')));
    const color = isAlert ? '#b93838' : '#6b93c9';
    g.innerHTML = `
      <circle cx="${cam.mapPos.x}" cy="${cam.mapPos.y}" r="2.6" fill="${color}" stroke="#0f172a" stroke-width="0.7"/>
      <text x="${cam.mapPos.x + 3.4}" y="${cam.mapPos.y + 1.1}" fill="#e2e8f0" font-size="3.1" font-weight="bold">${cam.code}</text>
    `;
    g.addEventListener('click', () => handlers.onSpotlight(cam.id));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handlers.onSpotlight(cam.id);
      }
    });
    svg.appendChild(g);
  }

  wrap.appendChild(svg);
  return wrap;
}

function renderLprFeed(events, handlers) {
  const list = document.createElement('div');
  list.style.display = 'flex';
  list.style.flexDirection = 'column';
  list.style.gap = '6px';

  for (const ev of events) {
    const row = document.createElement('div');
    row.className = `event-row ${ev.severity}`;
    row.innerHTML = `
      <div>
        <div style="font-weight:700">${ev.title}</div>
        <div style="color:var(--text-secondary);font-size:0.7rem">${ev.location} · ${ev.matchScore ? `${ev.matchScore}% match` : ev.status || ''}</div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <span class="plate-tag">${ev.plate}</span>
        <button type="button" class="chip-btn" data-ev="${ev.id}">Visualizar</button>
      </div>
    `;
    row.querySelector('button').addEventListener('click', () => handlers.onOpenAlertCompare(ev.id));
    list.appendChild(row);
  }
  return list;
}

function renderTelemetryPanel(state) {
  const box = document.createElement('div');
  box.style.display = 'grid';
  box.style.gridTemplateColumns = 'repeat(auto-fit, minmax(120px, 1fr))';
  box.style.gap = '8px';

  const activeCams = state.layout.filter((i) => i.kind === 'camera').length;
  const metrics = [
    { label: 'Streams Ativos', value: `${activeCams} / ${state.cameras.length}` },
    { label: 'Latência RTSP', value: '42 ms' },
    { label: 'Cortex LPR/min', value: '184 placas' },
    { label: 'Armazenamento NVR', value: '74% · 18d' }
  ];

  for (const m of metrics) {
    const card = document.createElement('div');
    card.className = 'catalog-item';
    card.innerHTML = `<span class="catalog-meta">${m.label}</span><strong style="font-size:0.95rem">${m.value}</strong>`;
    box.appendChild(card);
  }
  return box;
}
