    /* 1. Ripple Micro-Interaction */
    document.addEventListener('pointerdown', e => {
      const host = e.target.closest('[data-ripple]');
      if (!host || host.disabled) return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const radius = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      const el = document.createElement('span');
      el.className = 'ripple';
      Object.assign(el.style, {
        width: radius * 2 + 'px',
        height: radius * 2 + 'px',
        left: x - radius + 'px',
        top: y - radius + 'px'
      });
      host.appendChild(el);
      const end = () => {
        el.classList.add('out');
        el.addEventListener('animationend', () => el.remove(), { once: true });
      };
      host.addEventListener('pointerup', end, { once: true });
      host.addEventListener('pointerleave', end, { once: true });
    });
