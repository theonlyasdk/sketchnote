    /* 13. Drawers, Popovers & Dialog Wiring */
    const scrim = document.getElementById('scrim');
    const drawerGallery = document.getElementById('drawer-gallery');
    const drawerLayers = document.getElementById('drawer-layers');
    const moreMenu = document.getElementById('more-menu');
    const noteMenu = document.getElementById('note-menu');
    const noteBottomSheet = document.getElementById('note-bottom-sheet');

    let lastMenuTrigger = null;

    function closeAllMenus() {
      moreMenu.classList.remove('open');
      themeMenu.classList.remove('open');
      noteMenu.classList.remove('open');
      layerCtxMenu.classList.remove('open');
      zoomPopover.classList.remove('open');
      zoomChip.classList.remove('active');
      zoomChip.setAttribute('aria-expanded', 'false');
      document.getElementById('btn-more')?.setAttribute('aria-expanded', 'false');
      document.getElementById('btn-theme')?.setAttribute('aria-expanded', 'false');
      dialogColor.classList.remove('open');
      closeRadialMenu();
      closeObjContextMenu();
    }

    drawerGallery.inert = true;
    drawerLayers.inert = true;

    function enableMenuArrowKeys(menu) {
      menu.addEventListener('keydown', e => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const items = [...menu.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
        if (!items.length) return;
        e.preventDefault();
        const idx = items.indexOf(document.activeElement);
        const nextIdx = e.key === 'ArrowDown'
          ? (idx + 1) % items.length
          : (idx - 1 + items.length) % items.length;
        items[idx === -1 && e.key === 'ArrowUp' ? items.length - 1 : nextIdx].focus();
      });
    }
    enableMenuArrowKeys(moreMenu);
    enableMenuArrowKeys(noteMenu);
    enableMenuArrowKeys(layerCtxMenu);

    function closeDrawers() {
      drawerGallery.classList.remove('open');
      drawerLayers.classList.remove('open');
      drawerGallery.inert = true;
      drawerLayers.inert = true;
      scrim.classList.remove('open');
      noteBottomSheet.classList.remove('open');
      document.getElementById('btn-gallery')?.setAttribute('aria-expanded', 'false');
      document.getElementById('btn-layers')?.setAttribute('aria-expanded', 'false');
    }

    document.getElementById('btn-gallery').addEventListener('click', e => {
      const wasOpen = drawerGallery.classList.contains('open');
      closeAllMenus();
      closeDrawers();
      e.currentTarget.setAttribute('aria-expanded', String(!wasOpen));
      if (!wasOpen) {
        renderNotesListUI();
        drawerGallery.inert = false;
        drawerGallery.classList.add('open');
        scrim.classList.add('open');
      }
    });

    document.getElementById('btn-layers').addEventListener('click', e => {
      const wasOpen = drawerLayers.classList.contains('open');
      closeAllMenus();
      closeDrawers();
      e.currentTarget.setAttribute('aria-expanded', String(!wasOpen));
      if (!wasOpen) {
        renderLayersUI();
        drawerLayers.inert = false;
        drawerLayers.classList.add('open');
        scrim.classList.add('open');
      }
    });

    scrim.addEventListener('click', closeDrawers);
    noteBottomSheet.addEventListener('click', e => {
      if (e.target === noteBottomSheet) noteBottomSheet.classList.remove('open');
    });

    document.getElementById('btn-more').addEventListener('click', e => {
      e.stopPropagation();
      const wasOpen = moreMenu.classList.contains('open');
      closeAllMenus();
      closeDrawers();
      if (!wasOpen) {
        lastMenuTrigger = e.currentTarget;
        e.currentTarget.setAttribute('aria-expanded', 'true');
        const r = e.currentTarget.getBoundingClientRect();
        moreMenu.style.top = (r.bottom + 4) + 'px';
        moreMenu.style.right = '8px';
        moreMenu.classList.add('open');
        moreMenu.querySelector('button')?.focus();
      }
    });
    document.addEventListener('click', closeAllMenus);

    const sideDock = document.querySelector('.side-dock');
    document.getElementById('btn-dock-toggle')?.addEventListener('click', e => {
      e.stopPropagation();
      sideDock.classList.toggle('mobile-hidden');
    });
    if (window.innerWidth <= 840) sideDock.classList.add('mobile-hidden');
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 840) sideDock.classList.add('mobile-hidden');
      else sideDock.classList.remove('mobile-hidden');
    });

    function getSelectedTextTarget() {
      const note = getActiveNote();
      if (!note || !selectedObjectId) return null;
      return (note.textBoxes || []).find(t => t.id === selectedObjectId)
        || (note.shapes || []).find(s => s.id === selectedObjectId && s.text && s.text.trim().length > 0)
        || null;
    }

    function syncToolDockUI() {
      document.querySelectorAll('.tool-dock [data-tool]').forEach(b => {
        b.classList.toggle('active', b.dataset.tool === state.tool);
      });
      const dockHighlight = document.querySelector('.tool-dock .dock-highlight');
      const activeToolBtn = document.querySelector('.tool-dock [data-tool].active');
      if (dockHighlight && activeToolBtn) {
        if (!dockHighlight.classList.contains('placed')) {
          dockHighlight.style.transition = 'none';
          dockHighlight.style.left = activeToolBtn.offsetLeft + 'px';
          dockHighlight.style.width = activeToolBtn.offsetWidth + 'px';
          void dockHighlight.offsetWidth;
          dockHighlight.style.transition = '';
          dockHighlight.classList.add('placed');
        } else {
          dockHighlight.style.left = activeToolBtn.offsetLeft + 'px';
          dockHighlight.style.width = activeToolBtn.offsetWidth + 'px';
        }
      }
      const selTarget = getSelectedTextTarget();
      const showTextBar = state.tool === 'text' || !!selTarget;
      const activeFont = (selTarget && selTarget.font) ? selTarget.font : state.textFont;
      document.getElementById('eraser-mode-bar').classList.toggle('open', state.tool === 'eraser');
      document.getElementById('laser-mode-bar').classList.toggle('open', state.tool === 'laser');
      document.getElementById('text-font-bar').classList.toggle('open', showTextBar);
      document.querySelectorAll('#eraser-mode-bar [data-eraser-mode]').forEach(b => {
        b.classList.toggle('selected', b.dataset.eraserMode === state.eraserMode);
      });
      document.querySelectorAll('#laser-mode-bar [data-laser-mode]').forEach(b => {
        b.classList.toggle('selected', b.dataset.laserMode === state.laserMode);
      });
      const fontKey = f => String(f || '').replace(/["']/g, '').toLowerCase();
      document.querySelectorAll('#text-font-bar [data-text-font]').forEach(b => {
        b.classList.toggle('selected', fontKey(b.dataset.textFont) === fontKey(activeFont));
      });
      if (typeof syncSizeSliderMode === 'function') syncSizeSliderMode();
    }

    document.querySelectorAll('.tool-dock [data-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prevTool = state.tool;
        state.tool = btn.dataset.tool;
        if (state.tool === 'eraser') selectInteractiveObject(null, null);
        syncToolDockUI();
        saveStorage();
        if (window.innerWidth <= 840) {
          if (btn.dataset.tool === prevTool) {
            sideDock.classList.toggle('mobile-hidden');
          } else if (state.tool !== 'select' && state.tool !== 'pan') {
            sideDock.classList.add('mobile-hidden');
          }
        }
      });
    });

    document.querySelectorAll('#eraser-mode-bar [data-eraser-mode]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        state.eraserMode = btn.dataset.eraserMode;
        syncToolDockUI();
        saveStorage();
      });
    });

    document.querySelectorAll('#laser-mode-bar [data-laser-mode]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        state.laserMode = btn.dataset.laserMode;
        syncToolDockUI();
        saveStorage();
      });
    });

    document.querySelectorAll('#text-font-bar [data-text-font]').forEach(btn => {
      btn.addEventListener('pointerdown', e => e.stopPropagation());
      btn.addEventListener('click', e => {
        e.stopPropagation();
        state.textFont = btn.dataset.textFont;
        const note = getActiveNote();
        if (note && selectedObjectIds.size > 0) {
          pushUndoSnapshot();
          (note.textBoxes || []).forEach(tb => {
            if (selectedObjectIds.has(tb.id)) {
              tb.font = state.textFont;
              const el = notesLayer.querySelector(`.note-box[data-id="${tb.id}"]`);
              if (el) el.style.fontFamily = state.textFont;
            }
          });
          (note.shapes || []).forEach(sh => {
            if (selectedObjectIds.has(sh.id)) {
              sh.font = state.textFont;
              const box = notesLayer.querySelector(`.vector-shape-box[data-id="${sh.id}"]`);
              const el = box?.querySelector('.shape-box-text');
              if (el) {
                el.style.fontFamily = state.textFont;
                fitShapeText(sh, box, el);
              }
            }
          });
        }
        syncToolDockUI();
        saveStorage();
      });
    });

    const sliderSize = document.getElementById('slider-size');
    const colSize = document.getElementById('col-size');
    function getSelectedShapes() {
      const note = getActiveNote();
      if (!note || !selectedObjectIds.size) return [];
      return (note.shapes || []).filter(sh => selectedObjectIds.has(sh.id));
    }

    function syncSizeSliderMode() {
      const isText = state.tool === 'text';
      const selShapes = getSelectedShapes();
      if (isText) {
        const selTarget = getSelectedTextTarget();
        const val = (selTarget && selTarget.fontSize) ? selTarget.fontSize : state.textSize;
        sliderSize.min = 12;
        sliderSize.max = 96;
        sliderSize.value = val;
        sliderSize.setAttribute('aria-label', 'Text Size');
        colSize.title = 'Text Size';
        document.getElementById('size-label').textContent = val + 'px';
        document.getElementById('balloon-size').textContent = val + 'px';
        if (sliderSize._sliderApi) sliderSize._sliderApi.sync();
      } else if (selShapes.length > 0) {
        const val = Math.min(32, Math.max(1, selShapes[0].strokeWidth || 4));
        sliderSize.min = 1;
        sliderSize.max = 32;
        sliderSize.value = val;
        sliderSize.setAttribute('aria-label', 'Shape Stroke Width');
        colSize.title = 'Shape Stroke Width';
        document.getElementById('size-label').textContent = val + 'px';
        document.getElementById('balloon-size').textContent = val + 'px';
        if (sliderSize._sliderApi) sliderSize._sliderApi.sync();
      } else {
        sliderSize.min = 1;
        sliderSize.max = BRUSH_SIZE_MAX;
        sliderSize.value = state.size;
        sliderSize.setAttribute('aria-label', 'Brush Size');
        colSize.title = 'Brush Size';
        document.getElementById('size-label').textContent = state.size + 'px';
        document.getElementById('balloon-size').textContent = state.size + 'px';
        if (sliderSize._sliderApi) sliderSize._sliderApi.sync();
      }
    }

    let sizeEditSnapDone = false;
    createSlider(sliderSize, {
      format: v => v + 'px',
      valueEl: document.getElementById('size-label'),
      balloonEl: document.getElementById('balloon-size'),
      holdEl: colSize,
      onInput: val => {
        const selShapes = getSelectedShapes();
        if ((state.tool === 'text' || selShapes.length > 0) && selectedObjectIds.size > 0 && !sizeEditSnapDone) {
          pushUndoSnapshot();
          sizeEditSnapDone = true;
        }
        if (state.tool === 'text') {
          state.textSize = val;
          const note = getActiveNote();
          if (note && selectedObjectIds.size > 0) {
            (note.textBoxes || []).forEach(tb => {
              if (selectedObjectIds.has(tb.id)) {
                tb.fontSize = val;
                const el = notesLayer.querySelector(`.note-box[data-id="${tb.id}"]`);
                if (el) el.style.fontSize = val + 'px';
              }
            });
            (note.shapes || []).forEach(sh => {
              if (selectedObjectIds.has(sh.id)) {
                sh.fontSize = val;
                const box = notesLayer.querySelector(`.vector-shape-box[data-id="${sh.id}"]`);
                const el = box?.querySelector('.shape-box-text');
                if (el) fitShapeText(sh, box, el);
              }
            });
          }
        } else if (selShapes.length > 0) {
          selShapes.forEach(sh => {
            sh.strokeWidth = val;
            const svg = notesLayer.querySelector(`.vector-shape-box[data-id="${sh.id}"] .vector-shape-svg`);
            if (svg) svg.innerHTML = buildShapeSvgMarkup(sh);
          });
          updateMinimap();
        } else {
          state.size = val;
        }
      },
      onCommit: () => { sizeEditSnapDone = false; saveStorage(); }
    });

    const sliderOpacity = document.getElementById('slider-opacity');
    createSlider(sliderOpacity, {
      format: v => v + '%',
      valueEl: document.getElementById('opacity-label'),
      balloonEl: document.getElementById('balloon-opacity'),
      holdEl: document.getElementById('col-opacity'),
      onInput: v => { state.opacity = v / 100; },
      onCommit: () => saveStorage()
    });
