    /* 4. Brush & Vector Shape Rendering Helpers */
    function getBrushConfig(ctx, pressure = 0.5, toolOverride, colorOverride, sizeOverride, opacityOverride) {
      const tool = toolOverride ?? state.tool;
      const color = colorOverride ?? state.color;
      const baseSize = sizeOverride ?? state.size;
      const baseOpacity = opacityOverride ?? state.opacity;
      const p = pressure && pressure > 0 ? pressure : 0.5;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowBlur = 0;

      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = Math.max(4, baseSize * 1.5);
      } else if (tool === 'marker') {
        ctx.globalAlpha = Math.min(0.45, baseOpacity * 0.45);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(8, baseSize * 2);
      } else if (tool === 'pencil') {
        ctx.globalAlpha = Math.min(0.85, baseOpacity * (0.45 + p * 0.45));
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, baseSize * (0.55 + p * 0.45));
      } else {
        ctx.globalAlpha = baseOpacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, baseSize * (0.65 + p * 0.7));
      }
    }

    function renderPointSeries(ctx, pts, tool, color, size, opacity) {
      if (!pts || !pts.length) return;
      ctx.save();
      if (pts.length < 3) {
        getBrushConfig(ctx, pts[0].p, tool, color, size, opacity);
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fillStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : color;
        ctx.fill();
        if (pts.length === 2) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.stroke();
        }
      } else if (tool === 'marker' || tool === 'eraser') {
        getBrushConfig(ctx, 0.5, tool, color, size, opacity);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();
      } else {
        for (let i = 2; i < pts.length; i++) {
          const p0 = pts[i - 2], p1 = pts[i - 1], p2 = pts[i];
          getBrushConfig(ctx, p1.p, tool, color, size, opacity);
          ctx.beginPath();
          ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
          ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function wrapTextToWidth(text, maxWidth, ctx) {
      const out = [];
      String(text || '').split('\n').forEach(paragraph => {
        if (!paragraph) { out.push(''); return; }
        let line = '';
        paragraph.split(' ').forEach(word => {
          const trial = line ? line + ' ' + word : word;
          if (ctx.measureText(trial).width > maxWidth && line) { out.push(line); line = word; }
          else line = trial;
        });
        out.push(line);
      });
      return out;
    }

    function buildShapeSvgMarkup(sh) {
      const w = Math.max(12, sh.w || 24);
      const h = Math.max(12, sh.h || 24);
      const sw = Math.max(1, sh.strokeWidth || 4);
      const half = sw / 2;
      const stroke = sh.color || '#BB86FC';
      const fill = sh.fillColor && sh.fillColor !== 'none' ? sh.fillColor : 'none';
      const op = sh.opacity ?? 1;
      const esc = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const common = `stroke="${esc(stroke)}" stroke-width="${sw}" fill="${esc(fill)}" opacity="${op}" stroke-linecap="round" stroke-linejoin="round"`;

      if (sh.type === 'rect') {
        const iw = Math.max(2, w - sw);
        const ih = Math.max(2, h - sw);
        return `<rect x="${half}" y="${half}" width="${iw}" height="${ih}" rx="2" ${common}/>`;
      }
      if (sh.type === 'circle') {
        const rx = Math.max(1, (w - sw) / 2);
        const ry = Math.max(1, (h - sw) / 2);
        return `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${rx}" ry="${ry}" ${common}/>`;
      }
      if (sh.type === 'triangle') {
        const topX = w / 2;
        const topY = half + sw * 0.35;
        const botY = Math.max(topY + 2, h - half);
        const leftX = half + sw * 0.25;
        const rightX = Math.max(leftX + 2, w - half - sw * 0.25);
        return `<polygon points="${topX},${topY} ${rightX},${botY} ${leftX},${botY}" ${common}/>`;
      }
      const hasExact = (sh.type === 'arrow' || sh.type === 'line') && typeof sh.x1 === 'number' && typeof sh.x2 === 'number';
      const x1 = hasExact ? (sh.x1 - sh.x) : (sh.flipX ? w - half : half);
      const y1 = hasExact ? (sh.y1 - sh.y) : (sh.flipY ? h - half : half);
      const x2 = hasExact ? (sh.x2 - sh.x) : (sh.flipX ? half : w - half);
      const y2 = hasExact ? (sh.y2 - sh.y) : (sh.flipY ? half : h - half);
      if (sh.type === 'arrow') {
        const bdx = sh.bendDx || 0;
        const bdy = sh.bendDy || 0;
        const cx = (x1 + x2) / 2 + 2 * bdx;
        const cy = (y1 + y2) / 2 + 2 * bdy;
        const isCurved = Math.abs(bdx) > 0.5 || Math.abs(bdy) > 0.5;
        const angle = isCurved ? Math.atan2(y2 - cy, x2 - cx) : Math.atan2(y2 - y1, x2 - x1);
        const headLen = Math.max(12, sw * 3);
        const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
        const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
        const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
        const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
        const lineD = isCurved ? `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}` : `M ${x1} ${y1} L ${x2} ${y2}`;
        return `<path d="${lineD} M ${x2} ${y2} L ${ax1} ${ay1} M ${x2} ${y2} L ${ax2} ${ay2}" stroke="${esc(stroke)}" stroke-width="${sw}" fill="none" opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" opacity="${op}" stroke-linecap="round"/>`;
    }

    function drawVectorShapeOnCanvas(ctx, sh) {
      ctx.save();
      ctx.translate(sh.x || 0, sh.y || 0);
      const w = Math.max(12, sh.w || 24);
      const h = Math.max(12, sh.h || 24);
      const sw = Math.max(1, sh.strokeWidth || 4);
      const half = sw / 2;
      ctx.globalAlpha = sh.opacity ?? 1;
      ctx.strokeStyle = sh.color || '#BB86FC';
      ctx.lineWidth = sw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const hasFill = sh.fillColor && sh.fillColor !== 'none';
      if (hasFill) ctx.fillStyle = sh.fillColor;

      ctx.beginPath();
      if (sh.type === 'rect') {
        ctx.rect(half, half, Math.max(2, w - sw), Math.max(2, h - sw));
        if (hasFill) ctx.fill();
        ctx.stroke();
      } else if (sh.type === 'circle') {
        ctx.ellipse(w / 2, h / 2, Math.max(1, (w - sw) / 2), Math.max(1, (h - sw) / 2), 0, 0, Math.PI * 2);
        if (hasFill) ctx.fill();
        ctx.stroke();
      } else if (sh.type === 'triangle') {
        const topX = w / 2;
        const topY = half + sw * 0.35;
        const botY = Math.max(topY + 2, h - half);
        const leftX = half + sw * 0.25;
        const rightX = Math.max(leftX + 2, w - half - sw * 0.25);
        ctx.moveTo(topX, topY);
        ctx.lineTo(rightX, botY);
        ctx.lineTo(leftX, botY);
        ctx.closePath();
        if (hasFill) ctx.fill();
        ctx.stroke();
      } else {
        const hasExact = (sh.type === 'arrow' || sh.type === 'line') && typeof sh.x1 === 'number' && typeof sh.x2 === 'number';
        const x1 = hasExact ? (sh.x1 - sh.x) : (sh.flipX ? w - half : half);
        const y1 = hasExact ? (sh.y1 - sh.y) : (sh.flipY ? h - half : half);
        const x2 = hasExact ? (sh.x2 - sh.x) : (sh.flipX ? half : w - half);
        const y2 = hasExact ? (sh.y2 - sh.y) : (sh.flipY ? half : h - half);
        if (sh.type === 'arrow') {
          const bdx = sh.bendDx || 0;
          const bdy = sh.bendDy || 0;
          const cx = (x1 + x2) / 2 + 2 * bdx;
          const cy = (y1 + y2) / 2 + 2 * bdy;
          const isCurved = Math.abs(bdx) > 0.5 || Math.abs(bdy) > 0.5;
          ctx.moveTo(x1, y1);
          if (isCurved) ctx.quadraticCurveTo(cx, cy, x2, y2);
          else ctx.lineTo(x2, y2);
          const angle = isCurved ? Math.atan2(y2 - cy, x2 - cx) : Math.atan2(y2 - y1, x2 - x1);
          const headLen = Math.max(12, sw * 3);
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
        } else {
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }

      if (sh.text) {
        const fs = sh.fontSize || 16;
        ctx.font = `${fs}px ${sh.font || '"Google Sans Flex", sans-serif'}`;
        ctx.fillStyle = sh.textColor || sh.color || '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const availW = sh.type === 'circle' ? w * 0.68 : sh.type === 'triangle' ? w * 0.52 : Math.max(20, w - Math.max(10, sw + 8) * 2);
        const lines = wrapTextToWidth(sh.text, availW, ctx);
        lines.forEach((line, idx) => {
          ctx.fillText(line, w / 2, h / 2 + (idx - (lines.length - 1) / 2) * fs * 1.35);
        });
      }
      ctx.restore();
    }

    function drawShape(ctx, type, a, b) {
      ctx.beginPath();
      if (type === 'line') {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      } else if (type === 'arrow') {
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const headLen = Math.max(14, ctx.lineWidth * 3.2);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - headLen * Math.cos(angle - Math.PI / 6), b.y - headLen * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - headLen * Math.cos(angle + Math.PI / 6), b.y - headLen * Math.sin(angle + Math.PI / 6));
      } else if (type === 'rect') {
        ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      } else if (type === 'circle') {
        const rx = Math.abs(b.x - a.x) / 2;
        const ry = Math.abs(b.y - a.y) / 2;
        const cx = (a.x + b.x) / 2;
        const cy = (a.y + b.y) / 2;
        ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      } else if (type === 'triangle') {
        const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
        const minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y);
        ctx.moveTo((minX + maxX) / 2, minY);
        ctx.lineTo(maxX, maxY);
        ctx.lineTo(minX, maxY);
        ctx.closePath();
      }
      ctx.stroke();
    }
