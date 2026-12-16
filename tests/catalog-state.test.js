const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CatalogState = require('../catalog-state.js');

function catalog() {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  return context.window.BB.ch2;
}

test('searches names and descriptions across both metals without changing catalog IDs', () => {
  const index = CatalogState.indexCatalog(catalog().cat);
  const eagles = CatalogState.searchCatalog(index, '  EAGLE  ');
  assert.ok(eagles.some(entry => entry.m === 'silver' && /Silver Eagle/.test(entry.it[0])));
  assert.ok(eagles.some(entry => entry.m === 'gold' && /Gold Eagle/.test(entry.it[0])));
  assert.ok(CatalogState.searchCatalog(index, 'mercury dime').some(entry => /U.S. Dime/.test(entry.it[0])));
  const canadianGold = CatalogState.searchCatalog(index, 'gold canada');
  assert.ok(canadianGold.length > 0);
  assert.ok(canadianGold.every(entry => entry.m === 'gold'));
  assert.equal(CatalogState.searchCatalog(index, '   ').length, 0);
  assert.equal(CatalogState.searchCatalog(index, 'no-such-item').length, 0);
  assert.ok(eagles.every(entry => index.get(entry.id).it === entry.it));
});

test('chooses collection shapes from the most specific available classification', () => {
  const mixed = { name: '1/10 ozt Bar / Round', type: '1/10 ozt Bar / Round' };
  assert.deepEqual(CatalogState.collectionItemShapes({ ...mixed, variant: 'Round' }), ['round']);
  assert.deepEqual(CatalogState.collectionItemShapes({ ...mixed, variant: 'Poured Bar' }), ['bar']);
  assert.deepEqual(CatalogState.collectionItemShapes({ ...mixed, variant: 'Poured' }), ['bar']);
  assert.deepEqual(CatalogState.collectionItemShapes(mixed), ['round', 'bar']);
  assert.deepEqual(CatalogState.collectionItemShapes({ name: 'Struck Round' }), ['round']);
  assert.deepEqual(CatalogState.collectionItemShapes({ variant: 'Struck', type: 'Round', name: 'Gold round' }), ['round']);
  assert.deepEqual(CatalogState.collectionItemShapes({ variant: 'Struck', type: 'Gold Bar', name: 'Gold bar' }), ['bar']);
  assert.deepEqual(CatalogState.collectionItemShapes({ name: 'Custom bullion', type: 'Bullion - Poured' }), ['bar']);
  assert.deepEqual(CatalogState.collectionItemShapes({ name: 'Holding' }, 'Gold Assay Bar'), ['bar']);
  assert.deepEqual(CatalogState.collectionItemShapes({ name: 'Silver Eagle' }), ['round']);
});

test('groups world silver by country and nominal weight without changing original indices', () => {
  const { cat } = catalog();
  const items = cat.silver[0].find((group) => group.g === 'World Sovereign').i;
  const originalIds = items.map((item) => item.catalogId);
  const countries = CatalogState.groupWorldCountries(items);
  const mexico = countries.find((country) => country.code === 'MX');
  assert.deepEqual(mexico.items.map(({ weight }) => weight), [.05, .1, .25, .5, 1, 2, 5]);
  const china = countries.find((country) => country.code === 'CN');
  assert.deepEqual(china.items.map(({ item }) => item.catalogId), [
    'metals-silver-30g-silver-panda', 'ag-cn-dragon-30',
    'metals-silver-1-ozt-silver-panda', 'ag-cn-dragon-1'
  ]);
  const canada = countries.find((country) => country.code === 'CA');
  assert.equal(canada.items[0].item.catalogId, 'metals-silver-80-silver-dollar');
  const rows = countries.flatMap((country) => country.items);
  assert.equal(rows.length, items.length);
  assert.equal(new Set(rows.map(({ index }) => index)).size, items.length);
  rows.forEach(({ item, index }) => assert.equal(item.catalogId, originalIds[index]));
  assert.deepEqual(items.map((item) => item.catalogId), originalIds);
});

test('groups gold bullion and historical coins by country and weight without moving catalog items', () => {
  const { cat } = catalog();
  for (const name of ['World Bullion Coins', 'World Fractional & Historical Gold']) {
    const items = cat.gold[0].find((group) => group.g === name).i;
    const ids = items.map((item) => item.catalogId);
    const countries = CatalogState.groupWorldCountries(items);
    const rows = countries.flatMap((country) => country.items);
    assert.equal(rows.length, items.length);
    assert.equal(new Set(rows.map(({ index }) => index)).size, items.length);
    rows.forEach(({ item, index }) => assert.equal(item.catalogId, ids[index]));
    for (const country of countries) {
      for (let i = 1; i < country.items.length; i++) {
        assert.ok(country.items[i - 1].weight <= country.items[i].weight);
      }
    }
    if (name === 'World Bullion Coins') {
      const china = countries.find((country) => country.code === 'CN');
      assert.deepEqual(china.items.map(({ item }) => item[2]), ['g:1', 'g:3', 'g:8', 'g:15', 'g:30']);
    } else {
      assert.equal(countries.find((country) => country.code === 'SF').name, 'Swiss / French');
    }
    assert.deepEqual(items.map((item) => item.catalogId), ids);
  }
});

test('migrates basket, quantities, lots and selected item from the original catalog order', () => {
  const { cat, legacyIds } = catalog();
  const index = CatalogState.indexCatalog(cat);
  const legacy = {
    curM: 'silver', curS: 0, selI: 10,
    bsk: { 'silver-0-19': 1, 'silver-0-10': 1, 'gold-0-0': 1 },
    qtyM: { 'silver-0-19': 4, 'silver-0-10': 2, 'gold-0-0': 3 },
    lotM: { 'silver-0-19': 40, 'silver-0-10': 25 },
    shp: '4.00'
  };
  const migrated = CatalogState.migrate(legacy, legacyIds, index);
  assert.equal(migrated.migrated, true);
  assert.equal(migrated.state.selectedId, 'metals-silver-1-ozt-kangaroo');
  assert.equal(migrated.state.qtyM['metals-silver-u-s-buffalo-nickel'], 4);
  assert.equal(migrated.state.lotM['metals-silver-1-ozt-kangaroo'], 25);
  assert.equal(migrated.state.bsk['metals-gold-1-10-ozt-amer-gold-eagle-buffalo'], 1);
  assert.equal(migrated.state.shp, '4.00');
  assert.equal(legacy.selI, 10);

  cat.silver[0].reverse();
  const restored = CatalogState.migrate(migrated.state, legacyIds, CatalogState.indexCatalog(cat));
  assert.equal(restored.migrated, false);
  assert.equal(restored.state.selectedId, 'metals-silver-1-ozt-kangaroo');
  assert.equal(restored.state.qtyM['metals-silver-u-s-buffalo-nickel'], 4);
});

test('refuses unresolved or duplicate IDs instead of losing saved basket data', () => {
  const { cat, legacyIds } = catalog();
  const index = CatalogState.indexCatalog(cat);
  const state = { curM: 'silver', curS: 0, selI: 0, bsk: { 'silver-0-999': 1 } };
  assert.throws(() => CatalogState.migrate(state, legacyIds, index), /Cannot migrate/);
  assert.deepEqual(state.bsk, { 'silver-0-999': 1 });
  assert.throws(() => CatalogState.migrate({ ...state, stateVersion: 3 }, legacyIds, index), /Unsupported/);
  cat.silver[0][0].i[1].catalogId = cat.silver[0][0].i[0].catalogId;
  assert.throws(() => CatalogState.indexCatalog(cat), /duplicate/);
});
