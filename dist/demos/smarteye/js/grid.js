/**
 * 12-column adaptive tiling grid engine.
 * Resizing any tile automatically shrinks or expands neighboring tiles along
 * closed split boundaries so the mosaic stays cleanly fitted inside the viewport.
 */

const GRID_COLS = 12;
const DEFAULT_ROWS = 6;
const MIN_COL_SPAN = 2;
const MIN_ROW_SPAN = 2;

export function rectsOverlap(a, b) {
  return (
    a.col < b.col + b.colSpan &&
    a.col + a.colSpan > b.col &&
    a.row < b.row + b.rowSpan &&
    a.row + a.rowSpan > b.row
  );
}

function spansOverlap(aStart, aLen, bStart, bLen) {
  return aStart < bStart + bLen && aStart + aLen > bStart;
}

/**
 * Find the minimal closed group of tiles on both sides of a vertical split line `splitX`
 * spanning the vertical extent of `seedItem`.
 */
function collectVerticalSplitGroups(layout, splitX, seedItem) {
  let minRow = seedItem.row;
  let maxRow = seedItem.row + seedItem.rowSpan;
  const left = new Set();
  const right = new Set();

  let changed = true;
  while (changed) {
    changed = false;
    for (const item of layout) {
      if (!spansOverlap(item.row, item.rowSpan, minRow, maxRow - minRow)) continue;
      if (item.col + item.colSpan === splitX && !left.has(item)) {
        left.add(item);
        if (item.row < minRow) { minRow = item.row; changed = true; }
        if (item.row + item.rowSpan > maxRow) { maxRow = item.row + item.rowSpan; changed = true; }
      } else if (item.col === splitX && !right.has(item)) {
        right.add(item);
        if (item.row < minRow) { minRow = item.row; changed = true; }
        if (item.row + item.rowSpan > maxRow) { maxRow = item.row + item.rowSpan; changed = true; }
      }
    }
  }

  // Verify the split spans cleanly across both sides (no tile crosses splitX in [minRow, maxRow))
  const crosses = layout.some(
    (item) =>
      spansOverlap(item.row, item.rowSpan, minRow, maxRow - minRow) &&
      item.col < splitX &&
      item.col + item.colSpan > splitX
  );
  if (crosses || left.size === 0 || right.size === 0) return null;

  const leftCoverage = [...left].reduce((acc, i) => acc + i.rowSpan, 0);
  const rightCoverage = [...right].reduce((acc, i) => acc + i.rowSpan, 0);
  // Ensure closed contiguous coverage without gaps
  if (leftCoverage < maxRow - minRow || rightCoverage < maxRow - minRow) return null;

  return { left: [...left], right: [...right] };
}

/**
 * Find the minimal closed group of tiles on both sides of a horizontal split line `splitY`.
 */
function collectHorizontalSplitGroups(layout, splitY, seedItem) {
  let minCol = seedItem.col;
  let maxCol = seedItem.col + seedItem.colSpan;
  const top = new Set();
  const bottom = new Set();

  let changed = true;
  while (changed) {
    changed = false;
    for (const item of layout) {
      if (!spansOverlap(item.col, item.colSpan, minCol, maxCol - minCol)) continue;
      if (item.row + item.rowSpan === splitY && !top.has(item)) {
        top.add(item);
        if (item.col < minCol) { minCol = item.col; changed = true; }
        if (item.col + item.colSpan > maxCol) { maxCol = item.col + item.colSpan; changed = true; }
      } else if (item.row === splitY && !bottom.has(item)) {
        bottom.add(item);
        if (item.col < minCol) { minCol = item.col; changed = true; }
        if (item.col + item.colSpan > maxCol) { maxCol = item.col + item.colSpan; changed = true; }
      }
    }
  }

  const crosses = layout.some(
    (item) =>
      spansOverlap(item.col, item.colSpan, minCol, maxCol - minCol) &&
      item.row < splitY &&
      item.row + item.rowSpan > splitY
  );
  if (crosses || top.size === 0 || bottom.size === 0) return null;

  const topCoverage = [...top].reduce((acc, i) => acc + i.colSpan, 0);
  const bottomCoverage = [...bottom].reduce((acc, i) => acc + i.colSpan, 0);
  if (topCoverage < maxCol - minCol || bottomCoverage < maxCol - minCol) return null;

  return { top: [...top], bottom: [...bottom] };
}

