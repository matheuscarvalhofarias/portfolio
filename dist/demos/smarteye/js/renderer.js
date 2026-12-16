/**
 * Hybrid CCTV Video + AI/LPR Overlay Renderer.
 * Drives hardware-decoded <video> CCTV mock streams with offscreen pause,
 * reduced-motion respect, PTZ zoom/pan, IR/Thermal filters, and AI bounding boxes.
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export class FeedRenderer {
  constructor() {
    this.feeds = new Map();
    this.aiEnabled = true;
    this.rafId = null;
    this.lastFrameTime = 0;

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const item = this.feeds.get(entry.target);
          if (!item) continue;
          item.visible = entry.isIntersecting;
          this.syncVideoPlayback(item);
        }
      },
      { threshold: 0.05 }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stop();
        for (const item of this.feeds.values()) {
          item.videoEl?.pause();
        }
      } else {
        this.start();
        for (const item of this.feeds.values()) {
          this.syncVideoPlayback(item);
        }
      }
    });

    prefersReducedMotion.addEventListener('change', () => {
      for (const item of this.feeds.values()) {
        this.syncVideoPlayback(item);
      }
    });
  }

  syncVideoPlayback(item) {
    const v = item.videoEl;
    if (!v || item.ownsVideo === false) return;
    if (prefersReducedMotion.matches || !item.visible || document.hidden) {
      v.removeAttribute('autoplay');
      v.pause();
    } else {
      v.play().catch(() => {});
    }
  }

  register(canvas, getConfig, options = {}) {
    const entry = {
      canvas,
      ctx: canvas.getContext('2d', { alpha: true }),
      getConfig,
      videoEl: options.videoEl || null,
      drawVideoToCanvas: Boolean(options.drawVideoToCanvas),
      ownsVideo: options.ownsVideo !== false,
      visible: true
    };
    this.feeds.set(canvas, entry);
    this.observer.observe(canvas);
    this.syncVideoPlayback(entry);
    this.start();
  }

  unregister(canvas) {
    const entry = this.feeds.get(canvas);
    if (entry?.videoEl && entry.ownsVideo) {
      entry.videoEl.pause();
    }
    this.observer.unobserve(canvas);
    this.feeds.delete(canvas);
  }

  setAiEnabled(enabled) {
    this.aiEnabled = enabled;
  }

  start() {
    if (this.rafId !== null) return;
    const loop = (now) => {
      const interval = prefersReducedMotion.matches ? 250 : 50;
      if (now - this.lastFrameTime >= interval) {
        this.lastFrameTime = now;
        this.drawAll(now / 1000);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  drawAll(timeSec) {
    for (const entry of this.feeds.values()) {
      if (!entry.visible) continue;
      const cfg = entry.getConfig();
      if (!cfg) continue;
      this.renderFeed(entry, cfg, timeSec);
    }
  }

  renderFeed(entry, cfg, timeSec) {
    const { canvas, ctx, videoEl, drawVideoToCanvas } = entry;
    const w = canvas.width;
    const h = canvas.height;
    const mode = cfg.visualMode || 'normal';
    const scrub = cfg.scrubOffsetSec || 0;
    const t = timeSec + scrub + hashCode(cfg.id) * 0.37;

    const zoom = cfg.zoom || 1;
    const panX = cfg.panX || 0;
    const panY = cfg.panY || 0;

    // Sync video element transform when video sits directly under the overlay canvas
    if (videoEl && !drawVideoToCanvas) {
      videoEl.style.transform = `translate(${panX * 22}%, ${panY * 22}%) scale(${zoom})`;
    }

    ctx.clearRect(0, 0, w, h);

    const hasVideoReady = Boolean(videoEl && videoEl.readyState >= 2);
    if (drawVideoToCanvas || !hasVideoReady) {
      ctx.save();
      ctx.translate(w / 2 + panX * w * 0.25, h / 2 + panY * h * 0.25);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);

      if (hasVideoReady) {
        if (mode === 'night') {
          ctx.filter = 'grayscale(1) sepia(1) hue-rotate(92deg) saturate(2.4) contrast(1.22)';
        } else if (mode === 'thermal') {
          ctx.filter = 'contrast(1.5) saturate(3.2) hue-rotate(195deg) invert(0.08)';
        }
        ctx.drawImage(videoEl, 0, 0, w, h);
        ctx.filter = 'none';
      } else {
        drawFallbackScene(ctx, w, h, cfg, mode, t);
      }
      ctx.restore();
    }

    if (this.aiEnabled) {
      drawStaticHudReticle(ctx, w, h, cfg, mode);
    }
  }

  capturePng(overlayCanvas, camera, videoEl) {
    const out = document.createElement('canvas');
    out.width = overlayCanvas.width;
    out.height = overlayCanvas.height;
    const ctx = out.getContext('2d');

    if (videoEl && videoEl.readyState >= 2) {
      const zoom = camera.zoom || 1;
      const panX = camera.panX || 0;
      const panY = camera.panY || 0;
      ctx.save();
      ctx.translate(out.width / 2 + panX * out.width * 0.25, out.height / 2 + panY * out.height * 0.25);
      ctx.scale(zoom, zoom);
      ctx.translate(-out.width / 2, -out.height / 2);
      ctx.drawImage(videoEl, 0, 0, out.width, out.height);
      ctx.restore();
    } else {
      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(overlayCanvas, 0, 0);

    ctx.fillStyle = 'rgba(4, 7, 13, 0.82)';
    ctx.fillRect(0, out.height - 28, out.width, 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px monospace';
    const stamp = `PMDF SMARTEYE | ${camera.code} - ${camera.name} | ${new Date().toLocaleString('pt-BR')}`;
    ctx.fillText(stamp, 10, out.height - 10);

    return out.toDataURL('image/png');
  }
}

function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h % 1000);
}

function drawFallbackScene(ctx, w, h, cfg, mode, t) {
  ctx.fillStyle = mode === 'night' ? '#071b12' : mode === 'thermal' ? '#1c0a38' : '#0d1524';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`SINAL ${cfg.code} · CARREGANDO STREAM...`, 28, h / 2);
  const scanY = (t * 60) % h;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.fillRect(0, scanY, w, 4);
}

function drawStaticHudReticle(ctx, w, h, cfg, mode) {
  if (cfg.type === 'PTZ Dome' || cfg.type === 'Drone Tático') {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
    ctx.lineWidth = 1;
    const cx = w / 2;
    const cy = h / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx - 5, cy);
    ctx.moveTo(cx + 5, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy - 5);
    ctx.moveTo(cx, cy + 5);
    ctx.lineTo(cx, cy + 14);
    ctx.stroke();
  }

  if (cfg.type === 'LPR Cortex') {
    ctx.strokeStyle = mode === 'night' ? 'rgba(52, 211, 153, 0.22)' : 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(w * 0.14, h * 0.52, w * 0.72, h * 0.32);
    ctx.setLineDash([]);
  }
}
