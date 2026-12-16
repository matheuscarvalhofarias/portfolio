import {
  CAMERA_CATALOG,
  WIDGET_CATALOG,
  INITIAL_EVENTS,
  LAYOUT_PRESETS,
  SCENE_MEDIA
} from './data.js?v=7';
import { FeedRenderer } from './renderer.js?v=7';
import { GridController, findNextAvailableSlot, resolveCollisions } from './grid.js?v=7';
import {
  announce,
  showToast,
  createCameraTileElement,
  createWidgetTileElement
} from './ui.js?v=7';

const STORAGE_KEY = 'smarteye_pmdf_state_v4';

function hydrateCameraDefaults(cam) {
  const media = SCENE_MEDIA[cam.scene] || SCENE_MEDIA.avenue;
  return {
    ...cam,
    videoSrc: media.videoSrc,
    posterSrc: media.posterSrc,
    visualMode: cam.visualMode || 'normal',
    zoom: cam.zoom || 1,
    panX: cam.panX || 0,
    panY: cam.panY || 0,
    scrubOffsetSec: cam.scrubOffsetSec || 0
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.layout) && Array.isArray(parsed.cameras)) {
        return {
          cameras: parsed.cameras.map(hydrateCameraDefaults),
          layout: parsed.layout,
          savedLayouts: parsed.savedLayouts || {},
          events: parsed.events || structuredClone(INITIAL_EVENTS),
          activePreset: parsed.activePreset || 'grid-3x2',
          theme: parsed.theme || 'dark',
          aiEnabled: parsed.aiEnabled ?? true,
          locked: parsed.locked ?? false
        };
      }
    }
  } catch {
    // Fall back to fresh default state
  }

  return {
    cameras: CAMERA_CATALOG.map(hydrateCameraDefaults),
    layout: structuredClone(LAYOUT_PRESETS['grid-3x2']),
    savedLayouts: {},
    events: structuredClone(INITIAL_EVENTS),
    activePreset: 'grid-3x2',
    theme: 'dark',
    aiEnabled: true,
    locked: false
  };
}

const state = loadInitialState();

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

const gridEl = document.getElementById('video-grid');
const previewEl = document.getElementById('grid-drop-preview');
const drawerEl = document.getElementById('sidebar-drawer');
const drawerTitleEl = document.getElementById('drawer-title');
const drawerBodyEl = document.getElementById('drawer-body');
const contextMenuEl = document.getElementById('tile-context-menu');

const renderer = new FeedRenderer();
renderer.setAiEnabled(state.aiEnabled);

function applyLayoutPositionsOnly(layout) {
  for (const item of layout) {
    const tile = gridEl.querySelector(`[data-item-id="${item.itemId}"]`);
    if (!tile) continue;
    tile.style.gridColumn = `${item.col} / span ${item.colSpan}`;
    tile.style.gridRow = `${item.row} / span ${item.rowSpan}`;
  }
}

const gridCtrl = new GridController({
  gridEl,
  previewEl,
  onLayoutChange: (nextLayout) => {
    state.layout = nextLayout;
    state.activePreset = 'custom';
    persistState();
    applyLayoutPositionsOnly(nextLayout);
    syncPresetChips();
  },
  onLiveLayoutPreview: (previewLayout) => {
    applyLayoutPositionsOnly(previewLayout);
  },
  onAnnounce: announce
});
gridCtrl.setLayoutProvider(() => state.layout);

let activeMenuItemId = null;
let spotlightCamId = null;
let spotlightSourceVideo = null;
let activeCompareEventId = null;
let activeDrawerTab = null;

function getCamera(id) {
  return state.cameras.find((c) => c.id === id);
}

function getEvent(id) {
  return state.events.find((e) => e.id === id);
}

