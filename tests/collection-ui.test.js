const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../collection-core.js');

function harness() {
  let now = Date.parse('2026-01-01T00:00:00Z');
  let nextId = 0;
  const timers = new Map();
  const classes = new Set(['op', 'pc-chrome']);
  const element = () => ({
    listeners: new Map(),
    classList: {
      contains: name => classes.has(name),
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      toggle() {}
    },
    addEventListener(type, listener) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(listener);
    },
    async dispatch(type, event = {}) {
      await Promise.all((this.listeners.get(type) || []).map(listener => listener(event)));
    },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  });
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const document = {
    hidden: false,
    getElementById: get,
    querySelector: get,
    querySelectorAll: () => [],
    addEventListener() {},
    documentElement: element()
  };
  const saved = [];
  const shown = [];
  const errors = [];
  const local = new Map();
  const listeners = new Map();
  const states = [{ original: 'preserved' }];
  let stateIndex = 0;
  const history = {
    get state() { return states[stateIndex]; },
    pushState(state) { states.splice(++stateIndex, states.length, state); },
    replaceState(state) { states[stateIndex] = state; },
    back() { this.go(-1); },
    go(delta) {
      const next = stateIndex + delta;
      if (next < 0 || next >= states.length) return;
      stateIndex = next;
      for (const listener of listeners.get('popstate') || []) listener({ state: this.state });
    }
  };
  const window = {
    CollectionCore: core,
    CollectionPhoto: { getPhotos() { return undefined; } },
    CollectionStore: { async saveBatch(entries, batch) { saved.push({ entries, batch }); } },
    CollectionLock: { saved: () => null },
    crypto: { randomUUID: () => String(++nextId) },
    history,
    confirm: () => true,
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    bindHold(target, callback) { target.addEventListener('hold', callback); },
    getCollectionItemShapes: entry => entry.shapes || [],
    renderCollectionShapes: shapes => shapes.map(shape => `<i>${shape}</i>`).join(''),
    shwM(title) { shown.push(title); },
    localStorage: {
      getItem(key) { return local.get(key) || null; },
      setItem(key, value) { local.set(key, value); }
    }
  };
  class ClockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const context = vm.createContext({
    window, document, Date: ClockDate, console: { ...console, error: (...args) => errors.push(args) }, lpF: false,
    setTimeout(fn, delay) { const id = ++nextId; timers.set(id, { fn, at: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); }
  });
  let source = fs.readFileSync(require.resolve('../collection-ui.js'), 'utf8');
  source = source.replace('})(window);', `window.testHooks = {
    setEntries(value) { entries = value; },
    setLock(value) { lockEnabled = value; },
    unlock: startLockSession,
    activity: noteVaultActivity,
    getDeadline() { return unlockedUntil; },
    photoChange: noteVaultChange,
    reminder: backupReminderMarkup,
    exportStarted() { noteExportStarted(getBackupReminder().change); },
    getChange() { return getBackupReminder().change; },
    finishExport: noteExportStarted,
    save: saveRecord,
    show,
    entryCard,
    detailsMarkup,
    categoryShapeIndex,
    categoryShapeIcons,
    breakdownNodeMarkup,
    loadEntryThumbnail,
    navigateToEntry,
    writeItemHistory,
    leaveItemHistory,
    getHistoryView() { return historyView; },
    setNavigationHandlers(detail, photo, overview) {
      openEntry = detail;
      openPhoto = photo;
      returnToOwnedItem = overview;
    },
    getThumbnailGeneration() { return thumbnailGeneration; },
    stopEntryThumbnails,
    setValuationRows(rows) { valuationRows = new Map(rows.map(row => [row.id, row])); },
    skipOverview() { renderOverview = async () => {}; }
  }; })(window);`);
  vm.runInContext(source, context);
  return {
    hooks: window.testHooks, saved, shown, errors, document, classes, get, store: window.CollectionStore, window, history,
    advance(ms) {
      now += ms;
      for (const [id, timer] of [...timers]) {
        if (timer.at <= now) { timers.delete(id); timer.fn(); }
      }
    }
  };
}

