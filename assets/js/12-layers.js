    /* 11. Layers Panel & Reordering */
    function syncLayerDomOrder() {
      const note = getActiveNote();
      note.layers.forEach(l => {
        const c = document.getElementById(l.id);
        if (c) layersContainer.appendChild(c);
      });
    }

    function uniqueLayerName(note, base) {
      let name = base;
      let n = 2;
      while (note.layers.some(l => l.name === name)) { name = `${base} ${n}`; n++; }
      return name;
    }

    function moveLayer(layerId, delta) {
      const note = getActiveNote();
      const idx = note.layers.findIndex(l => l.id === layerId);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= note.layers.length) return;
      pushUndoSnapshot();
      const [item] = note.layers.splice(idx, 1);
      note.layers.splice(target, 0, item);
      syncLayerDomOrder();
      renderLayersUI();
      saveStorage();
    }

    function toggleLayerVisibility(l) {
      const note = getActiveNote();
      if (l.visible && note.layers.every(x => !x.visible || x.id === l.id)) {
        showToast('At least one layer must stay visible');
        return;
      }
      pushUndoSnapshot();
      l.visible = !l.visible;
      const c = document.getElementById(l.id);
      if (c) c.style.display = l.visible ? 'block' : 'none';
      renderLayersUI();
      saveStorage();
    }

    function duplicateLayer(l) {
      const note = getActiveNote();
      pushUndoSnapshot();
      const idx = note.layers.findIndex(x => x.id === l.id);
      const src = document.getElementById(l.id);
      const copy = createLayerObj(uniqueLayerName(note, (l.name || 'Layer') + ' copy'));
      copy.opacity = l.opacity;
      copy.visible = l.visible;
      note.layers.splice(idx + 1, 0, copy);
      note.activeLayerId = copy.id;
      loadActiveNote();
      const dst = document.getElementById(copy.id);
      if (src && dst) dst.getContext('2d').drawImage(src, 0, 0);
      saveStorage();
    }

    function deleteLayerWithConfirm(l, card) {
      const note = getActiveNote();
      if (note.layers.length <= 1 || (card && card.classList.contains('leaving'))) return;
      openConfirmDialog('Delete Layer?', `"${l.name || 'Layer'}" and its strokes will be permanently removed.`, () => {
        if (card) card.classList.add('leaving');
        let done = false;
        const finishDelete = () => {
          if (done) return;
          done = true;
          pushUndoSnapshot();
          note.layers = note.layers.filter(item => item.id !== l.id);
          if (note.activeLayerId === l.id) note.activeLayerId = note.layers[note.layers.length - 1].id;
          loadActiveNote();
          saveStorage();
        };
        if (card) card.addEventListener('animationend', finishDelete, { once: true });
        setTimeout(finishDelete, 210);
      });
    }

    let justAddedLayerId = null;

    function renderLayersUI() {
      const note = getActiveNote();
      const list = document.getElementById('layers-list');
      list.innerHTML = '';

      [...note.layers].reverse().forEach((l, revIdx) => {
        const realIdx = note.layers.length - 1 - revIdx;
        const card = document.createElement('div');
        card.className = 'layer-card' + (l.id === note.activeLayerId ? ' active' : '') + (l.id === justAddedLayerId ? ' entering' : '') + (l.visible ? '' : ' is-hidden');
        card.dataset.layerId = l.id;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', 'Layer ' + (l.name || ''));

        const thumb = document.createElement('canvas');
        thumb.className = 'layer-thumb-big';
        thumb.width = 256;
        thumb.height = 160;
        const srcCanvas = document.getElementById(l.id);
        if (srcCanvas) {
          const tctx = thumb.getContext('2d');
          tctx.clearRect(0, 0, thumb.width, thumb.height);
          const s = Math.min(thumb.width / Math.max(1, srcCanvas.width), thumb.height / Math.max(1, srcCanvas.height));
          const dw = srcCanvas.width * s, dh = srcCanvas.height * s;
          tctx.drawImage(srcCanvas, (thumb.width - dw) / 2, (thumb.height - dh) / 2, dw, dh);
        }

        const row = document.createElement('div');
        row.className = 'layer-card-row';

        const handle = document.createElement('span');
        handle.className = 'layer-drag-handle';
        handle.title = 'Drag to reorder';
        handle.innerHTML = '<i class="material-icons">drag_indicator</i>';

        const label = document.createElement('span');
        label.className = 'list-item-text mdc-subtitle-2';
        label.textContent = l.name;

        const visBtn = document.createElement('button');
        visBtn.className = 'icon-btn icon-btn-sm';
        visBtn.setAttribute('data-ripple', '');
        visBtn.innerHTML = `<i class="material-icons">${l.visible ? 'visibility' : 'visibility_off'}</i>`;
        visBtn.setAttribute('aria-label', 'Toggle Layer Visibility');
        visBtn.title = l.visible ? 'Hide Layer' : 'Show Layer';
        visBtn.addEventListener('click', ev => {
          ev.stopPropagation();
          toggleLayerVisibility(l);
        });

        card.addEventListener('click', () => {
          note.activeLayerId = l.id;
          renderLayersUI();
        });

        card.addEventListener('keydown', ev => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            card.click();
          }
        });

        label.addEventListener('dblclick', ev => {
          ev.stopPropagation();
          if (typeof openLayerRenameDialog === 'function') openLayerRenameDialog(l);
        });

        card.addEventListener('contextmenu', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          openLayerMenu(l, ev.clientX, ev.clientY);
        });

        const bindLayerDrag = el => el.addEventListener('pointerdown', ev => {
          if (ev.button !== 0) return;
          ev.stopPropagation();
          ev.preventDefault();
          el.setPointerCapture(ev.pointerId);
          pushUndoSnapshot();
          card.classList.add('dragging');
          const startOrder = note.layers.map(x => x.id);
          let cancelled = false;
          const onKey = kev => {
            if (kev.key !== 'Escape') return;
            cancelled = true;
            const order = new Map(startOrder.map((id, i) => [id, i]));
            note.layers.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
            syncLayerDomOrder();
            onUp();
          };
          document.addEventListener('keydown', onKey, true);
          let lastY = ev.clientY;
          let offsetY = 0;

          const onMove = mv => {
            offsetY += mv.clientY - lastY;
            lastY = mv.clientY;
            card.style.transform = `translateY(${offsetY}px)`;

            const prevCard = card.previousElementSibling;
            const nextCard = card.nextElementSibling;
            if (prevCard && offsetY < -(prevCard.offsetHeight / 2 + 2)) {
              const step = prevCard.offsetHeight;
              list.insertBefore(card, prevCard);
              offsetY += step;
              card.style.transform = `translateY(${offsetY}px)`;
              const idx = note.layers.findIndex(x => x.id === l.id);
              if (idx < note.layers.length - 1) {
                [note.layers[idx], note.layers[idx + 1]] = [note.layers[idx + 1], note.layers[idx]];
                syncLayerDomOrder();
              }
            } else if (nextCard && offsetY > (nextCard.offsetHeight / 2 + 2)) {
              const step = nextCard.offsetHeight;
              list.insertBefore(nextCard, card);
              offsetY -= step;
              card.style.transform = `translateY(${offsetY}px)`;
              const idx = note.layers.findIndex(x => x.id === l.id);
              if (idx > 0) {
                [note.layers[idx], note.layers[idx - 1]] = [note.layers[idx - 1], note.layers[idx]];
                syncLayerDomOrder();
              }
            }
          };

          const onUp = () => {
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('pointercancel', onUp);
            document.removeEventListener('keydown', onKey, true);
            card.classList.remove('dragging');
            card.style.transform = '';
            renderLayersUI();
            if (!cancelled) saveStorage();
          };

          el.addEventListener('pointermove', onMove);
          el.addEventListener('pointerup', onUp);
          el.addEventListener('pointercancel', onUp);
        });
        bindLayerDrag(handle);
        bindLayerDrag(thumb);

        row.appendChild(visBtn);
        row.appendChild(thumb);
        row.appendChild(label);
        row.appendChild(handle);
        card.appendChild(row);
        list.appendChild(card);
      });

      justAddedLayerId = null;
      const active = getActiveLayer();
      const opPct = Math.round(active.opacity * 100);
      const opSlider = document.getElementById('slider-layer-opacity');
      opSlider.value = opPct;
      if (opSlider._sliderApi) opSlider._sliderApi.sync();
      else {
        opSlider.style.setProperty('--pct', opPct + '%');
        document.getElementById('layer-opacity-val').textContent = opPct + '%';
      }
      const activeIdx = note.layers.findIndex(x => x.id === note.activeLayerId);
      const footUp = document.getElementById('ps-move-up');
      const footDown = document.getElementById('ps-move-down');
      const footDel = document.getElementById('ps-delete-layer');
      if (footUp) footUp.disabled = activeIdx === note.layers.length - 1;
      if (footDown) footDown.disabled = activeIdx <= 0;
      if (footDel) footDel.disabled = note.layers.length <= 1;
    }

    document.getElementById('ps-move-up').addEventListener('click', () => moveLayer(getActiveNote().activeLayerId, 1));
    document.getElementById('ps-move-down').addEventListener('click', () => moveLayer(getActiveNote().activeLayerId, -1));
    document.getElementById('ps-delete-layer').addEventListener('click', () => {
      const note = getActiveNote();
      const l = note.layers.find(x => x.id === note.activeLayerId);
      if (!l) return;
      const card = document.querySelector(`.layer-card[data-layer-id="${l.id}"]`);
      deleteLayerWithConfirm(l, card);
    });

    const layerCtxMenu = document.getElementById('layer-ctx-menu');

    function closeLayerMenu() {
      layerCtxMenu.classList.remove('open');
    }

    function openLayerMenu(l, x, y) {
      if (layerCtxMenu.classList.contains('open') && layerCtxMenu.dataset.boundLayerId === l.id) {
        closeLayerMenu();
        return;
      }
      closeAllMenus();
      const note = getActiveNote();
      if (note.activeLayerId !== l.id) {
        note.activeLayerId = l.id;
        renderLayersUI();
      }
      layerCtxMenu.dataset.boundLayerId = l.id;
      const idx = note.layers.findIndex(x => x.id === l.id);
      layerCtxMenu.querySelector('[data-action="forward"]').disabled = idx === note.layers.length - 1;
      layerCtxMenu.querySelector('[data-action="backward"]').disabled = idx <= 0;
      document.getElementById('layer-menu-vis-icon').textContent = l.visible ? 'visibility' : 'visibility_off';
      document.getElementById('layer-menu-vis-label').textContent = l.visible ? 'Hide Layer' : 'Show Layer';
      layerCtxMenu.querySelector('[data-action="delete"]').disabled = note.layers.length <= 1;
      void layerCtxMenu.offsetWidth;
      layerCtxMenu.classList.add('open');
      const menuW = layerCtxMenu.offsetWidth;
      const menuH = layerCtxMenu.offsetHeight;
      const left = Math.max(8, Math.min(x, window.innerWidth - menuW - 8));
      const top = Math.max(8, Math.min(y, window.innerHeight - menuH - 8));
      layerCtxMenu.style.left = left + 'px';
      layerCtxMenu.style.top = top + 'px';
      layerCtxMenu.style.right = 'auto';
      layerCtxMenu.style.transformOrigin = `${x - left}px ${y - top}px`;
      lastMenuTrigger = document.querySelector(`.layer-card[data-layer-id="${l.id}"]`);
      layerCtxMenu.querySelector('button:not(:disabled)')?.focus();
    }

    layerCtxMenu.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      const note = getActiveNote();
      const l = note.layers.find(x => x.id === layerCtxMenu.dataset.boundLayerId);
      closeLayerMenu();
      if (!l) return;
      if (btn.dataset.action === 'rename') { if (typeof openLayerRenameDialog === 'function') openLayerRenameDialog(l); }
      else if (btn.dataset.action === 'forward') moveLayer(l.id, 1);
      else if (btn.dataset.action === 'backward') moveLayer(l.id, -1);
      else if (btn.dataset.action === 'visibility') toggleLayerVisibility(l);
      else if (btn.dataset.action === 'duplicate') duplicateLayer(l);
      else if (btn.dataset.action === 'delete') {
        deleteLayerWithConfirm(l, document.querySelector(`.layer-card[data-layer-id="${l.id}"]`));
      }
    });

    document.querySelector('#drawer-layers .drawer-body').addEventListener('scroll', closeLayerMenu, { passive: true });