const tileHandlers = {
  onGrow: (itemId) => {
    if (state.locked) {
      showToast('Destrave o mosaico na barra lateral para redimensionar.');
      return;
    }
    gridCtrl.commitResizeDelta(itemId, 1, 1, itemId);
  },
  onShrink: (itemId) => {
    if (state.locked) {
      showToast('Destrave o mosaico na barra lateral para redimensionar.');
      return;
    }
    gridCtrl.commitResizeDelta(itemId, -1, -1, itemId);
  },
  onRemove: (itemId) => {
    state.layout = state.layout.filter((i) => i.itemId !== itemId);
    persistState();
    renderWall();
    if (activeDrawerTab) renderDrawer(activeDrawerTab);
    showToast('Módulo removido do mosaico.');
  },
  onSpotlight: (camId) => openSpotlight(camId),
  onOpenAlertCompare: (eventId) => openAlertCompare(eventId),
  onInspectAlertByCamera: (camId) => {
    const ev = state.events.find((e) => e.cameraId === camId && e.status !== 'DESCARTADO')
      || state.events.find((e) => e.cameraId === camId);
    if (ev) {
      openAlertCompare(ev.id);
    } else {
      openSpotlight(camId);
    }
  },
  onWheelZoom: (camId, delta) => {
    const cam = getCamera(camId);
    if (!cam) return;
    cam.zoom = Math.max(1, Math.min(4, Number(((cam.zoom || 1) + delta).toFixed(2))));
    if (cam.zoom === 1) {
      cam.panX = 0;
      cam.panY = 0;
    }
    persistState();
    renderWall();
  },
  onCycleMode: (camId) => {
    const cam = getCamera(camId);
    if (!cam) return;
    const order = ['normal', 'night', 'thermal'];
    const idx = order.indexOf(cam.visualMode || 'normal');
    cam.visualMode = order[(idx + 1) % order.length];
    persistState();
    renderWall();
  },
  onSnapshot: (camId, canvasEl, videoEl) => {
    const cam = getCamera(camId);
    if (!cam || !canvasEl) return;
    const v = videoEl || gridEl.querySelector(`[data-item-id="${camId}"] video`);
    const dataUrl = renderer.capturePng(canvasEl, cam, v);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `smarteye-${cam.code.toLowerCase()}-${Date.now()}.png`;
    a.click();
    showToast(`Snapshot capturado: ${cam.code} (${cam.name})`);
  },
  onOpenMenu: (itemId, triggerBtn, pointerEvent) => {
    activeMenuItemId = itemId;
    if (contextMenuEl.matches(':popover-open')) {
      contextMenuEl.hidePopover();
    }
    if (triggerBtn) {
      if (!CSS.supports('position-area: block-end')) {
        const r = triggerBtn.getBoundingClientRect();
        contextMenuEl.style.left = `${Math.max(8, r.right - 215)}px`;
        contextMenuEl.style.top = `${r.bottom + 4}px`;
      }
      contextMenuEl.showPopover({ source: triggerBtn });
    } else if (pointerEvent) {
      const tile = gridEl.querySelector(`[data-item-id="${itemId}"]`);
      const anchor = tile?.querySelector('.menu-anchor');
      if (CSS.supports('position-area: block-end') && anchor) {
        anchor.style.left = `${pointerEvent.clientX}px`;
        anchor.style.top = `${pointerEvent.clientY}px`;
        contextMenuEl.showPopover({ source: anchor });
      } else {
        contextMenuEl.style.left = `${Math.min(window.innerWidth - 230, pointerEvent.clientX)}px`;
        contextMenuEl.style.top = `${Math.min(window.innerHeight - 320, pointerEvent.clientY)}px`;
        contextMenuEl.showPopover();
      }
    }
  }
};

function renderWall() {
  const focusedHandle = document.activeElement?.closest('.tile-drag-handle');
  const focusedItemId = focusedHandle?.closest('.grid-tile')?.dataset.itemId || null;

  for (const oldCanvas of gridEl.querySelectorAll('.grid-tile canvas')) {
    renderer.unregister(oldCanvas);
  }
  for (const oldTile of gridEl.querySelectorAll('.grid-tile')) {
    oldTile.remove();
  }

  for (const item of state.layout) {
    if (item.kind === 'camera') {
      const cam = getCamera(item.itemId);
      if (!cam) continue;
      const { tile, canvas, videoEl } = createCameraTileElement(item, cam, tileHandlers);
      gridEl.appendChild(tile);
      gridCtrl.bindTile(tile, item.itemId, `${cam.code} ${cam.name}`);
      renderer.register(canvas, () => getCamera(cam.id), { videoEl });
    } else {
      const widgetDef = WIDGET_CATALOG.find((w) => w.id === item.itemId);
      if (!widgetDef) continue;
      const tile = createWidgetTileElement(item, widgetDef, state, tileHandlers);
      gridEl.appendChild(tile);
      gridCtrl.bindTile(tile, item.itemId, widgetDef.name);
    }
  }

  if (focusedItemId) {
    gridEl.querySelector(`[data-item-id="${focusedItemId}"] .tile-drag-handle`)?.focus();
  }

  const camCount = state.layout.filter((i) => i.kind === 'camera').length;
  const widgetCount = state.layout.length - camCount;
  const statsEl = document.getElementById('wall-stats');
  if (statsEl) {
    statsEl.textContent =
      widgetCount > 0
        ? `${camCount} câmeras · ${widgetCount} módulos ativos`
        : `${camCount} câmeras ativas`;
  }

  const pendingCount = state.events.filter((e) => e.status !== 'DESCARTADO').length;
  const alertBadge = document.getElementById('alert-count-badge');
  if (alertBadge) {
    alertBadge.textContent = String(pendingCount);
  }
}

