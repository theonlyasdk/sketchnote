    /* 9. Right-Click Radial Tool, Size & Color Wheel */
    const radialMenu = document.getElementById('radial-menu');
    const radialHueConic = document.getElementById('radial-hue-conic');
    const radialSvg = document.getElementById('radial-svg');
    const radialIconsLayer = document.getElementById('radial-icons-layer');
    const radialCenterBadge = document.getElementById('radial-center-badge');

    const RADIAL_TOOLS = [
      { id: 'select', icon: 'near_me' },
      { id: 'pen', icon: 'edit' },
      { id: 'marker', icon: 'brush' },
      { id: 'pencil', icon: 'create' },
      { id: 'eraser', isSvg: true },
      { id: 'rect', icon: 'crop_square' },
      { id: 'circle', icon: 'radio_button_unchecked' },
      { id: 'triangle', icon: 'change_history' },
      { id: 'text', icon: 'text_fields' }
    ];

    const RADIAL_CX = 140;
    const RADIAL_CY = 140;
    const R_SIZE_IN = 35;
    const R_SIZE_OUT = 56;
    const R_TOOL_IN = 60;
    const R_TOOL_OUT = 102;
    const R_HUE_IN = 106;
    const R_HUE_OUT = 130;

    let radialOpen = false;
    let radialCx = 0;
    let radialCy = 0;
    let radialDragMode = null;
    let radialHueAngle = 0;
    let radialShiftHeld = false;
    let radialHoveredTool = null;


    function hexToHue(hex) {
      const clean = hex.replace('#', '');
      const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
      const r = ((num >> 16) & 255) / 255;
      const g = ((num >> 8) & 255) / 255;
      const b = (num & 255) / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const d = max - min;
      if (d === 0) return 0;
      let h = 0;
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return (Math.round(h * 60) + 360) % 360;
    }

    function isLightColor(hex) {
      const clean = (hex || '#000000').replace('#', '');
      const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
      const num = parseInt(full, 16);
      if (isNaN(num)) return false;
      const r = ((num >> 16) & 255) / 255;
      const g = ((num >> 8) & 255) / 255;
      const b = (num & 255) / 255;
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.52;
    }

    function hslToHex(h, s = 88, l = 60) {
      s /= 100; l /= 100;
      const k = n => (n + h / 30) % 12;
      const a = s * Math.min(l, 1 - l);
      const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
      return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
    }

    function arcStrokePath(cx, cy, r, a0, a1) {
      const largeArc = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      return `M ${x0} ${y0} A ${r} ${r} 0 ${largeArc} 1 ${x1} ${y1}`;
    }

    function sectorPath(cx, cy, rIn, rOut, a0, a1) {
      const largeArc = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
      const p1x = cx + rOut * Math.cos(a0), p1y = cy + rOut * Math.sin(a0);
      const p2x = cx + rOut * Math.cos(a1), p2y = cy + rOut * Math.sin(a1);
      const p3x = cx + rIn * Math.cos(a1), p3y = cy + rIn * Math.sin(a1);
      const p4x = cx + rIn * Math.cos(a0), p4y = cy + rIn * Math.sin(a0);
      return `M ${p1x} ${p1y} A ${rOut} ${rOut} 0 ${largeArc} 1 ${p2x} ${p2y} L ${p3x} ${p3y} A ${rIn} ${rIn} 0 ${largeArc} 0 ${p4x} ${p4y} Z`;
    }

    function renderRadialMenu() {
      const cx = RADIAL_CX, cy = RADIAL_CY;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const baseFill = isDark ? '#2B2B2B' : '#FFFFFF';
      const sizeTrackFill = isDark ? '#1E1E1E' : '#EFEFEF';
      const hoverFill = isDark ? '#3D3D3D' : '#EFE7FF';
      const activeFill = isDark ? '#BB86FC' : '#6200EE';
      const strokeCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';

      let svgMarkup = '';
      radialHueConic.style.opacity = radialShiftHeld ? '0' : '1';

      if (radialShiftHeld) {
        const step = (Math.PI * 2) / PALETTE.length;
        PALETTE.forEach((col, i) => {
          const a0 = i * step - Math.PI / 2 - step / 2;
          const a1 = a0 + step;
          svgMarkup += `<path d="${sectorPath(cx, cy, R_HUE_IN, R_HUE_OUT, a0, a1)}" fill="${col}" stroke="${strokeCol}" stroke-width="1"/>`;
        });
      } else {
        svgMarkup += `<circle cx="${cx}" cy="${cy}" r="${(R_HUE_IN + R_HUE_OUT) / 2}" fill="none" stroke="transparent" stroke-width="${R_HUE_OUT - R_HUE_IN}"/>`;
      }

      const tStep = (Math.PI * 2) / RADIAL_TOOLS.length;
      radialIconsLayer.innerHTML = '';

      RADIAL_TOOLS.forEach((t, i) => {
        const a0 = i * tStep - Math.PI / 2 - tStep / 2;
        const a1 = a0 + tStep;
        const midA = (a0 + a1) / 2;
        const isSel = state.tool === t.id;
        const isHov = radialHoveredTool === t.id && !isSel;
        const fill = isSel ? activeFill : (isHov ? hoverFill : baseFill);
        svgMarkup += `<path class="radial-sector" data-rtool="${t.id}" d="${sectorPath(cx, cy, R_TOOL_IN, R_TOOL_OUT, a0, a1)}" fill="${fill}" stroke="${strokeCol}" stroke-width="1"/>`;

        const iconR = (R_TOOL_IN + R_TOOL_OUT) / 2;
        const ix = cx + iconR * Math.cos(midA);
        const iy = cy + iconR * Math.sin(midA);
        const iconWrap = document.createElement('div');
        iconWrap.className = 'radial-tool-icon' + (isSel ? ' selected' : '');
        iconWrap.style.left = ix + 'px';
        iconWrap.style.top = iy + 'px';
        if (t.isSvg) {
          iconWrap.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.24 3.56l4.95 4.94c.78.79.78 2.05 0 2.84L12 20.53a4.008 4.008 0 0 1-5.66 0L2.81 17c-.78-.79-.78-2.05 0-2.84l10.6-10.6c.79-.78 2.05-.78 2.83 0zM4.22 15.58l3.54 3.53c.78.79 2.04.79 2.83 0l3.53-3.53-4.95-4.95-4.95 4.95z"/></svg>`;
        } else {
          iconWrap.innerHTML = `<i class="material-icons">${t.icon}</i>`;
        }
        radialIconsLayer.appendChild(iconWrap);
      });

      const sizeStartA = (150 * Math.PI) / 180;
      const sizeSpanA = (240 * Math.PI) / 180;
      const sizeFullA = sizeStartA + sizeSpanA;
      const sizeRatio = Math.min(1, Math.max(0, (state.size - 1) / (BRUSH_SIZE_MAX - 1)));
      const sizeEndA = sizeStartA + Math.max(0.01, sizeRatio * sizeSpanA);
      const rSizeMid = (R_SIZE_IN + R_SIZE_OUT) / 2;
      const sizeTrackW = R_SIZE_OUT - R_SIZE_IN;
      svgMarkup += `<path d="${arcStrokePath(cx, cy, rSizeMid, sizeStartA, sizeFullA)}" fill="none" stroke="${sizeTrackFill}" stroke-width="${sizeTrackW}" stroke-linecap="round"/>`;
      svgMarkup += `<path d="${arcStrokePath(cx, cy, rSizeMid, sizeStartA, sizeEndA)}" fill="none" stroke="${activeFill}" stroke-width="${sizeTrackW}" stroke-linecap="round" opacity="0.9"/>`;

      const rHueKnob = (R_HUE_IN + R_HUE_OUT) / 2;
      const kx = cx + rHueKnob * Math.cos(radialHueAngle);
      const ky = cy + rHueKnob * Math.sin(radialHueAngle);
      svgMarkup += `<circle cx="${cx}" cy="${cy}" r="31" fill="${state.color}" stroke="${strokeCol}" stroke-width="2"/>`;
      const beneathDeg = (Math.round((radialHueAngle + Math.PI / 2) * (180 / Math.PI)) + 360) % 360;
      const beneathColor = radialShiftHeld ? state.color : hslToHex(beneathDeg);
      const knobContrast = isLightColor(beneathColor) ? '#000000' : '#FFFFFF';
      svgMarkup += `<circle id="radial-hue-knob" class="radial-knob${radialDragMode === 'hue' ? ' dragging' : ''}" cx="${kx}" cy="${ky}" r="9" fill="${state.color}" stroke="${knobContrast}" stroke-width="2.5"/>`;

      radialSvg.innerHTML = svgMarkup;

      radialCenterBadge.style.color = isLightColor(state.color) ? '#000000' : '#FFFFFF';
      radialCenterBadge.innerHTML = `<span>${state.size}px</span><span style="opacity:.82;font-size:9px;">${radialShiftHeld ? 'PALETTE' : state.color}</span>`;
    }

    function getRadialToolByAngle(clientX, clientY) {
      const dx = clientX - radialCx;
      const dy = clientY - radialCy;
      const step = (Math.PI * 2) / RADIAL_TOOLS.length;
      const norm = (Math.atan2(dy, dx) + Math.PI / 2 + step / 2 + Math.PI * 2) % (Math.PI * 2);
      const idx = Math.floor(norm / step) % RADIAL_TOOLS.length;
      return RADIAL_TOOLS[idx].id;
    }

    function getRadialToolAt(clientX, clientY) {
      const dx = clientX - radialCx;
      const dy = clientY - radialCy;
      const dist = Math.hypot(dx, dy);
      if (dist < R_TOOL_IN || dist > R_TOOL_OUT) return null;
      return getRadialToolByAngle(clientX, clientY);
    }

    function updateRadialToolFromPointer(clientX, clientY) {
      radialHoveredTool = getRadialToolByAngle(clientX, clientY);
      renderRadialMenu();
    }
    function commitRadialTool(toolId) {
      if (!toolId || toolId === state.tool) return;
      state.tool = toolId;
      if (state.tool === 'eraser') selectInteractiveObject(null, null);
      syncToolDockUI();
      saveStorage();
    }

    function updateRadialSizeFromPointer(clientX, clientY) {
      const dx = clientX - radialCx;
      const dy = clientY - radialCy;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      const rel = ((deg - 270 + 540) % 360) - 180;
      const clamped = Math.max(-120, Math.min(120, rel));
      const ratio = (clamped + 120) / 240;
      const nextSize = Math.round(1 + ratio * (BRUSH_SIZE_MAX - 1));
      state.size = Math.min(BRUSH_SIZE_MAX, Math.max(1, nextSize));
      sliderSize.value = state.size;
      document.getElementById('size-label').textContent = state.size + 'px';
      if (sliderSize._sliderApi) sliderSize._sliderApi.sync();
      renderRadialMenu();
    }

    function updateRadialColorFromPointer(clientX, clientY, shiftKey) {
      const dx = clientX - radialCx;
      const dy = clientY - radialCy;
      const rawAngle = Math.atan2(dy, dx);
      if (shiftKey) {
        const step = (Math.PI * 2) / PALETTE.length;
        const norm = (rawAngle + Math.PI / 2 + step / 2 + Math.PI * 2) % (Math.PI * 2);
        const idx = Math.floor(norm / step) % PALETTE.length;
        radialHueAngle = idx * step - Math.PI / 2;
        setColor(PALETTE[idx]);
      } else {
        radialHueAngle = rawAngle;
        const deg = (Math.round((rawAngle + Math.PI / 2) * (180 / Math.PI)) + 360) % 360;
        setColor(hslToHex(deg));
      }
      renderRadialMenu();
    }

    function openRadialMenu(clientX, clientY, shiftKey) {
      closeObjContextMenu();
      closeAllMenus();
      const pad = Math.min(148, window.innerWidth / 2, window.innerHeight / 2);
      radialCx = Math.min(window.innerWidth - pad, Math.max(pad, clientX));
      radialCy = Math.min(window.innerHeight - pad, Math.max(pad, clientY));
      radialMenu.style.left = radialCx + 'px';
      radialMenu.style.top = radialCy + 'px';
      radialShiftHeld = !!shiftKey;
      radialHoveredTool = null;
      const deg = hexToHue(state.color);
      radialHueAngle = (deg * Math.PI) / 180 - Math.PI / 2;
      renderRadialMenu();
      radialOpen = true;
      radialMenu.setAttribute('aria-hidden', 'false');
      radialMenu.classList.remove('open');
      void radialMenu.offsetWidth;
      radialMenu.classList.add('open');
      radialMenu.focus({ preventScroll: true });
    }

    radialMenu.addEventListener('keydown', e => {
      if (!radialOpen) return;
      const idx = RADIAL_TOOLS.findIndex(t => t.id === state.tool);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        commitRadialTool(RADIAL_TOOLS[(idx + 1) % RADIAL_TOOLS.length].id);
        renderRadialMenu();
        e.preventDefault();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        commitRadialTool(RADIAL_TOOLS[(idx - 1 + RADIAL_TOOLS.length) % RADIAL_TOOLS.length].id);
        renderRadialMenu();
        e.preventDefault();
      }
    });

    function closeRadialMenu() {
      radialOpen = false;
      radialDragMode = null;
      radialHoveredTool = null;
      radialMenu.classList.remove('open');
      radialMenu.setAttribute('aria-hidden', 'true');
    }

    function isOutsideRadialSafeRadius(clientX, clientY) {
      const emPx = parseFloat(getComputedStyle(radialMenu).fontSize) || 16;
      const safeRadius = R_HUE_OUT + emPx * 2;
      return Math.hypot(clientX - radialCx, clientY - radialCy) > safeRadius;
    }

    function handleRadialPointerMove(clientX, clientY, shiftKey) {
      if (!radialOpen) return;
      if (radialDragMode === 'hue') {
        radialShiftHeld = shiftKey;
        updateRadialColorFromPointer(clientX, clientY, shiftKey);
        return;
      }
      if (radialDragMode === 'size') {
        updateRadialSizeFromPointer(clientX, clientY);
        return;
      }
      if (radialDragMode === 'tool') {
        updateRadialToolFromPointer(clientX, clientY);
        return;
      }
      if (isOutsideRadialSafeRadius(clientX, clientY)) {
        closeRadialMenu();
        return;
      }
      const hov = getRadialToolAt(clientX, clientY);
      if (hov !== radialHoveredTool) {
        radialHoveredTool = hov;
        renderRadialMenu();
      }
    }

    function handleRadialPointerUp(clientX, clientY) {
      if (!radialOpen) return;
      const mode = radialDragMode;
      radialDragMode = null;
      if (mode === 'tool') {
        commitRadialTool(getRadialToolAt(clientX, clientY) || radialHoveredTool);
        radialHoveredTool = null;
        renderRadialMenu();
        return;
      }
      if (mode === 'hue' || mode === 'size') {
        saveStorage();
        renderRadialMenu();
        return;
      }
      const pickedTool = getRadialToolAt(clientX, clientY);
      if (pickedTool) {
        commitRadialTool(pickedTool);
        renderRadialMenu();
      }
    }

    stage.addEventListener('contextmenu', e => {
      if (e.target.closest('.vector-shape-box, .note-box, .image-box')) return;
      e.preventDefault();
      if (radialOpen) {
        closeRadialMenu();
        return;
      }
      openRadialMenu(e.clientX, e.clientY, e.shiftKey);
    });

    radialMenu.addEventListener('click', e => e.stopPropagation());

    radialMenu.addEventListener('wheel', e => {
      if (!radialOpen) return;
      e.preventDefault();
      e.stopPropagation();
      const dist = Math.hypot(e.clientX - radialCx, e.clientY - radialCy);
      if (dist <= R_TOOL_IN) {
        const step = e.shiftKey ? 1 : 2;
        const delta = e.deltaY < 0 ? step : -step;
        state.size = Math.min(BRUSH_SIZE_MAX, Math.max(1, state.size + delta));
        sliderSize.value = state.size;
        document.getElementById('size-label').textContent = state.size + 'px';
        if (sliderSize._sliderApi) sliderSize._sliderApi.sync();
        renderRadialMenu();
        saveStorage();
      }
    }, { passive: false });

    radialMenu.addEventListener('pointerdown', e => {
      e.stopPropagation();
      const dist = Math.hypot(e.clientX - radialCx, e.clientY - radialCy);
      if (dist >= R_HUE_IN - 2 && dist <= R_HUE_OUT + 8) {
        radialDragMode = 'hue';
        radialShiftHeld = e.shiftKey;
        radialMenu.setPointerCapture(e.pointerId);
        updateRadialColorFromPointer(e.clientX, e.clientY, e.shiftKey);
      } else if (dist >= R_SIZE_IN - 4 && dist <= R_SIZE_OUT + 2) {
        radialDragMode = 'size';
        radialMenu.setPointerCapture(e.pointerId);
        updateRadialSizeFromPointer(e.clientX, e.clientY);
      } else if (dist >= R_TOOL_IN && dist <= R_TOOL_OUT) {
        radialDragMode = 'tool';
        radialMenu.setPointerCapture(e.pointerId);
        updateRadialToolFromPointer(e.clientX, e.clientY);
      } else if (dist > R_HUE_OUT + 8) {
        closeRadialMenu();
      }
    });

    radialMenu.addEventListener('pointermove', e => {
      handleRadialPointerMove(e.clientX, e.clientY, e.shiftKey);
    });

    radialMenu.addEventListener('pointerup', e => {
      handleRadialPointerUp(e.clientX, e.clientY);
    });

    radialMenu.addEventListener('pointerleave', () => {
      if (!radialDragMode && radialHoveredTool) {
        radialHoveredTool = null;
        renderRadialMenu();
      }
    });

    window.addEventListener('pointermove', e => {
      if (radialOpen && !radialDragMode) {
        handleRadialPointerMove(e.clientX, e.clientY, e.shiftKey);
      }
    });

    window.addEventListener('pointerup', e => {
      if (radialOpen && e.button === 2) {
        const dist = Math.hypot(e.clientX - radialCx, e.clientY - radialCy);
        if (dist >= R_TOOL_IN && dist <= R_TOOL_OUT) {
          handleRadialPointerUp(e.clientX, e.clientY);
        }
      }
    });
