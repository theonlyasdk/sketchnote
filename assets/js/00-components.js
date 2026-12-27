    /* Components (loaded first, single source of truth for reusable UI).
       Sliders: always createSlider(). onInput must stay cheap (visuals only);
       persistence goes in onCommit, which fires on change or after a pause.
       Segmented groups: .segmented + .segmented-btn, bound with createSegmented().
       Buttons: .btn / .btn.text / .btn.outlined / .btn-block, .icon-btn (+ .icon-btn-sm).
       Color-picker sliders are the .slider-color variant (gradient track, ring thumb).
       Context CSS may set layout only (margin/position), never component skin. */
    function createSlider(input, opts = {}) {
      const format = opts.format || (v => String(v));
      const balloonEl = opts.balloonEl || null;
      const valueEl = opts.valueEl || null;
      const holdEl = opts.holdEl || null;
      const onInput = opts.onInput || null;
      const onCommit = opts.onCommit || null;
      let rafId = 0;
      let commitTimer = 0;
      let dirty = false;

      function pct() {
        const min = Number(input.min) || 0;
        const max = Number(input.max) || 100;
        return ((Number(input.value) - min) / (max - min)) * 100;
      }
      function paintText() {
        rafId = 0;
        const text = format(input.value);
        if (balloonEl) balloonEl.textContent = text;
        if (valueEl) valueEl.textContent = text;
      }
      function queueText() {
        if (!rafId) rafId = requestAnimationFrame(paintText);
      }
      function sync() {
        input.style.setProperty('--pct', pct() + '%');
        if (balloonEl || valueEl) paintText();
      }
      function commit() {
        if (!dirty) return;
        dirty = false;
        clearTimeout(commitTimer);
        if (onCommit) onCommit(Number(input.value), input);
      }
      input.addEventListener('input', () => {
        input.style.setProperty('--pct', pct() + '%');
        queueText();
        dirty = true;
        if (onCommit) {
          clearTimeout(commitTimer);
          commitTimer = setTimeout(commit, 500);
        }
        if (onInput) onInput(Number(input.value), input);
      });
      input.addEventListener('change', commit);
      const startHold = () => { input.classList.add('holding'); if (holdEl) holdEl.classList.add('holding'); };
      const endHold = () => { input.classList.remove('holding'); if (holdEl) holdEl.classList.remove('holding'); };
      input.addEventListener('pointerdown', startHold);
      input.addEventListener('focus', startHold);
      input.addEventListener('blur', endHold);
      window.addEventListener('pointerup', endHold);
      window.addEventListener('pointercancel', endHold);
      const api = { input, sync, commit, setValue(v) { input.value = v; sync(); } };
      input._sliderApi = api;
      sync();
      return api;
    }

    function createSegmented(container, onSelect) {
      const buttons = [...container.querySelectorAll('button')];
      function setValue(value) {
        buttons.forEach(b => {
          const on = b.dataset.value === String(value);
          b.classList.toggle('selected', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
      buttons.forEach(b => b.addEventListener('click', () => {
        setValue(b.dataset.value);
        if (onSelect) onSelect(b.dataset.value, b);
      }));
      const api = { setValue, buttons };
      container._segmentedApi = api;
      return api;
    }

    function syncSegmented(container, value) {
      if (!container) return;
      if (container._segmentedApi) { container._segmentedApi.setValue(value); return; }
      container.querySelectorAll('button').forEach(b => {
        const on = b.dataset.value === String(value);
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