// Context menu actions
contextMenuEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn || !activeMenuItemId) return;
  const action = btn.dataset.action;
  const item = state.layout.find((i) => i.itemId === activeMenuItemId);
  if (!item) return;

  if (action === 'spotlight' && item.kind === 'camera') {
    tileHandlers.onSpotlight(item.itemId);
  } else if (action === 'grow') {
    tileHandlers.onGrow(item.itemId);
  } else if (action === 'shrink') {
    tileHandlers.onShrink(item.itemId);
  } else if (action === 'hero') {
    gridCtrl.commitResizeDelta(item.itemId, 2, 1, item.itemId);
  } else if (action === 'move-prev') {
    gridCtrl.commitMove(item.itemId, Math.max(1, item.col - 2), item.row, item.itemId);
  } else if (action === 'move-next') {
    gridCtrl.commitMove(item.itemId, Math.min(12 - item.colSpan + 1, item.col + 2), item.row, item.itemId);
  } else if (action.startsWith('mode-') && item.kind === 'camera') {
    const cam = getCamera(item.itemId);
    if (cam) {
      cam.visualMode = action.replace('mode-', '');
      persistState();
      renderWall();
    }
  } else if (action === 'snapshot' && item.kind === 'camera') {
    const tile = gridEl.querySelector(`[data-item-id="${item.itemId}"]`);
    const canvas = tile?.querySelector('canvas');
    const videoEl = tile?.querySelector('video');
    tileHandlers.onSnapshot(item.itemId, canvas, videoEl);
  } else if (action === 'remove') {
    tileHandlers.onRemove(item.itemId);
  }
  contextMenuEl.hidePopover();
});

// Presets
function applyPreset(presetKey) {
  const preset = LAYOUT_PRESETS[presetKey] || state.savedLayouts[presetKey];
  if (!preset) return;
  state.layout = structuredClone(preset);
  state.activePreset = presetKey;
  persistState();
  renderWall();
  syncPresetChips();
  if (activeDrawerTab) renderDrawer(activeDrawerTab);
  showToast(`Layout aplicado: ${presetKey}`);
}

function syncPresetChips() {
  for (const chip of document.querySelectorAll('.quick-presets .chip-btn')) {
    chip.classList.toggle('is-active', chip.dataset.preset === state.activePreset);
  }
}

document.querySelector('.quick-presets').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-preset]');
  if (!btn) return;
  applyPreset(btn.dataset.preset);
});

document.getElementById('btn-reset-layout').addEventListener('click', () => {
  applyPreset('grid-3x2');
});

// Sidebar drawer management
function toggleDrawer(tab) {
  if (activeDrawerTab === tab && !drawerEl.hidden) {
    closeDrawer();
    return;
  }
  activeDrawerTab = tab;
  drawerEl.hidden = false;
  for (const b of document.querySelectorAll('.rail-btn[data-drawer]')) {
    b.setAttribute('aria-pressed', String(b.dataset.drawer === tab));
  }
  renderDrawer(tab);
}

function closeDrawer() {
  activeDrawerTab = null;
  drawerEl.hidden = true;
  for (const b of document.querySelectorAll('.rail-btn[data-drawer]')) {
    b.setAttribute('aria-pressed', 'false');
  }
}

document.querySelectorAll('.rail-btn[data-drawer]').forEach((btn) => {
  btn.addEventListener('click', () => toggleDrawer(btn.dataset.drawer));
});
document.getElementById('btn-close-drawer').addEventListener('click', closeDrawer);

function addItemToWall(itemId, kind, colSpan = 4, rowSpan = 3) {
  if (state.layout.some((i) => i.itemId === itemId)) {
    showToast('Este item já está exibido no mosaico.');
    return;
  }
  const slot = findNextAvailableSlot(state.layout, colSpan, rowSpan);
  state.layout.push({
    itemId,
    kind,
    col: slot.col,
    row: slot.row,
    colSpan,
    rowSpan
  });
  state.layout = resolveCollisions(state.layout, itemId);
  persistState();
  renderWall();
  if (activeDrawerTab) renderDrawer(activeDrawerTab);
  showToast('Item adicionado ao mosaico.');
}

