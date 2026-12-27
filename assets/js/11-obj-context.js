    /* 10. Smart Hexagonal Object Context Menu */
    const objCtxMenu = document.getElementById('obj-ctx-menu');
    const objCtxSvg = document.getElementById('obj-ctx-svg');
    const objCtxLabels = document.getElementById('obj-ctx-labels');
    const objHubBtn = document.getElementById('obj-hub-btn');
    const objHubText = document.getElementById('obj-hub-text');

    let objCtxTarget = null;
    let objCtxKind = null;
    let objCtxLivePreview = false;
    let objCtxPetals = [];
    let objCtxCenter = { x: 0, y: 0 };
    const fontKeyOf = f => String(f || '').replace(/["']/g, '').toLowerCase();

    objCtxMenu.addEventListener('click', ev => ev.stopPropagation());
    objCtxMenu.addEventListener('pointerdown', ev => ev.stopPropagation());

    function openObjContextMenu(clientX, clientY, targetObj, kind, keepPreview = false) {
      closeRadialMenu();
      closeAllMenus();
      objCtxTarget = targetObj;
      objCtxKind = kind;
      objCtxLivePreview = keepPreview;

      const pad = Math.min(130, window.innerWidth / 2, window.innerHeight / 2);
      const cx = Math.min(window.innerWidth - pad, Math.max(pad, clientX));
      const cy = Math.min(window.innerHeight - pad, Math.max(pad, clientY));
      objCtxCenter = { x: cx, y: cy };
      objCtxMenu.style.left = cx + 'px';
      objCtxMenu.style.top = cy + 'px';
      objCtxMenu.classList.toggle('live-preview', keepPreview);

      const hasText = !!(targetObj.text && targetObj.text.trim().length > 0);
      const isEmptyShape = kind === 'shape' && !hasText;
      const isImage = kind === 'image';
      const noFill = kind === 'shape' && (targetObj.type === 'line' || targetObj.type === 'arrow');
      const sw = targetObj.strokeWidth || 4;
      const fsNow = targetObj.fontSize || 18;

      const petals = isImage ? [
        { id: 'sizeUp', icon: 'add', label: `${Math.round(targetObj.w || 0)}px`, preview: true },
        { id: 'clone', icon: 'content_copy', label: 'Clone' },
        { id: 'front', icon: 'flip_to_front', label: 'Front' },
        { id: 'delete', icon: 'delete_outline', label: 'Delete', danger: true },
        { id: 'sizeDown', icon: 'remove', label: `${Math.round(targetObj.h || 0)}px`, preview: true }
      ] : isEmptyShape ? [
        { id: 'strokeColor', icon: 'border_color', label: 'Stroke', colorDot: targetObj.color },
        { id: 'strokeUp', icon: 'add', label: `${sw}px`, preview: true, disabled: sw >= 24 },
        { id: 'clone', icon: 'content_copy', label: 'Clone' },
        { id: 'delete', icon: 'delete_outline', label: 'Delete', danger: true },
        noFill
          ? { id: 'front', icon: 'flip_to_front', label: 'Front' }
          : { id: 'fillColor', icon: 'format_color_fill', label: 'Fill', colorDot: targetObj.fillColor === 'none' ? 'transparent' : targetObj.fillColor },
        { id: 'strokeDown', icon: 'remove', label: `${sw}px`, preview: true, disabled: sw <= 1 }
      ] : [
        { id: 'font', icon: 'font_download', label: (FONT_CYCLE.find(f => fontKeyOf(f.family) === fontKeyOf(targetObj.font)) || FONT_CYCLE[0]).label },
        { id: 'sizeUp', icon: 'text_increase', label: `${fsNow}px`, preview: true, disabled: fsNow >= 96 },
        { id: 'clone', icon: 'content_copy', label: 'Clone' },
        { id: 'delete', icon: 'delete_outline', label: 'Delete', danger: true },
        { id: 'front', icon: 'flip_to_front', label: 'Front' },
        { id: 'sizeDown', icon: 'text_decrease', label: `${fsNow}px`, preview: true, disabled: fsNow <= 12 }
      ];
      objCtxPetals = petals;

      objHubBtn.querySelector('.material-icons').textContent = isImage ? 'aspect_ratio' : isEmptyShape ? 'text_fields' : 'edit';
      objHubText.textContent = isImage ? 'Resize Image' : isEmptyShape ? 'Add Text' : 'Edit Text';

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const baseFill = isDark ? '#2B2B2B' : '#FFFFFF';
      const hoverFill = isDark ? '#3D3D3D' : '#F3ECFF';
      const dangerFill = isDark ? '#5C232C' : '#FDECEA';
      const strokeCol = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';

      const scx = 122, scy = 122, rIn = 46, rOut = 114;
      const step = (Math.PI * 2) / 6;
      let svgMarkup = '';
      objCtxLabels.innerHTML = '';

      petals.forEach((p, idx) => {
        const a0 = idx * step - Math.PI / 2 - step / 2;
        const a1 = a0 + step;
        const midA = (a0 + a1) / 2;
        const fill = p.danger ? dangerFill : baseFill;
        const p1x = scx + rOut * Math.cos(a0), p1y = scy + rOut * Math.sin(a0);
        const p2x = scx + rOut * Math.cos(a1), p2y = scy + rOut * Math.sin(a1);
        const p3x = scx + rIn * Math.cos(a1), p3y = scy + rIn * Math.sin(a1);
        const p4x = scx + rIn * Math.cos(a0), p4y = scy + rIn * Math.sin(a0);
        const hexD = `M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y} A ${rIn} ${rIn} 0 0 0 ${p4x} ${p4y} Z`;
        svgMarkup += `<path class="obj-petal" data-action="${p.id}" d="${hexD}" fill="${fill}" stroke="${strokeCol}" stroke-width="1"/>`;

        const lr = 73;
        const lx = scx + lr * Math.cos(midA);
        const ly = scy + lr * Math.sin(midA);
        const lbl = document.createElement('div');
        lbl.className = 'obj-petal-label';
        lbl.style.left = lx + 'px';
        lbl.style.top = ly + 'px';
        const dotHtml = p.colorDot !== undefined
          ? `<span style="width:18px;height:4px;border-radius:2px;background:${p.colorDot};border:1px solid currentColor;margin-top:1px;"></span>`
          : '';
        lbl.innerHTML = `<i class="material-icons">${p.icon}</i><span>${p.label}</span>${dotHtml}`;
        objCtxLabels.appendChild(lbl);
      });

      objCtxSvg.innerHTML = svgMarkup;

      objCtxSvg.querySelectorAll('.obj-petal').forEach(el => {
        const action = el.dataset.action;
        const petalDef = petals.find(x => x.id === action);
        el.addEventListener('pointerenter', () => {
          if (!petalDef.danger) el.setAttribute('fill', hoverFill);
          if (petalDef.preview) objCtxMenu.classList.add('live-preview');
        });
        el.addEventListener('pointerleave', () => {
          el.setAttribute('fill', petalDef.danger ? dangerFill : baseFill);
          if (!objCtxLivePreview) objCtxMenu.classList.remove('live-preview');
        });
        el.addEventListener('pointerdown', ev => {
          ev.stopPropagation();
          if (petalDef.disabled) return;
          handleObjContextAction(action, cx, cy);
        });
      });

      objCtxMenu.classList.add('open');
      objCtxMenu.setAttribute('aria-hidden', 'false');
      objCtxMenu.focus({ preventScroll: true });
    }

    objCtxMenu.addEventListener('keydown', ev => {
      const digit = parseInt(ev.key, 10);
      if (digit >= 1 && digit <= objCtxPetals.length) {
        const petal = objCtxPetals[digit - 1];
        if (petal && !petal.disabled) {
          ev.preventDefault();
          handleObjContextAction(petal.id, objCtxCenter.x, objCtxCenter.y);
        }
      }
    });

    function closeObjContextMenu() {
      objCtxMenu.classList.remove('open', 'live-preview');
      objCtxMenu.setAttribute('aria-hidden', 'true');
      objCtxTarget = null;
      objCtxKind = null;
      objCtxLivePreview = false;
    }

    objHubBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      const target = objCtxTarget;
      const kind = objCtxKind;
      closeObjContextMenu();
      if (!target) return;
      if (kind === 'shape') {
        const box = notesLayer.querySelector(`.vector-shape-box[data-id="${target.id}"]`);
        const textEl = box?.querySelector('.shape-box-text');
        if (box && textEl) {
          box.classList.add('editing-text');
          textEl.focus();
        }
      } else {
        const content = notesLayer.querySelector(`.note-box[data-id="${target.id}"] .note-box-content`);
        if (content) content.focus();
      }
    });

    function handleObjContextAction(action, cx, cy) {
      const note = getActiveNote();
      if (!note || !objCtxTarget) return;
      const target = objCtxTarget;
      const kind = objCtxKind;

      if (action === 'strokeColor' || action === 'fillColor') {
        pushUndoSnapshot();
        pendingColorApply = { id: target.id, prop: action === 'strokeColor' ? 'color' : 'fillColor' };
        closeObjContextMenu();
        document.getElementById('btn-color')?.click();
      } else if (action === 'strokeUp' || action === 'strokeDown') {
        pushUndoSnapshot();
        const delta = action === 'strokeUp' ? 2 : -2;
        target.strokeWidth = Math.min(24, Math.max(1, (target.strokeWidth || 4) + delta));
        renderInteractiveObjects();
        saveStorage();
        openObjContextMenu(cx, cy, target, kind, true);
      } else if (action === 'font') {
        pushUndoSnapshot();
        const idx = FONT_CYCLE.findIndex(f => fontKeyOf(f.family) === fontKeyOf(target.font));
        target.font = FONT_CYCLE[(idx + 1) % FONT_CYCLE.length].family;
        renderInteractiveObjects();
        saveStorage();
        openObjContextMenu(cx, cy, target, kind, false);
      } else if (action === 'sizeUp' || action === 'sizeDown') {
        pushUndoSnapshot();
        if (kind === 'image') {
          const f = action === 'sizeUp' ? 1.1 : 0.9;
          target.w = Math.min(4096, Math.max(24, Math.round((target.w || 100) * f)));
          target.h = Math.min(4096, Math.max(24, Math.round((target.h || 100) * f)));
        } else {
          const delta = action === 'sizeUp' ? 4 : -4;
          target.fontSize = Math.min(96, Math.max(12, (target.fontSize || 18) + delta));
        }
        renderInteractiveObjects();
        updateMinimap();
        saveStorage();
        openObjContextMenu(cx, cy, target, kind, true);
      } else if (action === 'front') {
        pushUndoSnapshot();
        if (kind === 'shape') {
          note.shapes = note.shapes.filter(s => s.id !== target.id);
          note.shapes.push(target);
        } else if (kind === 'image') {
          note.images = note.images.filter(t => t.id !== target.id);
          note.images.push(target);
        } else {
          note.textBoxes = note.textBoxes.filter(t => t.id !== target.id);
          note.textBoxes.push(target);
        }
        renderInteractiveObjects();
        saveStorage();
        closeObjContextMenu();
      } else if (action === 'clone') {
        pushUndoSnapshot();
        const copy = JSON.parse(JSON.stringify(target));
        copy.id = (kind === 'shape' ? 'shp_' : kind === 'image' ? 'img_' : 'tb_') + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
        copy.x = Math.max(0, Math.min((copy.x ?? 0) + 24, note.infinite ? Infinity : (note.width || CANVAS_W) - (copy.w || copy.width || 0)));
        copy.y = Math.max(0, Math.min((copy.y ?? 0) + 24, note.infinite ? Infinity : (note.height || CANVAS_H) - (copy.h || 48)));
        if (kind === 'shape' && (copy.type === 'arrow' || copy.type === 'line')) {
          const adx = copy.x - target.x, ady = copy.y - target.y;
          if (typeof copy.x1 === 'number') { copy.x1 += adx; copy.y1 += ady; copy.x2 += adx; copy.y2 += ady; }
          copy.startBinding = null;
          copy.endBinding = null;
        }
        if (kind === 'shape') note.shapes.push(copy);
        else if (kind === 'image') note.images.push(copy);
        else note.textBoxes.push(copy);
        selectInteractiveObject(copy.id, kind);
        renderInteractiveObjects();
        updateMinimap();
        saveStorage();
        closeObjContextMenu();
      } else if (action === 'delete') {
        closeObjContextMenu();
        openConfirmDialog(kind === 'shape' ? 'Delete Shape?' : kind === 'image' ? 'Delete Image?' : 'Delete Text Box?', 'Remove this from the canvas?', () => {
          pushUndoSnapshot();
          clearBindingsTo(note, new Set([target.id]));
          if (kind === 'shape') note.shapes = note.shapes.filter(s => s.id !== target.id);
          else if (kind === 'image') note.images = note.images.filter(s => s.id !== target.id);
          else note.textBoxes = note.textBoxes.filter(t => t.id !== target.id);
          selectInteractiveObject(null, null);
          renderInteractiveObjects();
          updateMinimap();
          saveStorage();
        });
      }
    }
