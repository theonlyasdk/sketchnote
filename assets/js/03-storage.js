    /* 3. Storage Persistence */
    function saveStorage() {
      try {
        const note = getActiveNote();
        if (note) {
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
        } catch (_) {
          window.name = STORAGE_KEY + ':' + payload;
        }
      } catch (_) {}
    }

    function loadStorage() {
      try {
        let raw = null;
        try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) {}
        if (!raw && typeof window.name === 'string' && window.name.startsWith(STORAGE_KEY + ':')) {
          raw = window.name.slice(STORAGE_KEY.length + 1);
        }
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.notes && parsed.notes.length) {
            state.notes = parsed.notes.map(n => ({ shapes: [], textBoxes: [], images: [], ...n }));
            state.activeNoteId = parsed.activeNoteId || state.notes[0].id;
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
