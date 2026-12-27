/* 7. Undo & Redo */
    function cloneObjects(objs) {
      return (objs || []).map(o => ({ ...o, points: o.points ? o.points.map(p => ({ ...p })) : undefined }));
    }

    function pushUndoSnapshot() {
      const layer = getActiveLayer();
      const canvas = document.getElementById(layer.id);
      if (!canvas) return;
      state.undoStack.push({
        layerId: layer.id,
        imageData: canvas.getContext('2d').getImageData(0, 0, CANVAS_W, CANVAS_H),
        objects: cloneObjects(layer.objects)
      });
      if (state.undoStack.length > 25) state.undoStack.shift();
      state.redoStack = [];
      updateUndoButtons();
    }

    function updateUndoButtons() {
      document.getElementById('btn-undo').disabled = state.undoStack.length === 0;
      document.getElementById('btn-redo').disabled = state.redoStack.length === 0;
    }

    function undo() {
      if (!state.undoStack.length) return;
      const snap = state.undoStack.pop();
      const canvas = document.getElementById(snap.layerId);
      if (!canvas) return;
      const note = getActiveNote();
      const layer = note.layers.find(l => l.id === snap.layerId);
      const ctx = canvas.getContext('2d');
      state.redoStack.push({
        layerId: snap.layerId,
        imageData: ctx.getImageData(0, 0, CANVAS_W, CANVAS_H),
        objects: layer ? cloneObjects(layer.objects) : []
      });
      ctx.putImageData(snap.imageData, 0, 0);
      if (layer && snap.objects) layer.objects = cloneObjects(snap.objects);
      updateUndoButtons();
      updateMinimap();
      saveStorage();
    }

    function redo() {
      if (!state.redoStack.length) return;
      const snap = state.redoStack.pop();
      const canvas = document.getElementById(snap.layerId);
      if (!canvas) return;
      const note = getActiveNote();
      const layer = note.layers.find(l => l.id === snap.layerId);
      const ctx = canvas.getContext('2d');
      state.undoStack.push({
        layerId: snap.layerId,
        imageData: ctx.getImageData(0, 0, CANVAS_W, CANVAS_H),
        objects: layer ? cloneObjects(layer.objects) : []
      });
      ctx.putImageData(snap.imageData, 0, 0);
      if (layer && snap.objects) layer.objects = cloneObjects(snap.objects);
      updateUndoButtons();
      updateMinimap();
      saveStorage();
    }
