/* 7. Undo & Redo (document snapshots: canvas bitmaps + note structure) */
    function cloneObjects(objs) {
      return (objs || []).map(o => ({ ...o, points: o.points ? o.points.map(p => ({ ...p })) : undefined }));
    }

    function cloneDoc(note) {
      if (!note) return null;
      return JSON.parse(JSON.stringify({
        title: note.title,
        width: note.width, height: note.height, infinite: note.infinite,
        paperColor: note.paperColor, template: note.template,
        activeLayerId: note.activeLayerId, view: note.view || null,
        layers: (note.layers || []).map(l => ({
          id: l.id, name: l.name, visible: l.visible, opacity: l.opacity,
          dataUrl: l.dataUrl, objects: l.objects || []
        })),
        shapes: note.shapes || [], textBoxes: note.textBoxes || [], images: note.images || []
      }));
    }

    function captureLayerImages(note) {
      const out = {};
      if (!note || !note.layers) return out;
      let total = 0;
      note.layers.forEach(l => { const c = document.getElementById(l.id); if (c) total += c.width * c.height; });
      const captureAll = total <= 12000000;
      note.layers.forEach(l => {
        if (!captureAll && l.id !== note.activeLayerId) return;
        const c = document.getElementById(l.id);
        if (!c) return;
        try { out[l.id] = c.getContext('2d').getImageData(0, 0, c.width, c.height); } catch (_) {}
      });
      return out;
    }

    function makeSnapshot() {
      const note = getActiveNote();
      const layer = getActiveLayer();
      const canvas = layer && document.getElementById(layer.id);
      return {
        layerId: layer ? layer.id : null,
        imageData: canvas ? canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height) : null,
        layerImages: captureLayerImages(note),
        doc: cloneDoc(note)
      };
    }

    function pushUndoSnapshot() {
      const note = getActiveNote();
      if (!note) return;
      const layer = getActiveLayer();
      if (!layer || !document.getElementById(layer.id)) return;
      state.undoStack.push(makeSnapshot());
      if (state.undoStack.length > 25) state.undoStack.shift();
      state.redoStack.length = 0;
      updateUndoButtons();
    }

    function updateUndoButtons() {
      const u = document.getElementById('btn-undo');
      const r = document.getElementById('btn-redo');
      if (u) u.disabled = state.undoStack.length === 0;
      if (r) r.disabled = state.redoStack.length === 0;
    }

    function applySnapshot(snap) {
      const note = getActiveNote();
      if (!note || !snap) return;
      if (!snap.doc) {
        const canvas = snap.layerId && document.getElementById(snap.layerId);
        if (canvas && snap.imageData) canvas.getContext('2d').putImageData(snap.imageData, 0, 0);
        return;
      }
      const doc = snap.doc;
      const backupDataUrls = {};
      note.title = doc.title;
      note.width = doc.width; note.height = doc.height; note.infinite = doc.infinite;
      note.paperColor = doc.paperColor; note.template = doc.template;
      note.activeLayerId = doc.activeLayerId;
      note.view = doc.view || null;
      note.shapes = doc.shapes || [];
      note.textBoxes = doc.textBoxes || [];
      note.images = doc.images || [];
      note.layers = (doc.layers || []).map(l => {
        backupDataUrls[l.id] = l.dataUrl || null;
        const hasImage = !!(snap.layerImages && snap.layerImages[l.id]);
        return { ...l, objects: cloneObjects(l.objects), dataUrl: hasImage ? null : l.dataUrl };
      });
      selectInteractiveObject(null, null);
      loadActiveNote();
      if (snap.layerImages) {
        Object.entries(snap.layerImages).forEach(([id, imgData]) => {
          const c = document.getElementById(id);
          if (!c) return;
          if (imgData.width === c.width && imgData.height === c.height) {
            c.getContext('2d').putImageData(imgData, 0, 0);
          } else if (backupDataUrls[id]) {
            const img = new Image();
            img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); updateMinimap(); };
            img.src = backupDataUrls[id];
          }
        });
      }
      if (doc.view) {
        state.view = { x: doc.view.x, y: doc.view.y, scale: doc.view.scale };
        applyViewport();
      }
      updateMinimap();
    }

    function moveHistory(fromStack, toStack) {
      if (!fromStack.length) { updateUndoButtons(); return; }
      const snap = fromStack.pop();
      const note = getActiveNote();
      toStack.push(makeSnapshot());
      if (toStack.length > 25) toStack.shift();
      try { applySnapshot(snap); } finally { updateUndoButtons(); }
      if (note) saveStorage();
    }

    function undo() { moveHistory(state.undoStack, state.redoStack); }
    function redo() { moveHistory(state.redoStack, state.undoStack); }
