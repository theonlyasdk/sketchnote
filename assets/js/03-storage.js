    /* 3. Storage Persistence */
    let queuedSaveTimer = 0;
    let storageWarned = false;
    function queueSave() {
      clearTimeout(queuedSaveTimer);
      queuedSaveTimer = setTimeout(() => { queuedSaveTimer = 0; saveStorage(); }, 300);
    }
    function saveStorage() {
      clearTimeout(queuedSaveTimer);
      queuedSaveTimer = 0;
      try {
        const note = getActiveNote();
        if (note) {
          note.view = { x: state.view.x, y: state.view.y, scale: state.view.scale };
          note.layers.forEach(l => {
            if (!l.objects || !l.objects.length) {
              const c = document.getElementById(l.id);
              if (c) l.dataUrl = c.toDataURL();
            } else {
              l.dataUrl = null;
            }
          });
        }
        const payload = JSON.stringify({
          notes: state.notes,
          activeNoteId: state.activeNoteId,
          tool: state.tool,
          eraserMode: state.eraserMode,
          laserMode: state.laserMode,
          textFont: state.textFont,
          textSize: state.textSize,
          color: state.color,
          size: state.size,
          opacity: state.opacity,
          theme: document.documentElement.getAttribute('data-theme')
        });
        try {
          localStorage.setItem(STORAGE_KEY, payload);
          storageWarned = false;
        } catch (_) {
          try {
            if (payload.length > 500000) throw new Error('payload too large for window.name');
            window.name = STORAGE_KEY + ':' + payload;
            if (!storageWarned) { storageWarned = true; showToast('Storage full: saved for this session only', true); }
          } catch (_) {
            if (!storageWarned) { storageWarned = true; showToast('Storage full: work could not be saved', true); }
          }
        }
      } catch (_) {
        if (!storageWarned) { storageWarned = true; showToast('Storage full: work could not be saved', true); }
      }
    }

    function loadStorage() {
      try {
        let raw = null;
        try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) {}
        if (!raw && typeof window.name === 'string' && window.name.startsWith(STORAGE_KEY + ':')) {
          raw = window.name.slice(STORAGE_KEY.length + 1);
        }
        if (raw) {
          let parsed;
          try {
            parsed = JSON.parse(raw);
          } catch (_) {
            try { localStorage.setItem(STORAGE_KEY + ':backup', raw); } catch (_) {}
            const first = createNoteObj('Sketch 1');
            state.notes = [first];
            state.activeNoteId = first.id;
            setTimeout(() => showToast('Saved data was corrupted; a backup copy was kept in browser storage', true), 600);
            return;
          }
          if (parsed.notes && parsed.notes.length) {
            state.notes = parsed.notes.filter(n => n && typeof n === 'object').map(n => {
              const layers = (Array.isArray(n.layers) && n.layers.length ? n.layers : [createLayerObj('Layer 1')]).map(l => ({
                id: 'lyr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                name: 'Layer', visible: true, opacity: 1, dataUrl: null, objects: [], ...l
              }));
              return {
                shapes: [], textBoxes: [], images: [], ...n, layers,
                width: Number(n.width) > 0 ? Number(n.width) : 1600,
                height: Number(n.height) > 0 ? Number(n.height) : 1000,
                activeLayerId: layers.some(l => l.id === n.activeLayerId) ? n.activeLayerId : layers[0].id
              };
            });
            if (!state.notes.length) throw new Error('no valid notes');
            state.activeNoteId = state.notes.some(n => n.id === parsed.activeNoteId) ? parsed.activeNoteId : state.notes[0].id;
            if (parsed.tool) state.tool = parsed.tool;
            if (parsed.eraserMode) state.eraserMode = parsed.eraserMode;
            if (parsed.laserMode) state.laserMode = parsed.laserMode;
            if (parsed.textFont) state.textFont = parsed.textFont;
            if (typeof parsed.textSize === 'number') state.textSize = parsed.textSize;
            if (parsed.color) state.color = parsed.color;
            if (typeof parsed.size === 'number') state.size = parsed.size;
            if (typeof parsed.opacity === 'number') state.opacity = parsed.opacity;
            if (parsed.theme) document.documentElement.setAttribute('data-theme', parsed.theme);
            return;
          }
        }
      } catch (_) {}
      const first = createNoteObj('Sketch 1');
      state.notes = [first];
      state.activeNoteId = first.id;
    }