function renderDrawer(tab) {
  drawerBodyEl.innerHTML = '';

  if (tab === 'cameras') {
    drawerTitleEl.textContent = 'Catálogo de Câmeras DF';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'drawer-search';
    search.placeholder = 'Filtrar por BPM, RA ou código...';
    search.setAttribute('aria-label', 'Filtrar câmeras');

    const list = document.createElement('div');
    list.style.display = 'flex';
    list.style.flexDirection = 'column';
    list.style.gap = '8px';

    const paintList = (filter = '') => {
      list.innerHTML = '';
      const q = filter.trim().toLowerCase();
      for (const cam of state.cameras) {
        if (
          q &&
          !cam.name.toLowerCase().includes(q) &&
          !cam.sector.toLowerCase().includes(q) &&
          !cam.code.toLowerCase().includes(q)
        ) {
          continue;
        }
        const inWall = state.layout.some((i) => i.itemId === cam.id);
        const card = document.createElement('div');
        card.className = 'catalog-item';
        card.draggable = !inWall;
        card.innerHTML = `
          <div class="catalog-item-top">
            <div>
              <p class="catalog-title">${cam.code} · ${cam.name}</p>
              <span class="catalog-meta">${cam.sector} · ${cam.type}</span>
            </div>
          </div>
          <div class="catalog-actions">
            <button type="button" class="chip-btn">${inWall ? 'Remover' : '+ Adicionar'}</button>
            <button type="button" class="chip-btn">Inspecionar</button>
          </div>
        `;
        const [toggleBtn, inspectBtn] = card.querySelectorAll('button');
        toggleBtn.addEventListener('click', () => {
          if (inWall) tileHandlers.onRemove(cam.id);
          else addItemToWall(cam.id, 'camera', 4, 3);
        });
        inspectBtn.addEventListener('click', () => openSpotlight(cam.id));
        card.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('application/json', JSON.stringify({ itemId: cam.id, kind: 'camera' }));
        });
        list.appendChild(card);
      }
    };

    search.addEventListener('input', () => paintList(search.value));
    paintList();
    drawerBodyEl.append(search, list);
  } else if (tab === 'layouts') {
    drawerTitleEl.textContent = 'Modelos & Perfis Salvos';

    const saveRow = document.createElement('form');
    saveRow.style.display = 'flex';
    saveRow.style.gap = '6px';
    saveRow.innerHTML = `
      <input type="text" class="drawer-search" required placeholder="Nome do layout atual..." aria-label="Nome para salvar layout">
      <button type="submit" class="action-btn">Salvar</button>
    `;
    saveRow.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = saveRow.querySelector('input');
      const name = input.value.trim();
      if (!name) return;
      state.savedLayouts[name] = structuredClone(state.layout);
      state.activePreset = name;
      persistState();
      renderDrawer('layouts');
      showToast(`Layout "${name}" salvo.`);
    });
    drawerBodyEl.appendChild(saveRow);

    const presets = [
      { id: 'grid-3x2', name: '3×2 Padrão (Desenho Base)', desc: '6 câmeras simétricas 4×3' },
      { id: 'spotlight-1-5', name: '1+5 Destaque Tático', desc: '1 câmera principal 8×4 + 5 auxiliares' },
      { id: 'grid-2x2', name: '2×2 Alta Resolução', desc: '4 câmeras ampliadas 6×3' },
      { id: 'ops-command', name: 'Comando + Mapa + LPR', desc: '5 câmeras + Mapa DF + Alertas' }
    ];

    for (const p of presets) {
      const card = document.createElement('div');
      card.className = 'catalog-item';
      card.innerHTML = `
        <p class="catalog-title">${p.name}</p>
        <span class="catalog-meta">${p.desc}</span>
        <div class="catalog-actions"><button type="button" class="chip-btn">Aplicar</button></div>
      `;
      card.querySelector('button').addEventListener('click', () => applyPreset(p.id));
      drawerBodyEl.appendChild(card);
    }

    for (const [name, saved] of Object.entries(state.savedLayouts)) {
      const card = document.createElement('div');
      card.className = 'catalog-item';
      card.innerHTML = `
        <p class="catalog-title">★ ${name}</p>
        <span class="catalog-meta">${saved.length} blocos personalizados</span>
        <div class="catalog-actions">
          <button type="button" class="chip-btn">Carregar</button>
          <button type="button" class="chip-btn">Excluir</button>
        </div>
      `;
      const [loadBtn, delBtn] = card.querySelectorAll('button');
      loadBtn.addEventListener('click', () => applyPreset(name));
      delBtn.addEventListener('click', () => {
        delete state.savedLayouts[name];
        persistState();
        renderDrawer('layouts');
      });
      drawerBodyEl.appendChild(card);
    }
  } else if (tab === 'widgets') {
    drawerTitleEl.textContent = 'Módulos Táticos Arrastáveis';
    for (const w of WIDGET_CATALOG) {
      const inWall = state.layout.some((i) => i.itemId === w.id);
      const card = document.createElement('div');
      card.className = 'catalog-item';
      card.draggable = !inWall;
      card.innerHTML = `
        <p class="catalog-title">${w.name}</p>
        <span class="catalog-meta">${w.sector}</span>
        <div class="catalog-actions">
          <button type="button" class="chip-btn">${inWall ? 'Remover' : '+ Adicionar ao Mosaico'}</button>
        </div>
      `;
      card.querySelector('button').addEventListener('click', () => {
        if (inWall) tileHandlers.onRemove(w.id);
        else addItemToWall(w.id, 'widget', 6, 2);
      });
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('application/json', JSON.stringify({ itemId: w.id, kind: 'widget' }));
      });
      drawerBodyEl.appendChild(card);
    }
  } else if (tab === 'alerts') {
    drawerTitleEl.textContent = 'Alertas Ativos · BNMP & LPR';
    for (const ev of state.events) {
      const card = document.createElement('div');
      card.className = `catalog-item`;
      card.style.borderInlineStart = `3px solid ${ev.severity === 'critical' ? 'var(--danger)' : 'var(--warning)'}`;
      card.innerHTML = `
        <div style="display:flex;gap:10px;align-items:center">
          <img src="${ev.dbImage}" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:6px;border:1px solid var(--border-subtle)">
          <div style="min-width:0;flex:1">
            <p class="catalog-title">${ev.title}</p>
            <span class="catalog-meta">${ev.location} · ${ev.matchScore ? `${ev.matchScore}% match` : ''}</span>
          </div>
        </div>
        <div class="catalog-actions" style="justify-content:space-between;align-items:center">
          <span class="badge-status">${ev.status}</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="action-btn" style="min-block-size:26px;padding:3px 10px" data-open-compare="${ev.id}">Visualizar</button>
          </div>
        </div>
      `;
      card.querySelector('[data-open-compare]').addEventListener('click', () => openAlertCompare(ev.id));
      drawerBodyEl.appendChild(card);
    }
  }
}