/**
 * Shift a vertical split line by `dx` (+ right, - left) using coupled neighbor resizing.
 * Returns a new layout if valid, or null if blocked by MIN_COL_SPAN.
 */
function tryShiftVerticalSplit(layout, splitX, seedItem, dx) {
  if (dx === 0) return layout;
  const copy = layout.map((i) => ({ ...i }));
  const seed = copy.find((i) => i.itemId === seedItem.itemId);
  if (!seed) return null;

  const groups = collectVerticalSplitGroups(copy, splitX, seed);
  if (!groups) return null;

  if (dx > 0) {
    // Moving split right: shrink `right` group, grow `left` group
    const maxShrink = Math.min(...groups.right.map((i) => i.colSpan - MIN_COL_SPAN));
    const step = Math.min(dx, maxShrink);
    if (step > 0) {
      for (const item of groups.left) item.colSpan += step;
      for (const item of groups.right) {
        item.col += step;
        item.colSpan -= step;
      }
    }
    const remaining = dx - step;
    if (remaining > 0) {
      // Cascade into the next split to the right if a neighbor is already at MIN_COL_SPAN
      const nextRight = groups.right[0];
      const nextSplitX = nextRight.col + nextRight.colSpan;
      if (nextSplitX <= GRID_COLS) {
        const cascaded = tryShiftVerticalSplit(copy, nextSplitX, nextRight, remaining);
        if (cascaded) {
          const updatedSeed = cascaded.find((i) => i.itemId === seed.itemId);
          return tryShiftVerticalSplit(cascaded, updatedSeed.col + updatedSeed.colSpan, updatedSeed, remaining);
        }
      }
      return step > 0 ? copy : null;
    }
    return copy;
  } else {
    // Moving split left (dx < 0): shrink `left` group, grow `right` group
    const absDx = -dx;
    const maxShrink = Math.min(...groups.left.map((i) => i.colSpan - MIN_COL_SPAN));
    const step = Math.min(absDx, maxShrink);
    if (step > 0) {
      for (const item of groups.left) item.colSpan -= step;
      for (const item of groups.right) {
        item.col -= step;
        item.colSpan += step;
      }
    }
    const remaining = absDx - step;
    if (remaining > 0) {
      const nextLeft = groups.left[0];
      const nextSplitX = nextLeft.col;
      if (nextSplitX > 1) {
        const cascaded = tryShiftVerticalSplit(copy, nextSplitX, nextLeft, -remaining);
        if (cascaded) {
          const updatedSeed = cascaded.find((i) => i.itemId === seed.itemId);
          return tryShiftVerticalSplit(cascaded, updatedSeed.col, updatedSeed, -remaining);
        }
      }
      return step > 0 ? copy : null;
    }
    return copy;
  }
}

/**
 * Shift a horizontal split line by `dy` (+ down, - up) using coupled neighbor resizing.
 */
