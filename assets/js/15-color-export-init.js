/* 15. Anchored Color Popover, Export & Init */
    /* Anchored Brush Color Popover */
    const swatchDot = document.getElementById('color-swatch-dot');
    const btnColor = document.getElementById('btn-color');
    const dialogColor = document.getElementById('dialog-color');
    const colorDialogCard = document.getElementById('color-dialog-card');
    const paletteGrid = document.getElementById('palette-grid');
    const customColorInput = document.getElementById('custom-color-input');
    const colorSquareHsl = document.getElementById('color-square-hsl');
    const colorSquareThumbHsl = document.getElementById('color-square-thumb-hsl');
    const colorSquareRgb = document.getElementById('color-square-rgb');
    const colorSquareThumbRgb = document.getElementById('color-square-thumb-rgb');
    const colorHexReadout = document.getElementById('color-hex-readout');
    const hslCodeInput = document.getElementById('hsl-code-input');

    const vbarHue = document.getElementById('vbar-hue');
    const vbarHueThumb = document.getElementById('vbar-hue-thumb');
    const vbarR = document.getElementById('vbar-r');
    const vbarRThumb = document.getElementById('vbar-r-thumb');
    const vbarG = document.getElementById('vbar-g');
    const vbarGThumb = document.getElementById('vbar-g-thumb');
    const vbarB = document.getElementById('vbar-b');
    const vbarBThumb = document.getElementById('vbar-b-thumb');

    const sliderHslH = document.getElementById('slider-hsl-h');
    const sliderHslS = document.getElementById('slider-hsl-s');
    const sliderHslL = document.getElementById('slider-hsl-l');
    const sliderRgbR = document.getElementById('slider-rgb-r');
    const sliderRgbG = document.getElementById('slider-rgb-g');
    const sliderRgbB = document.getElementById('slider-rgb-b');

    let pickerHue = 267;
    let pendingColorApply = null;

    function trapFocus(container) {
      if (!container || container.dataset.trapped) return;
      container.dataset.trapped = '1';
      container.addEventListener('keydown', e => {
        if (e.key !== 'Tab') return;
        const f = [...container.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')]
          .filter(x => x.offsetParent !== null || x === document.activeElement);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }

    function hexToRgbObj(hex) {
      const clean = (hex || '#BB86FC').replace('#', '');
      const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
      const num = parseInt(full, 16) || 0;
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function rgbToHexStr(r, g, b) {
      const toH = v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0');
      return `#${toH(r)}${toH(g)}${toH(b)}`.toUpperCase();
    }

    function rgbToHslObj(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0, s = 0, l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
      }
      return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function rgbToHsvObj(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const d = max - min;
      let h = 0;
      const s = max === 0 ? 0 : d / max;
      const v = max;
      if (d !== 0) {
        if (max === r) h = ((g - b) / d) % 6;
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h = (Math.round(h * 60) + 360) % 360;
      }
      return { h, s, v };
    }

    function hsvToHexStr(h, s, v) {
      const c = v * s;
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
      const m = v - c;
      let r = 0, g = 0, b = 0;
      if (h < 60) { r = c; g = x; }
      else if (h < 120) { r = x; g = c; }
      else if (h < 180) { g = c; b = x; }
      else if (h < 240) { g = x; b = c; }
      else if (h < 300) { r = x; b = c; }
      else { r = c; b = x; }
      return rgbToHexStr((r + m) * 255, (g + m) * 255, (b + m) * 255);
    }

    function syncColorControls(hex, keepHue = false) {
      const rgb = hexToRgbObj(hex);
      const hsl = rgbToHslObj(rgb.r, rgb.g, rgb.b);
      const hsv = rgbToHsvObj(rgb.r, rgb.g, rgb.b);
      if (!keepHue && hsv.s > 0.02) pickerHue = hsv.h;

      const sqBg = `hsl(${pickerHue}, 100%, 50%)`;
      colorSquareHsl.style.backgroundColor = sqBg;
      colorSquareThumbHsl.style.left = hsl.s + '%';
      colorSquareThumbHsl.style.top = (100 - hsl.l) + '%';
      colorSquareHsl.setAttribute('aria-valuenow', String(hsl.s));
      colorSquareRgb.style.backgroundColor = sqBg;
      colorSquareThumbRgb.style.left = (hsv.s * 100) + '%';
      colorSquareThumbRgb.style.top = ((1 - hsv.v) * 100) + '%';
      colorSquareRgb.setAttribute('aria-valuenow', String(Math.round(hsv.s * 100)));
      vbarHue.setAttribute('aria-valuenow', String(Math.round(pickerHue)));
      vbarR.setAttribute('aria-valuenow', String(rgb.r));
      vbarG.setAttribute('aria-valuenow', String(rgb.g));
      vbarB.setAttribute('aria-valuenow', String(rgb.b));
      if (document.activeElement !== colorHexReadout) colorHexReadout.value = hex.toUpperCase();
      if (document.activeElement !== hslCodeInput) hslCodeInput.value = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

      const vPos = ratio => `calc(9px + ${ratio} * (100% - 18px))`;
      vbarHueThumb.style.top = vPos(pickerHue / 360);
      vbarR.style.background = `linear-gradient(to top, rgb(0,${rgb.g},${rgb.b}), rgb(255,${rgb.g},${rgb.b}))`;
      vbarRThumb.style.top = vPos(1 - rgb.r / 255);
      vbarG.style.background = `linear-gradient(to top, rgb(${rgb.r},0,${rgb.b}), rgb(${rgb.r},255,${rgb.b}))`;
      vbarGThumb.style.top = vPos(1 - rgb.g / 255);
      vbarB.style.background = `linear-gradient(to top, rgb(${rgb.r},${rgb.g},0), rgb(${rgb.r},${rgb.g},255))`;
      vbarBThumb.style.top = vPos(1 - rgb.b / 255);

      sliderHslH.value = hsl.h;
      sliderHslS.value = hsl.s;
      sliderHslL.value = hsl.l;
      sliderHslS.style.background = `linear-gradient(to right, hsl(${hsl.h},0%,${hsl.l}%), hsl(${hsl.h},100%,${hsl.l}%))`;
      sliderHslL.style.background = `linear-gradient(to right, #000000, hsl(${hsl.h},${hsl.s}%,50%), #ffffff)`;
      document.getElementById('val-hsl-h').textContent = hsl.h + '°';
      document.getElementById('val-hsl-s').textContent = hsl.s + '%';
      document.getElementById('val-hsl-l').textContent = hsl.l + '%';

      sliderRgbR.value = rgb.r;
      sliderRgbG.value = rgb.g;
      sliderRgbB.value = rgb.b;
      sliderRgbR.style.background = `linear-gradient(to right, rgb(0,${rgb.g},${rgb.b}), rgb(255,${rgb.g},${rgb.b}))`;
      sliderRgbG.style.background = `linear-gradient(to right, rgb(${rgb.r},0,${rgb.b}), rgb(${rgb.r},255,${rgb.b}))`;
      sliderRgbB.style.background = `linear-gradient(to right, rgb(${rgb.r},${rgb.g},0), rgb(${rgb.r},${rgb.g},255))`;
      document.getElementById('val-rgb-r').textContent = rgb.r;
      document.getElementById('val-rgb-g').textContent = rgb.g;
      document.getElementById('val-rgb-b').textContent = rgb.b;
    }

    function normalizeHex(hex) {
      if (typeof hex !== 'string') return state.color;
      let val = hex.trim();
      if (!val.startsWith('#')) val = '#' + val;
      if (/^#[0-9a-fA-F]{3}$/.test(val)) val = '#' + val.slice(1).split('').map(c => c + c).join('');
      return /^#[0-9a-fA-F]{6}$/.test(val) ? val.toUpperCase() : state.color;
    }

    function setColor(hex, keepHue = false) {
      hex = normalizeHex(hex);
      state.color = hex;
      swatchDot.style.background = hex;
      customColorInput.value = hex;
      document.querySelectorAll('.palette-swatch').forEach(s => {
        s.classList.toggle('selected', s.dataset.color.toLowerCase() === hex.toLowerCase());
      });
      syncColorControls(hex, keepHue);
      if (pendingColorApply) {
        const note = getActiveNote();
        const id = pendingColorApply.id;
        const target = [...(note?.shapes || []), ...(note?.textBoxes || []), ...(note?.images || [])].find(o => o.id === id);
        if (target) {
          target[pendingColorApply.prop] = hex;
          renderInteractiveObjects();
          updateMinimap();
        }
      }
      queueSave();
    }

    paletteGrid.innerHTML = '';
    PALETTE.forEach(hex => {
      const s = document.createElement('button');
      s.className = 'palette-swatch';
      s.style.background = hex;
      s.dataset.color = hex;
      s.setAttribute('aria-label', 'Color ' + hex);
      s.addEventListener('click', () => setColor(hex));
      paletteGrid.appendChild(s);
    });

    document.querySelectorAll('.color-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.color-tab').forEach(t => {
          const active = t === tab;
          t.classList.toggle('selected', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('.color-tab-panel').forEach(p => {
          p.classList.toggle('active', p.id === 'ctab-' + tab.dataset.ctab);
        });
      });
    });

    function bindColorSquare(sqEl, mode) {
      let dragging = false;
      const update = ev => {
        const r = sqEl.getBoundingClientRect();
        const xVal = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
        const topVal = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
        if (mode === 'hsl') {
          setColor(hslToHex(pickerHue, xVal * 100, (1 - topVal) * 100), true);
        } else {
          setColor(hsvToHexStr(pickerHue, xVal, 1 - topVal), true);
        }
      };
      sqEl.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        dragging = true;
        sqEl.setPointerCapture(ev.pointerId);
        update(ev);
      });
      sqEl.addEventListener('pointermove', ev => { if (dragging) update(ev); });
      sqEl.addEventListener('pointerup', () => { dragging = false; });
      sqEl.addEventListener('keydown', ev => {
        const step = ev.shiftKey ? 0.1 : 0.02;
        let handled = true;
        const rgb = hexToRgbObj(state.color);
        if (mode === 'hsl') {
          const hsl = rgbToHslObj(rgb.r, rgb.g, rgb.b);
          let s = hsl.s, l = hsl.l;
          if (ev.key === 'ArrowRight') s += step * 100;
          else if (ev.key === 'ArrowLeft') s -= step * 100;
          else if (ev.key === 'ArrowDown') l -= step * 100;
          else if (ev.key === 'ArrowUp') l += step * 100;
          else handled = false;
          if (handled) setColor(hslToHex(pickerHue, Math.min(100, Math.max(0, s)), Math.min(100, Math.max(0, l))), true);
        } else {
          const hsv = rgbToHsvObj(rgb.r, rgb.g, rgb.b);
          let s = hsv.s, v = hsv.v;
          if (ev.key === 'ArrowRight') s += step;
          else if (ev.key === 'ArrowLeft') s -= step;
          else if (ev.key === 'ArrowDown') v -= step;
          else if (ev.key === 'ArrowUp') v += step;
          else handled = false;
          if (handled) setColor(hsvToHexStr(pickerHue, Math.min(1, Math.max(0, s)), Math.min(1, Math.max(0, v))), true);
        }
        if (handled) ev.preventDefault();
      });
    }
    bindColorSquare(colorSquareHsl, 'hsl');
    bindColorSquare(colorSquareRgb, 'rgb');

    function bindVerticalBar(barEl, onRatio, getRatio) {
      let dragging = false;
      const update = ev => {
        const r = barEl.getBoundingClientRect();
        const span = Math.max(1, r.height - 18);
        const ratio = Math.min(1, Math.max(0, (ev.clientY - (r.top + 9)) / span));
        onRatio(ratio);
      };
      barEl.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        dragging = true;
        barEl.setPointerCapture(ev.pointerId);
        update(ev);
      });
      barEl.addEventListener('pointermove', ev => { if (dragging) update(ev); });
      barEl.addEventListener('pointerup', () => { dragging = false; });
      barEl.addEventListener('keydown', ev => {
        const step = ev.shiftKey ? 0.1 : 0.02;
        if (ev.key === 'ArrowUp') { e2stop(ev); onRatio(Math.min(1, Math.max(0, getRatio() - step))); }
        else if (ev.key === 'ArrowDown') { e2stop(ev); onRatio(Math.min(1, Math.max(0, getRatio() + step))); }
      });
      function e2stop(e) { e.preventDefault(); }
    }

    bindVerticalBar(vbarHue, ratio => {
      pickerHue = Math.round(ratio * 360);
      const rgb = hexToRgbObj(state.color);
      const hsv = rgbToHsvObj(rgb.r, rgb.g, rgb.b);
      setColor(hsvToHexStr(pickerHue, hsv.s || 1, hsv.v || 1), true);
    }, () => pickerHue / 360);
    bindVerticalBar(vbarR, ratio => {
      const rgb = hexToRgbObj(state.color);
      setColor(rgbToHexStr(Math.round((1 - ratio) * 255), rgb.g, rgb.b));
    }, () => 1 - hexToRgbObj(state.color).r / 255);
    bindVerticalBar(vbarG, ratio => {
      const rgb = hexToRgbObj(state.color);
      setColor(rgbToHexStr(rgb.r, Math.round((1 - ratio) * 255), rgb.b));
    }, () => 1 - hexToRgbObj(state.color).g / 255);
    bindVerticalBar(vbarB, ratio => {
      const rgb = hexToRgbObj(state.color);
      setColor(rgbToHexStr(rgb.r, rgb.g, Math.round((1 - ratio) * 255)));
    }, () => 1 - hexToRgbObj(state.color).b / 255);

    [sliderHslH, sliderHslS, sliderHslL].forEach(sl => {
      sl.addEventListener('input', () => {
        const h = Number(sliderHslH.value);
        const sat = Number(sliderHslS.value);
        const l = Number(sliderHslL.value);
        pickerHue = h;
        setColor(hslToHex(h, sat, l), true);
      });
    });

    [sliderRgbR, sliderRgbG, sliderRgbB].forEach(sl => {
      sl.addEventListener('input', () => {
        setColor(rgbToHexStr(Number(sliderRgbR.value), Number(sliderRgbG.value), Number(sliderRgbB.value)));
      });
    });

    customColorInput.addEventListener('input', () => setColor(customColorInput.value));

    function applyHexInput() {
      let val = colorHexReadout.value.trim();
      if (!val.startsWith('#')) val = '#' + val;
      if (/^#[0-9a-fA-F]{3}$/.test(val)) {
        val = '#' + val.slice(1).split('').map(c => c + c).join('');
      }
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        colorHexReadout.setAttribute('aria-invalid', 'false');
        setColor(val.toUpperCase());
      } else {
        colorHexReadout.setAttribute('aria-invalid', 'true');
        colorHexReadout.value = state.color.toUpperCase();
        showToast('Invalid hex color', true);
      }
    }
    colorHexReadout.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); colorHexReadout.blur(); } });
    colorHexReadout.addEventListener('blur', applyHexInput);

    function applyHslInput() {
      const m = hslCodeInput.value.match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/);
      if (m) {
        const h = Math.min(360, Math.max(0, Number(m[1])));
        const sat = Math.min(100, Math.max(0, Number(m[2])));
        const l = Math.min(100, Math.max(0, Number(m[3])));
        pickerHue = h;
        setColor(hslToHex(h, sat, l), true);
      } else {
        hslCodeInput.setAttribute('aria-invalid', 'true');
        syncColorControls(state.color, true);
        showToast('Invalid HSL color', true);
      }
    }
    hslCodeInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); hslCodeInput.blur(); } });
    hslCodeInput.addEventListener('blur', applyHslInput);
    btnColor.addEventListener('click', e => {
      e.stopPropagation();
      if (dialogColor.classList.contains('open')) {
        dialogColor.classList.remove('open');
        pendingColorApply = null;
        return;
      }
      lastMenuTrigger = btnColor;
      trapFocus(dialogColor);
      syncColorControls(state.color);
      const r = btnColor.getBoundingClientRect();
      const cardH = colorDialogCard.offsetHeight || 390;
      const top = Math.min(window.innerHeight - cardH - 12, Math.max(64, r.top - 12));
      colorDialogCard.style.left = (r.right + 12) + 'px';
      colorDialogCard.style.top = top + 'px';
      colorDialogCard.style.setProperty('--arrow-top', Math.max(16, r.top + r.height / 2 - top - 8) + 'px');
      dialogColor.classList.add('open');
      document.querySelector('.color-tab.selected')?.focus();
    });
    document.getElementById('btn-color-close').addEventListener('click', e => {
      e.stopPropagation();
      dialogColor.classList.remove('open');
      pendingColorApply = null;
      btnColor.focus();
    });
    dialogColor.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target === dialogColor) {
        dialogColor.classList.remove('open');
        pendingColorApply = null;
      }
    });
    dialogColor.addEventListener('pointerdown', e => e.stopPropagation());

    document.getElementById('btn-add-layer').addEventListener('click', () => {
      const note = getActiveNote();
      pushUndoSnapshot();
      let num = note.layers.length + 1;
      while (note.layers.some(x => x.name === 'Layer ' + num)) num++;
      const l = createLayerObj('Layer ' + num);
      justAddedLayerId = l.id;
      note.layers.push(l);
      note.activeLayerId = l.id;
      loadActiveNote();
      saveStorage();
    });

    let layerOpacitySnapDone = false;
    createSlider(document.getElementById('slider-layer-opacity'), {
      format: v => v + '%',
      valueEl: document.getElementById('layer-opacity-val'),
      onInput: v => {
        if (!layerOpacitySnapDone) { pushUndoSnapshot(); layerOpacitySnapDone = true; }
        const l = getActiveLayer();
        l.opacity = v / 100;
        const c = document.getElementById(l.id);
        if (c) c.style.opacity = l.opacity;
      },
      onCommit: () => { layerOpacitySnapDone = false; saveStorage(); }
    });

    createSegmented(document.getElementById('template-chips'), value => {
      if (getActiveNote().template === value) return;
      pushUndoSnapshot();
      getActiveNote().template = value;
      renderBackground();
      saveStorage();
    });

    createSegmented(document.getElementById('paper-color-chips'), value => {
      const note = getActiveNote();
      if (note.paperColor === value) return;
      pushUndoSnapshot();
      note.paperColor = value;
      if (value === '#0D2B45') note.template = 'grid';
      renderBackground();
      renderInteractiveObjects();
      updateMinimap();
      saveStorage();
    });

    document.getElementById('btn-new-note').addEventListener('click', () => {
      saveStorage();
      let sketchNum = state.notes.length + 1;
      while (state.notes.some(x => x.title === 'Sketch ' + sketchNum)) sketchNum++;
      const n = createNoteObj('Sketch ' + sketchNum);
      state.notes.unshift(n);
      state.activeNoteId = n.id;
      loadActiveNote();
      closeDrawers();
      saveStorage();
      showToast('Created ' + n.title);
    });

    const dialogRename = document.getElementById('dialog-rename');
    const renameInput = document.getElementById('rename-input');
    let renameTarget = { kind: 'note', id: null };
    function openRenameDialogFor(kind, id, current) {
      if (dialogRename.classList.contains('open')) return;
      renameTarget = { kind, id };
      document.getElementById('rename-dialog-title').textContent = kind === 'layer' ? 'Rename Layer' : 'Rename Note';
      renameInput.value = current || '';
      trapFocus(dialogRename);
      dialogRename.classList.add('open');
      setTimeout(() => { renameInput.focus(); renameInput.select(); }, 50);
    }
    function openRenameDialog() {
      const note = getActiveNote();
      openRenameDialogFor('note', note ? note.id : null, note ? note.title : '');
    }
    function openLayerRenameDialog(layer) {
      openRenameDialogFor('layer', layer.id, layer.name || '');
    }
    function saveRename() {
      const val = renameInput.value.trim();
      if (!val) {
        showToast('Title cannot be empty', true);
        renameInput.focus();
        return;
      }
      pushUndoSnapshot();
      if (renameTarget.kind === 'layer') {
        const note = getActiveNote();
        const layer = note && note.layers.find(l => l.id === renameTarget.id);
        if (layer) layer.name = val;
        renderLayersUI();
      } else {
        const note = state.notes.find(n => n.id === renameTarget.id) || getActiveNote();
        if (note) note.title = val;
        if (note && note.id === state.activeNoteId) document.getElementById('note-title').textContent = val;
        renderNotesListUI();
      }
      saveStorage();
      dialogRename.classList.remove('open');
    }
    document.getElementById('note-title').addEventListener('click', openRenameDialog);
    document.getElementById('menu-rename').addEventListener('click', openRenameDialog);
    document.getElementById('btn-rename-cancel').addEventListener('click', () => dialogRename.classList.remove('open'));
    document.getElementById('btn-rename-save').addEventListener('click', saveRename);
    renameInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveRename(); } });
    dialogRename.addEventListener('click', e => { if (e.target === dialogRename) dialogRename.classList.remove('open'); });

    const dialogExport = document.getElementById('dialog-export');
    const exportIncludeBg = document.getElementById('export-include-bg');
    let exportFormat = 'png';
    let exportReturnNoteId = null;
    function restoreAfterExport() {
      if (!exportReturnNoteId) return;
      const back = exportReturnNoteId;
      exportReturnNoteId = null;
      if (state.notes.some(n => n.id === back) && state.activeNoteId !== back) {
        saveStorage();
        state.activeNoteId = back;
        loadActiveNote();
      }
    }

    document.querySelectorAll('#export-format-chips .chip').forEach(c => {
      c.addEventListener('click', () => {
        document.querySelectorAll('#export-format-chips .chip').forEach(x => x.classList.remove('selected'));
        c.classList.add('selected');
        exportFormat = c.dataset.format;
      });
    });

    function openExportDialog() {
      closeAllMenus();
      closeDrawers();
      trapFocus(dialogExport);
      dialogExport.classList.add('open');
      document.getElementById('btn-export-confirm')?.focus();
    }

    document.getElementById('btn-export').addEventListener('click', openExportDialog);
    document.getElementById('menu-export').addEventListener('click', openExportDialog);
    document.getElementById('btn-export-cancel').addEventListener('click', () => { dialogExport.classList.remove('open'); restoreAfterExport(); });
    dialogExport.addEventListener('click', e => { if (e.target === dialogExport) { dialogExport.classList.remove('open'); restoreAfterExport(); } });

    function infiniteViewRect() {
      const sc = state.view.scale || 1;
      return { x: -state.view.x / sc, y: -state.view.y / sc, w: CANVAS_W / sc, h: CANVAS_H / sc };
    }

    function computeInfiniteExportBox(note) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const include = (x, y, w, h) => {
        if (![x, y, w, h].every(Number.isFinite)) return;
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
      };
      const vr = infiniteViewRect();
      (note.layers || []).forEach(l => {
        if (!l.visible) return;
        if (l.objects && l.objects.length) {
          l.objects.forEach(o => (o.points || []).forEach(p => include(p.x, p.y, 0, 0)));
        } else {
          include(vr.x, vr.y, vr.w, vr.h);
        }
      });
      (note.shapes || []).forEach(sh => include(sh.x, sh.y, sh.w, sh.h));
      (note.images || []).forEach(im => include(im.x, im.y, im.w, im.h));
      (note.textBoxes || []).forEach(tb => {
        const fs = tb.fontSize || 18;
        const lines = Math.max(1, String(tb.text || '').split('\n').length);
        include(tb.x, tb.y, tb.width || 220, lines * fs * 1.4 + 24);
      });
      if (!Number.isFinite(minX)) { minX = vr.x; minY = vr.y; maxX = vr.x + vr.w; maxY = vr.y + vr.h; }
      const pad = 24;
      return { x: minX - pad, y: minY - pad, w: Math.max(1, maxX - minX + pad * 2), h: Math.max(1, maxY - minY + pad * 2) };
    }

    function drawInfinitePaper(ctx, note, box) {
      ctx.save();
      ctx.fillStyle = note.paperColor;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      const isLight = note.paperColor === '#FFFFFF' || note.paperColor === '#FAF6EE';
      const lineColor = isLight ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.12)';
      ctx.strokeStyle = lineColor;
      ctx.fillStyle = lineColor;
      ctx.lineWidth = 1;
      const x1 = box.x + box.w, y1 = box.y + box.h;
      if (note.template === 'dots') {
        for (let x = Math.floor(box.x / 32) * 32; x < x1; x += 32) {
          for (let y = Math.floor(box.y / 32) * 32; y < y1; y += 32) {
            ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (note.template === 'ruled') {
        ctx.beginPath();
        for (let y = Math.floor(box.y / 40) * 40; y < y1; y += 40) {
          ctx.moveTo(box.x, y); ctx.lineTo(x1, y);
        }
        ctx.stroke();
      } else if (note.template === 'grid') {
        if (note.paperColor === '#0D2B45') {
          ctx.strokeStyle = 'rgba(173, 216, 255, 0.10)';
          ctx.beginPath();
          for (let x = Math.floor(box.x / 16) * 16; x < x1; x += 16) { if (Math.abs(x % 80) < 0.01) continue; ctx.moveTo(x, box.y); ctx.lineTo(x, y1); }
          for (let y = Math.floor(box.y / 16) * 16; y < y1; y += 16) { if (Math.abs(y % 80) < 0.01) continue; ctx.moveTo(box.x, y); ctx.lineTo(x1, y); }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(173, 216, 255, 0.28)';
          ctx.beginPath();
          for (let x = Math.floor(box.x / 80) * 80; x < x1; x += 80) { ctx.moveTo(x, box.y); ctx.lineTo(x, y1); }
          for (let y = Math.floor(box.y / 80) * 80; y < y1; y += 80) { ctx.moveTo(box.x, y); ctx.lineTo(x1, y); }
          ctx.stroke();
        } else {
          ctx.beginPath();
          for (let x = Math.floor(box.x / 32) * 32; x < x1; x += 32) { ctx.moveTo(x, box.y); ctx.lineTo(x, y1); }
          for (let y = Math.floor(box.y / 32) * 32; y < y1; y += 32) { ctx.moveTo(box.x, y); ctx.lineTo(x1, y); }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function compositeInfiniteLayers(ctx, note, box, expScale) {
      const vr = infiniteViewRect();
      (note.layers || []).forEach(l => {
        if (!l.visible) return;
        if (l.objects && l.objects.length) {
          const tmp = document.createElement('canvas');
          tmp.width = Math.max(1, Math.round(box.w * expScale));
          tmp.height = Math.max(1, Math.round(box.h * expScale));
          const tctx = tmp.getContext('2d');
          tctx.setTransform(expScale, 0, 0, expScale, -box.x * expScale, -box.y * expScale);
          l.objects.forEach(o => {
            if (o.points && o.points.length) renderPointSeries(tctx, o.points, o.tool, o.color, o.size, o.opacity);
          });
          ctx.save();
          ctx.globalAlpha = l.opacity ?? 1;
          ctx.drawImage(tmp, box.x, box.y, box.w, box.h);
          ctx.restore();
        } else {
          const c = document.getElementById(l.id);
          if (!c) return;
          ctx.save();
          ctx.globalAlpha = l.opacity ?? 1;
          ctx.drawImage(c, 0, 0, c.width, c.height, vr.x, vr.y, vr.w, vr.h);
          ctx.restore();
        }
      });
    }

    function performExport() {
      const note = getActiveNote();
      const includeBg = exportIncludeBg.checked;
      const baseName = (note.title || 'sketchnote').replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'sketchnote';
      const isInf = !!note.infinite;
      const expBox = isInf ? computeInfiniteExportBox(note) : null;
      const expScale = isInf
        ? Math.max(0.05, Math.min(backingScale, 4096 / Math.max(expBox.w, expBox.h)))
        : backingScale;
      const expW = isInf ? expBox.w : CANVAS_W;
      const expH = isInf ? expBox.h : CANVAS_H;
      const expOX = isInf ? -expBox.x * expScale : 0;
      const expOY = isInf ? -expBox.y * expScale : 0;

      if (exportFormat === 'svg') {
        const layersCanvas = document.createElement('canvas');
        layersCanvas.width = Math.max(1, Math.round(expW * expScale));
        layersCanvas.height = Math.max(1, Math.round(expH * expScale));
        const lctx = layersCanvas.getContext('2d');
        lctx.setTransform(expScale, 0, 0, expScale, expOX, expOY);
        if (includeBg) {
          if (isInf) drawInfinitePaper(lctx, note, expBox);
          else lctx.drawImage(bgCanvas, 0, 0, CANVAS_W, CANVAS_H);
        }
        if (isInf) {
          compositeInfiniteLayers(lctx, note, expBox, expScale);
        } else {
          note.layers.forEach(l => {
            if (!l.visible) return;
            const c = document.getElementById(l.id);
            if (c) {
              lctx.save();
              lctx.globalAlpha = l.opacity;
              lctx.drawImage(c, 0, 0, CANVAS_W, CANVAS_H);
              lctx.restore();
            }
          });
        }
        const imgData = layersCanvas.toDataURL('image/png');
        const shapeEls = (note.shapes || []).map(sh => {
          const inner = buildShapeSvgMarkup(sh);
          const fs = sh.fontSize || 16;
          const font = sh.font || '"Google Sans Flex", sans-serif';
          const fill = sh.textColor || sh.color || '#FFFFFF';
          const lines = (sh.text || '').split('\n');
          const txt = lines.map((line, idx) =>
            `<text x="${sh.w / 2}" y="${sh.h / 2 + (idx - (lines.length - 1) / 2) * fs * 1.35}" text-anchor="middle" dominant-baseline="central" font-family="${escapeHtml(font)}" font-size="${fs}" fill="${escapeHtml(fill)}">${escapeHtml(line)}</text>`
          ).join('');
          return `<g transform="translate(${sh.x}, ${sh.y})">${inner}${txt}</g>`;
        }).join('');
        const textEls = (note.textBoxes || []).map(tb => {
          const fs = tb.fontSize || 18;
          const font = tb.font || '"Google Sans Flex", sans-serif';
          const fill = tb.color || '#FFFFFF';
          const maxW = Math.max(40, (tb.width || 220) - 24);
          const approx = [];
          (tb.text || '').split('\n').forEach(line => {
            let cur = '';
            line.split(' ').forEach(word => {
              const trial = cur ? cur + ' ' + word : word;
              if (trial.length * fs * 0.52 > maxW && cur) { approx.push(cur); cur = word; } else cur = trial;
            });
            approx.push(cur);
          });
          return approx.map((line, idx) =>
            `<text x="${tb.x + 12}" y="${tb.y + 8 + fs + idx * (fs * 1.4)}" font-family="${escapeHtml(font)}" font-size="${fs}" fill="${escapeHtml(fill)}">${escapeHtml(line)}</text>`
          ).join('');
        }).join('');
        const imageEls = (note.images || []).map(im =>
          `<image href="${escapeHtml(String(im.src || ''))}" x="${im.x}" y="${im.y}" width="${im.w}" height="${im.h}" preserveAspectRatio="xMidYMid meet"/>`
        ).join('');
        const viewBox = isInf ? `${expBox.x} ${expBox.y} ${expW} ${expH}` : `0 0 ${CANVAS_W} ${CANVAS_H}`;
        const imgX = isInf ? expBox.x : 0;
        const imgY = isInf ? expBox.y : 0;
        const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${expW}" height="${expH}" viewBox="${viewBox}"><image href="${imgData}" x="${imgX}" y="${imgY}" width="${expW}" height="${expH}"/>${imageEls}${shapeEls}${textEls}</svg>`;
        const blob = new Blob([svgStr], { type: 'image/svg+xml' });
        const a = document.createElement('a');
        a.download = baseName + '.svg';
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        dialogExport.classList.remove('open');
        showToast(includeBg ? 'Downloaded SVG' : 'Downloaded SVG (transparent background)');
        restoreAfterExport();
        return;
      }

      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(expW * expScale));
      out.height = Math.max(1, Math.round(expH * expScale));
      const ctx = out.getContext('2d');
      ctx.setTransform(expScale, 0, 0, expScale, expOX, expOY);
      if (includeBg) {
        if (isInf) drawInfinitePaper(ctx, note, expBox);
        else ctx.drawImage(bgCanvas, 0, 0, CANVAS_W, CANVAS_H);
      }
      if (isInf) {
        compositeInfiniteLayers(ctx, note, expBox, expScale);
      } else {
        note.layers.forEach(l => {
          if (!l.visible) return;
          const c = document.getElementById(l.id);
          if (c) {
            ctx.save();
            ctx.globalAlpha = l.opacity;
            ctx.drawImage(c, 0, 0, CANVAS_W, CANVAS_H);
            ctx.restore();
          }
        });
      }
      (note.images || []).forEach(im => {
        const domImg = notesLayer.querySelector(`.image-box[data-id="${im.id}"] img`);
        if (domImg && domImg.complete && domImg.naturalWidth) {
          ctx.drawImage(domImg, im.x, im.y, im.w, im.h);
        }
      });
      (note.shapes || []).forEach(sh => drawVectorShapeOnCanvas(ctx, sh));
      (note.textBoxes || []).forEach(tb => {
        ctx.save();
        const fs = tb.fontSize || 18;
        ctx.font = `${fs}px ${tb.font || '"Google Sans Flex", sans-serif'}`;
        ctx.fillStyle = tb.color || '#FFFFFF';
        const lines = wrapTextToWidth(tb.text || '', Math.max(40, (tb.width || 220) - 24), ctx);
        lines.forEach((line, idx) => ctx.fillText(line, tb.x + 12, tb.y + 8 + fs + idx * (fs * 1.4)));
        ctx.restore();
      });

      const mime = exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
      const ext = exportFormat === 'jpeg' ? '.jpg' : '.png';
      const a = document.createElement('a');
      a.download = baseName + ext;
      a.href = out.toDataURL(mime, 0.92);
      a.click();
      dialogExport.classList.remove('open');
      showToast('Downloaded ' + exportFormat.toUpperCase() + (includeBg ? '' : ' (transparent background)') + (isInf ? ' (full infinite canvas)' : ''));
      restoreAfterExport();
    }

    document.getElementById('btn-export-confirm').addEventListener('click', () => {
      try { performExport(); } catch (_) { showToast('Export failed: canvas may be too large', true); }
    });

    const themeMenu = document.getElementById('theme-menu');
    const toggleUiTheme = document.getElementById('toggle-ui-theme');
    const toggleCanvasTheme = document.getElementById('toggle-canvas-theme');

    function syncThemeToggles() {
      toggleUiTheme.checked = document.documentElement.getAttribute('data-theme') === 'dark';
      const note = getActiveNote();
      if (note) {
        toggleCanvasTheme.checked = note.paperColor === '#1E1E1E' || note.paperColor === '#0D2B45';
      }
    }

    function openThemeMenu(e) {
      e.stopPropagation();
      const wasOpen = themeMenu.classList.contains('open');
      closeAllMenus();
      closeDrawers();
      if (!wasOpen) {
        lastMenuTrigger = e.currentTarget;
        e.currentTarget.setAttribute('aria-expanded', 'true');
        syncThemeToggles();
        const r = e.currentTarget.getBoundingClientRect();
        themeMenu.style.top = (r.bottom + 4) + 'px';
        themeMenu.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
        themeMenu.classList.add('open');
        themeMenu.querySelector('button, input')?.focus();
      }
    }
    document.getElementById('btn-theme').addEventListener('click', openThemeMenu);
    document.getElementById('menu-theme').addEventListener('click', openThemeMenu);
    themeMenu.addEventListener('click', e => e.stopPropagation());
    enableMenuArrowKeys(themeMenu);

    toggleUiTheme.addEventListener('change', () => {
      document.documentElement.setAttribute('data-theme', toggleUiTheme.checked ? 'dark' : 'light');
      saveStorage();
    });

    toggleCanvasTheme.addEventListener('change', () => {
      const note = getActiveNote();
      pushUndoSnapshot();
      note.paperColor = toggleCanvasTheme.checked ? '#1E1E1E' : '#FFFFFF';
      renderBackground();
      renderInteractiveObjects();
      updateMinimap();
      saveStorage();
    });

    document.getElementById('menu-clear').addEventListener('click', () => {
      openConfirmDialog('Clear Layer?', 'Remove all strokes on the active layer? Undo can restore them.', () => {
        pushUndoSnapshot();
        const c = document.getElementById(getActiveLayer().id);
        if (c) { const cx2 = c.getContext('2d'); cx2.save(); cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.clearRect(0, 0, c.width, c.height); cx2.restore(); }
        getActiveLayer().objects = [];
        updateMinimap();
        saveStorage();
        showToast('Layer cleared');
      });
    });

    document.getElementById('btn-undo').addEventListener('click', undo);
    document.getElementById('btn-redo').addEventListener('click', redo);
    document.getElementById('menu-fit').addEventListener('click', () => fitCanvasToStage(true));

    const dialogAbout = document.getElementById('dialog-about');
    document.getElementById('menu-about').addEventListener('click', () => {
      closeAllMenus();
      closeDrawers();
      trapFocus(dialogAbout);
      dialogAbout.classList.add('open');
      document.getElementById('btn-about-close')?.focus();
    });
    document.getElementById('btn-about-close').addEventListener('click', () => dialogAbout.classList.remove('open'));
    dialogAbout.addEventListener('click', e => { if (e.target === dialogAbout) dialogAbout.classList.remove('open'); });

    function handleEscape() {
      const ae = document.activeElement;
      if (ae && ae.isContentEditable) {
        ae.blur();
        syncToolDockUI();
        return;
      }
      const refocus = () => { if (lastMenuTrigger && document.contains(lastMenuTrigger)) lastMenuTrigger.focus(); };
      if (dialogConfirm.classList.contains('open')) {
        pendingConfirmAction = null;
        dialogConfirm.classList.remove('open');
        refocus();
        return;
      }
      if (dialogExport.classList.contains('open')) {
        dialogExport.classList.remove('open');
        restoreAfterExport();
        refocus();
        return;
      }
      if (dialogCanvasSize.classList.contains('open')) { dialogCanvasSize.classList.remove('open'); refocus(); return; }
      if (dialogRename.classList.contains('open')) { dialogRename.classList.remove('open'); refocus(); return; }
      if (dialogColor.classList.contains('open')) {
        dialogColor.classList.remove('open');
        pendingColorApply = null;
        refocus();
        return;
      }
      if (dialogAbout.classList.contains('open')) { dialogAbout.classList.remove('open'); refocus(); return; }
      if (objCtxMenu.classList.contains('open')) { closeObjContextMenu(); refocus(); return; }
      if (radialOpen) { closeRadialMenu(); refocus(); return; }
      if (noteBottomSheet.classList.contains('open')) { noteBottomSheet.classList.remove('open'); return; }
      if (moreMenu.classList.contains('open') || themeMenu.classList.contains('open') ||
          noteMenu.classList.contains('open') || layerCtxMenu.classList.contains('open') || zoomPopover.classList.contains('open')) {
        closeAllMenus();
        refocus();
        return;
      }
      if (drawerGallery.classList.contains('open') || drawerLayers.classList.contains('open')) {
        closeDrawers();
        refocus();
        return;
      }
      if (drawing && strokeSnapPushed) undo();
      drawing = false;
      pendingStroke = null;
      strokeSnapPushed = false;
      shapeStart = null;
      points = [];
      marqueeSelecting = false;
      marqueeStart = null;
      panning = false;
      panStart = null;
      pinchStart = null;
      wasPinching = false;
      activePointers.clear();
      clearSnapGuides();
      if (selectedObjectIds.size) selectInteractiveObject(null, null);
      syncToolDockUI();
    }

    let objectClipboard = [];
    function collectSelectedObjects() {
      const note = getActiveNote();
      if (!note || !selectedObjectIds.size) return [];
      const out = [];
      (note.shapes || []).forEach(o => { if (selectedObjectIds.has(o.id)) out.push({ kind: 'shape', obj: JSON.parse(JSON.stringify(o)) }); });
      (note.images || []).forEach(o => { if (selectedObjectIds.has(o.id)) out.push({ kind: 'image', obj: JSON.parse(JSON.stringify(o)) }); });
      (note.textBoxes || []).forEach(o => { if (selectedObjectIds.has(o.id)) out.push({ kind: 'text', obj: JSON.parse(JSON.stringify(o)) }); });
      return out;
    }
    function handleObjectClipboard(action) {
      const note = getActiveNote();
      if (!note) return;
      if (action === 'c') { objectClipboard = collectSelectedObjects(); if (objectClipboard.length) showToast(`Copied ${objectClipboard.length} object(s)`); return; }
      if (action === 'x') {
        objectClipboard = collectSelectedObjects();
        if (!objectClipboard.length) return;
        pushUndoSnapshot();
        const ids = new Set(objectClipboard.map(c => c.obj.id));
        clearBindingsTo(note, ids);
        note.shapes = (note.shapes || []).filter(o => !ids.has(o.id));
        note.images = (note.images || []).filter(o => !ids.has(o.id));
        note.textBoxes = (note.textBoxes || []).filter(o => !ids.has(o.id));
        selectInteractiveObject(null, null);
        renderInteractiveObjects(); updateMinimap(); saveStorage();
        return;
      }
      if (action === 'v') {
        if (!objectClipboard.length) return;
        pushUndoSnapshot();
        const pasted = [];
        objectClipboard.forEach(({ kind, obj }) => {
          const copy = JSON.parse(JSON.stringify(obj));
          copy.id = (kind === 'shape' ? 'shp_' : kind === 'image' ? 'img_' : 'tb_') + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
          copy.x = (copy.x || 0) + 24;
          copy.y = (copy.y || 0) + 24;
          if (copy.type === 'arrow' || copy.type === 'line') {
            if (typeof copy.x1 === 'number') { copy.x1 += 24; copy.y1 += 24; copy.x2 += 24; copy.y2 += 24; }
            copy.startBinding = null; copy.endBinding = null;
          }
          if (kind === 'shape') note.shapes.push(copy);
          else if (kind === 'image') note.images.push(copy);
          else note.textBoxes.push(copy);
          pasted.push(copy.id);
        });
        selectInteractiveObject(null, null);
        pasted.forEach(id => selectedObjectIds.add(id));
        if (pasted[0]) { selectedObjectId = pasted[0]; }
        syncSelectionClasses();
        renderInteractiveObjects(); updateMinimap(); saveStorage();
      }
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Shift' && radialOpen && !radialShiftHeld) {
        radialShiftHeld = true;
        renderRadialMenu();
      }
      if (e.key === 'Escape') {
        handleEscape();
        return;
      }
      const tag = e.target.tagName;
      const isRangeInput = tag === 'INPUT' && (e.target.type === 'range' || e.target.type === 'color');
      if ((tag === 'INPUT' && !isRangeInput) || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.target.isContentEditable) return;
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'v'].includes(e.key.toLowerCase())) {
        handleObjectClipboard(e.key.toLowerCase());
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedObjectIds.size === 0) return;
        e.preventDefault();
        const count = selectedObjectIds.size;
        openConfirmDialog('Delete selected objects?', `Delete ${count} object${count === 1 ? '' : 's'}?`, () => {
          pushUndoSnapshot();
          const note = getActiveNote();
          clearBindingsTo(note, new Set(selectedObjectIds));
          note.shapes = note.shapes.filter(s => !selectedObjectIds.has(s.id));
          note.images = note.images.filter(m => !selectedObjectIds.has(m.id));
          note.textBoxes = note.textBoxes.filter(t => !selectedObjectIds.has(t.id));
          selectInteractiveObject(null, null);
          renderInteractiveObjects();
          updateMinimap();
          saveStorage();
        });
        return;
      }
      const shortcutTool = {
        v: 'select', p: 'pen', m: 'marker', n: 'pencil', e: 'eraser', l: 'laser', h: 'pan',
        t: 'text', r: 'rect', o: 'circle', a: 'arrow', g: 'line', y: 'triangle'
      }[e.key.toLowerCase()];
      if (shortcutTool) {
        state.tool = shortcutTool;
        if (shortcutTool === 'eraser') selectInteractiveObject(null, null);
        syncToolDockUI();
        saveStorage();
      }
    });

    document.addEventListener('keyup', e => {
      if (e.key === 'Shift' && radialOpen && radialShiftHeld) {
        radialShiftHeld = false;
        renderRadialMenu();
      }
    });

    const dialogCanvasSize = document.getElementById('dialog-canvas-size');
    const inputCanvasW = document.getElementById('input-canvas-w');
    const inputCanvasH = document.getElementById('input-canvas-h');
    const inputCanvasInfinite = document.getElementById('input-canvas-infinite');
    const canvasSizeFields = document.getElementById('canvas-size-fields');

    function syncInfiniteToggleUI() {
      const isInf = inputCanvasInfinite.checked;
      canvasSizeFields.style.opacity = isInf ? '.38' : '1';
      canvasSizeFields.style.pointerEvents = isInf ? 'none' : 'auto';
      canvasSizeFields.querySelectorAll('input, button').forEach(el => { el.disabled = isInf; });
    }
    inputCanvasInfinite.addEventListener('change', syncInfiniteToggleUI);

    function syncPresetChips() {
      const w = Number(inputCanvasW.value);
      const h = Number(inputCanvasH.value);
      document.querySelectorAll('#canvas-preset-chips .chip').forEach(c => {
        c.classList.toggle('selected', Number(c.dataset.w) === w && Number(c.dataset.h) === h);
      });
    }

    function openCanvasSizeDialog() {
      closeAllMenus();
      closeDrawers();
      trapFocus(dialogCanvasSize);
      const note = getActiveNote();
      inputCanvasInfinite.checked = !!(note && note.infinite);
      inputCanvasW.value = note.width || 1600;
      inputCanvasH.value = note.height || 1000;
      syncInfiniteToggleUI();
      syncPresetChips();
      dialogCanvasSize.classList.add('open');
      if (!inputCanvasInfinite.checked) inputCanvasW.focus();
    }

    document.getElementById('menu-canvas-size').addEventListener('click', openCanvasSizeDialog);
    document.getElementById('btn-open-canvas-size').addEventListener('click', openCanvasSizeDialog);
    document.getElementById('btn-size-cancel').addEventListener('click', () => dialogCanvasSize.classList.remove('open'));
    dialogCanvasSize.addEventListener('click', e => { if (e.target === dialogCanvasSize) dialogCanvasSize.classList.remove('open'); });

    inputCanvasW.addEventListener('input', syncPresetChips);
    inputCanvasH.addEventListener('input', syncPresetChips);
    document.querySelectorAll('#canvas-preset-chips .chip').forEach(c => {
      c.addEventListener('click', () => {
        inputCanvasW.value = c.dataset.w;
        inputCanvasH.value = c.dataset.h;
        syncPresetChips();
      });
    });

    document.getElementById('btn-size-apply').addEventListener('click', () => {
      const note = getActiveNote();
      const isInf = inputCanvasInfinite.checked;
      const wasInfinite = !!note.infinite;
      if (isInf && wasInfinite) {
        dialogCanvasSize.classList.remove('open');
        return;
      }
      const rawW = Number(inputCanvasW.value);
      const rawH = Number(inputCanvasH.value);
      if (!isInf && (!Number.isFinite(rawW) || !Number.isFinite(rawH) || rawW < 320 || rawW > 4096 || rawH < 320 || rawH > 4096)) {
        showToast('Canvas size must be between 320 and 4096', true);
        return;
      }
      pushUndoSnapshot();
      note.infinite = isInf;
      if (isInf) {
        applyCanvasDimensions(CANVAS_W, CANVAS_H, true);
        fitCanvasToStage(false);
        renderBackground();
        note.layers.forEach(l => {
          if (l.objects && l.objects.length) {
            redrawLayerFromObjects(l);
          } else if (l.dataUrl) {
            const c = document.getElementById(l.id);
            const img = new Image();
            img.onload = () => { if (c) { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); updateMinimap(); } };
            img.src = l.dataUrl;
          }
        });
        renderLayersUI();
        saveStorage();
        dialogCanvasSize.classList.remove('open');
        showToast('Infinite canvas enabled');
        return;
      }
      const nw = Math.round(rawW);
      const nh = Math.round(rawH);
      if (!wasInfinite && nw === note.width && nh === note.height) {
        dialogCanvasSize.classList.remove('open');
        return;
      }
      note.layers.forEach(l => {
        const c = document.getElementById(l.id);
        if (!c) return;
        const snap = document.createElement('canvas');
        snap.width = c.width;
        snap.height = c.height;
        snap.getContext('2d').drawImage(c, 0, 0);
        const newScale = computeBackingScale(nw, nh);
        c.width = Math.round(nw * newScale);
        c.height = Math.round(nh * newScale);
        const ratio = newScale / Math.max(0.01, backingScale);
        c.getContext('2d').drawImage(snap, 0, 0, Math.round(snap.width * ratio), Math.round(snap.height * ratio));
      });
      note.width = nw;
      note.height = nh;
      applyCanvasDimensions(nw, nh, false);
      note.layers.forEach(l => { if (l.objects && l.objects.length) redrawLayerFromObjects(l); });
      renderBackground();
      renderLayersUI();
      fitCanvasToStage(false);
      saveStorage();
      dialogCanvasSize.classList.remove('open');
      const hasOutside = [...(note.shapes || []), ...(note.images || []), ...(note.textBoxes || [])]
        .some(o => (o.x || 0) + (o.w || o.width || 0) > nw || (o.y || 0) + (o.h || 48) > nh || o.x < 0 || o.y < 0);
      showToast(`Canvas resized to ${nw} × ${nh}` + (hasOutside ? '. Some content lies outside; undo will restore it.' : ''));
    });

    const dialogConfirm = document.getElementById('dialog-confirm');
    let pendingConfirmAction = null;
    function openConfirmDialog(title, msg, onConfirm) {
      document.getElementById('confirm-dialog-title').textContent = title;
      document.getElementById('confirm-dialog-msg').textContent = msg;
      pendingConfirmAction = onConfirm;
      trapFocus(dialogConfirm);
      dialogConfirm.classList.add('open');
      document.getElementById('btn-confirm-cancel')?.focus();
    }
    document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
      pendingConfirmAction = null;
      dialogConfirm.classList.remove('open');
    });
    document.getElementById('btn-confirm-ok').addEventListener('click', () => {
      if (pendingConfirmAction) pendingConfirmAction();
      pendingConfirmAction = null;
      dialogConfirm.classList.remove('open');
    });
    dialogConfirm.addEventListener('click', e => {
      if (e.target === dialogConfirm) {
        pendingConfirmAction = null;
        dialogConfirm.classList.remove('open');
      }
    });

    let lastWinW = window.innerWidth;
    let lastWinH = window.innerHeight;
    window.addEventListener('resize', () => {
      if (activePointers.size > 0) return;
      if (document.activeElement && (document.activeElement.isContentEditable || document.activeElement.tagName === 'INPUT')) return;
      if (Math.abs(window.innerWidth - lastWinW) > 40 || Math.abs(window.innerHeight - lastWinH) > 40) {
        lastWinW = window.innerWidth;
        lastWinH = window.innerHeight;
        const note = getActiveNote();
        if (note && note.infinite) {
          applyCanvasDimensions(CANVAS_W, CANVAS_H, true);
        }
        applyViewport();
      }
    });
    const toolDock = document.querySelector('.tool-dock');
    function updateToolDockFades() {
      const sl = toolDock.scrollLeft;
      const maxScroll = toolDock.scrollWidth - toolDock.clientWidth;
      toolDock.classList.toggle('fade-left', sl > 4);
      toolDock.classList.toggle('fade-right', maxScroll - sl > 4);
    }
    toolDock.addEventListener('scroll', updateToolDockFades, { passive: true });
    window.addEventListener('resize', updateToolDockFades);

    window.addEventListener('beforeunload', saveStorage);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveStorage();
    });

    window.addEventListener('error', e => {
      if (e.target && e.target.tagName === 'SCRIPT') showToast('A required file failed to load', true);
    }, true);

    window.addEventListener('DOMContentLoaded', () => {
      loadStorage();
      setColor(state.color);
      sliderSize.value = state.size;
      document.getElementById('size-label').textContent = state.size + 'px';
      if (sliderSize._sliderApi) sliderSize._sliderApi.sync();
      const opPct = Math.round(state.opacity * 100);
      sliderOpacity.value = opPct;
      document.getElementById('opacity-label').textContent = opPct + '%';
      sliderOpacity.style.setProperty('--pct', (((opPct - 10) / 90) * 100) + '%');
      syncToolDockUI();
      loadActiveNote();
      fitCanvasToStage(false);
      updateToolDockFades();
    });
