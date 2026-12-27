    /* 7. Zoom, Pan & Minimap Navigator */
    const zoomChip = document.getElementById('btn-zoom-reset');
    const zoomPctText = document.getElementById('zoom-pct-text');
    const zoomPopover = document.getElementById('zoom-popover');
    const sliderZoom = document.getElementById('slider-zoom');
    const minimapFrame = document.getElementById('minimap-frame');
    const minimapCanvas = document.getElementById('minimap-canvas');

    let minimapUpdateQueued = false;
    function updateMinimap() {
      if (minimapUpdateQueued) return;
      minimapUpdateQueued = true;
      requestAnimationFrame(() => { minimapUpdateQueued = false; updateMinimapNow(); });
    }
    const MINIMAP_W = 216, MINIMAP_H = 124;
    function updateMinimapNow() {
      const note = getActiveNote();
      if (!note || !minimapCanvas) return;
      const mScale = Math.min(2, window.devicePixelRatio || 1);
      const bw = Math.round(MINIMAP_W * mScale), bh = Math.round(MINIMAP_H * mScale);
      if (minimapCanvas.width !== bw || minimapCanvas.height !== bh) {
        minimapCanvas.width = bw; minimapCanvas.height = bh;
      }
      const mw = MINIMAP_W;
      const mh = MINIMAP_H;
      const mctx = minimapCanvas.getContext('2d');
      mctx.setTransform(mScale, 0, 0, mScale, 0, 0);
      mctx.clearRect(0, 0, mw, mh);

      const scale = Math.min((mw - 12) / CANVAS_W, (mh - 12) / CANVAS_H);
      const cw = CANVAS_W * scale;
      const ch = CANVAS_H * scale;
      const ox = (mw - cw) / 2;
      const oy = (mh - ch) / 2;

      mctx.save();
      mctx.translate(ox, oy);
      mctx.drawImage(bgCanvas, 0, 0, cw, ch);
      note.layers.forEach(l => {
        if (!l.visible) return;
        const c = document.getElementById(l.id);
        if (c) {
          mctx.save();
          mctx.globalAlpha = l.opacity ?? 1;
          mctx.drawImage(c, 0, 0, cw, ch);
          mctx.restore();
        }
      });
      mctx.save();
      mctx.scale(scale, scale);
      (note.shapes || []).forEach(sh => drawVectorShapeOnCanvas(mctx, sh));
      mctx.restore();

      const sRect = stage.getBoundingClientRect();
      const vx = (-state.view.x / state.view.scale) * scale;
      const vy = (-state.view.y / state.view.scale) * scale;
      const vw = (sRect.width / state.view.scale) * scale;
      const vh = (sRect.height / state.view.scale) * scale;

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      mctx.strokeStyle = isDark ? '#BB86FC' : '#6200EE';
      mctx.fillStyle = isDark ? 'rgba(187, 134, 252, 0.16)' : 'rgba(98, 0, 238, 0.14)';
      mctx.lineWidth = 1.5;
      mctx.fillRect(vx, vy, vw, vh);
      mctx.strokeRect(vx, vy, vw, vh);
      mctx.restore();
    }

    function applyViewport() {
      viewport.style.transform = `translate3d(${state.view.x}px, ${state.view.y}px, 0) scale(${state.view.scale})`;
      const pct = Math.round(state.view.scale * 100);
      zoomPctText.textContent = pct + '%';
      sliderZoom.value = Math.min(400, Math.max(10, pct));
      if (sliderZoom._sliderApi) sliderZoom._sliderApi.sync();
      else sliderZoom.style.setProperty('--pct', ((sliderZoom.value - 10) / 390 * 100) + '%');
      const note = getActiveNote();
      if (note && note.infinite) {
        renderBackground();
        note.layers.forEach(l => redrawLayerFromObjects(l));
      }
      if (typeof syncHandleEdgeClasses === 'function') syncHandleEdgeClasses();
      updateMinimap();
    }

    function setZoomCentered(nextScale, animate = true) {
      const clamped = Math.min(4, Math.max(0.1, nextScale));
      const rect = refreshStageRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      state.view.x = cx - (cx - state.view.x) * (clamped / state.view.scale);
      state.view.y = cy - (cy - state.view.y) * (clamped / state.view.scale);
      state.view.scale = clamped;
      if (animate) {
        viewport.classList.add('animating');
        applyViewport();
        setTimeout(() => viewport.classList.remove('animating'), 250);
      } else {
        applyViewport();
      }
    }

    function fitCanvasToStage(animate = false) {
      const rect = refreshStageRect();
      const note = getActiveNote();
      if (note && note.infinite) {
        state.view.scale = 1;
        state.view.x = 0;
        state.view.y = 0;
        applyCanvasDimensions(rect.width, rect.height, true);
        applyViewport();
        return;
      }
      const pad = 32;
      const scale = Math.min(
        (rect.width - pad * 2) / CANVAS_W,
        (rect.height - pad * 2) / CANVAS_H,
        4
      );
      state.view.scale = Math.min(4, Math.max(0.1, scale));
      state.view.x = (rect.width - CANVAS_W * state.view.scale) / 2;
      state.view.y = (rect.height - CANVAS_H * state.view.scale) / 2;
      if (animate) {
        viewport.classList.add('animating');
        applyViewport();
        setTimeout(() => viewport.classList.remove('animating'), 250);
      } else {
        applyViewport();
      }
    }

    zoomChip.addEventListener('click', e => {
      e.stopPropagation();
      const willOpen = !zoomPopover.classList.contains('open');
      closeAllMenus();
      closeDrawers();
      if (willOpen) {
        zoomPopover.classList.add('open');
        zoomChip.classList.add('active');
        zoomChip.setAttribute('aria-expanded', 'true');
        updateMinimap();
      }
    });
    zoomPopover.addEventListener('click', e => e.stopPropagation());
    createSlider(sliderZoom, { onInput: v => setZoomCentered(v / 100, false) });
    document.getElementById('btn-zoom-out').addEventListener('click', () => setZoomCentered(state.view.scale - 0.15, true));
    document.getElementById('btn-zoom-in').addEventListener('click', () => setZoomCentered(state.view.scale + 0.15, true));
    document.getElementById('btn-zoom-100').addEventListener('click', () => setZoomCentered(1, true));
    document.getElementById('btn-zoom-fit').addEventListener('click', () => fitCanvasToStage(true));

    let minimapDragging = false;
    function panFromMinimap(e) {
      const r = minimapFrame.getBoundingClientRect();
      const mw = MINIMAP_W;
      const mh = MINIMAP_H;
      const scale = Math.min((mw - 12) / CANVAS_W, (mh - 12) / CANVAS_H);
      const ox = (mw - CANVAS_W * scale) / 2;
      const oy = (mh - CANVAS_H * scale) / 2;
      const mx = ((e.clientX - r.left) / r.width) * mw;
      const my = ((e.clientY - r.top) / r.height) * mh;
      const cx = (mx - ox) / scale;
      const cy = (my - oy) / scale;
      const sRect = refreshStageRect();
      state.view.x = sRect.width / 2 - cx * state.view.scale;
      state.view.y = sRect.height / 2 - cy * state.view.scale;
      applyViewport();
    }
    minimapFrame.addEventListener('pointerdown', e => {
      e.stopPropagation();
      minimapDragging = true;
      minimapFrame.setPointerCapture(e.pointerId);
      panFromMinimap(e);
    });
    minimapFrame.addEventListener('pointermove', e => { if (minimapDragging) panFromMinimap(e); });
    minimapFrame.addEventListener('pointerup', () => { minimapDragging = false; });
    minimapFrame.addEventListener('pointercancel', () => { minimapDragging = false; });
    minimapFrame.addEventListener('keydown', e => {
      const step = e.shiftKey ? 160 : 40;
      let handled = true;
      if (e.key === 'ArrowLeft') state.view.x += step;
      else if (e.key === 'ArrowRight') state.view.x -= step;
      else if (e.key === 'ArrowUp') state.view.y += step;
      else if (e.key === 'ArrowDown') state.view.y -= step;
      else handled = false;
      if (handled) { e.preventDefault(); applyViewport(); }
    });

    let cachedStageRect = stage.getBoundingClientRect();
    function refreshStageRect() {
      cachedStageRect = stage.getBoundingClientRect();
      return cachedStageRect;
    }
    window.addEventListener('resize', refreshStageRect);
    function screenToCanvas(clientX, clientY) {
      return {
        x: (clientX - cachedStageRect.left - state.view.x) / state.view.scale,
        y: (clientY - cachedStageRect.top - state.view.y) / state.view.scale
      };
    }

    stage.addEventListener('wheel', e => {
      if (e.target.closest('.side-dock, .tool-dock, .zoom-chip, .zoom-popover, .text-format-bar')) return;
      e.preventDefault();
      const rect = stage.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const deltaPx = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      const factor = Math.min(2, Math.max(0.5, Math.exp(-deltaPx * 0.0015)));
      const nextScale = Math.min(4, Math.max(0.1, state.view.scale * factor));
      state.view.x = mx - (mx - state.view.x) * (nextScale / state.view.scale);
      state.view.y = my - (my - state.view.y) * (nextScale / state.view.scale);
      state.view.scale = nextScale;
      applyViewport();
    }, { passive: false });