test('Vault header displays each owned shape in its own metal color', () => {
  const app = harness();
  app.hooks.setEntries([
    { metal: 'silver', shapes: ['round'] },
    { metal: 'silver', shapes: ['round'] },
    { metal: 'gold', shapes: ['round', 'bar'] }
  ]);
  app.hooks.show('Vault', '3 entries', '');
  assert.match(app.shown[0], /pc-item-icons is-ag"><i>round<\/i><\/span>/);
  assert.match(app.shown[0], /pc-item-icons is-au"><i>round<\/i><i>bar<\/i><\/span>/);
});

test('category icons reflect only shapes in each matching metal, type and variant', () => {
  const app = harness();
  app.hooks.setEntries([
    { metal: 'silver', category: 'Bullion', type: 'Round', variant: 'A', name: 'Round', fineOztPerPiece: 1, shapes: ['round'] },
    { metal: 'silver', category: 'Bullion', type: 'Bar', variant: '', name: 'Bar', fineOztPerPiece: 1, shapes: ['bar'] },
    { metal: 'gold', category: 'Bullion', type: 'Round', variant: 'A', name: 'Round', fineOztPerPiece: 1, shapes: ['bar'] },
    { metal: 'silver', category: '', type: 'U.S. Buffalo Nickel', variant: '', name: 'Nickel', fineOztPerPiece: 0, shapes: ['round'] }
  ]);
  const index = app.hooks.categoryShapeIndex();
  const icons = filter => app.hooks.categoryShapeIcons(index, filter);
  assert.match(icons({ metal: 'silver', category: 'Bullion' }), /<i>round<\/i><i>bar<\/i>/);
  assert.match(icons({ metal: 'silver', category: 'Bullion', type: 'Round', hasVariant: true, variant: 'A' }), /<i>round<\/i>/);
  assert.doesNotMatch(icons({ metal: 'silver', category: 'Bullion', type: 'Round' }), /<i>bar<\/i>/);
  assert.match(icons({ metal: 'gold', category: 'Bullion' }), /is-au"[^>]*><i>bar<\/i>/);
  assert.match(icons({ metal: 'other', category: 'Uncategorized' }), /is-other"[^>]*><i>round<\/i>/);
});

test('category rows group their label with form counts and total fine weight', () => {
  const app = harness();
  app.hooks.setEntries([
    { metal: 'silver', category: 'Bullion', type: 'Round', variant: '', name: 'Round', fineOztPerPiece: 1, shapes: ['round'] }
  ]);
  const node = {
    label: 'Bullion', formCounts: { roll: 1, loose: 2 }, fineOzt: 12.3456,
    entries: 3, melt: 100, cost: 90, retailValue: 110, retailEntries: 3,
    automaticRetailEntries: 0, children: []
  };
  const index = app.hooks.categoryShapeIndex();
  const markup = app.hooks.breakdownNodeMarkup(node, 0, 'silver', null, null, index);
  assert.match(markup, /pc-category-icons[^>]*><i>round<\/i><\/span><span class="pc-category-text"><span class="pc-category-label">Bullion<\/span><small>1 roll - 2 loose · 12\.3456 ozt fine<\/small><\/span>/);
  const tiny = app.hooks.breakdownNodeMarkup({ ...node, fineOzt: 0.00001 }, 0, 'silver', null, null, index);
  assert.match(tiny, /&lt;0\.0001 ozt fine/);
  const zero = app.hooks.breakdownNodeMarkup({ ...node, fineOzt: 0 }, 0, 'silver', null, null, index);
  assert.match(zero, /0\.0000 ozt fine/);
});

test('browser history returns photo to item to list and protects an unsaved edit', async () => {
  const app = harness();
  const visits = [];
  app.hooks.setNavigationHandlers(
    async id => { visits.push(`detail:${id}`); },
    async (id, side) => { visits.push(`photo:${id}:${side}`); },
    async id => { visits.push(`list:${id}`); }
  );
  await app.hooks.navigateToEntry('one');
  await app.hooks.navigateToEntry('two');
  app.hooks.writeItemHistory({ view: 'photo', id: 'two', side: 'front' });
  app.history.back();
  app.history.back();
  assert.deepEqual(visits, ['detail:one', 'detail:two', 'detail:two', 'list:two']);
  assert.equal(app.history.state.original, 'preserved');
  app.history.go(1);
  app.history.go(1);
  assert.deepEqual(visits.slice(-2), ['detail:two', 'photo:two:front']);
  app.history.back();
  app.hooks.writeItemHistory({ view: 'form', id: 'two' }, true);
  app.get('mlst').querySelector = selector => selector === '[data-pc-form]' ? {} : null;
  app.window.confirm = () => false;
  app.history.back();
  assert.equal(app.history.state.bbVaultNavigation.view, 'form');
  assert.equal(app.hooks.getHistoryView().view, 'form');
  app.window.confirm = () => true;
  app.history.back();
  assert.equal(visits.at(-1), 'list:two');
});

test('owned-item thumbnails prefer front, fall back to back, and ignore stale results', async () => {
  const app = harness();
  const image = { hidden: true, hasAttribute(name) { return name === 'src' && !!this.src; } };
  const icons = { hidden: false };
  const message = { hidden: true, textContent: '' };
  const card = {
    dataset: { id: 'one' }, isConnected: true,
    querySelector(selector) { return selector === '[data-pc-entry-icons]' ? icons : image; },
    closest() { return { querySelector() { return message; } }; }
  };
  app.store.getPhotos = async () => [{ side: 'back', data: 'back' }, { side: 'front', data: 'front' }];
  await app.hooks.loadEntryThumbnail(card, app.hooks.getThumbnailGeneration());
  assert.equal(image.src, 'front');
  assert.equal(image.hidden, false);
  assert.equal(icons.hidden, true);
  image.onerror();
  assert.equal(image.hidden, true);
  assert.equal(icons.hidden, false);
  assert.match(message.textContent, /could not be displayed/);
  assert.equal(app.errors.length, 1);
  message.hidden = true;
  delete image.src;
  image.hidden = true;
  app.store.getPhotos = async () => [{ side: 'back', data: 'back' }];
  await app.hooks.loadEntryThumbnail(card, app.hooks.getThumbnailGeneration());
  assert.equal(image.src, 'back');
  assert.equal(icons.hidden, true);
  delete image.src;
  image.hidden = true;
  icons.hidden = false;
  app.store.getPhotos = async () => [];
  await app.hooks.loadEntryThumbnail(card, app.hooks.getThumbnailGeneration());
  assert.equal(image.hidden, true);
  assert.equal(image.src, undefined);
  assert.equal(icons.hidden, false);
  app.store.getPhotos = async () => { throw new Error('Storage unavailable'); };
  await app.hooks.loadEntryThumbnail(card, app.hooks.getThumbnailGeneration());
  assert.match(message.textContent, /Storage unavailable/);
  assert.equal(message.hidden, false);
  let resolve;
  app.store.getPhotos = () => new Promise(done => { resolve = done; });
  const pending = app.hooks.loadEntryThumbnail(card, app.hooks.getThumbnailGeneration());
  app.hooks.stopEntryThumbnails();
  resolve([{ side: 'front', data: 'stale' }]);
  await pending;
  assert.equal(image.src, undefined);
  assert.equal(image.hidden, true);
});

test('item details place purchase information immediately before photos and keep value classes', () => {
  const app = harness();
  const entry = {
    id: 'one', name: 'Silver coin', metal: 'silver', category: '', type: '', variant: '',
    form: 'loose', quantity: 1, unitsPerPackage: 1, fineOztPerPiece: 1,
    grossOztPerPiece: null, purchaseCostPerUnit: 40, purchaseDate: '', collectorValuePerUnit: 50,
    packageCondition: 'unknown', condition: '', description: '', issuer: '', serial: '', toning: '',
    assay: { issuer: '', serial: '' }, grading: { service: '', grade: '', labelId: '' },
    batchId: null, createdAt: '2025-01-15T00:00:00.000Z'
  };
  const row = { id: 'one', melt: 35, fineOzt: 1, cost: 40, retailValue: 50, retailLow: 50, retailHigh: 50, retailSource: 'manual' };
  app.hooks.setEntries([entry]);
  app.hooks.setValuationRows([row]);
  const details = app.hooks.detailsMarkup(entry, row, [{ side: 'front', data: 'photo' }]);
  assert.ok(details.indexOf('Notes') < details.indexOf('Purchase &amp; retail'));
  assert.ok(details.indexOf('Purchase &amp; retail') < details.indexOf('>Photos</div>'));
  assert.match(details, /<span>Current melt<\/span>/);
  assert.match(details, /<span>Purchase cost<\/span>/);
  const card = app.hooks.entryCard(entry);
  assert.match(card, /pc-entry-thumbnail/);
  assert.match(card, /pc-entry-melt/);
  assert.match(card, /pc-entry-cost/);
  assert.match(card, /pc-entry-retail is-ahead/);
});

test('photo backup reminder appears after the first photo and again after later changes', () => {
  const app = harness();
  assert.equal(app.hooks.reminder(), '');
  app.hooks.exportStarted();
  app.hooks.photoChange(true);
  assert.match(app.hooks.reminder(), /Export backup/);
  app.hooks.exportStarted();
  assert.equal(app.hooks.reminder(), '');
  app.hooks.photoChange(false);
  app.advance(7 * 24 * 60 * 60 * 1000 - 1);
  assert.equal(app.hooks.reminder(), '');
  app.advance(1);
  assert.match(app.hooks.reminder(), /Export backup/);
});

test('a change made during export remains marked for a later reminder', () => {
  const app = harness();
  app.hooks.photoChange(true);
  const snapshot = app.hooks.getChange();
  app.hooks.photoChange(false);
  app.hooks.finishExport(snapshot);
  app.advance(7 * 24 * 60 * 60 * 1000);
  assert.match(app.hooks.reminder(), /Export backup/);
});

test('GSR does not open Vault on tap, hold or keyboard; the Vault button does', async () => {
  const app = harness();
  app.hooks.skipOverview();
  const gsr = app.get('.gsr');
  await gsr.dispatch('click');
  await gsr.dispatch('hold');
  await gsr.dispatch('keydown', { key: 'Enter', preventDefault() {} });
  assert.equal(app.shown.length, 0);
  await app.get('vault').dispatch('click');
  assert.equal(app.shown.length, 1);
  assert.match(app.shown[0], /Vault/);
});

test('duplicate creates a new independent entry and batch without changing its source', async () => {
  const app = harness();
  const original = core.validateEntry({
    id: 'original', batchId: null, catalogItemId: null, name: 'Silver bar', metal: 'silver',
    category: 'Silver Bars', type: 'Bar', variant: '', year: '', form: 'assay-card',
    quantity: 1, unitsPerPackage: 1, fineOztPerPiece: 1, grossOztPerPiece: null, fineness: null,
    purchaseCostPerUnit: 45, purchaseDate: '2025-01-15', condition: 'Unknown', sealed: true,
    packageCondition: 'intact', collectorValuePerUnit: 50, collectorValueSource: null,
    collectorValueAsOf: null, description: 'Note', issuer: 'Mint', serial: 'A1', toning: '',
    assay: { issuer: 'Mint', serial: 'B1' }, grading: { service: '', grade: '', labelId: '' },
    createdAt: '2025-01-15T00:00:00.000Z', updatedAt: '2025-01-15T00:00:00.000Z'
  });
  app.hooks.setEntries([original]);
  app.hooks.skipOverview();
  const values = {
    form: 'assay-card', quantity: '1', unitsPerPackage: '1', collectorValuePerUnit: '50',
    retailPremiumPct: '', retailFloorPerPiece: '', retailLowPct: '', retailHighPct: '',
    packageCondition: 'intact', weightBasis: 'fine', weightUnit: 'ozt', weightPerPiece: '1',
    fineness: '', serial: 'A2', issuer: 'Mint', year: '', metal: 'silver', catalogItemId: '',
    name: 'Silver bar', category: 'Silver Bars', type: 'Bar', variant: '',
    purchaseCostPerUnit: '45', purchaseDate: '2025-01-15', condition: 'Unknown',
    collectorValueSource: '', collectorValueAsOf: '', description: 'Note', toning: '',
    assayIssuer: 'Mint', assaySerial: 'B1'
  };
  const form = {
    dataset: { pcForm: 'duplicate', entryId: original.id, pcCustomWeight: 'true' },
    elements: { namedItem(name) { const key = name.replace(/-0$/, ''); return key in values ? { value: values[key], dataset: {} } : null; } },
    querySelector() { return null; }
  };
  await app.hooks.save(form);
  assert.equal(app.saved.length, 1);
  const { entries, batch } = app.saved[0];
  assert.equal(entries.length, 1);
  assert.notEqual(entries[0].id, original.id);
  assert.equal(entries[0].batchId, batch.id);
  assert.equal(batch.entryIds[0], entries[0].id);
  assert.equal(entries[0].serial, 'A2');
  assert.equal(entries[0].assay.serial, 'B1');
  assert.equal(original.serial, 'A1');
  assert.equal(original.batchId, null);
});

test('active Vault interaction renews the deadline but hidden or inactive use does not', () => {
  const app = harness();
  app.hooks.setLock(true);
  app.hooks.unlock();
  const first = app.hooks.getDeadline();
  app.advance(240000);
  app.hooks.activity({ isTrusted: true });
  assert.equal(app.hooks.getDeadline(), first + 240000);
  app.advance(120000);
  assert.notEqual(app.hooks.getDeadline(), 0);
  app.document.hidden = true;
  app.hooks.activity({ isTrusted: true });
  app.classes.delete('op');
  app.advance(180001);
  assert.equal(app.hooks.getDeadline(), 0);
});