gridEl.addEventListener('dragover', (e) => {
  e.preventDefault();
});

gridEl.addEventListener('drop', (e) => {
  e.preventDefault();
  try {
    const data = JSON.parse(e.dataTransfer.getData('application/json'));
    if (!data?.itemId) return;
    addItemToWall(data.itemId, data.kind, data.kind === 'widget' ? 6 : 4, data.kind === 'widget' ? 2 : 3);
  } catch {
    // Ignore non-JSON drops
  }
});

// Rail quick toggles: Lock, AI/LPR, Theme, Help
const lockBtn = document.getElementById('btn-lock-layout');
const lockLabel = document.getElementById('lock-label');
function syncLockUI() {
  gridCtrl.setLocked(state.locked);
  lockBtn.setAttribute('aria-pressed', String(state.locked));
  lockLabel.textContent = state.locked ? 'Travado' : 'Livre';
}
lockBtn.addEventListener('click', () => {
  state.locked = !state.locked;
  persistState();
  syncLockUI();
  showToast(state.locked ? 'Mosaico travado contra alterações acidentais.' : 'Modo edição livre ativado.');
});

const aiBtn = document.getElementById('btn-toggle-ai');
function syncAiUI() {
  renderer.setAiEnabled(state.aiEnabled);
  aiBtn.setAttribute('aria-pressed', String(state.aiEnabled));
}
aiBtn.addEventListener('click', () => {
  state.aiEnabled = !state.aiEnabled;
  persistState();
  syncAiUI();
});

const themeBtn = document.getElementById('btn-theme-toggle');
function syncThemeUI() {
  document.documentElement.dataset.theme = state.theme;
  themeBtn.setAttribute('aria-pressed', String(state.theme === 'light'));
}
themeBtn.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  persistState();
  syncThemeUI();
});

// Dialog: Fugitive / Alert Comparison (Database vs Camera Capture)
const compareDialog = document.getElementById('dialog-alert-compare');
const compareTitle = document.getElementById('compare-title');
const compareSubtitle = document.getElementById('compare-subtitle');
const compareSeverity = document.getElementById('compare-severity');
const compareStatus = document.getElementById('compare-status');
const compareRisk = document.getElementById('compare-risk');
const compareDbImg = document.getElementById('compare-db-img');
const compareCamImg = document.getElementById('compare-cam-img');
const compareDossier = document.getElementById('compare-dossier');
const compareCaptureInfo = document.getElementById('compare-capture-info');
const compareReticle = document.getElementById('compare-reticle');
const compareReticleLabel = document.getElementById('compare-reticle-label');
const compareScore = document.getElementById('compare-score');
const compareScoreBar = document.getElementById('compare-score-bar');
const compareMetrics = document.getElementById('compare-metrics');
const toggleBioBtn = document.getElementById('btn-toggle-biometric-box');

function openAlertCompare(eventId) {
  const ev = getEvent(eventId);
  if (!ev) return;
  activeCompareEventId = eventId;
  const cam = getCamera(ev.cameraId);

  compareSeverity.textContent = ev.kind === 'facial' ? 'MANDADO DE PRISÃO · BNMP' : 'CERCO ELETRÔNICO · LPR';
  compareStatus.textContent = ev.status || 'PENDENTE';
  compareTitle.textContent = ev.suspect?.name || ev.title;
  compareSubtitle.textContent = `${ev.location} · Capturado às ${ev.capturedAt || 'Tempo real'}`;
  compareRisk.textContent = ev.suspect?.risk || 'PRIORITÁRIO';

  compareDbImg.src = ev.dbImage;
  compareDbImg.style.objectPosition = ev.kind === 'facial' ? 'center 18%' : 'center center';
  compareCamImg.src = ev.camImage;

  const box = ev.box || { x: 35, y: 20, w: 25, h: 35 };
  compareReticle.hidden = false;
  compareReticle.style.left = `${box.x}%`;
  compareReticle.style.top = `${box.y}%`;
  compareReticle.style.width = `${box.w}%`;
  compareReticle.style.height = `${box.h}%`;
  compareReticleLabel.textContent = `${ev.matchScore}% MATCH · ${cam?.code || 'CAM'}`;
  toggleBioBtn.setAttribute('aria-pressed', 'true');
  toggleBioBtn.classList.add('is-active');

  const s = ev.suspect || {};
  compareDossier.innerHTML = `
    <dt>Registro:</dt><dd>${s.document || ev.plate}</dd>
    <dt>Mandado / Ref.:</dt><dd>${s.warrant || '—'}</dd>
    <dt>Tipificação:</dt><dd>${s.offense || ev.title}</dd>
    <dt>Origem:</dt><dd>${s.court || 'SSP-DF'}</dd>
  `;

  compareCaptureInfo.innerHTML = `
    <div><strong>Câmera:</strong> ${cam ? `${cam.code} (${cam.type})` : ev.cameraId}</div>
    <div><strong>Batalhão:</strong> ${cam?.sector || 'PMDF'}</div>
    <div><strong>Horário:</strong> ${ev.capturedAt || 'Agora'}</div>
    <div><strong>Protocolo:</strong> ${ev.plate}</div>
  `;

  compareScore.textContent = `${ev.matchScore.toFixed(1)}%`;
  compareScoreBar.style.width = `${Math.min(100, ev.matchScore)}%`;

  compareMetrics.innerHTML = '';
  for (const m of ev.biometrics || []) {
    const pill = document.createElement('div');
    pill.className = 'bio-pill';
    pill.innerHTML = `<span>${m.label}</span><strong>${m.value}</strong>`;
    compareMetrics.appendChild(pill);
  }

  compareDialog.showModal();
}