function tryShiftHorizontalSplit(layout, splitY, seedItem, dy) {
  if (dy === 0) return layout;
  const copy = layout.map((i) => ({ ...i }));
  const seed = copy.find((i) => i.itemId === seedItem.itemId);
  if (!seed) return null;

  const groups = collectHorizontalSplitGroups(copy, splitY, seed);
  if (!groups) return null;

  const totalRows = Math.max(DEFAULT_ROWS, ...copy.map((i) => i.row + i.rowSpan - 1));

  if (dy > 0) {
    // Moving split down: shrink `bottom` group, grow `top` group
    const maxShrink = Math.min(...groups.bottom.map((i) => i.rowSpan - MIN_ROW_SPAN));
    const step = Math.min(dy, maxShrink);
    if (step > 0) {
      for (const item of groups.top) item.rowSpan += step;
      for (const item of groups.bottom) {
        item.row += step;
        item.rowSpan -= step;
      }
    }
    const remaining = dy - step;
    if (remaining > 0) {
      const nextBottom = groups.bottom[0];
      const nextSplitY = nextBottom.row + nextBottom.rowSpan;
      if (nextSplitY <= totalRows) {
        const cascaded = tryShiftHorizontalSplit(copy, nextSplitY, nextBottom, remaining);
        if (cascaded) {
          const updatedSeed = cascaded.find((i) => i.itemId === seed.itemId);
          return tryShiftHorizontalSplit(cascaded, updatedSeed.row + updatedSeed.rowSpan, updatedSeed, remaining);
        }
      }
      return step > 0 ? copy : null;
    }
    return copy;
  } else {
    // Moving split up: shrink `top` group, grow `bottom` group
    const absDy = -dy;
    const maxShrink = Math.min(...groups.top.map((i) => i.rowSpan - MIN_ROW_SPAN));
    const step = Math.min(absDy, maxShrink);
    if (step > 0) {
      for (const item of groups.top) item.rowSpan -= step;
      for (const item of groups.bottom) {
        item.row -= step;
        item.rowSpan += step;
      }
    }
    const remaining = absDy - step;
    if (remaining > 0) {
      const nextTop = groups.top[0];
      const nextSplitY = nextTop.row;
      if (nextSplitY > 1) {
        const cascaded = tryShiftHorizontalSplit(copy, nextSplitY, nextTop, -remaining);
        if (cascaded) {
          const updatedSeed = cascaded.find((i) => i.itemId === seed.itemId);
          return tryShiftHorizontalSplit(cascaded, updatedSeed.row, updatedSeed, -remaining);
        }
      }
      return step > 0 ? copy : null;
    }
    return copy;
  }
}

/**
 * Adaptively resize `itemId` by `(dCols, dRows)` along preferred edge ('right'/'left', 'bottom'/'top'),
 * automatically shrinking or expanding adjacent tiles to preserve the viewport fit.
 */
export function resizeAdaptive(layout, itemId, dCols, dRows, edges = {}) {
  let current = layout.map((i) => ({ ...i }));

  if (dCols !== 0) {
    const item = current.find((i) => i.itemId === itemId);
    if (item) {
      const rightSplit = item.col + item.colSpan;
      const leftSplit = item.col;
      const preferLeft = edges.h === 'left' || rightSplit > GRID_COLS;

      let next = null;
      if (preferLeft && leftSplit > 1) {
        // Growing via left edge shifts split left (-dCols); shrinking shifts right (+dCols)
        next = tryShiftVerticalSplit(current, leftSplit, item, -dCols);
      } else if (rightSplit <= GRID_COLS) {
        next = tryShiftVerticalSplit(current, rightSplit, item, dCols);
      }
      if (!next && leftSplit > 1) {
        next = tryShiftVerticalSplit(current, leftSplit, item, -dCols);
      }
      if (next) current = next;
    }
  }

  if (dRows !== 0) {
    const item = current.find((i) => i.itemId === itemId);
    if (item) {
      const totalRows = Math.max(DEFAULT_ROWS, ...current.map((i) => i.row + i.rowSpan - 1));
      const bottomSplit = item.row + item.rowSpan;
      const topSplit = item.row;
      const preferTop = edges.v === 'top' || bottomSplit > totalRows;

      let next = null;
      if (preferTop && topSplit > 1) {
        next = tryShiftHorizontalSplit(current, topSplit, item, -dRows);
      } else if (bottomSplit <= totalRows) {
        next = tryShiftHorizontalSplit(current, bottomSplit, item, dRows);
      }
      if (!next && topSplit > 1) {
        next = tryShiftHorizontalSplit(current, topSplit, item, -dRows);
      }
      if (next) current = next;
    }
  }

  return current;
}

