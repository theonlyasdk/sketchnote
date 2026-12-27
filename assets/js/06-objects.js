/* 6. Interactive Objects (Shapes, Notes, Images, Arrows) */
    let selectedObjectId = null;
    let selectedObjectKind = null;
    let selectedObjectIds = new Set();

    function syncSelectionClasses() {
      document.querySelectorAll('.note-box, .vector-shape-box, .image-box').forEach(el => {
        el.classList.toggle('selected', selectedObjectIds.has(el.dataset.id));
      });
    }

    function getShapeAnchors(sh) {
      return [
        { side: 'top', x: sh.x + sh.w / 2, y: sh.y },
        { side: 'right', x: sh.x + sh.w, y: sh.y + sh.h / 2 },
        { side: 'bottom', x: sh.x + sh.w / 2, y: sh.y + sh.h },
        { side: 'left', x: sh.x, y: sh.y + sh.h / 2 }
      ];
    }

    function getAnchorPointForBinding(note, binding) {
      if (!note || !binding) return null;
      const target = (note.shapes || []).find(s => s.id === binding.shapeId);
      if (!target) return null;
      const anchors = getShapeAnchors(target);
      return anchors.find(a => a.side === binding.side) || null;
    }

    function getArrowWorldEndpoints(sh) {
      if (typeof sh.x1 === 'number' && typeof sh.x2 === 'number') {
        return { x1: sh.x1, y1: sh.y1, x2: sh.x2, y2: sh.y2 };
      }
      const sw = Math.max(1, sh.strokeWidth || 4);
      const half = sw / 2;
      const x1 = sh.x + (sh.flipX ? sh.w - half : half);
      const y1 = sh.y + (sh.flipY ? sh.h - half : half);
      const x2 = sh.x + (sh.flipX ? half : sh.w - half);
      const y2 = sh.y + (sh.flipY ? half : sh.h - half);
      return { x1, y1, x2, y2 };
    }

    function setArrowWorldEndpoints(sh, x1, y1, x2, y2) {
      sh.x1 = x1;
      sh.y1 = y1;
      sh.x2 = x2;
      sh.y2 = y2;
      sh.x = Math.min(x1, x2);
      sh.y = Math.min(y1, y2);
      sh.w = Math.max(12, Math.abs(x2 - x1));
      sh.h = Math.max(12, Math.abs(y2 - y1));
      sh.flipX = x2 < x1;
      sh.flipY = y2 < y1;
    }

    function findNearestShapeAnchor(note, pt, excludeId) {
      if (!note) return null;
      const tol = 18 / state.view.scale;
      let best = null, bestDist = tol + 1;
      (note.shapes || []).forEach(s => {
        if (s.id === excludeId || s.type === 'arrow' || s.type === 'line') return;
        getShapeAnchors(s).forEach(a => {
          const d = Math.hypot(pt.x - a.x, pt.y - a.y);
          if (d <= tol && d < bestDist) {
            bestDist = d;
            best = { shape: s, side: a.side, x: a.x, y: a.y };
          }
        });
      });
      return best;
    }

    function drawShapeAnchorDots(note, pt, activeSnap, excludeId) {
      if (!note) return;
      const prox = 64 / state.view.scale;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const primary = isDark ? '#BB86FC' : '#6200EE';
      previewCtx.save();
      (note.shapes || []).forEach(s => {
        if (s.id === excludeId || s.type === 'arrow' || s.type === 'line') return;
        const near = pt.x >= s.x - prox && pt.x <= s.x + s.w + prox && pt.y >= s.y - prox && pt.y <= s.y + s.h + prox;
        if (!near) return;
        getShapeAnchors(s).forEach(a => {
          const isSnap = activeSnap && activeSnap.shape.id === s.id && activeSnap.side === a.side;
          previewCtx.beginPath();
          previewCtx.arc(a.x, a.y, (isSnap ? 6 : 4) / state.view.scale, 0, Math.PI * 2);
          previewCtx.fillStyle = isSnap ? primary : '#FFFFFF';
          previewCtx.fill();
          previewCtx.lineWidth = 1.5 / state.view.scale;
          previewCtx.strokeStyle = primary;
          previewCtx.stroke();
        });
      });
      previewCtx.restore();
    }

    function updateBoundArrows(note) {
      if (!note) return;
      (note.shapes || []).forEach(sh => {
        if (sh.type !== 'arrow' || (!sh.startBinding && !sh.endBinding)) return;
        const cur = getArrowWorldEndpoints(sh);
        const p1 = sh.startBinding ? getAnchorPointForBinding(note, sh.startBinding) : null;
        const p2 = sh.endBinding ? getAnchorPointForBinding(note, sh.endBinding) : null;
        const nx1 = p1 ? p1.x : cur.x1;
        const ny1 = p1 ? p1.y : cur.y1;
        const nx2 = p2 ? p2.x : cur.x2;
        const ny2 = p2 ? p2.y : cur.y2;
        setArrowWorldEndpoints(sh, nx1, ny1, nx2, ny2);
        const box = notesLayer.querySelector(`.vector-shape-box[data-id="${sh.id}"]`);
        if (box) {
          box.style.left = sh.x + 'px';
          box.style.top = sh.y + 'px';
          box.style.width = sh.w + 'px';
          box.style.height = sh.h + 'px';
          const svg = box.querySelector('.vector-shape-svg');
          if (svg) {
            svg.setAttribute('viewBox', `0 0 ${Math.max(12, sh.w)} ${Math.max(12, sh.h)}`);
            svg.innerHTML = buildShapeSvgMarkup(sh);
          }
          syncArrowHandlePositions(box, sh);
        }
      });
    }

    function clearBindingsTo(note, deletedIds) {
      if (!note || !deletedIds) return;
      (note.shapes || []).forEach(sh => {
        if (sh.startBinding && deletedIds.has(sh.startBinding.shapeId)) sh.startBinding = null;
        if (sh.endBinding && deletedIds.has(sh.endBinding.shapeId)) sh.endBinding = null;
      });
    }

    function syncArrowHandlePositions(box, sh) {
      if (!box || sh.type !== 'arrow') return;
      const ep = getArrowWorldEndpoints(sh);
      const x1 = ep.x1 - sh.x;
      const y1 = ep.y1 - sh.y;
      const x2 = ep.x2 - sh.x;
      const y2 = ep.y2 - sh.y;
      const mx = (x1 + x2) / 2 + 2 * (sh.bendDx || 0);
      const my = (y1 + y2) / 2 + 2 * (sh.bendDy || 0);
      const hStart = box.querySelector('.arrow-handle.start');
      const hMid = box.querySelector('.arrow-handle.mid');
      const hEnd = box.querySelector('.arrow-handle.end');
      if (hStart) { hStart.style.left = x1 + 'px'; hStart.style.top = y1 + 'px'; }
      if (hMid) { hMid.style.left = mx + 'px'; hMid.style.top = my + 'px'; }
      if (hEnd) { hEnd.style.left = x2 + 'px'; hEnd.style.top = y2 + 'px'; }
      const delBtn = box.querySelector('.note-box-del');
      if (delBtn) {
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        let nx = -dy / len, ny = dx / len;
        if (ny > 0) { nx = -nx; ny = -ny; }
        delBtn.style.left = (mx + nx * 24 - 12) + 'px';
        delBtn.style.top = (my + ny * 24 - 12) + 'px';
      }
    }

    function clearSnapGuides() {
      previewCtx.setTransform(1, 0, 0, 1, 0, 0);
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      previewCtx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
      const infNote = getActiveNote();
      if (infNote && infNote.infinite) {
        previewCtx.setTransform(state.view.scale * backingScale, 0, 0, state.view.scale * backingScale, state.view.x * backingScale, state.view.y * backingScale);
      }
    }

    function getObjectBoxRect(note, obj, kind) {
      if (kind === 'shape' || kind === 'image') {
        return { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
      }
      const el = notesLayer.querySelector(`.note-box[data-id="${obj.id}"]`);
      const w = obj.width || (el ? el.offsetWidth : 220);
      const h = el ? el.offsetHeight : 48;
      return { x: obj.x, y: obj.y, w, h };
    }

    function computeAndDrawSnap(dragItems, rawDx, rawDy, bypass) {
      clearSnapGuides();
      if (bypass || !dragItems.length) return { dx: rawDx, dy: rawDy };
      const note = getActiveNote();
      if (!note) return { dx: rawDx, dy: rawDy };

      const dragIds = new Set(dragItems.map(d => d.obj.id));
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      dragItems.forEach(d => {
        const x = d.ox + rawDx;
        const y = d.oy + rawDy;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + d.w);
        maxY = Math.max(maxY, y + d.h);
      });
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;

      const targets = [];
      (note.shapes || []).forEach(sh => {
        if (!dragIds.has(sh.id)) targets.push(getObjectBoxRect(note, sh, 'shape'));
      });
      (note.images || []).forEach(im => {
        if (!dragIds.has(im.id)) targets.push(getObjectBoxRect(note, im, 'image'));
      });
      (note.textBoxes || []).forEach(tb => {
        if (!dragIds.has(tb.id)) targets.push(getObjectBoxRect(note, tb, 'text'));
      });

      const tol = 7 / state.view.scale;
      let bestAbsX = tol + 1, snapDx = 0, guideX = null;
      let bestAbsY = tol + 1, snapDy = 0, guideY = null;

      const dragXs = [minX, midX, maxX];
      const dragYs = [minY, midY, maxY];

      if (!note.infinite) {
        const margin = 32;
        const canvasXs = [margin, CANVAS_W / 2, CANVAS_W - margin];
        const canvasYs = [margin, CANVAS_H / 2, CANVAS_H - margin];
        dragXs.forEach(dxVal => {
          canvasXs.forEach(cxVal => {
            const diff = cxVal - dxVal;
            const ad = Math.abs(diff);
            if (ad <= tol && ad < bestAbsX) {
              bestAbsX = ad;
              snapDx = diff;
              guideX = { x: cxVal, y1: 0, y2: CANVAS_H, color: '#03DAC6' };
            }
          });
        });
        dragYs.forEach(dyVal => {
          canvasYs.forEach(cyVal => {
            const diff = cyVal - dyVal;
            const ad = Math.abs(diff);
            if (ad <= tol && ad < bestAbsY) {
              bestAbsY = ad;
              snapDy = diff;
              guideY = { y: cyVal, x1: 0, x2: CANVAS_W, color: '#03DAC6' };
            }
          });
        });
      }

      targets.forEach(t => {
        const tXs = [t.x, t.x + t.w / 2, t.x + t.w];
        const tYs = [t.y, t.y + t.h / 2, t.y + t.h];
        dragXs.forEach(dxVal => {
          tXs.forEach(txVal => {
            const diff = txVal - dxVal;
            const ad = Math.abs(diff);
            if (ad <= tol && ad < bestAbsX) {
              bestAbsX = ad;
              snapDx = diff;
              guideX = {
                x: txVal,
                y1: Math.min(minY, t.y) - 18 / state.view.scale,
                y2: Math.max(maxY, t.y + t.h) + 18 / state.view.scale
              };
            }
          });
        });
        dragYs.forEach(dyVal => {
          tYs.forEach(tyVal => {
            const diff = tyVal - dyVal;
            const ad = Math.abs(diff);
            if (ad <= tol && ad < bestAbsY) {
              bestAbsY = ad;
              snapDy = diff;
              guideY = {
                y: tyVal,
                x1: Math.min(minX, t.x) - 18 / state.view.scale,
                x2: Math.max(maxX, t.x + t.w) + 18 / state.view.scale
              };
            }
          });
        });
      });

      const finalDx = rawDx + (guideX ? snapDx : 0);
      const finalDy = rawDy + (guideY ? snapDy : 0);

      if (guideX || guideY) {
        previewCtx.save();
        previewCtx.lineWidth = 1.25 / state.view.scale;
        previewCtx.setLineDash([4 / state.view.scale, 3 / state.view.scale]);
        if (guideX) {
          previewCtx.strokeStyle = guideX.color || '#FF4081';
          previewCtx.beginPath();
          previewCtx.moveTo(guideX.x, guideX.y1);
          previewCtx.lineTo(guideX.x, guideX.y2);
          previewCtx.stroke();
        }
        if (guideY) {
          previewCtx.strokeStyle = guideY.color || '#FF4081';
          previewCtx.beginPath();
          previewCtx.moveTo(guideY.x1, guideY.y);
          previewCtx.lineTo(guideY.x2, guideY.y);
          previewCtx.stroke();
        }
        previewCtx.restore();
      }

      return { dx: finalDx, dy: finalDy };
    }

    function fitShapeText(sh, box, textEl) {
      if (!sh || !box || !textEl || sh.type === 'arrow' || sh.type === 'line') return;
      const sw = Math.max(1, sh.strokeWidth || 4);
      let availW, availH;
      if (sh.type === 'circle') {
        availW = Math.max(16, Math.floor(sh.w * 0.68 - sw * 2));
        availH = Math.max(16, Math.floor(sh.h * 0.68 - sw * 2));
        textEl.style.marginTop = '0px';
      } else if (sh.type === 'triangle') {
        availW = Math.max(16, Math.floor(sh.w * 0.52 - sw * 2));
        availH = Math.max(16, Math.floor(sh.h * 0.46 - sw * 2));
        textEl.style.marginTop = Math.round(sh.h * 0.24) + 'px';
      } else {
        const pad = Math.max(10, sw + 8);
        availW = Math.max(16, Math.floor(sh.w - pad * 2));
        availH = Math.max(16, Math.floor(sh.h - pad * 2));
        textEl.style.marginTop = '0px';
      }
      textEl.style.maxWidth = availW + 'px';
      const fitKey = [sh.text || '', sh.font || '', availW, availH].join('|');
      if (sh._fitKey === fitKey && sh.fontSize) {
        textEl.style.fontSize = sh.fontSize + 'px';
        return;
      }
      const hasText = !!(sh.text && sh.text.trim());
      let lo = 8;
      let hi = Math.max(8, Math.min(200, Math.floor(availH)));
      let best = lo;
      if (hasText) {
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          textEl.style.fontSize = mid + 'px';
          if (textEl.scrollWidth <= availW + 1 && textEl.scrollHeight <= availH + 1) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
      } else {
        if (!fitShapeText._measurer) {
          const m = document.createElement('div');
          m.style.cssText = 'position:fixed;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;word-break:break-word;overflow-wrap:break-word;line-height:1.2;text-align:center;';
          document.body.appendChild(m);
          fitShapeText._measurer = m;
        }
        const m = fitShapeText._measurer;
        m.style.fontFamily = sh.font || '"Google Sans Flex", sans-serif';
        m.style.maxWidth = availW + 'px';
        m.textContent = textEl.getAttribute('data-placeholder') || 'Type...';
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          m.style.fontSize = mid + 'px';
          if (m.scrollWidth <= availW + 1 && m.scrollHeight <= availH + 1) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
      }
      sh.fontSize = best;
      sh._fitKey = fitKey;
      textEl.style.fontSize = best + 'px';
    }

    function selectInteractiveObject(id, kind) {
      selectedObjectId = id;
      selectedObjectKind = kind;
      selectedObjectIds.clear();
      if (id) selectedObjectIds.add(id);
      syncSelectionClasses();
      if (typeof syncToolDockUI === 'function') syncToolDockUI();
    }

    function toggleSelection(id, kind) {
      if (selectedObjectIds.has(id)) selectedObjectIds.delete(id);
      else selectedObjectIds.add(id);
      if (selectedObjectIds.size) {
        selectedObjectId = [...selectedObjectIds][0];
        const first = selectedObjectId;
        const note = getActiveNote();
        if (note) {
          if ((note.shapes || []).some(s => s.id === first)) selectedObjectKind = 'shape';
          else if ((note.images || []).some(s => s.id === first)) selectedObjectKind = 'image';
          else selectedObjectKind = 'text';
        }
      } else {
        selectedObjectId = null;
        selectedObjectKind = null;
      }
      syncSelectionClasses();
      if (typeof syncToolDockUI === 'function') syncToolDockUI();
    }

    function setBoxPosition(el, obj) {
      el.style.left = obj.x + 'px';
      el.style.top = obj.y + 'px';
    }

    function setBoxSize(el, w, h) {
      el.style.width = w + 'px';
      el.style.height = h + 'px';
    }

    function syncHandleEdgeClasses() {
      const stageW = stage.clientWidth, stageH = stage.clientHeight;
      notesLayer.querySelectorAll('.note-box, .vector-shape-box, .image-box').forEach(box => {
        const right = state.view.x + (box.offsetLeft + box.offsetWidth) * state.view.scale;
        const bottom = state.view.y + (box.offsetTop + box.offsetHeight) * state.view.scale;
        const top = state.view.y + box.offsetTop * state.view.scale;
        box.classList.toggle('edge-right', right > stageW - 20);
        box.classList.toggle('edge-bottom', bottom > stageH - 20);
        box.classList.toggle('edge-top', top < 20);
      });
    }

    function refreshShapeRendering(box, sh) {
      const svg = box.querySelector('.vector-shape-svg');
      if (svg) {
        svg.setAttribute('viewBox', `0 0 ${Math.max(12, sh.w)} ${Math.max(12, sh.h)}`);
        svg.innerHTML = buildShapeSvgMarkup(sh);
      }
      const pt = box.querySelector('.shape-box-text');
      if (pt) fitShapeText(sh, box, pt);
      if (sh.type === 'arrow') syncArrowHandlePositions(box, sh);
    }

    function makeDeleteButton(ariaLabel, onDelete) {
      const del = document.createElement('button');
      del.className = 'note-box-del';
      del.innerHTML = '<i class="material-icons">close</i>';
      del.setAttribute('aria-label', ariaLabel);
      del.addEventListener('pointerdown', ev => ev.stopPropagation());
      del.addEventListener('click', ev => { ev.stopPropagation(); onDelete(); });
      return del;
    }

    function makeResizeHandle(title) {
      const handle = document.createElement('div');
      handle.className = 'note-box-resize';
      handle.title = title;
      handle.innerHTML = '<i class="material-icons">open_in_full</i>';
      return handle;
    }

    function bindObjectContextMenu(box, obj, kind) {
      box.addEventListener('contextmenu', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (objCtxMenu.classList.contains('open') && objCtxTarget && objCtxTarget.id === obj.id) {
          closeObjContextMenu();
          return;
        }
        selectInteractiveObject(obj.id, kind);
        openObjContextMenu(ev.clientX, ev.clientY, obj, kind);
      });
    }

    function collectResizePeers(excludeId, origin) {
      const note = getActiveNote();
      const peers = [];
      if (!note || selectedObjectIds.size <= 1) return peers;
      const rel = item => origin ? { pox: item.x - origin.x, poy: item.y - origin.y, poox: origin.x, pooy: origin.y } : {};
      (note.shapes || []).forEach(item => {
        if (item.id !== excludeId && selectedObjectIds.has(item.id)) {
          const el = notesLayer.querySelector(`.vector-shape-box[data-id="${item.id}"]`);
          peers.push({ kind: 'shape', obj: item, ow: item.w, oh: item.h, el, svg: el?.querySelector('.vector-shape-svg'), ...rel(item) });
        }
      });
      (note.images || []).forEach(item => {
        if (item.id !== excludeId && selectedObjectIds.has(item.id)) {
          const el = notesLayer.querySelector(`.image-box[data-id="${item.id}"]`);
          peers.push({ kind: 'image', obj: item, ow: item.w, oh: item.h, el, ...rel(item) });
        }
      });
      (note.textBoxes || []).forEach(item => {
        if (item.id !== excludeId && selectedObjectIds.has(item.id)) {
          const el = notesLayer.querySelector(`.note-box[data-id="${item.id}"]`);
          peers.push({ kind: 'text', obj: item, ow: item.width || 220, ofs: item.fontSize || 18, el, ...rel(item) });
        }
      });
      return peers;
    }

    function applyResizePeers(peers, sx, sy, textScale, scaleTextFont) {
      const note = getActiveNote();
      peers.forEach(p => {
        if (typeof p.pox === 'number') {
          p.obj.x = Math.max(0, p.poox + p.pox * sx);
          p.obj.y = Math.max(0, p.pooy + p.poy * sy);
          if (p.el) setBoxPosition(p.el, p.obj);
        }
        if (p.kind === 'text') {
          p.obj.width = Math.max(120, p.ow * sx);
          if (p.el) p.el.style.width = p.obj.width + 'px';
          if (scaleTextFont) {
            p.obj.fontSize = Math.round(Math.min(96, Math.max(12, p.ofs * textScale)));
            if (p.el) p.el.style.fontSize = p.obj.fontSize + 'px';
          }
        } else {
          p.obj.w = Math.max(24, p.ow * sx);
          p.obj.h = Math.max(24, p.oh * sy);
          if (p.el) setBoxSize(p.el, p.obj.w, p.obj.h);
          if (p.kind === 'shape' && p.el) refreshShapeRendering(p.el, p.obj);
        }
      });
      if (note) updateBoundArrows(note);
    }

    function resizedDimensions(start, ev) {
      const dx = (ev.clientX - start.px) / state.view.scale;
      const dy = (ev.clientY - start.py) / state.view.scale;
      const nw = Math.max(24, start.w + dx);
      const nh = (ev.shiftKey || ev.ctrlKey || ev.altKey)
        ? Math.max(24, nw / start.ratio)
        : Math.max(24, start.h + dy);
      return { nw, nh };
    }

    function collectDragPeers(note, primary, primaryEl, primaryKind, includeImages) {
      const peers = [];
      if (selectedObjectIds.size > 1) {
        (note.shapes || []).forEach(s => { if (selectedObjectIds.has(s.id)) peers.push({ obj: s, ox: s.x, oy: s.y, w: s.w, h: s.h, el: notesLayer.querySelector(`.vector-shape-box[data-id="${s.id}"]`) }); });
        if (includeImages) (note.images || []).forEach(m => { if (selectedObjectIds.has(m.id)) peers.push({ obj: m, ox: m.x, oy: m.y, w: m.w, h: m.h, el: notesLayer.querySelector(`.image-box[data-id="${m.id}"]`) }); });
        (note.textBoxes || []).forEach(t => { if (selectedObjectIds.has(t.id)) { const r = getObjectBoxRect(note, t, 'text'); peers.push({ obj: t, ox: t.x, oy: t.y, w: r.w, h: r.h, el: notesLayer.querySelector(`.note-box[data-id="${t.id}"]`) }); } });
      } else {
        const r = getObjectBoxRect(note, primary, primaryKind);
        peers.push({ obj: primary, ox: primary.x, oy: primary.y, w: r.w, h: r.h, el: primaryEl });
      }
      return peers;
    }

    function applyDragPeers(peers, dx, dy) {
      const note = getActiveNote();
      peers.forEach(p => {
        let nx = p.ox + dx;
        let ny = p.oy + dy;
        if (note && !note.infinite) {
          nx = Math.min(CANVAS_W - 32, Math.max(-p.w + 32, nx));
          ny = Math.min(CANVAS_H - 32, Math.max(-p.h + 32, ny));
        }
        const stepDx = nx - p.obj.x;
        const stepDy = ny - p.obj.y;
        p.obj.x = nx;
        p.obj.y = ny;
        if ((p.obj.type === 'arrow' || p.obj.type === 'line') && typeof p.obj.x1 === 'number') {
          p.obj.x1 += stepDx;
          p.obj.y1 += stepDy;
          p.obj.x2 += stepDx;
          p.obj.y2 += stepDy;
          p.obj.startBinding = null;
          p.obj.endBinding = null;
        }
        if (p.el) setBoxPosition(p.el, p.obj);
      });
    }

    function bindObjectDrag(el, startDrag, afterMove, onTap) {
      let dragStart = null;
      el.addEventListener('pointerdown', ev => { dragStart = startDrag(ev); });
      el.addEventListener('pointermove', ev => {
        if (!dragStart) return;
        if (Math.hypot(ev.clientX - dragStart.px, ev.clientY - dragStart.py) > 5) {
          if (!dragStart.moved && !dragStart.snapped) { pushUndoSnapshot(); dragStart.snapped = true; }
          dragStart.moved = true;
        }
        const rawDx = (ev.clientX - dragStart.px) / state.view.scale;
        const rawDy = (ev.clientY - dragStart.py) / state.view.scale;
        const { dx, dy } = computeAndDrawSnap(dragStart.peers, rawDx, rawDy, ev.altKey);
        applyDragPeers(dragStart.peers, dx, dy);
        if (afterMove) afterMove();
      });
      el.addEventListener('pointerup', ev => {
        if (dragStart) {
          const wasTap = !dragStart.moved;
          dragStart = null;
          clearSnapGuides();
          syncHandleEdgeClasses();
          updateMinimap();
          saveStorage();
          if (wasTap && onTap) onTap(ev);
        }
      });
      el.addEventListener('pointercancel', () => {
        if (dragStart) { dragStart = null; clearSnapGuides(); }
      });
    }

    function renderInteractiveObjects() {
      const note = getActiveNote();
      if (!note) return;
      notesLayer.innerHTML = '';
      const isLight = note.paperColor === '#FFFFFF' || note.paperColor === '#FAF6EE';

      (note.shapes || []).forEach(sh => {
        const box = document.createElement('div');
        box.className = 'vector-shape-box' + (sh.type === 'arrow' ? ' is-arrow' : '') + (selectedObjectIds.has(sh.id) ? ' selected' : '');
        box.dataset.id = sh.id;
        setBoxPosition(box, sh);
        setBoxSize(box, sh.w, sh.h);

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'vector-shape-svg');
        svg.setAttribute('viewBox', `0 0 ${Math.max(12, sh.w)} ${Math.max(12, sh.h)}`);
        svg.innerHTML = buildShapeSvgMarkup(sh);

        const textEl = document.createElement('div');
        textEl.className = 'shape-box-text';
        textEl.contentEditable = 'true';
        textEl.setAttribute('role', 'textbox');
        textEl.setAttribute('aria-label', 'Shape text');
        textEl.setAttribute('aria-multiline', 'true');
        textEl.setAttribute('data-placeholder', 'Type...');
        textEl.style.fontFamily = sh.font || '"Google Sans Flex", sans-serif';
        textEl.style.fontSize = (sh.fontSize || 16) + 'px';
        textEl.style.color = sh.textColor || sh.color || (isLight ? '#000000' : '#FFFFFF');
        textEl.textContent = sh.text || '';
        let shapePreText = sh.text || '';
        let shapeEditSnapped = false;

        textEl.addEventListener('pointerdown', ev => {
          if (ev.shiftKey) { ev.stopPropagation(); toggleSelection(sh.id, 'shape'); return; }
          if (typeof isDrawTool === 'function' && isDrawTool() && state.tool !== 'text') return;
          if (!box.classList.contains('editing-text')) {
            ev.preventDefault();
            return;
          }
          ev.stopPropagation();
          selectInteractiveObject(sh.id, 'shape');
        });
        textEl.addEventListener('focus', () => { shapePreText = sh.text || ''; shapeEditSnapped = false; });
        textEl.addEventListener('input', () => {
          const newText = (textEl.innerText ?? textEl.textContent ?? '').replace(/\r\n/g, '\n');
          if (!shapeEditSnapped) {
            const cur = sh.text;
            sh.text = shapePreText;
            pushUndoSnapshot();
            sh.text = cur;
            shapeEditSnapped = true;
          }
          sh.text = newText;
          fitShapeText(sh, box, textEl);
          queueSave();
        });
        textEl.addEventListener('blur', () => {
          box.classList.remove('editing-text');
        });

        box.addEventListener('dblclick', ev => {
          ev.stopPropagation();
          box.classList.add('editing-text');
          textEl.focus();
        });

        bindObjectContextMenu(box, sh, 'shape');

        const del = makeDeleteButton('Delete Shape', () => {
          openConfirmDialog('Delete Shape?', 'Remove this shape from the canvas?', () => {
            pushUndoSnapshot();
            clearBindingsTo(note, new Set([sh.id]));
            note.shapes = note.shapes.filter(item => item.id !== sh.id);
            if (selectedObjectId === sh.id) selectInteractiveObject(null, null);
            renderInteractiveObjects();
            updateMinimap();
            saveStorage();
          });
        });

        const resizeHandle = makeResizeHandle('Drag to resize (Hold Shift for proportional)');
        let resizeStart = null;
        resizeHandle.addEventListener('pointerdown', ev => {
          ev.stopPropagation();
          ev.preventDefault();
          if (!selectedObjectIds.has(sh.id)) selectInteractiveObject(sh.id, 'shape');
          pushUndoSnapshot();
          const peers = collectResizePeers(sh.id, { x: sh.x, y: sh.y });
          resizeStart = { px: ev.clientX, py: ev.clientY, w: sh.w, h: sh.h, ratio: sh.w / Math.max(1, sh.h), peers };
          resizeHandle.setPointerCapture(ev.pointerId);
        });
        resizeHandle.addEventListener('pointermove', ev => {
          if (!resizeStart) return;
          const { nw, nh } = resizedDimensions(resizeStart, ev);
          sh.w = nw;
          sh.h = nh;
          setBoxSize(box, sh.w, sh.h);
          refreshShapeRendering(box, sh);
          updateBoundArrows(note);

          if (resizeStart.peers.length) {
            const sx = sh.w / Math.max(1, resizeStart.w);
            const sy = sh.h / Math.max(1, resizeStart.h);
            applyResizePeers(resizeStart.peers, sx, sy, (sx + sy) / 2, !ev.shiftKey);
          }
        });
        resizeHandle.addEventListener('pointerup', () => {
          if (resizeStart) { resizeStart = null; updateBoundArrows(note); syncHandleEdgeClasses(); updateMinimap(); saveStorage(); }
        });

        bindObjectDrag(box, ev => {
          if (ev.button === 2 || ev.target.closest('.note-box-del, .note-box-resize')) return null;
          if (typeof isDrawTool === 'function' && isDrawTool()) return null;
          if (ev.target === textEl && box.classList.contains('editing-text')) return null;
          ev.stopPropagation();
          if (ev.shiftKey) { toggleSelection(sh.id, 'shape'); return null; }
          if (!selectedObjectIds.has(sh.id)) selectInteractiveObject(sh.id, 'shape');
          const dragStart = { px: ev.clientX, py: ev.clientY, peers: collectDragPeers(note, sh, box, 'shape', false) };
          box.setPointerCapture(ev.pointerId);
          return dragStart;
        }, () => updateBoundArrows(note), null);

        box.appendChild(svg);
        box.appendChild(textEl);
        box.appendChild(del);
        box.appendChild(resizeHandle);
        if (sh.type === 'arrow') {
          const hStart = document.createElement('div');
          hStart.className = 'arrow-handle start';
          hStart.title = 'Drag start point (snaps to shape anchors)';
          const hMid = document.createElement('div');
          hMid.className = 'arrow-handle mid';
          hMid.title = 'Drag to curve arrow (double-click to straighten)';
          const hEnd = document.createElement('div');
          hEnd.className = 'arrow-handle end';
          hEnd.title = 'Drag end point (snaps to shape anchors)';

          let midDrag = null;
          box.title = 'Drag endpoint or curve handles to reshape this arrow';
          hMid.addEventListener('pointerdown', ev => {
            ev.stopPropagation();
            ev.preventDefault();
            pushUndoSnapshot();
            selectInteractiveObject(sh.id, 'shape');
            midDrag = { px: ev.clientX, py: ev.clientY, bdx: sh.bendDx || 0, bdy: sh.bendDy || 0 };
            hMid.setPointerCapture(ev.pointerId);
          });
          hMid.addEventListener('pointermove', ev => {
            if (!midDrag) return;
            sh.bendDx = midDrag.bdx + (ev.clientX - midDrag.px) / (2 * state.view.scale);
            sh.bendDy = midDrag.bdy + (ev.clientY - midDrag.py) / (2 * state.view.scale);
            refreshShapeRendering(box, sh);
          });
          hMid.addEventListener('pointerup', () => {
            if (midDrag) { midDrag = null; updateMinimap(); saveStorage(); }
          });
          hMid.addEventListener('dblclick', ev => {
            ev.stopPropagation();
            sh.bendDx = 0;
            sh.bendDy = 0;
            refreshShapeRendering(box, sh);
            updateMinimap();
            saveStorage();
          });

          const bindEndpointHandle = (handleEl, isStart) => {
            let epDrag = null;
            handleEl.addEventListener('pointerdown', ev => {
              ev.stopPropagation();
              ev.preventDefault();
              pushUndoSnapshot();
              refreshStageRect();
              selectInteractiveObject(sh.id, 'shape');
              const ep = getArrowWorldEndpoints(sh);
              epDrag = { fixedX: isStart ? ep.x2 : ep.x1, fixedY: isStart ? ep.y2 : ep.y1 };
              handleEl.setPointerCapture(ev.pointerId);
            });
            handleEl.addEventListener('pointermove', ev => {
              if (!epDrag) return;
              const rawPt = screenToCanvas(ev.clientX, ev.clientY);
              const snap = findNearestShapeAnchor(note, rawPt, sh.id);
              clearSnapGuides();
              drawShapeAnchorDots(note, rawPt, snap, sh.id);
              const px = snap ? snap.x : rawPt.x;
              const py = snap ? snap.y : rawPt.y;
              if (isStart) {
                sh.startBinding = snap ? { shapeId: snap.shape.id, side: snap.side } : null;
                setArrowWorldEndpoints(sh, px, py, epDrag.fixedX, epDrag.fixedY);
              } else {
                sh.endBinding = snap ? { shapeId: snap.shape.id, side: snap.side } : null;
                setArrowWorldEndpoints(sh, epDrag.fixedX, epDrag.fixedY, px, py);
              }
              setBoxPosition(box, sh);
              setBoxSize(box, sh.w, sh.h);
              refreshShapeRendering(box, sh);
            });
            handleEl.addEventListener('pointerup', () => {
              if (epDrag) { epDrag = null; clearSnapGuides(); updateMinimap(); saveStorage(); }
            });
          };
          bindEndpointHandle(hStart, true);
          bindEndpointHandle(hEnd, false);

          box.appendChild(hStart);
          box.appendChild(hMid);
          box.appendChild(hEnd);
          syncArrowHandlePositions(box, sh);
        }
        notesLayer.appendChild(box);
        fitShapeText(sh, box, textEl);
      });

      (note.textBoxes || []).forEach(tb => {
        if (!tb.font) tb.font = '"Google Sans Flex", sans-serif';
        if (!tb.fontSize) tb.fontSize = 18;
        if (!tb.width) tb.width = 220;

        const box = document.createElement('div');
        box.className = 'note-box' + (selectedObjectIds.has(tb.id) ? ' selected' : '');
        box.dataset.id = tb.id;
        setBoxPosition(box, tb);
        box.style.width = tb.width + 'px';
        box.style.fontFamily = tb.font;
        box.style.fontSize = tb.fontSize + 'px';
        box.style.color = tb.color || (isLight ? '#000000' : '#FFFFFF');

        const moveHandle = document.createElement('div');
        moveHandle.className = 'note-box-move';
        moveHandle.title = 'Drag to move';
        moveHandle.innerHTML = '<i class="material-icons">drag_indicator</i>';

        const content = document.createElement('div');
        content.className = 'note-box-content';
        content.contentEditable = 'true';
        content.setAttribute('role', 'textbox');
        content.setAttribute('aria-label', 'Text note');
        content.setAttribute('aria-multiline', 'true');
        content.setAttribute('data-placeholder', 'Type note...');
        content.textContent = tb.text === 'Note...' ? '' : (tb.text || '');
        let tbPreText = tb.text || '';
        let tbEditSnapped = false;
        content.addEventListener('pointerdown', ev => {
          if (ev.shiftKey) { ev.stopPropagation(); toggleSelection(tb.id, 'text'); return; }
          if (typeof isDrawTool === 'function' && isDrawTool()) return;
          ev.stopPropagation();
          selectInteractiveObject(tb.id, 'text');
        });
        content.addEventListener('input', () => {
          const newText = (content.innerText ?? content.textContent ?? '').replace(/\r\n/g, '\n');
          if (!tbEditSnapped) {
            const cur = tb.text;
            tb.text = tbPreText;
            pushUndoSnapshot();
            tb.text = cur;
            tbEditSnapped = true;
          }
          tb.text = newText;
          queueSave();
        });
        content.addEventListener('focus', () => {
          tbPreText = tb.text || '';
          tbEditSnapped = false;
          selectInteractiveObject(tb.id, 'text');
        });

        box.addEventListener('pointerdown', ev => {
          if (ev.button === 2 || ev.target.closest('.note-box-del, .note-box-resize, .note-box-move')) return;
          if (typeof isDrawTool === 'function' && isDrawTool()) return;
          ev.stopPropagation();
          if (ev.shiftKey) { toggleSelection(tb.id, 'text'); return; }
          if (!selectedObjectIds.has(tb.id)) selectInteractiveObject(tb.id, 'text');
        });
        box.addEventListener('click', ev => {
          if (ev.button === 2 || ev.target.closest('.note-box-del, .note-box-resize, .note-box-move')) return;
          if (typeof isDrawTool === 'function' && isDrawTool()) return;
          ev.stopPropagation();
          if (!selectedObjectIds.has(tb.id)) selectInteractiveObject(tb.id, 'text');
          if (document.activeElement !== content) content.focus();
        });

        bindObjectContextMenu(box, tb, 'text');

        const del = makeDeleteButton('Delete Text Note', () => {
          openConfirmDialog('Delete Text Box?', 'Remove this text box from the canvas?', () => {
            pushUndoSnapshot();
            note.textBoxes = note.textBoxes.filter(item => item.id !== tb.id);
            if (selectedObjectId === tb.id) selectInteractiveObject(null, null);
            renderInteractiveObjects();
            updateMinimap();
            saveStorage();
          });
        });

        const resizeHandle = makeResizeHandle('Drag to resize (Hold Shift to keep font size fixed)');
        let resizeStart = null;
        resizeHandle.addEventListener('pointerdown', ev => {
          ev.stopPropagation();
          ev.preventDefault();
          if (!selectedObjectIds.has(tb.id)) selectInteractiveObject(tb.id, 'text');
          pushUndoSnapshot();
          const peers = collectResizePeers(tb.id, { x: tb.x, y: tb.y });
          resizeStart = {
            px: ev.clientX,
            py: ev.clientY,
            w: box.offsetWidth,
            fs: tb.fontSize || 18,
            peers
          };
          resizeHandle.setPointerCapture(ev.pointerId);
        });
        resizeHandle.addEventListener('pointermove', ev => {
          if (!resizeStart) return;
          const dx = (ev.clientX - resizeStart.px) / state.view.scale;
          const dy = (ev.clientY - resizeStart.py) / state.view.scale;
          tb.width = Math.max(120, resizeStart.w + dx);
          box.style.width = tb.width + 'px';
          const fontScale = Math.max(0.25, 1 + (dx + dy) / 220);
          if (!ev.shiftKey) {
            tb.fontSize = Math.round(Math.min(96, Math.max(12, resizeStart.fs * fontScale)));
            box.style.fontSize = tb.fontSize + 'px';
          }

          if (resizeStart.peers.length) {
            const sx = tb.width / Math.max(1, resizeStart.w);
            const sy = ev.shiftKey ? sx : fontScale;
            applyResizePeers(resizeStart.peers, sx, sy, fontScale, !ev.shiftKey);
          }
        });
        resizeHandle.addEventListener('pointerup', () => {
          if (resizeStart) { resizeStart = null; syncHandleEdgeClasses(); saveStorage(); }
        });

        bindObjectDrag(moveHandle, ev => {
          ev.stopPropagation();
          ev.preventDefault();
          if (!selectedObjectIds.has(tb.id)) selectInteractiveObject(tb.id, 'text');
          const dragStart = { px: ev.clientX, py: ev.clientY, peers: collectDragPeers(note, tb, box, 'text', false) };
          moveHandle.setPointerCapture(ev.pointerId);
          return dragStart;
        }, null);

        box.appendChild(moveHandle);
        box.appendChild(content);
        box.appendChild(del);
        box.appendChild(resizeHandle);
        notesLayer.appendChild(box);
      });

      (note.images || []).forEach(im => {
        const box = document.createElement('div');
        box.className = 'image-box' + (selectedObjectIds.has(im.id) ? ' selected' : '');
        box.dataset.id = im.id;
        setBoxPosition(box, im);
        setBoxSize(box, im.w, im.h);

        const imgEl = document.createElement('img');
        imgEl.src = im.src;
        imgEl.draggable = false;
        imgEl.alt = 'Dropped image';
        imgEl.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;display:block;user-select:none;';

        bindObjectContextMenu(box, im, 'image');

        const del = makeDeleteButton('Delete Image', () => {
          openConfirmDialog('Delete Image?', 'Remove this image from the canvas?', () => {
            pushUndoSnapshot();
            note.images = note.images.filter(item => item.id !== im.id);
            if (selectedObjectId === im.id) selectInteractiveObject(null, null);
            renderInteractiveObjects();
            updateMinimap();
            saveStorage();
          });
        });

        const resizeHandle = makeResizeHandle('Drag to resize (Hold Shift for proportional)');
        let resizeStart = null;
        resizeHandle.addEventListener('pointerdown', ev => {
          ev.stopPropagation();
          ev.preventDefault();
          if (!selectedObjectIds.has(im.id)) selectInteractiveObject(im.id, 'image');
          pushUndoSnapshot();
          const peers = collectResizePeers(im.id, { x: im.x, y: im.y });
          resizeStart = { px: ev.clientX, py: ev.clientY, w: im.w, h: im.h, ratio: im.w / Math.max(1, im.h), peers };
          resizeHandle.setPointerCapture(ev.pointerId);
        });
        resizeHandle.addEventListener('pointermove', ev => {
          if (!resizeStart) return;
          const { nw, nh } = resizedDimensions(resizeStart, ev);
          im.w = nw;
          im.h = nh;
          setBoxSize(box, im.w, im.h);
          if (resizeStart.peers.length) {
            const sx = im.w / Math.max(1, resizeStart.w);
            const sy = im.h / Math.max(1, resizeStart.h);
            applyResizePeers(resizeStart.peers, sx, sy, (sx + sy) / 2, !ev.shiftKey);
          }
        });
        resizeHandle.addEventListener('pointerup', () => {
          if (resizeStart) { resizeStart = null; syncHandleEdgeClasses(); updateMinimap(); saveStorage(); }
        });

        bindObjectDrag(box, ev => {
          if (ev.button === 2 || ev.target.closest('.note-box-del, .note-box-resize')) return null;
          if (typeof isDrawTool === 'function' && isDrawTool()) return null;
          ev.stopPropagation();
          if (ev.shiftKey) { toggleSelection(im.id, 'image'); return null; }
          if (!selectedObjectIds.has(im.id)) selectInteractiveObject(im.id, 'image');
          const dragStart = { px: ev.clientX, py: ev.clientY, peers: collectDragPeers(note, im, box, 'image', true) };
          box.setPointerCapture(ev.pointerId);
          return dragStart;
        }, null);

        box.appendChild(imgEl);
        box.appendChild(del);
        box.appendChild(resizeHandle);
        notesLayer.appendChild(box);
      });
      syncHandleEdgeClasses();
    }
