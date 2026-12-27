    /* 2. Core Constants & State */
    let CANVAS_W = 1600;
    let CANVAS_H = 1000;
    const PALETTE = [
      '#FFFFFF', '#BDBDBD', '#212121', '#FF5252', '#FF4081', '#E040FB',
      '#BB86FC', '#7C4DFF', '#448AFF', '#03DAC6', '#00E676', '#FFEA00',
      '#FFAB40', '#FF6E40', '#8D6E63', '#607D8B', '#000000', '#3700B3'
    ];
    const FONT_CYCLE = [
      { label: 'Sans', family: '"Google Sans Flex", sans-serif' },
      { label: 'Mono', family: '"JetBrains Mono", monospace' },
      { label: 'Script', family: 'Caveat, cursive' },
      { label: 'Comic', family: '"Comic Sans MS", "Comic Neue", cursive' }
    ];
    const STORAGE_KEY = 'sketchnote_m2_v1';
    const BRUSH_SIZE_MAX = 256;

    const state = {
      notes: [],
      activeNoteId: null,
      tool: 'pen',
      eraserMode: 'normal',
      laserMode: 'trail',
      textFont: '"Google Sans Flex", sans-serif',
      textSize: 18,
      color: '#BB86FC',
      size: 6,
      opacity: 1,
      view: { x: 0, y: 0, scale: 1 },
      undoStack: [],
      redoStack: []
    };

    const stage = document.getElementById('stage');
    const viewport = document.getElementById('canvas-viewport');
    const paper = document.getElementById('canvas-paper');
    const bgCanvas = document.getElementById('bg-canvas');
    const layersContainer = document.getElementById('layers-container');
    const previewCanvas = document.getElementById('preview-canvas');
    const notesLayer = document.getElementById('notes-layer');
    const previewCtx = previewCanvas.getContext('2d');

    let backingScale = 1;
    function computeBackingScale(w, h) {
      const base = Math.min(2, window.devicePixelRatio || 1);
      const maxDim = 4096;
      const m = Math.max(w || 1, h || 1);
      return Math.min(base, Math.max(1, maxDim / m));
    }
    function refreshBackingScale() {
      backingScale = computeBackingScale(CANVAS_W, CANVAS_H);
      return backingScale;
    }
    function backingSize(logical) { return Math.max(1, Math.round(logical * backingScale)); }

    refreshBackingScale();
    paper.style.width = CANVAS_W + 'px';
    paper.style.height = CANVAS_H + 'px';
    bgCanvas.width = backingSize(CANVAS_W); bgCanvas.height = backingSize(CANVAS_H);
    previewCanvas.width = backingSize(CANVAS_W); previewCanvas.height = backingSize(CANVAS_H);

    let snackTimer = null;
    function showToast(msg, isError = false) {
      const sb = document.getElementById('snackbar');
      document.getElementById('snackbar-msg').textContent = msg;
      sb.classList.toggle('error', !!isError);
      sb.classList.add('open');
      clearTimeout(snackTimer);
      snackTimer = setTimeout(() => sb.classList.remove('open'), 3200);
    }

    function getActiveNote() {
      return state.notes.find(n => n.id === state.activeNoteId);
    }

    function getActiveLayer() {
      const note = getActiveNote();
      return note.layers.find(l => l.id === note.activeLayerId) || note.layers[0];
    }

    function createLayerObj(name) {
      return {
        id: 'lyr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name,
        visible: true,
        opacity: 1,
        dataUrl: null,
        objects: []
      };
    }

    function createNoteObj(title) {
      const l1 = createLayerObj('Layer 1');
      return {
        id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        title: title || 'Untitled Note',
        width: 1600,
        height: 1000,
        infinite: false,
        paperColor: '#1E1E1E',
        template: 'dots',
        layers: [l1],
        activeLayerId: l1.id,
        textBoxes: [],
        shapes: [],
        images: []
      };
    }
