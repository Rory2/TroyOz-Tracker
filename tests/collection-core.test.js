const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CollectionCore = require('../collection-core.js');

const entry = (overrides = {}) => ({
  id: 'entry-1',
  batchId: null,
  catalogItemId: 'metals-silver-us-dime',
  name: 'U.S. Dime',
  metal: 'silver',
  category: 'U.S. 90% Silver Coins',
  form: 'roll',
  quantity: 2,
  unitsPerPackage: 50,
  fineOztPerPiece: 0.0714285714,
  purchaseCostPerUnit: 120,
  purchaseDate: '2025-01-15',
  condition: 'Circulated',
  sealed: true,
  packageCondition: 'intact',
  collectorValuePerUnit: 140,
  collectorValueSource: 'Estimate',
  collectorValueAsOf: '2025-01-15',
  description: '',
  assay: { issuer: '', serial: '' },
  grading: { service: '', grade: '', labelId: '' },
  createdAt: '2025-01-15T12:00:00.000Z',
  updatedAt: '2025-01-15T12:00:00.000Z',
  ...overrides
});

test('values packages using current spot and independent cost and retail values', () => {
  const result = CollectionCore.calculateHoldings([entry()], { silver: 30, gold: 2000 });
  assert.equal(result.rows[0].itemCount, 100);
  assert.ok(Math.abs(result.rows[0].fineOzt - 7.14285714) < 1e-8);
  assert.ok(Math.abs(result.rows[0].melt - 214.2857142) < 1e-7);
  assert.equal(result.rows[0].cost, 240);
  assert.equal(result.rows[0].retailValue, 280);
  assert.equal(result.totals.silver.entries, 2);
  assert.equal(result.totals.silver.pieces, 100);
  assert.equal(result.totals.silver.retailValue, 280);
});

test('uses recorded fineness with gross weight and parses catalog fineness labels', () => {
  const result = CollectionCore.calculateHoldings([
    entry({ form: 'loose', quantity: 1, unitsPerPackage: 1, fineOztPerPiece: 0.9, fineness: 0.9, grossOztPerPiece: 1, sealed: false, packageCondition: 'unknown' })
  ], { silver: 30, gold: 2000 });
  assert.equal(result.rows[0].fineOzt, 0.9);
  assert.equal(result.rows[0].melt, 27);
  assert.equal(CollectionCore.parseFineness('Variant|90% (.900) Fine'), 0.9);
  assert.equal(CollectionCore.parseFineness('Variant|22k (.9167) Fine'), 0.9167);
  assert.equal(CollectionCore.parseFineness('Variant|No fineness'), null);
});

test('supplies contextual catalog types and variants without mixing families', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync('bb-database.js', 'utf8'), context);
  const catalog = context.window.BB.ch2.cat;
  const dimes = CollectionCore.catalogClassifications(catalog, 'silver', 'U.S. 90% Silver Coins', 'U.S. Dime');
  assert.ok(dimes.types.includes('U.S. Dime'));
  assert.ok(dimes.variants.includes('Mercury'));
  assert.ok(!dimes.variants.includes('Standing Liberty'));
  const bars = CollectionCore.catalogClassifications(catalog, 'silver', 'Full Troy Ounce & Heavy Bars', 'Struck Bar');
  assert.ok(bars.types.includes('Poured Bar'));
  assert.ok(bars.variants.includes('Asahi'));
  assert.equal(CollectionCore.catalogClassifications(catalog, 'gold', 'U.S. 90% Silver Coins', 'U.S. Dime').types.length, 0);
  assert.deepEqual(CollectionCore.catalogClassifications(catalog, 'gold', 'Current U.S. Bullion Coins', '1/10 ozt Amer. Gold Eagle / Buffalo').variants, ['American Gold Eagle']);
});

