(function (root) {
  const states = new WeakMap();
  const MAX_PHOTO_LENGTH = 1000000;

  function markup() {
    return `<section class="pc-photo-section" data-photo-editor>
      <div class="pc-detail-section-title">Photos</div>
      <p class="pc-note">Photos are stored in this app. Export a Vault backup before clearing site data. iPhone photo features have not yet been tested.</p>
      <div class="pc-photo-slots">
        ${['front', 'back'].map(side => `<div class="pc-photo-slot" data-photo-slot="${side}">
          <strong>${side === 'front' ? 'Front' : 'Back'}</strong>
          <img alt="${side === 'front' ? 'Front' : 'Back'} photo preview" hidden>
          <label class="pc-photo-pick">Choose photo<input type="file" accept="image/*" data-photo-input="${side}"></label>
          <button type="button" data-photo-remove="${side}" hidden>Remove</button>
        </div>`).join('')}
      </div>
      <div class="pc-photo-crop" data-photo-crop hidden>
        <h4>Adjust photo</h4>
        <p class="pc-note">Only the resized crop will be saved. Coin crops replace the area outside the circle with a dark background. Keep the original separately if needed.</p>
        <label>Crop shape <select data-photo-shape>
          <option value="coin">Coin (circle)</option><option value="slab">Slab / assay</option>
          <option value="rectangle">Adjustable rectangle</option><option value="full">Full photo</option>
        </select></label>
        <div class="pc-photo-preview"><canvas data-photo-canvas aria-label="Crop preview"></canvas><span data-photo-guide aria-hidden="true" hidden></span></div>
        <p class="pc-note">Drag to reposition or pinch to zoom. You can also use the controls below.</p>
        <div class="pc-photo-controls">
          <label>Crop width <input data-photo-width type="range" min="10" max="100" value="100"></label>
          <label>Crop height <input data-photo-height type="range" min="10" max="100" value="100"></label>
          <label>Horizontal position <input data-photo-x type="range" min="0" max="100" value="50"></label>
          <label>Vertical position <input data-photo-y type="range" min="0" max="100" value="50"></label>
        </div>
        <div class="pc-actions"><button type="button" data-photo-use>Use photo</button><button type="button" data-photo-cancel>Cancel photo</button></div>
      </div>
      <p class="pc-error" data-photo-error role="alert" hidden></p>
    </section>`;
  }

  function mount(form, photos, itemForm) {
    const section = form.querySelector('[data-photo-editor]');
    if (!section) return;
    const state = { photos: new Map(photos.map(photo => [photo.side, photo.data])), changed: false, image: null, side: null, busy: false, generation: 0 };
    states.set(form, state);
    const crop = section.querySelector('[data-photo-crop]');
    const shape = section.querySelector('[data-photo-shape]');
    const canvas = section.querySelector('[data-photo-canvas]');
    const guide = section.querySelector('[data-photo-guide]');
    const width = section.querySelector('[data-photo-width]');
    const height = section.querySelector('[data-photo-height]');
    const x = section.querySelector('[data-photo-x]');
    const y = section.querySelector('[data-photo-y]');
    const error = section.querySelector('[data-photo-error]');
    const pointers = new Map();
    let gesture = null;
    function showError(problem) {
      error.textContent = problem.message || String(problem);
      error.hidden = false;
    }
    function updateSlots() {
      for (const side of ['front', 'back']) {
        const slot = section.querySelector(`[data-photo-slot="${side}"]`);
        const data = state.photos.get(side);
        const image = slot.querySelector('img');
        image.hidden = !data;
        if (data) image.src = data;
        else image.removeAttribute('src');
        slot.querySelector('[data-photo-remove]').hidden = !data;
      }
    }
    function bounds() {
      const iw = state.image.naturalWidth, ih = state.image.naturalHeight;
      if (shape.value === 'full') return { sx: 0, sy: 0, sw: iw, sh: ih };
      let sw = iw * Number(width.value) / 100;
      let sh = ih * Number(height.value) / 100;
      if (shape.value !== 'rectangle') {
        const ratio = shape.value === 'coin' ? 1 : 3 / 4;
        sw = Math.min(iw, ih * ratio) * Number(width.value) / 100;
        sh = sw / ratio;
      }
      return { sx: (iw - sw) * Number(x.value) / 100, sy: (ih - sh) * Number(y.value) / 100, sw, sh };
    }
    function draw(target, maxDimension) {
      const b = bounds();
      const scale = Math.min(1, maxDimension / Math.max(b.sw, b.sh));
      target.width = Math.max(1, Math.round(b.sw * scale));
      target.height = Math.max(1, Math.round(b.sh * scale));
      const context = target.getContext('2d');
      if (!context) throw new Error('Photo processing is unavailable in this browser.');
      context.fillStyle = shape.value === 'coin' ? '#04070d' : '#fff';
      context.fillRect(0, 0, target.width, target.height);
      if (shape.value === 'coin') {
        context.beginPath();
        context.arc(target.width / 2, target.height / 2, Math.min(target.width, target.height) * 0.47, 0, Math.PI * 2);
        context.clip();
        context.fillStyle = '#fff';
        context.fillRect(0, 0, target.width, target.height);
      }
      context.drawImage(state.image, b.sx, b.sy, b.sw, b.sh, 0, 0, target.width, target.height);
    }
    function refreshCrop() {
      if (!state.image) return;
      const full = shape.value === 'full';
      guide.hidden = shape.value !== 'coin';
      width.disabled = full;
      height.disabled = full || shape.value !== 'rectangle';
      x.disabled = full;
      y.disabled = full;
      try { draw(canvas, 600); } catch (problem) { showError(problem); }
    }
    function startGesture() {
      if (!state.image || !pointers.size || shape.value === 'full') {
        gesture = null;
        return;
      }
      const points = Array.from(pointers.values()).slice(0, 2);
      const center = points.length === 2
        ? { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 }
        : points[0];
      gesture = {
        center, bounds: bounds(), rect: canvas.getBoundingClientRect(),
        distance: points.length === 2 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) : 0,
        width: Number(width.value), height: Number(height.value)
      };
    }
    function moveGesture() {
      if (!gesture || !pointers.size) return;
      const points = Array.from(pointers.values()).slice(0, 2);
      const center = points.length === 2
        ? { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 }
        : points[0];
      if (points.length === 2 && gesture.distance) {
        const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
        const scale = distance ? gesture.distance / distance : 1;
        width.value = Math.max(10, Math.min(100, gesture.width * scale));
        if (shape.value === 'rectangle') height.value = Math.max(10, Math.min(100, gesture.height * scale));
      }
      const next = bounds();
      const sx = gesture.bounds.sx + (gesture.bounds.sw - next.sw) / 2
        - (center.x - gesture.center.x) * next.sw / gesture.rect.width;
      const sy = gesture.bounds.sy + (gesture.bounds.sh - next.sh) / 2
        - (center.y - gesture.center.y) * next.sh / gesture.rect.height;
      x.value = state.image.naturalWidth === next.sw ? 50 : Math.max(0, Math.min(100, sx / (state.image.naturalWidth - next.sw) * 100));
      y.value = state.image.naturalHeight === next.sh ? 50 : Math.max(0, Math.min(100, sy / (state.image.naturalHeight - next.sh) * 100));
      refreshCrop();
    }
    canvas.addEventListener('pointerdown', event => {
      if (!state.image || shape.value === 'full') return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      startGesture();
    });
    canvas.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      moveGesture();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => canvas.addEventListener(type, event => {
      if (!pointers.delete(event.pointerId)) return;
      startGesture();
    }));
    async function choose(input) {
      const file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      if (state.busy) return showError(new Error('Please wait for the current photo to finish loading.'));
      if (file.size > 20 * 1024 * 1024) return showError(new Error('Choose a photo smaller than 20 MB.'));
      state.busy = true;
      const generation = ++state.generation;
      error.hidden = true;
      let url;
      try {
        url = URL.createObjectURL(file);
        const image = new Image();
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error('This photo could not be opened. Try another image format.'));
          image.src = url;
        });
        if (generation !== state.generation) return;
        if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 100000000) {
          throw new Error('This photo is too large to process.');
        }
        state.image = image;
        state.side = input.dataset.photoInput;
        const selectedForm = form.elements.namedItem('form-0');
        const currentForm = selectedForm ? selectedForm.value : itemForm;
        shape.value = currentForm === 'graded-holder' || currentForm === 'assay-card' ? 'slab' : 'coin';
        width.value = height.value = '100';
        x.value = y.value = '50';
        crop.hidden = false;
        refreshCrop();
        crop.scrollIntoView({ block: 'nearest' });
      } catch (problem) {
        if (generation === state.generation) showError(problem);
      } finally {
        if (url) URL.revokeObjectURL(url);
        state.busy = false;
      }
    }
    section.addEventListener('change', event => {
      if (event.target.matches('[data-photo-input]')) choose(event.target);
      else if (event.target === shape) refreshCrop();
    });
    section.addEventListener('input', event => {
      if (event.target.matches('[data-photo-width], [data-photo-height], [data-photo-x], [data-photo-y]')) refreshCrop();
    });
    section.addEventListener('click', event => {
      const remove = event.target.closest('[data-photo-remove]');
      if (remove) {
        state.photos.delete(remove.dataset.photoRemove);
        state.changed = true;
        updateSlots();
        return;
      }
      if (event.target.closest('[data-photo-cancel]')) {
        state.generation++;
        state.image = null;
        state.side = null;
        crop.hidden = true;
        error.hidden = true;
        return;
      }
      if (event.target.closest('[data-photo-use]')) {
        try {
          if (!state.image || !state.side) throw new Error('Choose a photo first.');
          const output = document.createElement('canvas');
          let data;
          for (const size of [1600, 1200, 900]) {
            draw(output, size);
            data = output.toDataURL('image/jpeg', 0.8);
            if (data.startsWith('data:image/jpeg;base64,') && data.length <= MAX_PHOTO_LENGTH) break;
          }
          if (!data || !data.startsWith('data:image/jpeg;base64,') || data.length > MAX_PHOTO_LENGTH) {
            throw new Error('This photo could not be reduced enough to save. Try another photo.');
          }
          state.photos.set(state.side, data);
          state.changed = true;
          state.image = null;
          state.side = null;
          crop.hidden = true;
          error.hidden = true;
          updateSlots();
        } catch (problem) { showError(problem); }
      }
    });
    updateSlots();
  }

  function getPhotos(form, entryId) {
    const state = states.get(form);
    if (!state) throw new Error('The photo editor is unavailable. Reopen this entry before saving.');
    if (state.busy || state.image) throw new Error('Finish or cancel the photo crop before saving.');
    if (!state.changed) return undefined;
    return Array.from(state.photos, ([side, data]) => ({ entryId, side, data }));
  }

  root.CollectionPhoto = { markup, mount, getPhotos };
})(window);
