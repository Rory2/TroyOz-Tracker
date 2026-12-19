(function (root) {
  const DB_NAME = 'precious-metals-collection';
  const DB_VERSION = 3;
  let dbPromise;

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB request failed.'));
    });
  }

  function transactionResult(transaction) {
    const result = new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction was aborted.'));
      transaction.onerror = () => reject(transaction.error || new Error('IndexedDB transaction failed.'));
    });
    result.catch(() => {});
    return result;
  }

  function openDatabase() {
    if (dbPromise) return dbPromise;
    if (!root.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
    dbPromise = new Promise((resolve, reject) => {
      const request = root.indexedDB.open(DB_NAME, DB_VERSION);
      let blocked = false;
      request.onupgradeneeded = (event) => {
        const db = request.result;
        if (!db.objectStoreNames.contains('entries')) {
          const entries = db.createObjectStore('entries', { keyPath: 'id' });
          entries.createIndex('batchId', 'batchId', { unique: false });
          entries.createIndex('metal', 'metal', { unique: false });
          entries.createIndex('catalogItemId', 'catalogItemId', { unique: false });
        }
        if (!db.objectStoreNames.contains('batches')) db.createObjectStore('batches', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: ['entryId', 'side'] });
        if (event.oldVersion > 0 && event.oldVersion < 2) {
          const cursorRequest = request.transaction.objectStore('entries').openCursor();
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            const entry = cursor.value;
            const category = root.CollectionCore.canonicalCategory(entry.category, entry.metal);
            if (category !== entry.category) cursor.update({ ...entry, category });
            cursor.continue();
          };
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) {
          db.close();
          return;
        }
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = null;
        reject(request.error || new Error('Could not open the Vault database.'));
      };
      request.onblocked = () => {
        blocked = true;
        dbPromise = null;
        reject(new Error('The Vault database is blocked by another open app tab. Close other app tabs and try again.'));
      };
    });
    return dbPromise;
  }

  async function getAll() {
    const db = await openDatabase();
    const transaction = db.transaction(['entries', 'batches'], 'readonly');
    const done = transactionResult(transaction);
    const entries = await requestResult(transaction.objectStore('entries').getAll());
    const batches = await requestResult(transaction.objectStore('batches').getAll());
    await done;
    return { entries, batches };
  }

  async function getPhotos(entryId) {
    const db = await openDatabase();
    const transaction = db.transaction('photos', 'readonly');
    const done = transactionResult(transaction);
    const store = transaction.objectStore('photos');
    const photos = await Promise.all(['front', 'back'].map((side) => requestResult(store.get([entryId, side]))));
    await done;
    return photos.filter(Boolean);
  }

  async function getBackupData() {
    const db = await openDatabase();
    const transaction = db.transaction(['entries', 'batches', 'photos'], 'readonly');
    const done = transactionResult(transaction);
    const [entries, batches, photos] = await Promise.all(
      ['entries', 'batches', 'photos'].map((name) => requestResult(transaction.objectStore(name).getAll()))
    );
    await done;
    return { entries, batches, photos };
  }

  function replacePhotos(store, entryIds, photos) {
    entryIds.forEach((id) => {
      store.delete([id, 'front']);
      store.delete([id, 'back']);
    });
    photos.forEach((photo) => store.put(photo));
  }

  function enqueueWrites(transaction, write) {
    try {
      return write();
    } catch (error) {
      transaction.abort();
      throw error;
    }
  }

  async function checkPhotoCapacity(transaction, done, replacedIds, photos) {
    let total = photos.reduce((sum, photo) => sum + photo.data.length, 0);
    try {
      await new Promise((resolve, reject) => {
        const request = transaction.objectStore('photos').openCursor();
        request.onerror = () => reject(request.error || new Error('Could not read Vault photos.'));
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return resolve();
          const photo = cursor.value;
          if (!replacedIds.has(photo.entryId)) {
            if (typeof photo.data !== 'string') return reject(new TypeError('Existing Vault photo data is invalid.'));
            total += photo.data.length;
          }
          if (total > root.CollectionCore.MAX_PHOTO_DATA_LENGTH) {
            return reject(new RangeError('Photos exceed the 200 MiB aggregate limit.'));
          }
          cursor.continue();
        };
      });
      if (total > root.CollectionCore.MAX_PHOTO_DATA_LENGTH) throw new RangeError('Photos exceed the 200 MiB aggregate limit.');
    } catch (error) {
      try { transaction.abort(); } catch (_) {}
      await done.catch(() => {});
      throw error;
    }
  }

  async function saveBatch(entries, batch, photos) {
    entries = entries.map((entry) => root.CollectionCore.validateEntry(entry));
    if (!batch || typeof batch.id !== 'string' || !Array.isArray(batch.entryIds) ||
      entries.some((entry) => entry.batchId !== batch.id || !batch.entryIds.includes(entry.id))) {
      throw new TypeError('Vault batch does not match the entries being saved.');
    }
    const entryIds = new Set(entries.map((entry) => entry.id));
    if (photos !== undefined) photos = root.CollectionCore.validatePhotos(photos, entryIds);
    const db = await openDatabase();
    const transaction = db.transaction(photos === undefined ? ['entries', 'batches'] : ['entries', 'batches', 'photos'], 'readwrite');
    const done = transactionResult(transaction);
    if (photos !== undefined) await checkPhotoCapacity(transaction, done, entryIds, photos);
    enqueueWrites(transaction, () => {
      const entryStore = transaction.objectStore('entries');
      entries.forEach((entry) => entryStore.put(entry));
      transaction.objectStore('batches').put(batch);
      if (photos !== undefined) replacePhotos(transaction.objectStore('photos'), entryIds, photos);
    });
    await done;
  }

  async function saveEntry(entry, photos) {
    entry = root.CollectionCore.validateEntry(entry);
    if (photos !== undefined) photos = root.CollectionCore.validatePhotos(photos, new Set([entry.id]));
    const db = await openDatabase();
    const transaction = db.transaction(photos === undefined ? ['entries'] : ['entries', 'photos'], 'readwrite');
    const done = transactionResult(transaction);
    if (photos !== undefined) await checkPhotoCapacity(transaction, done, new Set([entry.id]), photos);
    enqueueWrites(transaction, () => {
      transaction.objectStore('entries').put(entry);
      if (photos !== undefined) replacePhotos(transaction.objectStore('photos'), [entry.id], photos);
    });
    await done;
  }

  async function deleteEntry(id) {
    const db = await openDatabase();
    const transaction = db.transaction(['entries', 'batches', 'photos'], 'readwrite');
    const done = transactionResult(transaction);
    const entryStore = transaction.objectStore('entries');
    const batchStore = transaction.objectStore('batches');
    const entry = await requestResult(entryStore.get(id));
    if (!entry) {
      await done;
      return false;
    }
    enqueueWrites(transaction, () => {
      entryStore.delete(id);
      replacePhotos(transaction.objectStore('photos'), [id], []);
    });
    if (entry.batchId) {
      const batch = await requestResult(batchStore.get(entry.batchId));
      if (batch) {
        batch.entryIds = batch.entryIds.filter((entryId) => entryId !== id);
        enqueueWrites(transaction, () => {
          if (batch.entryIds.length) batchStore.put(batch);
          else batchStore.delete(batch.id);
        });
      }
    }
    await done;
    return true;
  }

  async function importBackup(backup, mode) {
    const validated = root.CollectionCore.validateBackup(backup);
    if (mode !== 'merge' && mode !== 'replace') throw new TypeError('Choose merge or replace for backup import.');
    const db = await openDatabase();
    const transaction = db.transaction(['entries', 'batches', 'photos'], 'readwrite');
    const done = transactionResult(transaction);
    const entryStore = transaction.objectStore('entries');
    const batchStore = transaction.objectStore('batches');
    const photoStore = transaction.objectStore('photos');
    let entries;
    let batches;
    if (mode === 'replace') {
      enqueueWrites(transaction, () => {
        entryStore.clear();
        batchStore.clear();
        photoStore.clear();
      });
      entries = validated.entries;
      batches = validated.batches;
    } else {
      const currentEntries = await requestResult(entryStore.getAll());
      const currentBatches = await requestResult(batchStore.getAll());
      const entryMap = new Map(currentEntries.map((entry) => [entry.id, entry]));
      const currentEntryIds = new Set(entryMap.keys());
      const batchMap = new Map(currentBatches.map((batch) => [batch.id, batch]));
      let added = 0;
      const addedIds = new Set();
      validated.entries.forEach((entry) => {
        if (!entryMap.has(entry.id)) {
          entryMap.set(entry.id, entry);
          addedIds.add(entry.id);
          added += 1;
        }
      });
      validated.batches.forEach((batch) => {
        const newMembers = batch.entryIds.filter((id) => addedIds.has(id));
        if (!newMembers.length) return;
        const existing = batchMap.get(batch.id);
        if (existing) {
          existing.entryIds = Array.from(new Set(existing.entryIds.concat(newMembers)));
          batchMap.set(existing.id, existing);
        } else {
          batchMap.set(batch.id, { ...batch, entryIds: newMembers });
        }
      });
      entries = Array.from(entryMap.values());
      batches = Array.from(batchMap.values()).map((batch) => ({
        ...batch,
        entryIds: batch.entryIds.filter((id) => entryMap.has(id))
      })).filter((batch) => batch.entryIds.length);
      const batchIds = new Set(batches.map((batch) => batch.id));
      const batchMembership = new Map();
      batches.forEach((batch) => batch.entryIds.forEach((id) => batchMembership.set(id, batch.id)));
      if (entries.some((entry) => entry.batchId && (!batchIds.has(entry.batchId) || batchMembership.get(entry.id) !== entry.batchId))) {
        transaction.abort();
        await done.catch(() => {});
        throw new TypeError('Existing Vault data contains an invalid entry batch; import was cancelled.');
      }
      const newPhotos = validated.photos.filter((photo) => addedIds.has(photo.entryId));
      if (newPhotos.length) await checkPhotoCapacity(transaction, done, new Set(), newPhotos);
      enqueueWrites(transaction, () => {
        entries.filter((entry) => !currentEntryIds.has(entry.id)).forEach((entry) => entryStore.put(entry));
        batches.forEach((batch) => batchStore.put(batch));
        newPhotos.forEach((photo) => photoStore.put(photo));
      });
      await done;
      return { added, skipped: validated.entries.length - added, total: entries.length };
    }
    enqueueWrites(transaction, () => {
      entries.forEach((entry) => entryStore.put(entry));
      batches.forEach((batch) => batchStore.put(batch));
      validated.photos.forEach((photo) => photoStore.put(photo));
    });
    await done;
    return { added: entries.length, skipped: 0, total: entries.length };
  }

  root.CollectionStore = { getAll, getPhotos, getBackupData, saveBatch, saveEntry, deleteEntry, importBackup };
})(typeof window !== 'undefined' ? window : globalThis);