test('splits loose pieces into independently editable records and preserves backup details', () => {
  const base = entry({ form: 'loose', quantity: 2, unitsPerPackage: 1, sealed: false, packageCondition: 'unknown', batchId: 'batch-1' });
  let next = 0;
  const pieces = CollectionCore.splitLooseEntry(base, [{ serial: 'A', toning: 'Toned' }, { serial: 'B', toning: '' }], () => `piece-${++next}`);
  assert.deepEqual(pieces.map((piece) => [piece.id, piece.quantity, piece.serial, piece.toning]), [['piece-1', 1, 'A', 'Toned'], ['piece-2', 1, 'B', '']]);
  const backup = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: CollectionCore.VERSION, entries: pieces, batches: [{ id: 'batch-1', createdAt: base.createdAt, entryIds: pieces.map((piece) => piece.id) }] });
  assert.equal(backup.entries[0].toning, 'Toned');
  const result = CollectionCore.calculateHoldings(pieces, { silver: 30, gold: 2000 });
  assert.equal(result.totals.silver.pieces, 2);
  assert.equal(result.totals.silver.cost, 240);
  assert.throws(() => CollectionCore.splitLooseEntry(base, [{ serial: 'A', toning: '' }], () => 'x'), /one individual details row/);
  assert.throws(() => CollectionCore.validateEntry({ ...base, serial: 'x'.repeat(161) }), /serial details/);
  assert.equal(CollectionCore.validateEntry(entry()).serial, undefined);
});

test('lists Buffalo nickels at face value without a fictional market estimate', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync('bb-database.js', 'utf8'), context);
  const silverCoins = context.window.BB.ch2.cat.silver[0];
  const nickel = silverCoins.flatMap((group) => group.i).find((item) => item[0] === 'U.S. Buffalo Nickel');
  assert.equal(nickel[2], 0.05);
  assert.equal(nickel[3], 0);
  assert.equal(nickel[4], null);
  assert.equal(nickel[5].find((lot) => lot[1] === 'Roll of 40')[0], 40);
  assert.equal(CollectionCore.parseFineness(nickel[1]), null);
  const result = CollectionCore.calculateHoldings([entry({ name: nickel[0], fineOztPerPiece: nickel[3], quantity: 1, unitsPerPackage: 40 })], { silver: 30, gold: 2000 });
  assert.equal(result.totals.silver.fineOzt, 0);
  assert.equal(result.totals.silver.pieces, 40);
});

test('converts custom gram weights to troy ounces and rejects unknown units', () => {
  assert.equal(CollectionCore.weightToOzt(31.1034768, 'g'), 1);
  assert.equal(CollectionCore.weightToOzt(1, 'ozt'), 1);
  assert.throws(() => CollectionCore.weightToOzt(1, 'oz'), /unit must be ozt or g/);
});

test('accepts gross weights with up to five decimal places', () => {
  assert.equal(CollectionCore.parseGrossWeight('0.00001'), 0.00001);
  assert.equal(CollectionCore.parseGrossWeight('1.'), 1);
  assert.throws(() => CollectionCore.parseGrossWeight('0.000001'), /five decimal places/);
  assert.throws(() => CollectionCore.parseGrossWeight('-1'), /non-negative number/);
});

test('aggregates family, type, and variant breakdowns while retaining legacy entries', () => {
  const result = CollectionCore.calculateHoldings([
    entry({ id: 'mercury', category: 'U.S. 90% Silver Coins', variant: 'Mercury', quantity: 11, unitsPerPackage: 1 }),
    entry({ id: 'roosevelt', category: 'U.S. 90% Silver Coins', variant: 'Roosevelt', form: 'loose', quantity: 5, unitsPerPackage: 1, sealed: false, packageCondition: 'unknown' }),
    entry({ id: 'legacy', category: 'U.S. 90% Silver Coins', quantity: 1, unitsPerPackage: 1 })
  ], { silver: 30, gold: 2000 });
  const family = result.breakdown.silver[0];
  const dimes = family.children.find((node) => node.label === 'U.S. Dime');
  const mercury = dimes.children.find((node) => node.label === 'Mercury');
  const roosevelt = dimes.children.find((node) => node.label === 'Roosevelt');
  const unspecified = dimes.children.find((node) => node.label === 'Unspecified variant');
  assert.equal(family.pieces, 17);
  assert.equal(dimes.pieces, 17);
  assert.equal(mercury.pieces, 11);
  assert.equal(roosevelt.pieces, 5);
  assert.equal(unspecified.pieces, 1);
  assert.equal(unspecified.unclassified, true);
  assert.deepEqual(dimes.formCounts, { roll: 12, loose: 5 });
  assert.equal(CollectionCore.validateEntry(entry()).type, '');
  assert.equal(CollectionCore.validateEntry(entry()).variant, '');
});