/**
 * Push colliding tiles downward when moving/adding non-tiling items.
 */
export function resolveCollisions(layout, anchorId) {
  const items = layout.map((item) => ({ ...item }));
  const sorted = items.sort((a, b) => {
    if (a.itemId === anchorId) return -1;
    if (b.itemId === anchorId) return 1;
    return a.row - b.row || a.col - b.col;
  });

  const placed = [];
  for (const item of sorted) {
    item.col = Math.max(1, Math.min(GRID_COLS - item.colSpan + 1, item.col));
    item.row = Math.max(1, item.row);

    let guard = 0;
    while (placed.some((other) => rectsOverlap(item, other)) && guard < 100) {
      item.row += 1;
      guard += 1;
    }
    placed.push(item);
  }
  return placed;
}

export function findNextAvailableSlot(layout, colSpan = 4, rowSpan = 3) {
  for (let row = 1; row <= 40; row++) {
    for (let col = 1; col <= GRID_COLS - colSpan + 1; col++) {
      const candidate = { col, row, colSpan, rowSpan };
      if (!layout.some((existing) => rectsOverlap(candidate, existing))) {
        return { col, row };
      }
    }
  }
  return { col: 1, row: 1 };
}

export class GridController {
  constructor({ gridEl, previewEl, onLayoutChange, onLiveLayoutPreview, onAnnounce }) {
    this.gridEl = gridEl;
    this.previewEl = previewEl;
    this.onLayoutChange = onLayoutChange;
    this.onLiveLayoutPreview = onLiveLayoutPreview;
    this.onAnnounce = onAnnounce;
    this.locked = false;
    this.getLayout = () => [];
  }

  setLayoutProvider(fn) {
    this.getLayout = fn;
  }

  setLocked(locked) {
    this.locked = locked;
    this.gridEl.classList.toggle('is-locked', locked);
  }

  getMetrics() {
    const rect = this.gridEl.getBoundingClientRect();
    const styles = getComputedStyle(this.gridEl);
    const gap = parseFloat(styles.columnGap) || 10;
    const colW = (rect.width - gap * (GRID_COLS - 1)) / GRID_COLS;
    const rowTracks = styles.gridTemplateRows.split(' ');
    const rowH = parseFloat(rowTracks[0]) || Math.max(84, (rect.height - gap * 5) / 6);
    return { rect, gap, colW, rowH };
  }

  bindTile(tileEl, itemId, label) {
    const handle = tileEl.querySelector('.tile-drag-handle');
    if (handle) {
      this.bindDrag(tileEl, handle, itemId, label);
      this.bindKeyboard(handle, itemId, label);
    }

    for (const resizeHandle of tileEl.querySelectorAll('.tile-resize-handle')) {
      const axis = resizeHandle.dataset.resizeAxis || 'se';
      this.bindResize(tileEl, resizeHandle, itemId, label, axis);
    }
  }

