/* 5. Canvas, Paper & Background */
    function renderBackground() {
      const note = getActiveNote();
      if (!note) return;
      const ctx = bgCanvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = note.paperColor;
      ctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
      ctx.setTransform(backingScale, 0, 0, backingScale, 0, 0);

      const isLight = note.paperColor === '#FFFFFF' || note.paperColor === '#FAF6EE';
      const lineColor = isLight ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.12)';
      ctx.strokeStyle = lineColor;
      ctx.fillStyle = lineColor;
      ctx.lineWidth = 1;

      if (note.infinite) {
        const sc = state.view.scale;
        const vx = state.view.x, vy = state.view.y;
        const x0 = Math.floor((-vx / sc) / 32) * 32;
        const x1 = (-vx + CANVAS_W) / sc + 32;
        const y0 = Math.floor((-vy / sc) / 40) * 40;
        const y1 = (-vy + CANVAS_H) / sc + 40;
        ctx.save();
        ctx.setTransform(sc * backingScale, 0, 0, sc * backingScale, vx * backingScale, vy * backingScale);
        ctx.lineWidth = 1 / sc;
        if (note.template === 'dots') {
          for (let x = x0; x < x1; x += 32) {
            for (let y = Math.floor((-vy / sc) / 32) * 32; y < y1; y += 32) {
              ctx.beginPath();
              ctx.arc(x, y, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (note.template === 'ruled') {
          ctx.beginPath();
          for (let y = y0; y < y1; y += 40) {
            ctx.moveTo(-vx / sc, y);
            ctx.lineTo((-vx + CANVAS_W) / sc, y);
          }
          ctx.stroke();
        } else if (note.template === 'grid') {
          if (note.paperColor === '#0D2B45') {
            const minor = 16, major = 80;
            const mx0 = Math.floor((-vx / sc) / minor) * minor;
            const mx1 = (-vx + CANVAS_W) / sc + minor;
            const my0 = Math.floor((-vy / sc) / minor) * minor;
            const my1 = (-vy + CANVAS_H) / sc + minor;
            ctx.strokeStyle = 'rgba(173, 216, 255, 0.10)';
            ctx.beginPath();
            for (let x = mx0; x < mx1; x += minor) {
              if (Math.abs(x % major) < 0.01) continue;
              ctx.moveTo(x, -vy / sc); ctx.lineTo(x, (-vy + CANVAS_H) / sc);
            }
            for (let y = my0; y < my1; y += minor) {
              if (Math.abs(y % major) < 0.01) continue;
              ctx.moveTo(-vx / sc, y); ctx.lineTo((-vx + CANVAS_W) / sc, y);
            }
            ctx.stroke();
            ctx.strokeStyle = 'rgba(173, 216, 255, 0.28)';
            ctx.beginPath();
            for (let x = Math.floor((-vx / sc) / major) * major; x < mx1; x += major) {
              ctx.moveTo(x, -vy / sc); ctx.lineTo(x, (-vy + CANVAS_H) / sc);
            }
            for (let y = Math.floor((-vy / sc) / major) * major; y < my1; y += major) {
              ctx.moveTo(-vx / sc, y); ctx.lineTo((-vx + CANVAS_W) / sc, y);
            }
            ctx.stroke();
          } else {
            ctx.beginPath();
            for (let x = x0; x < x1; x += 32) {
              ctx.moveTo(x, -vy / sc);
              ctx.lineTo(x, (-vy + CANVAS_H) / sc);
            }
            for (let y = Math.floor((-vy / sc) / 32) * 32; y < y1; y += 32) {
              ctx.moveTo(-vx / sc, y);
              ctx.lineTo((-vx + CANVAS_W) / sc, y);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (note.template === 'dots') {
        const step = 32;
        for (let x = step; x < CANVAS_W; x += step) {
          for (let y = step; y < CANVAS_H; y += step) {
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (note.template === 'ruled') {
        const step = 40;
        ctx.beginPath();
        for (let y = step * 2; y < CANVAS_H; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(CANVAS_W, y);
        }
        ctx.stroke();
        ctx.strokeStyle = isLight ? 'rgba(176,0,32,0.22)' : 'rgba(207,102,121,0.25)';
        ctx.beginPath();
        ctx.moveTo(120, 0);
        ctx.lineTo(120, CANVAS_H);
        ctx.stroke();
      } else if (note.template === 'grid') {
        if (note.paperColor === '#0D2B45') {
          const minor = 16, major = 80;
          ctx.strokeStyle = 'rgba(173, 216, 255, 0.10)';
          ctx.beginPath();
          for (let x = minor; x < CANVAS_W; x += minor) {
            if (x % major === 0) continue;
            ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H);
          }
          for (let y = minor; y < CANVAS_H; y += minor) {
            if (y % major === 0) continue;
            ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y);
          }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(173, 216, 255, 0.28)';
          ctx.beginPath();
          for (let x = major; x < CANVAS_W; x += major) {
            ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H);
          }
          for (let y = major; y < CANVAS_H; y += major) {
            ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y);
          }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(173, 216, 255, 0.36)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(16, 16, CANVAS_W - 32, CANVAS_H - 32);
        } else {
          const step = 32;
          ctx.beginPath();
          for (let x = step; x < CANVAS_W; x += step) {
            ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H);
          }
          for (let y = step; y < CANVAS_H; y += step) {
            ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y);
          }
          ctx.stroke();
        }
      }

      syncSegmented(document.getElementById('template-chips'), note.template);
      syncSegmented(document.getElementById('paper-color-chips'), note.paperColor);
    }

    function syncCanvasPlacement(isInf) {
      stage.classList.toggle('infinite-mode', !!isInf);
      if (isInf) {
        stage.insertBefore(bgCanvas, viewport);
        stage.insertBefore(layersContainer, viewport);
        stage.insertBefore(previewCanvas, viewport);
      } else {
        paper.insertBefore(bgCanvas, notesLayer);
        paper.insertBefore(layersContainer, notesLayer);
        paper.insertBefore(previewCanvas, notesLayer);
      }
    }

    function applyCanvasDimensions(w, h, isInf) {
      const note = getActiveNote();
      const inf = isInf !== undefined ? isInf : (note && note.infinite);
      syncCanvasPlacement(inf);
      if (inf) {
        const rect = refreshStageRect();
        const sw = Math.max(320, Math.round(rect.width));
        const sh = Math.max(240, Math.round(rect.height));
        CANVAS_W = sw;
        CANVAS_H = sh;
        refreshBackingScale();
        bgCanvas.width = backingSize(sw);
        bgCanvas.height = backingSize(sh);
        previewCanvas.width = backingSize(sw);
        previewCanvas.height = backingSize(sh);
        if (note) {
          note.layers.forEach(l => {
            const c = document.getElementById(l.id);
            if (c) { c.width = backingSize(sw); c.height = backingSize(sh); }
          });
        }
        const lbl = document.getElementById('drawer-canvas-size-label');
        if (lbl) lbl.textContent = 'Infinite';
        return;
      }
      CANVAS_W = w;
      CANVAS_H = h;
      refreshBackingScale();
      paper.style.width = CANVAS_W + 'px';
      paper.style.height = CANVAS_H + 'px';
      bgCanvas.width = backingSize(CANVAS_W);
      bgCanvas.height = backingSize(CANVAS_H);
      previewCanvas.width = backingSize(CANVAS_W);
      previewCanvas.height = backingSize(CANVAS_H);
      const lbl = document.getElementById('drawer-canvas-size-label');
      if (lbl) lbl.textContent = `${CANVAS_W} × ${CANVAS_H}`;
    }

    const stacksByNote = {};
    let lastLoadedNoteId = null;

    function loadActiveNote() {
      const note = getActiveNote();
      if (!note) return;
      if (lastLoadedNoteId && lastLoadedNoteId !== note.id) {
        stacksByNote[lastLoadedNoteId] = { undo: state.undoStack, redo: state.redoStack };
        const prevNote = state.notes.find(n => n.id === lastLoadedNoteId);
        if (prevNote) prevNote.view = { x: state.view.x, y: state.view.y, scale: state.view.scale };
      }
      const switchedNote = lastLoadedNoteId !== null && lastLoadedNoteId !== note.id;
      if (!note.width) note.width = 1600;
      if (!note.height) note.height = 1000;
      if (!note.shapes) note.shapes = [];
      if (!note.textBoxes) note.textBoxes = [];
      if (!note.images) note.images = [];
      applyCanvasDimensions(note.width, note.height);
      document.getElementById('note-title').textContent = note.title;
      if (lastLoadedNoteId === note.id) {
        stacksByNote[note.id] = { undo: state.undoStack, redo: state.redoStack };
      }
      const savedStacks = stacksByNote[note.id];
      state.undoStack = savedStacks ? savedStacks.undo : [];
      state.redoStack = savedStacks ? savedStacks.redo : [];
      stacksByNote[note.id] = { undo: state.undoStack, redo: state.redoStack };
      lastLoadedNoteId = note.id;
      updateUndoButtons();

      renderBackground();

      layersContainer.innerHTML = '';
      note.layers.forEach(l => {
        const c = document.createElement('canvas');
        c.id = l.id;
        c.width = backingSize(CANVAS_W);
        c.height = backingSize(CANVAS_H);
        c.style.opacity = l.opacity;
        c.style.display = l.visible ? 'block' : 'none';
        layersContainer.appendChild(c);
        if (l.objects && l.objects.length) {
          redrawLayerFromObjects(l);
        } else if (l.dataUrl) {
          const img = new Image();
          img.onload = () => {
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            updateMinimap();
          };
          img.src = l.dataUrl;
        }
      });

      renderInteractiveObjects();
      renderLayersUI();
      renderNotesListUI();
      updateMinimap();
      if (switchedNote) {
        if (note.view && typeof note.view.scale === 'number') {
          state.view = { x: note.view.x || 0, y: note.view.y || 0, scale: note.view.scale };
          applyViewport();
        } else if (typeof fitCanvasToStage === 'function') {
          fitCanvasToStage(false);
        }
      }
    }
