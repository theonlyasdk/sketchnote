/* 8. Drawing Engine & Pointer Input */
    let drawing = false;
    let panning = false;
    let panStart = null;
    let shapeStart = null;
    let marqueeSelecting = false;
    let marqueeStart = null;
    let points = [];
    let activeDrawCtx = null;
    let drawIdx = 2;
    let strokeRafId = null;
    let pendingStroke = null;
    let strokeStartedAt = 0;
    let wasPinching = false;
    let laserPoints = [];
    let laserHoldStrokes = [];
    let activeLaserHold = null;
    let laserHoldReleasedAt = 0;
    let laserAnimId = null;
    const activePointers = new Map();
    let pinchStart = null;
    let spaceHeld = false;
    let strokeSnapPushed = false;

    function isDrawTool(t) {
      return ['pen', 'marker', 'pencil', 'eraser', 'line', 'arrow', 'rect', 'circle', 'triangle', 'laser'].includes(t || state.tool);
    }
    function clampToCanvas(pt) {
      const note = getActiveNote();
      if (note && note.infinite) return pt;
      return {
        x: Math.min(CANVAS_W, Math.max(0, pt.x)),
        y: Math.min(CANVAS_H, Math.max(0, pt.y))
      };
    }
    function drawPendingPreview(pt, pressure) {
      clearSnapGuides();
      previewCtx.save();
      getBrushConfig(previewCtx, pressure, state.tool, state.color, state.size, state.opacity);
      previewCtx.beginPath();
      previewCtx.arc(pt.x, pt.y, Math.max(1, previewCtx.lineWidth / 2), 0, Math.PI * 2);
      if (state.tool === 'eraser') {
        previewCtx.globalCompositeOperation = 'source-over';
        previewCtx.globalAlpha = 0.45;
        previewCtx.fillStyle = '#000000';
      } else {
        previewCtx.fillStyle = state.color;
      }
      previewCtx.fill();
      previewCtx.restore();
    }

    window.addEventListener('keydown', e => {
      if (e.code !== 'Space' || e.repeat) return;
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
      spaceHeld = true;
      // On a focused button, do not preventDefault: a quick tap must still activate it.
      // If the user starts dragging on the canvas while holding Space, pointerdown
      // blurs the button (canceling activation) and pans instead.
      if (tag !== 'BUTTON') e.preventDefault();
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space') spaceHeld = false;
    });
    window.addEventListener('blur', () => { spaceHeld = false; });

    function strokeLaserPath(pts, alpha) {
      if (pts.length < 2 || alpha <= 0) return;
      previewCtx.beginPath();
      previewCtx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        previewCtx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      previewCtx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);

      previewCtx.strokeStyle = `rgba(255, 23, 68, ${alpha * 0.25})`;
      previewCtx.lineWidth = 12;
      previewCtx.stroke();

      previewCtx.strokeStyle = `rgba(255, 70, 95, ${alpha})`;
      previewCtx.lineWidth = 5;
      previewCtx.stroke();
    }

    function renderLaserTrail() {
      const now = performance.now();
      const life = 550;
      const holdDelay = 1600;
      const holdFade = 700;
      laserPoints = laserPoints.filter(pt => now - pt.t < life);
      if (!activeLaserHold && laserHoldStrokes.length && now - laserHoldReleasedAt >= holdDelay + holdFade) {
        laserHoldStrokes = [];
      }

      clearSnapGuides();
      const hasTrail = laserPoints.length > 1;
      const hasHold = laserHoldStrokes.length > 0;

      if (hasTrail || hasHold) {
        previewCtx.save();
        previewCtx.lineCap = 'round';
        previewCtx.lineJoin = 'round';

        if (hasTrail) {
          const strokes = [];
          let cur = [];
          for (const pt of laserPoints) {
            if (pt.break && cur.length) {
              strokes.push(cur);
              cur = [pt];
            } else {
              cur.push(pt);
            }
          }
          if (cur.length) strokes.push(cur);
          for (const pts of strokes) {
            if (pts.length < 2) continue;
            const newest = pts[pts.length - 1];
            const alpha = Math.max(0, 1 - (now - newest.t) / life);
            strokeLaserPath(pts, alpha);
          }
        }

        let holdAlpha = 1;
        if (!activeLaserHold && laserHoldStrokes.length) {
          const elapsed = now - laserHoldReleasedAt;
          if (elapsed > holdDelay) {
            holdAlpha = Math.max(0, 1 - (elapsed - holdDelay) / holdFade);
          }
        }
        for (const st of laserHoldStrokes) {
          strokeLaserPath(st.pts, holdAlpha);
        }

        previewCtx.restore();
        laserAnimId = requestAnimationFrame(renderLaserTrail);
      } else {
        laserAnimId = null;
      }
    }

    function commitPendingDot(pending) {
      const ctx = document.getElementById(pending.layerId)?.getContext('2d');
      if (!ctx) return;
      ctx.save();
      getBrushConfig(ctx, pending.pressure);
      ctx.beginPath();
      ctx.arc(pending.pt.x, pending.pt.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = state.tool === 'eraser' ? '#000' : state.color;
      ctx.fill();
      ctx.restore();
    }

    function distToSeg(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - ax, py - ay);
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    }

    function hitTestObject(obj, pt, radius) {
      const tol = radius + (obj.size || 6);
      if (obj.points && obj.points.length) {
        if (obj.points.length === 1) {
          return Math.hypot(pt.x - obj.points[0].x, pt.y - obj.points[0].y) <= tol;
        }
        for (let i = 1; i < obj.points.length; i++) {
          if (distToSeg(pt.x, pt.y, obj.points[i - 1].x, obj.points[i - 1].y, obj.points[i].x, obj.points[i].y) <= tol) {
            return true;
          }
        }
        return false;
      }
      return false;
    }

    const dataUrlImageCache = new WeakMap();
    function redrawLayerFromObjects(layer) {
      const canvas = document.getElementById(layer.id);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const note = getActiveNote();
      const objs = layer.objects || [];
      if (!objs.length && layer.dataUrl) {
        let img = dataUrlImageCache.get(layer);
        if (!img || img._src !== layer.dataUrl) {
          img = new Image();
          img._src = layer.dataUrl;
          dataUrlImageCache.set(layer, img);
          img.onload = () => redrawLayerFromObjects(layer);
          img.src = layer.dataUrl;
        }
        if (img.complete && img.naturalWidth) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        return;
      }
      if (note && note.infinite) {
        ctx.setTransform(state.view.scale * backingScale, 0, 0, state.view.scale * backingScale, state.view.x * backingScale, state.view.y * backingScale);
      } else {
        ctx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
      }
      for (const obj of objs) {
        if (obj.points && obj.points.length) {
          renderPointSeries(ctx, obj.points, obj.tool, obj.color, obj.size, obj.opacity);
        }
      }
    }

    let objectErasePushed = false;
    function eraseObjectsAt(pt) {
      const layer = getActiveLayer();
      if (!layer.objects || !layer.objects.length) return;
      const radius = Math.max(8, state.size * 1.2);
      const remaining = layer.objects.filter(obj => !hitTestObject(obj, pt, radius));
      if (remaining.length !== layer.objects.length) {
        if (!objectErasePushed) {
          pushUndoSnapshot();
          objectErasePushed = true;
        }
        layer.objects = remaining;
        redrawLayerFromObjects(layer);
        updateMinimap();
      }
    }

    function flushStrokeFrame() {
      strokeRafId = null;
      if (!activeDrawCtx || points.length < 3 || drawIdx >= points.length) return;
      const ctx = activeDrawCtx;
      ctx.save();
      const useSinglePath = state.tool === 'marker' || state.tool === 'eraser';
      if (useSinglePath) {
        getBrushConfig(ctx, 0.5);
        ctx.beginPath();
        const firstP0 = points[drawIdx - 2], firstP1 = points[drawIdx - 1];
        ctx.moveTo((firstP0.x + firstP1.x) / 2, (firstP0.y + firstP1.y) / 2);
        while (drawIdx < points.length) {
          const p1 = points[drawIdx - 1], p2 = points[drawIdx];
          ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
          drawIdx++;
        }
        ctx.stroke();
      } else {
        while (drawIdx < points.length) {
          const p0 = points[drawIdx - 2], p1 = points[drawIdx - 1], p2 = points[drawIdx];
          getBrushConfig(ctx, p1.p);
          ctx.beginPath();
          ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
          ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
          ctx.stroke();
          drawIdx++;
        }
      }
      ctx.restore();
    }

    function addDroppedImageFile(file, dropPt, offsetIndex = 0) {
      const reader = new FileReader();
      reader.onerror = () => showToast('Could not read image', true);
      reader.onload = () => {
        const dataUrl = reader.result;
        const img = new Image();
        img.onerror = () => showToast('Could not read image', true);
        img.onload = () => {
          const maxDim = 440;
          let nw = img.naturalWidth || 240;
          let nh = img.naturalHeight || 240;
          const scale = Math.min(1, maxDim / Math.max(nw, nh));
          const w = Math.max(48, Math.round(nw * scale));
          const h = Math.max(48, Math.round(nh * scale));
          const note = getActiveNote();
          if (!note) return;
          if (!note.images) note.images = [];
          let storedSrc = dataUrl;
          const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '');
          if (!isSvg && Math.max(nw, nh) > 880) {
            const s = 880 / Math.max(nw, nh);
            const c = document.createElement('canvas');
            c.width = Math.round(nw * s); c.height = Math.round(nh * s);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            storedSrc = c.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.92);
          }
          pushUndoSnapshot();
          let ix = dropPt.x - w / 2 + offsetIndex * 24;
          let iy = dropPt.y - h / 2 + offsetIndex * 24;
          if (!note.infinite) {
            ix = Math.min(CANVAS_W - 32, Math.max(-w + 32, ix));
            iy = Math.min(CANVAS_H - 32, Math.max(-h + 32, iy));
          }
          const im = {
            id: 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
            x: ix,
            y: iy,
            w,
            h,
            src: storedSrc
          };
          note.images.push(im);
          selectInteractiveObject(im.id, 'image');
          renderInteractiveObjects();
          updateMinimap();
          saveStorage();
          showToast('Added image');
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    }

    stage.addEventListener('dragenter', e => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
        stage.classList.add('drag-over');
      }
    });
    stage.addEventListener('dragover', e => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        stage.classList.add('drag-over');
      }
    });
    stage.addEventListener('dragleave', e => {
      if (!stage.contains(e.relatedTarget)) {
        stage.classList.remove('drag-over');
      }
    });
    stage.addEventListener('drop', e => {
      e.preventDefault();
      stage.classList.remove('drag-over');
      refreshStageRect();
      const dropPt = screenToCanvas(e.clientX, e.clientY);
      const files = Array.from(e.dataTransfer?.files || []).filter(f =>
        f.type.startsWith('image/') || /\.svg$/i.test(f.name)
      );
      if (!files.length) return;
      files.forEach((f, idx) => addDroppedImageFile(f, dropPt, idx));
    });

    stage.addEventListener('pointerdown', e => {
      if (e.button === 2) return;
      if (e.target.closest('.side-dock, .tool-dock, .zoom-chip, .zoom-popover, .text-format-bar')) return;
      const overObject = e.target.closest('.note-box, .vector-shape-box, .image-box');
      if (overObject && !isDrawTool() && state.tool !== 'text') return;
      if (overObject && state.tool === 'text' && e.target.closest('.note-box-content')) return;
      if (spaceHeld && document.activeElement?.tagName === 'BUTTON') {
        document.activeElement.blur();
      }
      refreshStageRect();
      closeObjContextMenu();
      closeRadialMenu();

      const hadSelected = !!selectedObjectId || !!document.activeElement?.closest('.note-box, .vector-shape-box');
      if (hadSelected) {
        if (document.activeElement && document.activeElement.isContentEditable) {
          document.activeElement.blur();
        }
        selectInteractiveObject(null, null);
      }

      if (state.tool === 'select' && !spaceHeld && e.button !== 1) {
        marqueeSelecting = true;
        marqueeStart = screenToCanvas(e.clientX, e.clientY);
        selectInteractiveObject(null, null);
        stage.setPointerCapture(e.pointerId);
        return;
      }

      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size >= 2) {
        if (drawing && strokeSnapPushed && !pendingStroke) {
          undo();
          state.redoStack.length = 0;
          updateUndoButtons();
          strokeSnapPushed = false;
        }
        wasPinching = true;
        drawing = false;
        pendingStroke = null;
        points = [];
        clearSnapGuides();
        const pts = Array.from(activePointers.values());
        pinchStart = {
          dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
          scale: state.view.scale,
          vx: state.view.x,
          vy: state.view.y
        };
        return;
      }

      if (wasPinching) return;

      if (state.tool === 'pan' || e.button === 1 || spaceHeld) {
        panning = true;
        panStart = { x: e.clientX - state.view.x, y: e.clientY - state.view.y };
        stage.setPointerCapture(e.pointerId);
        return;
      }

      const pt = screenToCanvas(e.clientX, e.clientY);

      if (state.tool === 'text') {
        const note = getActiveNote();
        const tb = {
          id: 'tb_' + Date.now(),
          x: Math.max(16, Math.min(CANVAS_W - 220, pt.x)),
          y: Math.max(16, Math.min(CANVAS_H - 60, pt.y)),
          text: '',
          font: state.textFont,
          fontSize: state.textSize,
          color: state.color
        };
        pushUndoSnapshot();
        note.textBoxes.push(tb);
        selectInteractiveObject(tb.id, 'text');
        renderInteractiveObjects();
        e.preventDefault();
        const lastContent = notesLayer.querySelector(`.note-box[data-id="${tb.id}"] .note-box-content`);
        if (lastContent) {
          lastContent.focus();
          setTimeout(() => lastContent.focus(), 0);
        }
        saveStorage();
        return;
      }

      if (state.tool === 'laser') {
        drawing = true;
        stage.setPointerCapture(e.pointerId);
        if (state.laserMode === 'hold') {
          activeLaserHold = { pts: [{ x: pt.x, y: pt.y }], active: true, releasedAt: 0 };
          laserHoldStrokes.push(activeLaserHold);
        } else {
          laserPoints.push({ x: pt.x, y: pt.y, t: performance.now(), break: true });
        }
        if (!laserAnimId) laserAnimId = requestAnimationFrame(renderLaserTrail);
        return;
      }

      const layer = getActiveLayer();
      if (!layer.visible) {
        showToast('Active layer is hidden: unhide it in Layers');
        return;
      }

      drawing = true;
      strokeSnapPushed = false;
      strokeStartedAt = performance.now();
      stage.setPointerCapture(e.pointerId);

      if (state.tool === 'eraser' && state.eraserMode === 'object') {
        objectErasePushed = false;
        eraseObjectsAt(pt);
      } else if (state.tool === 'line' || state.tool === 'arrow' || state.tool === 'rect' || state.tool === 'circle' || state.tool === 'triangle') {
        if (state.tool === 'arrow') {
          const snap = findNearestShapeAnchor(getActiveNote(), pt, null);
          shapeStart = snap ? { x: snap.x, y: snap.y, binding: { shapeId: snap.shape.id, side: snap.side } } : pt;
        } else {
          shapeStart = pt;
        }
      } else {
        activeDrawCtx = document.getElementById(layer.id)?.getContext('2d') || null;
        if (activeDrawCtx) {
          const note = getActiveNote();
          if (note && note.infinite) {
            activeDrawCtx.setTransform(state.view.scale * backingScale, 0, 0, state.view.scale * backingScale, state.view.x * backingScale, state.view.y * backingScale);
          } else {
            activeDrawCtx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
          }
        }
        drawIdx = 2;
        pendingStroke = { layerId: layer.id, pt, pressure: e.pressure, screenX: e.clientX, screenY: e.clientY };
        points = [{ x: pt.x, y: pt.y, p: e.pressure }];
        drawPendingPreview(pt, e.pressure);
      }
    });

    const brushCursor = document.getElementById('brush-cursor');
    function updateBrushCursor(e) {
      const brushTools = ['pen', 'marker', 'pencil', 'eraser'];
      const overUI = e.target.closest('.side-dock, .tool-dock, .zoom-chip, .zoom-popover, .text-format-bar');
      const overObjectBlocked = e.target.closest('.note-box, .vector-shape-box, .image-box') && !brushTools.includes(state.tool);
      if (!brushTools.includes(state.tool) || e.pointerType === 'touch' || overUI || overObjectBlocked) {
        brushCursor.style.display = 'none';
        stage.classList.remove('brush-active');
        return;
      }
      let mult = 1;
      if (state.tool === 'marker') mult = 2;
      else if (state.tool === 'eraser') mult = 1.5;
      const d = Math.max(4, state.size * mult * state.view.scale);
      brushCursor.style.width = d + 'px';
      brushCursor.style.height = d + 'px';
      brushCursor.style.left = (e.clientX - cachedStageRect.left) + 'px';
      brushCursor.style.top = (e.clientY - cachedStageRect.top) + 'px';
      brushCursor.style.display = 'block';
      stage.classList.add('brush-active');
    }
    stage.addEventListener('pointerleave', () => { brushCursor.style.display = 'none'; stage.classList.remove('brush-active'); });

    stage.addEventListener('pointermove', e => {
      updateBrushCursor(e);
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size >= 2 && pinchStart) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const nextScale = Math.min(4, Math.max(0.1, pinchStart.scale * (dist / pinchStart.dist)));
        const rect = stage.getBoundingClientRect();
        const ox = pinchStart.midX - rect.left;
        const oy = pinchStart.midY - rect.top;
        state.view.scale = nextScale;
        state.view.x = (midX - rect.left) - (ox - pinchStart.vx) * (nextScale / pinchStart.scale);
        state.view.y = (midY - rect.top) - (oy - pinchStart.vy) * (nextScale / pinchStart.scale);
        applyViewport();
        return;
      }

      if (wasPinching) return;

      if (panning && panStart) {
        state.view.x = e.clientX - panStart.x;
        state.view.y = e.clientY - panStart.y;
        applyViewport();
        return;
      }

      if (marqueeSelecting && marqueeStart) {
        const pt = screenToCanvas(e.clientX, e.clientY);
        const rx = Math.min(marqueeStart.x, pt.x);
        const ry = Math.min(marqueeStart.y, pt.y);
        const rw = Math.abs(pt.x - marqueeStart.x);
        const rh = Math.abs(pt.y - marqueeStart.y);

        clearSnapGuides();
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        previewCtx.save();
        previewCtx.fillStyle = isDark ? 'rgba(187, 134, 252, 0.14)' : 'rgba(98, 0, 238, 0.12)';
        previewCtx.strokeStyle = isDark ? '#BB86FC' : '#6200EE';
        previewCtx.lineWidth = 1.5 / state.view.scale;
        previewCtx.setLineDash([6 / state.view.scale, 4 / state.view.scale]);
        previewCtx.fillRect(rx, ry, rw, rh);
        previewCtx.strokeRect(rx, ry, rw, rh);
        previewCtx.restore();

        const note = getActiveNote();
        selectedObjectIds.clear();
        let firstId = null, firstKind = null;
        if (note) {
          (note.shapes || []).forEach(sh => {
            if (rx <= sh.x + sh.w && rx + rw >= sh.x && ry <= sh.y + sh.h && ry + rh >= sh.y) {
              selectedObjectIds.add(sh.id);
              if (!firstId) { firstId = sh.id; firstKind = 'shape'; }
            }
          });
          (note.images || []).forEach(im => {
            if (rx <= im.x + im.w && rx + rw >= im.x && ry <= im.y + im.h && ry + rh >= im.y) {
              selectedObjectIds.add(im.id);
              if (!firstId) { firstId = im.id; firstKind = 'image'; }
            }
          });
          (note.textBoxes || []).forEach(tb => {
            const el = notesLayer.querySelector(`.note-box[data-id="${tb.id}"]`);
            const w = tb.width || (el ? el.offsetWidth : 220);
            const h = el ? el.offsetHeight : 48;
            if (rx <= tb.x + w && rx + rw >= tb.x && ry <= tb.y + h && ry + rh >= tb.y) {
              selectedObjectIds.add(tb.id);
              if (!firstId) { firstId = tb.id; firstKind = 'text'; }
            }
          });
        }
        selectedObjectId = firstId;
        selectedObjectKind = firstKind;
        syncSelectionClasses();
        return;
      }

      if (!drawing) return;
      const pt = screenToCanvas(e.clientX, e.clientY);

      if (state.tool === 'laser') {
        if (state.laserMode === 'hold' && activeLaserHold) {
          const last = activeLaserHold.pts[activeLaserHold.pts.length - 1];
          if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 3) {
            activeLaserHold.pts.push({ x: pt.x, y: pt.y });
            if (activeLaserHold.pts.length > 2000) activeLaserHold.pts.splice(0, activeLaserHold.pts.length - 2000);
          }
        } else {
          const last = laserPoints[laserPoints.length - 1];
          if (!last || last.break || Math.hypot(pt.x - last.x, pt.y - last.y) >= 3) {
            laserPoints.push({ x: pt.x, y: pt.y, t: performance.now(), break: false });
            if (laserPoints.length > 2000) laserPoints.splice(0, laserPoints.length - 2000);
          }
        }
        if (!laserAnimId) laserAnimId = requestAnimationFrame(renderLaserTrail);
        return;
      }

      if (state.tool === 'eraser' && state.eraserMode === 'object') {
        eraseObjectsAt(pt);
        return;
      }

      if (state.tool === 'line' || state.tool === 'arrow' || state.tool === 'rect' || state.tool === 'circle' || state.tool === 'triangle') {
        clearSnapGuides();
        let endPt = pt;
        if (state.tool === 'arrow') {
          const note = getActiveNote();
          const snap = findNearestShapeAnchor(note, pt, null);
          drawShapeAnchorDots(note, pt, snap, null);
          if (snap) endPt = { x: snap.x, y: snap.y };
        }
        previewCtx.save();
        getBrushConfig(previewCtx, 0.5);
        drawShape(previewCtx, state.tool, shapeStart, endPt);
        previewCtx.restore();
        return;
      }

      if (pendingStroke) {
        const distMoved = Math.hypot(e.clientX - pendingStroke.screenX, e.clientY - pendingStroke.screenY);
        if (distMoved < 4) return;
        clearSnapGuides();
        pushUndoSnapshot();
        strokeSnapPushed = true;
        commitPendingDot(pendingStroke);
        pendingStroke = null;
      }

      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ce of evs) {
        const cpt = clampToCanvas(screenToCanvas(ce.clientX, ce.clientY));
        const last = points[points.length - 1];
        if (!last || Math.hypot(cpt.x - last.x, cpt.y - last.y) >= 1.2) {
          points.push({ x: cpt.x, y: cpt.y, p: ce.pressure });
        }
      }
      if (!strokeRafId && points.length >= 3) {
        strokeRafId = requestAnimationFrame(flushStrokeFrame);
      }
    });

    function finishStroke(e) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchStart = null;
      if (activePointers.size === 0) wasPinching = false;
      if (panning) { panning = false; panStart = null; return; }
      if (marqueeSelecting) {
        marqueeSelecting = false;
        marqueeStart = null;
        clearSnapGuides();
        return;
      }
      if (!drawing) return;
      drawing = false;

      if (pendingStroke) {
        clearSnapGuides();
        pushUndoSnapshot();
        commitPendingDot(pendingStroke);
        const layer = getActiveLayer();
        if (!layer.objects) layer.objects = [];
        layer.objects.push({
          id: 'obj_' + Date.now(),
          tool: state.tool,
          color: state.color,
          size: state.size,
          opacity: state.opacity,
          points: [{ x: pendingStroke.pt.x, y: pendingStroke.pt.y, p: pendingStroke.pressure }]
        });
        pendingStroke = null;
        strokeSnapPushed = false;
        updateMinimap();
        saveStorage();
        return;
      }

      if (state.tool === 'laser') {
        if (activeLaserHold) {
          activeLaserHold.active = false;
          laserHoldReleasedAt = performance.now();
          activeLaserHold = null;
          if (!laserAnimId) laserAnimId = requestAnimationFrame(renderLaserTrail);
        }
        points = [];
        return;
      }
      if (state.tool === 'eraser' && state.eraserMode === 'object') {
        objectErasePushed = false;
        points = [];
        saveStorage();
        return;
      }
      if (state.tool === 'line' || state.tool === 'arrow' || state.tool === 'rect' || state.tool === 'circle' || state.tool === 'triangle') {
        const pt = clampToCanvas(screenToCanvas(e.clientX, e.clientY));
        clearSnapGuides();
        if (shapeStart && Math.hypot(pt.x - shapeStart.x, pt.y - shapeStart.y) < 8 / state.view.scale) {
          shapeStart = null;
          points = [];
          return;
        }
        const note = getActiveNote();
        let endPt = pt;
        let endBinding = null;
        if (state.tool === 'arrow') {
          const snap = findNearestShapeAnchor(note, pt, null);
          if (snap) {
            endPt = { x: snap.x, y: snap.y };
            endBinding = { shapeId: snap.shape.id, side: snap.side };
          }
        }
        const sw = Math.max(2, state.size);
        const sh = {
          id: 'shp_' + Date.now(),
          type: state.tool,
          x: Math.min(shapeStart.x, endPt.x),
          y: Math.min(shapeStart.y, endPt.y),
          w: Math.max(24, Math.abs(endPt.x - shapeStart.x)),
          h: Math.max(24, Math.abs(endPt.y - shapeStart.y)),
          flipX: endPt.x < shapeStart.x,
          flipY: endPt.y < shapeStart.y,
          bendDx: 0,
          bendDy: 0,
          startBinding: shapeStart.binding || null,
          endBinding,
          color: state.color,
          fillColor: 'none',
          strokeWidth: sw,
          opacity: state.opacity,
          text: '',
          font: '"Google Sans Flex", sans-serif',
          fontSize: 16
        };
        if (state.tool === 'arrow' || state.tool === 'line') {
          setArrowWorldEndpoints(sh, shapeStart.x, shapeStart.y, endPt.x, endPt.y);
        }
        pushUndoSnapshot();
        note.shapes.push(sh);
        selectInteractiveObject(sh.id, 'shape');
        renderInteractiveObjects();
        updateMinimap();
        saveStorage();
        points = [];
        return;
      }
      if (strokeRafId) {
        cancelAnimationFrame(strokeRafId);
        strokeRafId = null;
      }
      flushStrokeFrame();
      if (points.length && ['pen', 'marker', 'pencil', 'eraser'].includes(state.tool)) {
        const layer = getActiveLayer();
        if (!layer.objects) layer.objects = [];
        layer.objects.push({
          id: 'obj_' + Date.now(),
          tool: state.tool,
          color: state.color,
          size: state.size,
          opacity: state.opacity,
          points: points.map(p => ({ ...p }))
        });
      }
      activeDrawCtx = null;
      strokeSnapPushed = false;
      points = [];
      updateMinimap();
      saveStorage();
    }

    function cancelActiveStroke(e) {
      if (e) activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchStart = null;
      if (activePointers.size === 0) wasPinching = false;
      if (drawing && strokeSnapPushed && !pendingStroke) undo();
      drawing = false;
      pendingStroke = null;
      strokeSnapPushed = false;
      shapeStart = null;
      points = [];
      panning = false;
      panStart = null;
      marqueeSelecting = false;
      marqueeStart = null;
      activeDrawCtx = null;
      if (activeLaserHold) { activeLaserHold.active = false; laserHoldReleasedAt = performance.now(); activeLaserHold = null; }
      clearSnapGuides();
    }

    stage.addEventListener('pointerup', finishStroke);
    stage.addEventListener('pointercancel', cancelActiveStroke);