compareDialog.addEventListener('close', () => {
  compareDialog.returnValue = '';
  activeCompareEventId = null;
});

toggleBioBtn.addEventListener('click', () => {
  const show = compareReticle.hidden;
  compareReticle.hidden = !show;
  toggleBioBtn.setAttribute('aria-pressed', String(show));
  toggleBioBtn.classList.toggle('is-active', show);
});

document.getElementById('btn-compare-dispatch').addEventListener('click', () => {
  const ev = getEvent(activeCompareEventId);
  if (!ev) return;
  ev.status = 'VTR DESPACHADA';
  compareStatus.textContent = ev.status;
  persistState();
  renderWall();
  if (activeDrawerTab) renderDrawer(activeDrawerTab);
  showToast(`Viatura despachada para ${ev.location} (${ev.plate}).`);
});

document.getElementById('btn-compare-dismiss').addEventListener('click', () => {
  const ev = getEvent(activeCompareEventId);
  if (!ev) return;
  ev.status = 'DESCARTADO';
  const cam = getCamera(ev.cameraId);
  if (cam) cam.alertText = '';
  persistState();
  renderWall();
  if (activeDrawerTab) renderDrawer(activeDrawerTab);
  compareDialog.close('dismissed');
  showToast('Alerta marcado como falso positivo.');
});

document.getElementById('btn-compare-live').addEventListener('click', () => {
  const ev = getEvent(activeCompareEventId);
  if (!ev) return;
  const camId = ev.cameraId;
  compareDialog.close('live');
  openSpotlight(camId);
});

document.getElementById('btn-compare-export').addEventListener('click', () => {
  const ev = getEvent(activeCompareEventId);
  if (!ev) return;
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 560;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = '#0e1522';
  ctx.fillRect(0, 0, c.width, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`PMDF SMARTEYE · LAUDO COMPARATIVO (${ev.matchScore}% MATCH)`, 24, 38);

  if (compareDbImg.complete) ctx.drawImage(compareDbImg, 24, 84, 500, 340);
  if (compareCamImg.complete) ctx.drawImage(compareCamImg, 556, 84, 500, 340);

  // Draw reticle onto exported capture
  const box = ev.box || { x: 35, y: 20, w: 25, h: 35 };
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.strokeRect(556 + (box.x / 100) * 500, 84 + (box.y / 100) * 340, (box.w / 100) * 500, (box.h / 100) * 340);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('BANCO DE DADOS (BNMP / INFOPEN)', 24, 448);
  ctx.fillText(`CAPTURA CÂMERA · ${ev.location}`, 556, 448);
  ctx.fillStyle = '#eef4ff';
  ctx.font = '15px sans-serif';
  ctx.fillText(`${ev.suspect?.name || ev.title} · ${ev.suspect?.warrant || ev.plate}`, 24, 482);
  ctx.fillText(`Gerado em ${new Date().toLocaleString('pt-BR')} · Status: ${ev.status}`, 24, 512);

  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `laudo-smarteye-${ev.plate.toLowerCase()}.png`;
  a.click();
  showToast('Laudo comparativo PNG exportado.');
});

// Dialog: Spotlight Inspector
const spotlightDialog = document.getElementById('dialog-spotlight');
const spotlightCanvas = document.getElementById('spotlight-canvas');
const spotlightTitle = document.getElementById('spotlight-title');
const spotlightSub = document.getElementById('spotlight-subtitle');
const spotlightZoomVal = document.getElementById('spotlight-zoom-val');
const scrubRange = document.getElementById('spotlight-scrub');
const scrubLabel = document.getElementById('spotlight-scrub-label');

