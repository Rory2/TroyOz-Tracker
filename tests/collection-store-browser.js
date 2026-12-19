(async () => {
  const equal = (actual, expected, message) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
    }
  };
  const rejects = async (action, pattern) => {
    try { await action(); } catch (error) {
      if (pattern.test(String(error))) return;
      throw error;
    }
    throw new Error(`Expected rejection: ${pattern}`);
  };
  const date = '2025-01-15T12:00:00.000Z';
  const entry = (id, batchId = null) => ({
    id, batchId, name: id, metal: 'silver', category: '', form: 'loose',
    quantity: 1, unitsPerPackage: 1, fineOztPerPiece: 1, purchaseCostPerUnit: 0,
    collectorValuePerUnit: null, collectorValueSource: null, collectorValueAsOf: null,
    sealed: false, packageCondition: 'unknown', purchaseDate: '', createdAt: date,
    updatedAt: date, catalogItemId: null, condition: '', description: '',
    assay: { issuer: '', serial: '' }, grading: { service: '', grade: '', labelId: '' }
  });
  const photo = (entryId, side, data = 'data:image/jpeg;base64,/9j/2Q==') => ({ entryId, side, data });
  const backup = (entries, batches, photos) => ({
    format: CollectionCore.FORMAT, version: 2, entries, batches, photos
  });
  const factory = window.indexedDB;
  const originalIndexedDB = Object.getOwnPropertyDescriptor(window, 'indexedDB');
  const testDatabaseName = `precious-metals-collection-test-${crypto.randomUUID()}`;
  let result = 'PASS';
  try {
    const isolatedFactory = {
      open(name, version) {
        if (name !== 'precious-metals-collection') throw new Error('Unexpected database name.');
        return factory.open(testDatabaseName, version);
      },
      deleteDatabase(name) {
        if (name !== 'precious-metals-collection') throw new Error('Unexpected database name.');
        return factory.deleteDatabase(testDatabaseName);
      }
    };
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: isolatedFactory });
    if (window.indexedDB !== isolatedFactory) throw new Error('Could not isolate the test database.');
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('precious-metals-collection', 2);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('entries', { keyPath: 'id' }).put(entry('old'));
        request.result.createObjectStore('batches', { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => { request.result.close(); resolve(); };
    });
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '../collection-store.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
    const store = CollectionStore;
    equal((await store.getAll()).entries.map((item) => item.id), ['old'], 'upgrade preserves entries');
    equal(Object.keys(await store.getAll()).sort(), ['batches', 'entries'], 'getAll shape');
    equal(await store.getPhotos('old'), [], 'new store starts empty');
    const original = photo('old', 'front');
    await store.saveEntry(entry('old'), [original, photo('old', 'back')]);
    await store.saveEntry({ ...entry('old'), name: 'updated' });
    equal((await store.getPhotos('old')).length, 2, 'omitted photos preserved');
    await store.saveEntry(entry('old'), [original]);
    equal(await store.getPhotos('old'), [original], 'supplied photos replace both sides');
    await rejects(() => store.saveEntry(entry('old'), [photo('other', 'front')]), /missing entry/);
    equal(await store.getPhotos('old'), [original], 'invalid save does not alter photos');

    const batch = { id: 'batch', createdAt: date, entryIds: ['a', 'b'] };
    await store.saveBatch([entry('a', 'batch'), entry('b', 'batch')], batch,
      [photo('a', 'front'), photo('b', 'back')]);
    await store.saveBatch([entry('a', 'batch'), entry('b', 'batch')], batch);
    equal(await store.getPhotos('b'), [photo('b', 'back')], 'batch preserves photos when omitted');
    await store.saveBatch([entry('a', 'batch'), entry('b', 'batch')], batch, [photo('a', 'back')]);
    equal(await store.getPhotos('a'), [photo('a', 'back')], 'batch replaces photos');
    equal(await store.getPhotos('b'), [], 'batch clears omitted member photos');
    await rejects(() => store.saveBatch([entry('a', 'batch')], batch, [photo('b', 'front')]), /missing entry/);
    const limit = CollectionCore.MAX_PHOTO_DATA_LENGTH;
    CollectionCore.MAX_PHOTO_DATA_LENGTH = 2 * original.data.length;
    try {
      await store.saveEntry(entry('old'), [original]);
      await rejects(() => store.saveEntry(entry('old'), [original, photo('old', 'back')]), /aggregate limit/);
      await rejects(() => store.saveBatch([entry('a', 'batch')], batch, [photo('a', 'front'), photo('a', 'back')]), /aggregate limit/);
      await rejects(() => store.importBackup(backup([entry('overflow')], [], [photo('overflow', 'front')]), 'merge'), /aggregate limit/);
    } finally { CollectionCore.MAX_PHOTO_DATA_LENGTH = limit; }
    equal(await store.getPhotos('old'), [original], 'capacity rejection preserves photos');
    equal((await store.getAll()).entries.some((item) => item.id === 'overflow'), false, 'capacity rejection preserves entries');

    const originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'photos') throw new Error('injected failure');
      return originalPut.apply(this, args);
    };
    try {
      await rejects(() => store.saveEntry({ ...entry('old'), name: 'should roll back' }, [original]), /injected failure/);
      await rejects(() => store.saveBatch([entry('a', 'batch')], batch, [photo('a', 'front')]), /injected failure/);
      await rejects(() => store.importBackup(backup([entry('x')], [], [photo('x', 'front')]), 'replace'), /injected failure/);
      await rejects(() => store.importBackup(backup([entry('x')], [], [photo('x', 'front')]), 'merge'), /injected failure/);
    } finally { IDBObjectStore.prototype.put = originalPut; }
    equal((await store.getAll()).entries.find((item) => item.id === 'old').name, 'old', 'failed save rolls back entry');
    equal(await store.getPhotos('old'), [original], 'failed save rolls back photos');
    equal(await store.getPhotos('a'), [photo('a', 'back')], 'failed batch preserves photos');
    equal((await store.getAll()).entries.some((item) => item.id === 'x'), false, 'failed imports roll back entries');

    let scope;
    const originalTransaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (names, ...args) {
      scope = names;
      return originalTransaction.call(this, names, ...args);
    };
    let snapshot;
    try { snapshot = await store.getBackupData(); } finally { IDBDatabase.prototype.transaction = originalTransaction; }
    equal(scope, ['entries', 'batches', 'photos'], 'backup uses one transaction');
    equal(snapshot.photos.length, 2, 'backup includes photos');
    const validated = CollectionCore.validateBackup(backup(snapshot.entries, snapshot.batches, snapshot.photos));
    equal(validated.version, 2, 'photo backup version');

    const incoming = backup([entry('old'), entry('new')], [], [photo('old', 'back'), photo('new', 'front')]);
    equal(await store.importBackup(incoming, 'merge'), { added: 1, skipped: 1, total: 4 }, 'merge counts');
    equal(await store.getPhotos('old'), [original], 'merge preserves existing photos');
    equal(await store.getPhotos('new'), [photo('new', 'front')], 'merge imports new photos');
    await store.deleteEntry('new');
    equal(await store.getPhotos('new'), [], 'delete removes photos');
    await store.importBackup(incoming, 'replace');
    const restoredPhotos = [incoming.photos[1], incoming.photos[0]];
    equal((await store.getBackupData()).photos, restoredPhotos, 'replace restores only backup photos');
    await rejects(() => store.importBackup({ ...incoming, photos: [photo('missing', 'front')] }, 'replace'), /missing entry/);
    equal((await store.getBackupData()).photos, restoredPhotos, 'invalid replace preserves data');
    await store.importBackup({ format: CollectionCore.FORMAT, version: 1, entries: [entry('legacy')], batches: [] }, 'replace');
    equal((await store.getBackupData()).photos, [], 'legacy replace clears photos');
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase('precious-metals-collection');
      request.onsuccess = resolve;
      request.onerror = () => reject(request.error);
    });
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('precious-metals-collection', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('entries', { keyPath: 'id' })
          .put({ ...entry('v1'), category: 'World Sovereign & Junk Silver' });
        request.result.createObjectStore('batches', { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => { request.result.close(); resolve(); };
    });
    equal((await store.getAll()).entries[0].category, 'World Sovereign', 'version 1 migration remains intact');
    equal(await store.getPhotos('v1'), [], 'version 1 upgrade creates photo store');

    const form = document.createElement('form');
    form.innerHTML = CollectionPhoto.markup();
    document.body.appendChild(form);
    CollectionPhoto.mount(form, [], 'graded-holder');
    const source = document.createElement('canvas');
    source.width = 1000;
    source.height = 800;
    source.getContext('2d').fillStyle = '#ff0000';
    source.getContext('2d').fillRect(0, 0, source.width, source.height);
    const image = await new Promise((resolve) => source.toBlob(resolve, 'image/png'));
    const selection = new DataTransfer();
    selection.items.add(new File([image], 'photo.png', { type: 'image/png' }));
    const input = form.querySelector('[data-photo-input="front"]');
    input.files = selection.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 100 && form.querySelector('[data-photo-crop]').hidden; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    if (form.querySelector('[data-photo-crop]').hidden) throw new Error('Photo crop did not open.');
    equal(form.querySelector('[data-photo-shape]').value, 'slab', 'slab crop suggested');
    try {
      CollectionPhoto.getPhotos(form, 'v1');
      throw new Error('Unfinished photo crop was accepted.');
    } catch (error) {
      if (!/Finish or cancel/.test(error.message)) throw error;
    }
    const shape = form.querySelector('[data-photo-shape]');
    const width = form.querySelector('[data-photo-width]');
    const preview = form.querySelector('[data-photo-canvas]');
    const previewCorner = preview.getContext('2d').getImageData(0, 0, 1, 1).data;
    if (previewCorner[0] < 240) throw new Error('Slab crop unexpectedly masked the image.');
    shape.value = 'full';
    shape.dispatchEvent(new Event('change', { bubbles: true }));
    equal([preview.width, preview.height], [600, 480], 'full photo retains the image aspect ratio');
    if (preview.getContext('2d').getImageData(0, 0, 1, 1).data[0] < 240) throw new Error('Full photo unexpectedly masked the image.');
    shape.value = 'coin';
    shape.dispatchEvent(new Event('change', { bubbles: true }));
    const coinCorner = preview.getContext('2d').getImageData(0, 0, 1, 1).data;
    if (coinCorner[0] > 20 || coinCorner[1] > 20 || coinCorner[2] > 25) throw new Error('Coin preview did not mask the corner.');
    width.value = '80';
    width.dispatchEvent(new Event('input', { bubbles: true }));
    equal(preview.width, 600, 'coin crop scales immediately on a landscape photo');
    width.value = '50';
    width.dispatchEvent(new Event('input', { bubbles: true }));
    equal(preview.width, 400, 'coin crop width follows the fitted square');
    shape.value = 'rectangle';
    shape.dispatchEvent(new Event('change', { bubbles: true }));
    width.value = '50';
    width.dispatchEvent(new Event('input', { bubbles: true }));
    preview.setPointerCapture = () => {};
    const pointer = (type, id, x, y) => preview.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: id, clientX: x, clientY: y, pointerType: 'touch'
    }));
    const x = form.querySelector('[data-photo-x]');
    pointer('pointerdown', 1, 100, 100);
    pointer('pointermove', 1, 140, 100);
    if (Number(x.value) >= 50) throw new Error('Dragging did not reposition the photo.');
    pointer('pointerdown', 2, 200, 100);
    pointer('pointermove', 2, 260, 100);
    if (Number(width.value) >= 50) throw new Error('Pinching did not zoom the photo.');
    pointer('pointerup', 1, 140, 100);
    pointer('pointerup', 2, 260, 100);
    form.querySelector('[data-photo-use]').click();
    const staged = CollectionPhoto.getPhotos(form, 'v1');
    equal(staged.length, 1, 'photo staged');
    equal(staged[0].side, 'front', 'front photo staged');
    if (!staged[0].data.startsWith('data:image/jpeg;base64,')) throw new Error('Photo was not converted to JPEG.');
    const samplePhoto = async (data) => {
      const saved = new Image();
      await new Promise((resolve, reject) => {
        saved.onload = resolve;
        saved.onerror = reject;
        saved.src = data;
      });
      const sample = document.createElement('canvas');
      sample.width = saved.naturalWidth;
      sample.height = saved.naturalHeight;
      const context = sample.getContext('2d');
      context.drawImage(saved, 0, 0);
      return {
        corner: context.getImageData(0, 0, 1, 1).data,
        center: context.getImageData(Math.floor(sample.width / 2), Math.floor(sample.height / 2), 1, 1).data
      };
    };
    const rectangle = await samplePhoto(staged[0].data);
    if (rectangle.corner[0] < 220) throw new Error('Rectangle crop unexpectedly masked the image.');
    const secondSelection = new DataTransfer();
    secondSelection.items.add(new File([image], 'photo-again.png', { type: 'image/png' }));
    input.files = secondSelection.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 100 && form.querySelector('[data-photo-crop]').hidden; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    if (form.querySelector('[data-photo-crop]').hidden) throw new Error('Second photo crop did not open.');
    shape.value = 'coin';
    shape.dispatchEvent(new Event('change', { bubbles: true }));
    form.querySelector('[data-photo-use]').click();
    const coin = await samplePhoto(CollectionPhoto.getPhotos(form, 'v1')[0].data);
    if (coin.corner[0] > 25 || coin.corner[1] > 25 || coin.corner[2] > 30) throw new Error('Saved coin corner was not dark.');
    if (coin.center[0] < 220) throw new Error('Saved coin center was masked.');
    form.querySelector('[data-photo-remove="front"]').click();
    equal(CollectionPhoto.getPhotos(form, 'v1'), [], 'remove clears staged photo');
    form.remove();

    const untouched = document.createElement('form');
    untouched.innerHTML = CollectionPhoto.markup();
    document.body.appendChild(untouched);
    CollectionPhoto.mount(untouched, [original], 'loose');
    equal(CollectionPhoto.getPhotos(untouched, 'old'), undefined, 'unchanged photos are preserved');
    untouched.remove();
  } catch (error) {
    result = `FAIL: ${error.stack || error}`;
  } finally {
    try {
      await new Promise((resolve, reject) => {
        const request = factory.deleteDatabase(testDatabaseName);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Test database cleanup was blocked.'));
      });
    } catch (error) {
      result = `${result === 'PASS' ? 'FAIL:' : result + '\nCleanup failed:'} ${error.stack || error}`;
    }
    if (originalIndexedDB) Object.defineProperty(window, 'indexedDB', originalIndexedDB);
    else delete window.indexedDB;
  }
  document.body.textContent = result;
})();