  bindDrag(tileEl, handle, itemId, label) {
    let startX = 0;
    let startY = 0;
    let active = false;
    let startItem = null;
    let targetCol = 1;
    let targetRow = 1;

    handle.addEventListener('pointerdown', (event) => {
      if (this.locked || event.button !== 0) return;
      const layout = this.getLayout();
      startItem = layout.find((i) => i.itemId === itemId);
      if (!startItem) return;

      startX = event.clientX;
      startY = event.clientY;
      targetCol = startItem.col;
      targetRow = startItem.row;
      active = false;
      handle.setPointerCapture(event.pointerId);
    });

    handle.addEventListener('pointermove', (event) => {
      if (!handle.hasPointerCapture(event.pointerId) || !startItem) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (!active && Math.hypot(dx, dy) < 4) return;
      if (!active) {
        active = true;
        handle.classList.add('dragging');
        tileEl.classList.add('is-dragging');
        this.gridEl.classList.add('is-editing');
        this.previewEl.hidden = false;
      }

      tileEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      const { colW, rowH, gap } = this.getMetrics();
      const stepX = colW + gap;
      const stepY = rowH + gap;
      const dCols = Math.round(dx / stepX);
      const dRows = Math.round(dy / stepY);

      targetCol = Math.max(1, Math.min(GRID_COLS - startItem.colSpan + 1, startItem.col + dCols));
      targetRow = Math.max(1, startItem.row + dRows);

      this.previewEl.style.gridColumn = `${targetCol} / span ${startItem.colSpan}`;
      this.previewEl.style.gridRow = `${targetRow} / span ${startItem.rowSpan}`;
    });

    const finishDrag = () => {
      if (!active || !startItem) {
        startItem = null;
        active = false;
        return;
      }
      handle.classList.remove('dragging');
      tileEl.classList.remove('is-dragging');
      tileEl.style.transform = '';
      this.gridEl.classList.remove('is-editing');
      this.previewEl.hidden = true;

      if (targetCol !== startItem.col || targetRow !== startItem.row) {
        this.commitMove(itemId, targetCol, targetRow, label);
      }
      startItem = null;
      active = false;
    };

    handle.addEventListener('lostpointercapture', finishDrag);
    handle.addEventListener('pointercancel', finishDrag);
  }

  bindResize(tileEl, resizeHandle, itemId, label, axis) {
    let startX = 0;
    let startY = 0;
    let baseLayout = null;
    let currentPreview = null;
    let lastSig = '';
    let active = false;

    resizeHandle.addEventListener('pointerdown', (event) => {
      if (this.locked || event.button !== 0) return;
      event.stopPropagation();
      baseLayout = this.getLayout().map((i) => ({ ...i }));
      const startItem = baseLayout.find((i) => i.itemId === itemId);
      if (!startItem) return;

      startX = event.clientX;
      startY = event.clientY;
      currentPreview = baseLayout;
      lastSig = '0,0';
      active = true;

      tileEl.classList.add('is-resizing');
      this.gridEl.classList.add('is-editing');
      resizeHandle.setPointerCapture(event.pointerId);
    });

    resizeHandle.addEventListener('pointermove', (event) => {
      if (!active || !resizeHandle.hasPointerCapture(event.pointerId) || !baseLayout) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const { colW, rowH, gap } = this.getMetrics();
      const stepX = colW + gap;
      const stepY = rowH + gap;

      let dCols = 0;
      let dRows = 0;
      const edges = {};

      if (axis === 'e' || axis === 'se') {
        dCols = Math.round(dx / stepX);
        edges.h = 'right';
      } else if (axis === 'w') {
        dCols = -Math.round(dx / stepX);
        edges.h = 'left';
      }

      if (axis === 's' || axis === 'se') {
        dRows = Math.round(dy / stepY);
        edges.v = 'bottom';
      }

      const sig = `${dCols},${dRows}`;
      if (sig === lastSig) return;
      lastSig = sig;

      currentPreview = resizeAdaptive(baseLayout, itemId, dCols, dRows, edges);
      if (this.onLiveLayoutPreview) {
        this.onLiveLayoutPreview(currentPreview);
      }
    });

    const finishResize = () => {
      if (!active || !baseLayout) {
        active = false;
        baseLayout = null;
        return;
      }
      tileEl.classList.remove('is-resizing');
      this.gridEl.classList.remove('is-editing');

      if (currentPreview) {
        const after = currentPreview.find((i) => i.itemId === itemId);
        const before = baseLayout.find((i) => i.itemId === itemId);
        if (
          after &&
          before &&
          (after.col !== before.col ||
            after.row !== before.row ||
            after.colSpan !== before.colSpan ||
            after.rowSpan !== before.rowSpan)
        ) {
          this.onLayoutChange(currentPreview);
          this.onAnnounce(`${label} redimensionado para ${after.colSpan} por ${after.rowSpan}`);
        } else if (this.onLiveLayoutPreview) {
          this.onLiveLayoutPreview(baseLayout);
        }
      }
      active = false;
      baseLayout = null;
      currentPreview = null;
    };

    resizeHandle.addEventListener('lostpointercapture', finishResize);
    resizeHandle.addEventListener('pointercancel', finishResize);
  }