test('matches collection filters by metal, category, type, and specified or unclassified variant', () => {
  const entries = [
    entry({ id: 'kangaroo-2024', name: 'Kangaroo', category: 'World Sovereign & Junk Silver', type: 'Kangaroo', variant: '2024' }),
    entry({ id: 'kangaroo-2025', name: 'Kangaroo', category: 'World Sovereign & Junk Silver', type: 'Kangaroo', variant: '2025' }),
    entry({ id: 'legacy', name: 'Legacy coin', category: '', type: '', variant: '' }),
    entry({ id: 'gold', metal: 'gold', category: 'Gold bullion', type: 'Kangaroo', variant: '2024' })
  ];
  const matchingIds = (filter) => entries
    .filter((item) => CollectionCore.matchesCollectionFilter(item, filter))
    .map((item) => item.id);

  assert.deepEqual(matchingIds({ metal: 'silver' }), ['kangaroo-2024', 'kangaroo-2025', 'legacy']);
  assert.deepEqual(matchingIds({ metal: 'silver', category: 'World Sovereign & Junk Silver' }), ['kangaroo-2024', 'kangaroo-2025']);
  assert.deepEqual(matchingIds({ metal: 'silver', type: 'Kangaroo' }), ['kangaroo-2024', 'kangaroo-2025']);
  assert.deepEqual(matchingIds({ metal: 'silver', category: 'World Sovereign & Junk Silver', type: 'Kangaroo', hasVariant: true, variant: '2024' }), ['kangaroo-2024']);
  assert.deepEqual(matchingIds({ metal: 'silver', category: 'Uncategorized', type: 'Legacy coin', hasVariant: true, variant: '' }), ['legacy']);
});

test('formats currency with cents through $999.99 and whole dollars above', () => {
  assert.equal(CollectionCore.formatCurrency(999.99), '$999.99');
  assert.equal(CollectionCore.formatCurrency(1000), '$1,000');
});

test('keeps face-value items with zero fine ounces in the collection', () => {
  const result = CollectionCore.calculateHoldings([
    entry({ metal: 'gold', form: 'loose', quantity: 3, unitsPerPackage: 1, fineOztPerPiece: 0, collectorValuePerUnit: null, sealed: false, packageCondition: 'unknown' })
  ], { silver: 30, gold: 2000 });
  assert.equal(result.totals.gold.fineOzt, 0);
  assert.equal(result.totals.gold.melt, 0);
  assert.equal(result.totals.gold.cost, 360);
  assert.equal(result.totals.gold.retailValue, 0);
});

test('rejects invalid quantities and missing spot prices', () => {
  assert.throws(() => CollectionCore.calculateHoldings([entry({ quantity: 0 })], { silver: 30, gold: 2000 }), /quantity/);
  assert.throws(() => CollectionCore.calculateHoldings([entry()], { silver: -1, gold: 2000 }), /silver spot/);
});

test('validates versioned backups and duplicate entry identifiers', () => {
  const validEntry = entry();
  const backup = {
    format: CollectionCore.FORMAT,
    version: CollectionCore.VERSION,
    entries: [validEntry],
    batches: []
  };
  const validated = CollectionCore.validateBackup(backup);
  assert.equal(validated.entries.length, 1);
  assert.equal(validated.entries[0].type, '');
  assert.equal(validated.entries[0].variant, '');
  assert.throws(() => CollectionCore.validateBackup({ ...backup, version: 99 }), /Unsupported/);
  assert.throws(() => CollectionCore.validateBackup({ ...backup, entries: [validEntry, validEntry] }), /duplicate entry IDs/);
});

test('catalog identifiers are unique and independent of catalog position', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const products = Object.values(context.window.BB.ch2.cat).flat(2).flatMap((group) => group.i);
  const ids = products.map((product) => product.catalogId);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^metals-(silver|gold)-[a-z0-9-]+$/.test(id)));
  const original = products[0].catalogId;
  products.reverse();
  assert.equal(products.at(-1).catalogId, original);
});

test('rejects inconsistent batch membership and numeric overflow', () => {
  const item = entry({ batchId: 'batch-1' });
  const backup = {
    format: CollectionCore.FORMAT,
    version: CollectionCore.VERSION,
    entries: [item],
    batches: [{ id: 'batch-1', createdAt: item.createdAt, entryIds: [] }]
  };
  assert.throws(() => CollectionCore.validateBackup(backup), /membership do not match/);
  assert.throws(() => CollectionCore.calculateHoldings([entry({ quantity: 1000000, purchaseCostPerUnit: Number.MAX_VALUE })], { silver: 30, gold: 2000 }), /numeric range/);
});
