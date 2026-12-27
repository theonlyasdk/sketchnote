    /* 12. Notes Sidebar with Thumbnails & 3-Dot Action Menu */
    function renderNoteThumbnail(canvas, n) {
      const tctx = canvas.getContext('2d');
      const nw = n.width || 1600;
      const nh = n.height || 1000;
      const s = Math.min(canvas.width / nw, canvas.height / nh);
      const ox = (canvas.width - nw * s) / 2;
      const oy = (canvas.height - nh * s) / 2;
      const sx = s, sy = s;

      tctx.fillStyle = n.paperColor || '#1E1E1E';
      tctx.fillRect(0, 0, canvas.width, canvas.height);

      const isLight = n.paperColor === '#FFFFFF' || n.paperColor === '#FAF6EE';
      tctx.strokeStyle = isLight ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.12)';
      tctx.fillStyle = tctx.strokeStyle;
      tctx.lineWidth = 1;

      if (n.template === 'dots') {
        for (let x = 16; x < canvas.width; x += 16) {
          for (let y = 16; y < canvas.height; y += 16) {
            tctx.beginPath();
            tctx.arc(x, y, 1, 0, Math.PI * 2);
            tctx.fill();
          }
        }
      } else if (n.template === 'ruled') {
        tctx.beginPath();
        for (let y = 24; y < canvas.height; y += 14) {
          tctx.moveTo(0, y);
          tctx.lineTo(canvas.width, y);
        }
        tctx.stroke();
      } else if (n.template === 'grid') {
        tctx.beginPath();
        for (let x = 16; x < canvas.width; x += 16) {
          tctx.moveTo(x, 0);
          tctx.lineTo(x, canvas.height);
        }
        for (let y = 16; y < canvas.height; y += 16) {
          tctx.moveTo(0, y);
          tctx.lineTo(canvas.width, y);
        }
        tctx.stroke();
      }

      const isCurrent = n.id === state.activeNoteId;
      (n.layers || []).forEach(l => {
        if (!l.visible) return;
        tctx.save();
        tctx.globalAlpha = l.opacity ?? 1;
        const liveCanvas = isCurrent ? document.getElementById(l.id) : null;
        if (liveCanvas) {
          tctx.drawImage(liveCanvas, ox, oy, nw * s, nh * s);
        } else if (l.objects && l.objects.length) {
          tctx.translate(ox, oy);
          tctx.scale(sx, sy);
          for (const obj of l.objects) {
            if (obj.points && obj.points.length) {
              renderPointSeries(tctx, obj.points, obj.tool, obj.color, obj.size, obj.opacity);
            }
          }
        } else if (l.dataUrl) {
          const img = new Image();
          img.onload = () => {
            tctx.save();
            tctx.globalAlpha = l.opacity ?? 1;
            tctx.drawImage(img, ox, oy, nw * s, nh * s);
            tctx.restore();
          };
          img.src = l.dataUrl;
        }
        tctx.restore();
      });

      tctx.save();
      tctx.translate(ox, oy);
      tctx.scale(sx, sy);
      (n.shapes || []).forEach(sh => drawVectorShapeOnCanvas(tctx, sh));
      (n.textBoxes || []).forEach(tb => {
        if (!tb.text) return;
        const fs = tb.fontSize || 18;
        tctx.font = `${fs}px ${tb.font || '"Google Sans Flex", sans-serif'}`;
        tctx.fillStyle = tb.color || (isLight ? '#000000' : '#FFFFFF');
        wrapTextToWidth(tb.text, Math.max(40, (tb.width || 220) - 24), tctx).forEach((line, i) => {
          tctx.fillText(line, tb.x + 12, tb.y + 8 + fs + i * fs * 1.4);
        });
      });
      tctx.restore();
    }

    function bindNoteActions(prefix, n, closeFn) {
      const bindOne = (id, handler) => {
        const oldBtn = document.getElementById(id);
        if (!oldBtn) return;
        const freshBtn = oldBtn.cloneNode(true);
        oldBtn.parentNode.replaceChild(freshBtn, oldBtn);
        freshBtn.addEventListener('click', e => {
          e.stopPropagation();
          closeFn();
          handler();
        });
      };

      bindOne(prefix + 'rename', () => {
        if (typeof openRenameDialogFor === 'function') openRenameDialogFor('note', n.id, n.title);
        else openRenameDialog();
      });

      bindOne(prefix + 'duplicate', () => {
        saveStorage();
        const copy = JSON.parse(JSON.stringify(n));
        copy.id = 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
        copy.title = n.title + ' (Copy)';
        const layerIdMap = {};
        copy.layers = (copy.layers || []).map((l, idx) => {
          const newId = 'lyr_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 5);
          layerIdMap[l.id] = newId;
          return { ...l, id: newId };
        });
        if (copy.layers.length) copy.activeLayerId = layerIdMap[n.activeLayerId] || copy.layers[0].id;
        state.notes.unshift(copy);
        state.activeNoteId = copy.id;
        loadActiveNote();
        saveStorage();
        showToast('Duplicated ' + n.title);
      });

      bindOne(prefix + 'export', () => {
        if (state.activeNoteId !== n.id) {
          exportReturnNoteId = state.activeNoteId;
          saveStorage();
          state.activeNoteId = n.id;
          loadActiveNote();
        } else {
          exportReturnNoteId = null;
        }
        openExportDialog();
      });

      bindOne(prefix + 'delete', () => {
        if (state.notes.length <= 1) {
          showToast('Cannot delete the only note');
          return;
        }
        openConfirmDialog('Delete Note?', `Delete "${n.title}" permanently?`, () => {
          delete stacksByNote[n.id];
          state.notes = state.notes.filter(x => x.id !== n.id);
          if (state.activeNoteId === n.id) state.activeNoteId = state.notes[0].id;
          loadActiveNote();
          saveStorage();
          showToast('Note deleted');
        });
      });
    }

    function renderNotesListUI() {
      const list = document.getElementById('notes-list');
      list.innerHTML = '';
      state.notes.forEach(n => {
        const card = document.createElement('div');
        card.className = 'note-card' + (n.id === state.activeNoteId ? ' active' : '');
        card.setAttribute('data-ripple', '');

        const thumb = document.createElement('canvas');
        thumb.className = 'note-thumb';
        thumb.width = 256;
        thumb.height = 160;
        renderNoteThumbnail(thumb, n);

        const row = document.createElement('div');
        row.className = 'note-card-row';
        row.innerHTML = `
          <i class="material-icons" style="font-size:18px;width:18px;height:18px;">description</i>
          <span class="list-item-text mdc-subtitle-2">${escapeHtml(n.title)}</span>
        `;

        const menuBtn = document.createElement('button');
        menuBtn.className = 'icon-btn';
        menuBtn.innerHTML = '<i class="material-icons">more_vert</i>';
        menuBtn.setAttribute('aria-label', 'Note Options');
        menuBtn.setAttribute('aria-haspopup', 'menu');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.title = 'Note Options';
        menuBtn.addEventListener('pointerdown', ev => ev.stopPropagation());
        menuBtn.addEventListener('click', ev => {
          ev.stopPropagation();
          const isMobile = window.innerWidth <= 840;
          if (isMobile) {
            const sheet = document.getElementById('note-bottom-sheet');
            if (sheet.classList.contains('open') && sheet.dataset.boundNoteId === n.id) {
              sheet.classList.remove('open');
              return;
            }
            sheet.dataset.boundNoteId = n.id;
            sheet.classList.add('open');
            bindNoteActions('sheet-note-', n, () => sheet.classList.remove('open'));
          } else {
            const noteMenu = document.getElementById('note-menu');
            if (noteMenu.classList.contains('open') && noteMenu.dataset.boundNoteId === n.id) {
              noteMenu.classList.remove('open');
              menuBtn.setAttribute('aria-expanded', 'false');
              return;
            }
            closeAllMenus();
            menuBtn.setAttribute('aria-expanded', 'true');
            noteMenu.dataset.boundNoteId = n.id;
            const r = menuBtn.getBoundingClientRect();
            noteMenu.style.top = (r.bottom + 4) + 'px';
            noteMenu.style.left = Math.max(8, r.right - 176) + 'px';
            noteMenu.style.right = 'auto';
            noteMenu.classList.add('open');
            lastMenuTrigger = menuBtn;
            bindNoteActions('note-menu-', n, () => noteMenu.classList.remove('open'));
            noteMenu.querySelector('button')?.focus();
          }
        });

        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', 'Open note ' + n.title);
        card.addEventListener('keydown', ev => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); card.click(); }
        });
        card.addEventListener('click', () => {
          saveStorage();
          state.activeNoteId = n.id;
          loadActiveNote();
          closeDrawers();
        });

        row.appendChild(menuBtn);
        card.appendChild(thumb);
        card.appendChild(row);
        list.appendChild(card);
      });
    }

    function escapeHtml(str) {
      return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    }