  bindKeyboard(handle, itemId, label) {
    handle.addEventListener('keydown', (event) => {
      if (this.locked) return;
      const key = event.key;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
      event.preventDefault();

      const layout = this.getLayout();
      const item = layout.find((i) => i.itemId === itemId);
      if (!item) return;

      if (event.shiftKey) {
        let dCols = 0;
        let dRows = 0;
        if (key === 'ArrowRight') dCols = 1;
        if (key === 'ArrowLeft') dCols = -1;
        if (key === 'ArrowDown') dRows = 1;
        if (key === 'ArrowUp') dRows = -1;
        const next = resizeAdaptive(layout, itemId, dCols, dRows);
        const updated = next.find((i) => i.itemId === itemId);
        if (updated && (updated.colSpan !== item.colSpan || updated.rowSpan !== item.rowSpan)) {
          this.onLayoutChange(next);
          this.onAnnounce(`${label} redimensionado para ${updated.colSpan} por ${updated.rowSpan}`);
        }
      } else {
        let col = item.col;
        let row = item.row;
        if (key === 'ArrowRight') col = Math.min(GRID_COLS - item.colSpan + 1, col + 1);
        if (key === 'ArrowLeft') col = Math.max(1, col - 1);
        if (key === 'ArrowDown') row = row + 1;
        if (key === 'ArrowUp') row = Math.max(1, row - 1);
        if (col !== item.col || row !== item.row) {
          this.commitMove(itemId, col, row, label);
        }
      }
    });
  }

  commitMove(itemId, targetCol, targetRow, label) {
    const layout = this.getLayout().map((i) => ({ ...i }));
    const moved = layout.find((i) => i.itemId === itemId);
    if (!moved) return;

    const candidate = { ...moved, col: targetCol, row: targetRow };
    const overlapping = layout.filter(
      (other) => other.itemId !== itemId && rectsOverlap(candidate, other)
    );

    if (
      overlapping.length === 1 &&
      overlapping[0].colSpan === moved.colSpan &&
      overlapping[0].rowSpan === moved.rowSpan
    ) {
      const target = overlapping[0];
      const oldCol = moved.col;
      const oldRow = moved.row;
      moved.col = target.col;
      moved.row = target.row;
      target.col = oldCol;
      target.row = oldRow;
      this.onLayoutChange(layout);
      this.onAnnounce(`${label} trocou de posição para coluna ${moved.col}, linha ${moved.row}`);
      return;
    }

    moved.col = targetCol;
    moved.row = targetRow;
    const resolved = resolveCollisions(layout, itemId);
    this.onLayoutChange(resolved);
    this.onAnnounce(`${label} movido para coluna ${targetCol}, linha ${targetRow}`);
  }

  commitResizeDelta(itemId, dCols, dRows, label) {
    const layout = this.getLayout();
    const before = layout.find((i) => i.itemId === itemId);
    if (!before) return;
    const next = resizeAdaptive(layout, itemId, dCols, dRows);
    const after = next.find((i) => i.itemId === itemId);
    if (after && (after.colSpan !== before.colSpan || after.rowSpan !== before.rowSpan)) {
      this.onLayoutChange(next);
      this.onAnnounce(`${label} redimensionado para ${after.colSpan} por ${after.rowSpan}`);
    }
  }
}