function openSpotlight(camId) {
  const cam = getCamera(camId);
  if (!cam) return;
  spotlightCamId = camId;
  spotlightSourceVideo = gridEl.querySelector(`[data-item-id="${camId}"] video`);
  if (!spotlightSourceVideo && cam.videoSrc) {
    spotlightSourceVideo = document.createElement('video');
    spotlightSourceVideo.src = cam.videoSrc;
    spotlightSourceVideo.muted = true;
    spotlightSourceVideo.loop = true;
    spotlightSourceVideo.playsInline = true;
    spotlightSourceVideo.play().catch(() => {});
  }

  spotlightTitle.textContent = `${cam.code} · ${cam.name}`;
  spotlightSub.textContent = `${cam.sector} · ${cam.type} · ${cam.bitrate}`;
  spotlightZoomVal.textContent = `${(cam.zoom || 1).toFixed(1)}×`;
  scrubRange.value = String(cam.scrubOffsetSec || 0);
  scrubLabel.textContent = cam.scrubOffsetSec ? `${cam.scrubOffsetSec}s DVR` : 'Tempo real';

  renderer.register(spotlightCanvas, () => getCamera(spotlightCamId), {
    videoEl: spotlightSourceVideo,
    drawVideoToCanvas: true,
    ownsVideo: false
  });
  spotlightDialog.showModal();
}

spotlightDialog.addEventListener('close', () => {
  spotlightDialog.returnValue = '';
  renderer.unregister(spotlightCanvas);
  spotlightCamId = null;
  spotlightSourceVideo = null;
});

document.querySelectorAll('.ptz-btn[data-ptz]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cam = getCamera(spotlightCamId);
    if (!cam) return;
    const dir = btn.dataset.ptz;
    if (dir === 'up') cam.panY = Math.max(-1, (cam.panY || 0) - 0.15);
    if (dir === 'down') cam.panY = Math.min(1, (cam.panY || 0) + 0.15);
    if (dir === 'left') cam.panX = Math.max(-1, (cam.panX || 0) - 0.15);
    if (dir === 'right') cam.panX = Math.min(1, (cam.panX || 0) + 0.15);
    if (dir === 'home') {
      cam.panX = 0;
      cam.panY = 0;
      cam.zoom = 1;
      spotlightZoomVal.textContent = '1.0×';
    }
    persistState();
  });
});

document.getElementById('btn-ptz-zoom-in').addEventListener('click', () => {
  const cam = getCamera(spotlightCamId);
  if (!cam) return;
  cam.zoom = Math.min(4, Number(((cam.zoom || 1) + 0.25).toFixed(2)));
  spotlightZoomVal.textContent = `${cam.zoom.toFixed(1)}×`;
  persistState();
  renderWall();
});

document.getElementById('btn-ptz-zoom-out').addEventListener('click', () => {
  const cam = getCamera(spotlightCamId);
  if (!cam) return;
  cam.zoom = Math.max(1, Number(((cam.zoom || 1) - 0.25).toFixed(2)));
  spotlightZoomVal.textContent = `${cam.zoom.toFixed(1)}×`;
  persistState();
  renderWall();
});

document.querySelectorAll('[data-vis]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cam = getCamera(spotlightCamId);
    if (!cam) return;
    cam.visualMode = btn.dataset.vis;
    persistState();
    renderWall();
  });
});

scrubRange.addEventListener('input', () => {
  const cam = getCamera(spotlightCamId);
  if (!cam) return;
  cam.scrubOffsetSec = Number(scrubRange.value);
  scrubLabel.textContent = cam.scrubOffsetSec === 0 ? 'Tempo real' : `${cam.scrubOffsetSec}s DVR`;
  if (spotlightSourceVideo && spotlightSourceVideo.duration) {
    const targetTime = ((Math.abs(cam.scrubOffsetSec) % spotlightSourceVideo.duration));
    spotlightSourceVideo.currentTime = targetTime;
  }
});

document.getElementById('btn-spotlight-live').addEventListener('click', () => {
  const cam = getCamera(spotlightCamId);
  if (!cam) return;
  cam.scrubOffsetSec = 0;
  scrubRange.value = '0';
  scrubLabel.textContent = 'Tempo real';
});

document.getElementById('btn-spotlight-snap').addEventListener('click', () => {
  if (spotlightCamId) tileHandlers.onSnapshot(spotlightCamId, spotlightCanvas, spotlightSourceVideo);
});

