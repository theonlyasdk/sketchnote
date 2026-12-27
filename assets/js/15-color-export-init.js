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
      const tx = (hsv.s * 100) + '%';
      const ty = ((1 - hsv.v) * 100) + '%';
      colorSquareHsl.style.backgroundColor = sqBg;
      colorSquareThumbHsl.style.left = tx;
      colorSquareThumbHsl.style.top = ty;
      colorSquareRgb.style.backgroundColor = sqBg;
      colorSquareThumbRgb.style.left = tx;
      colorSquareThumbRgb.style.top = ty;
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

    function setColor(hex, keepHue = false) {
      state.color = hex;
      swatchDot.style.background = hex;
      customColorInput.value = hex;
      document.querySelectorAll('.palette-swatch').forEach(s => {
        s.classList.toggle('selected', s.dataset.color.toLowerCase() === hex.toLowerCase());
      });
      syncColorControls(hex, keepHue);
      saveStorage();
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

    function bindColorSquare(sqEl) {
      let dragging = false;
      const update = ev => {
        const r = sqEl.getBoundingClientRect();
        const sVal = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
        const vVal = Math.min(1, Math.max(0, 1 - (ev.clientY - r.top) / r.height));
        setColor(hsvToHexStr(pickerHue, sVal, vVal), true);
      };
      sqEl.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        dragging = true;
        sqEl.setPointerCapture(ev.pointerId);
        update(ev);
      });
      sqEl.addEventListener('pointermove', ev => { if (dragging) update(ev); });
      sqEl.addEventListener('pointerup', () => { dragging = false; });
    }
    bindColorSquare(colorSquareHsl);
    bindColorSquare(colorSquareRgb);

    function bindVerticalBar(barEl, onRatio) {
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
    }

    bindVerticalBar(vbarHue, ratio => {
      pickerHue = Math.round(ratio * 360);
      const rgb = hexToRgbObj(state.color);
      const hsv = rgbToHsvObj(rgb.r, rgb.g, rgb.b);
      setColor(hsvToHexStr(pickerHue, hsv.s || 1, hsv.v || 1), true);
    });
    bindVerticalBar(vbarR, ratio => {
      const rgb = hexToRgbObj(state.color);
      setColor(rgbToHexStr(Math.round((1 - ratio) * 255), rgb.g, rgb.b));
    });
    bindVerticalBar(vbarG, ratio => {
      const rgb = hexToRgbObj(state.color);
      setColor(rgbToHexStr(rgb.r, Math.round((1 - ratio) * 255), rgb.b));
    });
    bindVerticalBar(vbarB, ratio => {
      const rgb = hexToRgbObj(state.color);
      setColor(rgbToHexStr(rgb.r, rgb.g, Math.round((1 - ratio) * 255)));
    });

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
        setColor(val.toUpperCase());
      } else {
        colorHexReadout.value = state.color.toUpperCase();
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
        syncColorControls(state.color, true);
      }
    }
    hslCodeInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); hslCodeInput.blur(); } });
    hslCodeInput.addEventListener('blur', applyHslInput);
    btnColor.addEventListener('click', e => {
      e.stopPropagation();
      if (dialogColor.classList.contains('open')) {
        dialogColor.classList.remove('open');
        return;
      }
      syncColorControls(state.color);
      const r = btnColor.getBoundingClientRect();
      const cardH = colorDialogCard.offsetHeight || 390;
      const top = Math.min(window.innerHeight - cardH - 12, Math.max(64, r.top - 12));
      colorDialogCard.style.left = (r.right + 12) + 'px';
      colorDialogCard.style.top = top + 'px';
      colorDialogCard.style.setProperty('--arrow-top', Math.max(16, r.top + r.height / 2 - top - 8) + 'px');
      dialogColor.classList.add('open');
    });
    document.getElementById('btn-color-close').addEventListener('click', () => dialogColor.classList.remove('open'));
    dialogColor.addEventListener('click', e => { if (e.target === dialogColor) dialogColor.classList.remove('open'); });

    document.getElementById('btn-add-layer').addEventListener('click', () => {
      const note = getActiveNote();
      const l = createLayerObj('Layer ' + (note.layers.length + 1));
      justAddedLayerId = l.id;
      note.layers.push(l);
      note.activeLayerId = l.id;
      loadActiveNote();
      saveStorage();
    });

    createSlider(document.getElementById('slider-layer-opacity'), {
      format: v => v + '%',
      valueEl: document.getElementById('layer-opacity-val'),
      onInput: v => {
        const l = getActiveLayer();
        l.opacity = v / 100;
        const c = document.getElementById(l.id);
        if (c) c.style.opacity = l.opacity;
      },
      onCommit: () => saveStorage()
    });

    createSegmented(document.getElementById('template-chips'), value => {
      getActiveNote().template = value;
      renderBackground();
      saveStorage();
    });

    createSegmented(document.getElementById('paper-color-chips'), value => {
      const note = getActiveNote();
      note.paperColor = value;
      if (value === '#0D2B45') note.template = 'grid';
      renderBackground();
      renderInteractiveObjects();
      updateMinimap();
      saveStorage();
    });

    document.getElementById('btn-new-note').addEventListener('click', () => {
      saveStorage();
      const n = createNoteObj('Sketch ' + (state.notes.length + 1));
      state.notes.unshift(n);
      state.activeNoteId = n.id;
      loadActiveNote();
      closeDrawers();
      saveStorage();
      showToast('Created ' + n.title);
    });

    const dialogRename = document.getElementById('dialog-rename');
    const renameInput = document.getElementById('rename-input');
    function openRenameDialog() {
      if (dialogRename.classList.contains('open')) return;
      renameInput.value = getActiveNote().title;
      dialogRename.classList.add('open');
      setTimeout(() => renameInput.focus(), 50);
    }
    function saveRename() {
      const val = renameInput.value.trim();
      if (!val) {
        showToast('Title cannot be empty');
        renameInput.focus();
        return;
      }
      getActiveNote().title = val;
      document.getElementById('note-title').textContent = val;
      renderNotesListUI();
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
      dialogExport.classList.add('open');
    }

    document.getElementById('btn-export').addEventListener('click', openExportDialog);
    document.getElementById('menu-export').addEventListener('click', openExportDialog);
    document.getElementById('btn-export-cancel').addEventListener('click', () => dialogExport.classList.remove('open'));
    dialogExport.addEventListener('click', e => { if (e.target === dialogExport) dialogExport.classList.remove('open'); });

    function performExport() {
      const note = getActiveNote();
      const includeBg = exportIncludeBg.checked;
      const baseName = (note.title || 'sketchnote').replace(/[^a-z0-9_-]+/gi, '_');

      if (exportFormat === 'svg') {
        const layersCanvas = document.createElement('canvas');
        layersCanvas.width = CANVAS_W;
        layersCanvas.height = CANVAS_H;
        const lctx = layersCanvas.getContext('2d');
        if (includeBg) lctx.drawImage(bgCanvas, 0, 0);
        note.layers.forEach(l => {
          if (!l.visible) return;
          const c = document.getElementById(l.id);
          if (c) {
            lctx.save();
            lctx.globalAlpha = l.opacity;
            lctx.drawImage(c, 0, 0);
            lctx.restore();
          }
        });
        const imgData = layersCanvas.toDataURL('image/png');
        const shapeEls = (note.shapes || []).map(sh => {
          const inner = buildShapeSvgMarkup(sh);
          const fs = sh.fontSize || 16;
          const font = sh.font || '"Google Sans Flex", sans-serif';
          const fill = sh.textColor || sh.color || '#FFFFFF';
          const lines = (sh.text || '').split('\n').filter(Boolean);
          const txt = lines.map((line, idx) =>
            `<text x="${sh.w / 2}" y="${sh.h / 2 + (idx - (lines.length - 1) / 2) * fs * 1.35}" text-anchor="middle" dominant-baseline="central" font-family="${font}" font-size="${fs}" fill="${fill}">${escapeHtml(line)}</text>`
          ).join('');
          return `<g transform="translate(${sh.x}, ${sh.y})">${inner}${txt}</g>`;
        }).join('');
        const textEls = (note.textBoxes || []).map(tb => {
          const fs = tb.fontSize || 18;
          const font = tb.font || '"Google Sans Flex", sans-serif';
          const fill = tb.color || '#FFFFFF';
          const lines = (tb.text || '').split('\n');
          return lines.map((line, idx) =>
            `<text x="${tb.x + 12}" y="${tb.y + 8 + fs + idx * (fs * 1.4)}" font-family="${font}" font-size="${fs}" fill="${fill}">${escapeHtml(line)}</text>`
          ).join('');
        }).join('');
        const imageEls = (note.images || []).map(im =>
          `<image href="${im.src}" x="${im.x}" y="${im.y}" width="${im.w}" height="${im.h}" preserveAspectRatio="xMidYMid meet"/>`
        ).join('');
        const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_W}" height="${CANVAS_H}" viewBox="0 0 ${CANVAS_W} ${CANVAS_H}"><image href="${imgData}" width="${CANVAS_W}" height="${CANVAS_H}"/>${imageEls}${shapeEls}${textEls}</svg>`;
        const blob = new Blob([svgStr], { type: 'image/svg+xml' });
        const a = document.createElement('a');
        a.download = baseName + '.svg';
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        dialogExport.classList.remove('open');
        showToast('Downloaded SVG');
        return;
      }

      const out = document.createElement('canvas');
      out.width = CANVAS_W;
      out.height = CANVAS_H;
      const ctx = out.getContext('2d');
      if (includeBg || exportFormat === 'jpeg') {
        ctx.drawImage(bgCanvas, 0, 0);
      }
      note.layers.forEach(l => {
        if (!l.visible) return;
        const c = document.getElementById(l.id);
        if (c) {
          ctx.save();
          ctx.globalAlpha = l.opacity;
          ctx.drawImage(c, 0, 0);
          ctx.restore();
        }
      });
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
        const lines = (tb.text || '').split('\n');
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
      showToast('Downloaded ' + exportFormat.toUpperCase());
    }

    document.getElementById('btn-export-confirm').addEventListener('click', performExport);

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
      note.paperColor = toggleCanvasTheme.checked ? '#1E1E1E' : '#FFFFFF';
      renderBackground();
      renderInteractiveObjects();
      updateMinimap();
      saveStorage();
    });

    document.getElementById('menu-clear').addEventListener('click', () => {
      pushUndoSnapshot();
      const c = document.getElementById(getActiveLayer().id);
      if (c) c.getContext('2d').clearRect(0, 0, CANVAS_W, CANVAS_H);
      getActiveLayer().objects = [];
      updateMinimap();
      saveStorage();
      showToast('Layer cleared');
    });

    document.getElementById('btn-undo').addEventListener('click', undo);
    document.getElementById('btn-redo').addEventListener('click', redo);
    document.getElementById('menu-fit').addEventListener('click', () => fitCanvasToStage(true));

    const dialogAbout = document.getElementById('dialog-about');
    document.getElementById('menu-about').addEventListener('click', () => {
      closeAllMenus();
      closeDrawers();
      dialogAbout.classList.add('open');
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
      const overlayOpen =
        dialogColor.classList.contains('open') || dialogRename.classList.contains('open') ||
        dialogCanvasSize.classList.contains('open') || dialogExport.classList.contains('open') ||
        dialogConfirm.classList.contains('open') || dialogAbout.classList.contains('open') ||
        drawerGallery.classList.contains('open') || drawerLayers.classList.contains('open') ||
        moreMenu.classList.contains('open') || themeMenu.classList.contains('open') ||
        noteMenu.classList.contains('open') || layerCtxMenu.classList.contains('open') || zoomPopover.classList.contains('open') ||
        radialOpen || objCtxMenu.classList.contains('open');
      closeDrawers();
      closeAllMenus();
      dialogColor.classList.remove('open');
      dialogRename.classList.remove('open');
      dialogCanvasSize.classList.remove('open');
      dialogExport.classList.remove('open');
      dialogConfirm.classList.remove('open');
      dialogAbout.classList.remove('open');
      if (overlayOpen) {
        if (lastMenuTrigger && document.contains(lastMenuTrigger)) lastMenuTrigger.focus();
        return;
      }
      drawing = false;
      pendingStroke = null;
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
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.target.isContentEditable) {
        if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')) {
          e.preventDefault();
          document.activeElement.blur();
          if (e.key.toLowerCase() === 'y' || e.shiftKey) redo(); else undo();
        }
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
        if (tag === 'BUTTON' || selectedObjectIds.size === 0) return;
        const count = selectedObjectIds.size;
        openConfirmDialog('Delete selected objects?', `Delete ${count} object${count === 1 ? '' : 's'}?`, () => {
          const note = getActiveNote();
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
      const shortcutTool = { v: 'select', p: 'pen', e: 'eraser', t: 'text' }[e.key.toLowerCase()];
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
      const note = getActiveNote();
      inputCanvasInfinite.checked = !!(note && note.infinite);
      inputCanvasW.value = note.width || 1600;
      inputCanvasH.value = note.height || 1000;
      syncInfiniteToggleUI();
      syncPresetChips();
      dialogCanvasSize.classList.add('open');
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
        showToast('Canvas size must be between 320 and 4096');
        return;
      }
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
            img.onload = () => { if (c) { c.getContext('2d').drawImage(img, 0, 0); updateMinimap(); } };
            img.src = l.dataUrl;
          }
        });
        renderLayersUI();
        state.undoStack = [];
        state.redoStack = [];
        updateUndoButtons();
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
        c.width = nw;
        c.height = nh;
        c.getContext('2d').drawImage(snap, 0, 0);
      });
      note.width = nw;
      note.height = nh;
      applyCanvasDimensions(nw, nh, false);
      note.layers.forEach(l => { if (l.objects && l.objects.length) redrawLayerFromObjects(l); });
      renderBackground();
      renderLayersUI();
      fitCanvasToStage(false);
      state.undoStack = [];
      state.redoStack = [];
      updateUndoButtons();
      saveStorage();
      dialogCanvasSize.classList.remove('open');
      showToast(`Canvas resized to ${nw} × ${nh}`);
    });

    const dialogConfirm = document.getElementById('dialog-confirm');
    let pendingConfirmAction = null;
    function openConfirmDialog(title, msg, onConfirm) {
      document.getElementById('confirm-dialog-title').textContent = title;
      document.getElementById('confirm-dialog-msg').textContent = msg;
      pendingConfirmAction = onConfirm;
      dialogConfirm.classList.add('open');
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
        fitCanvasToStage(false);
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

    window.addEventListener('load', () => {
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
