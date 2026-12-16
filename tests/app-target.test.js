const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CatalogState = require('../catalog-state.js');
const CollectionCore = require('../collection-core.js');
const BudgetCore = require('../budget-core.js');

function app(savedState, prices = { silver: 42.07, gold: 3000 }) {
  const elements = new Map();
  const classes = () => {
    const values = new Set();
    return {
      add: (...names) => names.forEach(name => values.add(name)),
      remove: (...names) => names.forEach(name => values.delete(name)),
      contains: name => values.has(name),
      toggle(name, force) {
        const enabled = force === undefined ? !values.has(name) : force;
        if (enabled) values.add(name); else values.delete(name);
        return enabled;
      }
    };
  };
  const element = () => ({
    value: '', innerText: '', innerHTML: '', className: '',
    get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); },
    classList: classes(),
    addEventListener() {}, setAttribute() {},
    querySelector() { return element(); },
    firstElementChild: { innerText: '' }
  });
  const get = id => {
    if (!elements.has(id)) {
      const el = element();
      el.id = id;
      elements.set(id, el);
    }
    return elements.get(id);
  };
  get('shp').value = '0.00';
  const local = new Map(savedState ? [['bb_v43_state', savedState]] : []);
  const storage = map => ({
    getItem: key => map.get(key) || null,
    setItem: (key, value) => map.set(key, value)
  });
  const document = {
    getElementById: get,
    querySelector: get,
    querySelectorAll: () => [],
    addEventListener() {},
    body: element(),
    documentElement: element()
  };
  const window = {
    CollectionCore, name: '', addEventListener() {}, dispatchEvent() {},
    getSelection: () => ({ removeAllRanges() {} })
  };
  const context = vm.createContext({
    window, document, CatalogState, CollectionCore, BudgetCore,
    navigator: {}, localStorage: storage(local), sessionStorage: storage(new Map()),
    fetch: async url => ({ ok: true, json: async () => ({ price: url.endsWith('XAG') ? prices.silver : prices.gold }) }),
    MutationObserver: class { observe() {} },
    Event: class {},
    setInterval() {}, setTimeout() {}, clearTimeout() {},
    alert(message) { throw new Error(message); },
    console
  });
  vm.runInContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  context.BB = window.BB;
  vm.runInContext(fs.readFileSync(require.resolve('../app.js'), 'utf8'), context);
  return {
    run: source => vm.runInContext(source, context),
    get,
    saved: () => local.get('bb_v43_state')
  };
}

test('spot offsets track each metal, update budgets, and survive reload', async () => {
  const prices = { silver: 42.07, gold: 3000 };
  const page = app(null, prices);
  await page.run('syncSpot()');
  page.run('aplOff(-5); setM("gold"); aplOff(10); setM("silver")');
  assert.equal(page.get('tgt').value, '39.97');
  prices.silver = 44;
  prices.gold = 3200;
  await page.run('syncSpot()');
  assert.equal(page.get('tgt').value, '41.80');
  assert.equal(page.run('tgt.gold'), 3520);
  assert.match(page.get('lst').innerHTML, /\$41\.80/);

  const restored = app(page.saved(), prices);
  await restored.run('syncSpot()');
  prices.silver = 50;
  prices.gold = 3000;
  await restored.run('syncSpot()');
  assert.equal(restored.get('tgt').value, '47.50');
  assert.equal(restored.run('tgt.gold'), 3300);
});

test('manual entry stays fixed, while blur alone preserves tracking', async () => {
  const prices = { silver: 42.07, gold: 3000 };
  const page = app(null, prices);
  await page.run('syncSpot()');
  page.run('aplOff(-5); nrmUsd($("tgt"))');
  prices.silver = 44;
  await page.run('syncSpot()');
  assert.equal(page.get('tgt').value, '41.80');
  page.get('tgt').value = '40';
  page.run('updateBudgetInput($("tgt")); nrmUsd($("tgt"))');
  prices.silver = 50;
  await page.run('syncSpot()');
  assert.equal(page.get('tgt').value, '40.00');
  page.run('useSpot()');
  prices.silver = 55;
  await page.run('syncSpot()');
  assert.equal(page.get('tgt').value, '55.00');
});

test('open auction calculator follows updated spot and budget without losing the bid', async () => {
  const prices = { silver: 42.07, gold: 3000 };
  const page = app(null, prices);
  await page.run('syncSpot()');
  page.run('aplOff(-5); opnCalc(3, 0)');
  page.get('aprc').value = '39';
  page.run('refreshOpenCalc()');
  prices.silver = 44;
  await page.run('syncSpot()');
  assert.equal(page.get('aprc').value, '39');
  assert.equal(page.get('calc-melt-budget').textContent, '$44.00 / $41.80');
  assert.match(page.get('cres').innerHTML, /Under by \$2\.80/);
});

test('open basket refreshes its combined budget when spot changes', async () => {
  const prices = { silver: 42.07, gold: 3000 };
  const page = app(null, prices);
  await page.run('syncSpot()');
  page.run('aplOff(-5); addBsk(lKey(12)); opnBsk()');
  prices.silver = 44;
  await page.run('syncSpot()');
  assert.match(page.get('mlst').innerHTML, /Combined Budget Bid:<\/span><b class="pos">\$41\.80/);
});

test('legacy custom targets remain fixed without a saved offset', async () => {
  const prices = { silver: 42.07, gold: 3000 };
  const page = app(null, prices);
  await page.run('syncSpot()');
  page.get('tgt').value = '40';
  page.run('updateBudgetInput($("tgt"))');
  const legacy = JSON.parse(page.saved());
  delete legacy.targetOffsets;
  const restored = app(JSON.stringify(legacy), prices);
  prices.silver = 50;
  await restored.run('syncSpot()');
  assert.equal(restored.get('tgt').value, '40.00');
});

test('saved cash-back settings do not affect budgets or discard basket data', async () => {
  const page = app();
  await page.run('syncSpot()');
  page.run('addBsk(lKey(12))');
  const legacy = JSON.parse(page.saved());
  legacy.cbOn = 1;
  legacy.cbPct = 5;
  const restored = app(JSON.stringify(legacy));
  await restored.run('syncSpot()');
  assert.equal(restored.run('calcBsk().netBid'), 42.07);
  assert.equal(restored.run('calcBsk().n'), 1);
  const saved = JSON.parse(restored.saved());
  assert.equal(Object.hasOwn(saved, 'cbOn'), false);
  assert.equal(Object.hasOwn(saved, 'cbPct'), false);
});

test('jumping to a world item opens its country and preserves settings and basket', async () => {
  const page = app();
  await page.run('syncSpot()');
  page.run('addBsk(lKey(12)); jumpToItem("metals-gold-1-10-ozt-amer-gold-eagle-buffalo")');
  assert.equal(page.run('curM'), 'gold');
  assert.equal(page.run('calcBsk().n'), 1);
  page.run('jumpToItem("metals-silver-1-ozt-kangaroo")');
  assert.equal(page.run('curM'), 'silver');
  assert.equal(page.run('lKey(selI)'), 'metals-silver-1-ozt-kangaroo');
  assert.equal(page.run('[...openWorldCountries].some(key => key.endsWith("-AU"))'), true);
  assert.match(page.get('lst').innerHTML, /id="catalog-metals-silver-1-ozt-kangaroo" class="ritem sel/);
  assert.equal(page.run('calcBsk().n'), 1);
});