document.getElementById('btn-spotlight-flag').addEventListener('click', () => {
  const cam = getCamera(spotlightCamId);
  if (!cam) return;
  const newEv = {
    id: `ev-${Date.now()}`,
    kind: 'lpr',
    severity: 'critical',
    status: 'DESPACHADA',
    plate: cam.plate || 'PMDF-OBS',
    title: `Ocorrência registrada (${cam.code})`,
    cameraId: cam.id,
    location: cam.name,
    capturedAt: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
    matchScore: 95.0,
    dbImage: 'assets/alerts/fugitive-1-db.jpg',
    camImage: cam.posterSrc || 'assets/alerts/fugitive-1-cam.jpg',
    box: { x: 38, y: 24, w: 22, h: 30 },
    suspect: {
      name: 'Ocorrência Manual · Operador COPOM',
      document: `Câmera ${cam.code}`,
      warrant: `Registro imediato ${new Date().toLocaleTimeString('pt-BR')}`,
      offense: 'Monitoramento Preventivo / Abordagem',
      court: cam.sector,
      risk: 'EM VERIFICAÇÃO'
    },
    biometrics: [
      { label: 'Origem', value: 'Operador' },
      { label: 'Câmera', value: cam.code }
    ]
  };
  state.events.unshift(newEv);
  cam.alertText = 'OCORRÊNCIA ATIVA';
  persistState();
  renderWall();
  if (activeDrawerTab === 'alerts') renderDrawer('alerts');
  showToast(`Ocorrência registrada no COPOM para ${cam.code}.`);
});

// Dialog: Add Custom Camera
const addCamDialog = document.getElementById('dialog-add-camera');
const addCamForm = document.getElementById('form-add-camera');

document.getElementById('btn-add-camera').addEventListener('click', () => {
  addCamDialog.showModal();
});
document.getElementById('btn-cancel-add').addEventListener('click', () => {
  addCamDialog.close('cancel');
});
addCamDialog.addEventListener('close', () => {
  addCamDialog.returnValue = '';
});

addCamForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(addCamForm);
  const [colSpan, rowSpan] = String(fd.get('size')).split('x').map(Number);
  const nextNum = state.cameras.length + 1;
  const id = `cam-${Date.now()}`;
  const code = `CAM-${String(nextNum).padStart(2, '0')}`;
  const scene = String(fd.get('scene'));
  const media = SCENE_MEDIA[scene] || SCENE_MEDIA.avenue;

  const newCam = {
    id,
    code,
    name: String(fd.get('name')).trim(),
    sector: String(fd.get('sector')),
    type: String(fd.get('type')),
    scene,
    videoSrc: media.videoSrc,
    posterSrc: media.posterSrc,
    bitrate: '4.2 Mbps',
    fps: 30,
    mapPos: { x: 45 + (nextNum % 4) * 6, y: 38 + (nextNum % 3) * 7 },
    plate: `DF${nextNum}P90`,
    alertText: '',
    visualMode: 'normal',
    zoom: 1,
    panX: 0,
    panY: 0,
    scrubOffsetSec: 0
  };
  state.cameras.push(newCam);
  addItemToWall(id, 'camera', colSpan || 4, rowSpan || 3);
  addCamForm.reset();
  addCamDialog.close('added');
});

// Dialog: Help
const helpDialog = document.getElementById('dialog-help');
document.getElementById('btn-help-open').addEventListener('click', () => {
  helpDialog.showModal();
});
helpDialog.addEventListener('close', () => {
  helpDialog.returnValue = '';
});

// Live Brasília clock tick
function updateClocks() {
  const now = new Date();
  const formatted = now.toLocaleTimeString('pt-BR', {
    hour12: false,
    timeZone: 'America/Sao_Paulo'
  });
  const globalClock = document.getElementById('global-clock');
  if (globalClock) {
    globalClock.textContent = `${formatted} BRT`;
    globalClock.dateTime = now.toISOString();
  }
  for (const el of document.querySelectorAll('.live-tile-clock')) {
    el.textContent = formatted;
  }
}

// Splash Intro Animation Controller
const splashEl = document.getElementById('splash-intro');
const skipIntroBtn = document.getElementById('btn-skip-intro');
const replayIntroBtn = document.getElementById('btn-replay-intro');
let splashTimer = null;

function hideSplash(immediate = false) {
  if (!splashEl || splashEl.hidden) return;
  clearTimeout(splashTimer);
  if (immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    splashEl.classList.remove('is-playing', 'is-leaving');
    splashEl.hidden = true;
    return;
  }
  splashEl.classList.add('is-leaving');
  const finish = () => {
    splashEl.classList.remove('is-playing', 'is-leaving');
    splashEl.hidden = true;
  };
  if (splashEl.getAnimations().length > 0) {
    splashEl.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 550);
  } else {
    finish();
  }
}

function playSplashIntro() {
  if (!splashEl) return;
  clearTimeout(splashTimer);
  splashEl.hidden = false;
  splashEl.classList.remove('is-leaving', 'is-playing');
  // Restart CSS animations cleanly on replay
  void splashEl.offsetWidth;
  splashEl.classList.add('is-playing');
  const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 2550;
  splashTimer = setTimeout(() => hideSplash(false), duration);
}

skipIntroBtn?.addEventListener('click', () => hideSplash(true));
replayIntroBtn?.addEventListener('click', () => playSplashIntro());
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && splashEl && !splashEl.hidden) {
    hideSplash(true);
  }
});

playSplashIntro();

syncThemeUI();
syncLockUI();
syncAiUI();
syncPresetChips();
renderWall();
updateClocks();
setInterval(updateClocks, 1000);
