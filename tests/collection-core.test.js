const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const CollectionCore = require('../collection-core.js');

test('normalizes the legacy world silver category while preserving other categories', () => {
  const stored = 'World Sovereign & Junk Silver';
  assert.equal(CollectionCore.displayCategory(stored, 'silver'), 'World Sovereign');
  assert.equal(CollectionCore.canonicalCategory(stored, 'silver'), 'World Sovereign');
  assert.equal(CollectionCore.canonicalCategory('World Sovereign', 'silver'), 'World Sovereign');
  assert.equal(CollectionCore.canonicalCategory('World Sovereign', 'gold'), 'World Sovereign');
  assert.equal(CollectionCore.canonicalCategory(stored, 'gold'), 'World Sovereign');
});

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

const silver3540Entry = (type, variant, condition, overrides = {}) => entry({
  id: `profile-${type}-${variant}-${condition}`,
  category: 'U.S. 35% & 40% Partial Silver',
  type,
  variant,
  condition,
  collectorValuePerUnit: null,
  fineOztPerPiece: 1,
  quantity: 1,
  unitsPerPackage: 1,
  ...overrides
});

test('merges legacy and current world silver holdings without losing values or backup details', () => {
  const old = entry({ id: 'legacy', category: 'World Sovereign & Junk Silver', type: 'United Kingdom · Royal Mint · 1 ozt', variant: 'Britannia', condition: 'Uncirculated / BU', year: 2020, form: 'loose', quantity: 1, unitsPerPackage: 1, sealed: false, packageCondition: 'unknown', fineOztPerPiece: 1, collectorValuePerUnit: null });
  const current = { ...old, id: 'current', category: 'World Sovereign' };
  const result = CollectionCore.calculateHoldings([old, current], { silver: 30, gold: 2000 });
  assert.equal(result.breakdown.silver.length, 1);
  assert.equal(result.breakdown.silver[0].label, 'World Sovereign');
  assert.equal(result.breakdown.silver[0].pieces, 2);
  assert.equal(result.rows[0].retailValue, result.rows[1].retailValue);
  assert.notEqual(result.rows[0].retailValue, null);
  assert.equal(CollectionCore.matchesCollectionFilter(old, { metal: 'silver', category: 'World Sovereign' }), true);
  assert.equal(CollectionCore.matchesCollectionFilter(current, { metal: 'silver', category: 'World Sovereign & Junk Silver' }), true);
  const backup = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: 1, entries: [old], batches: [] });
  assert.equal(backup.entries[0].category, 'World Sovereign');
  assert.equal(backup.entries[0].id, old.id);
});

test('preserves holder forms, issuer and legacy toning in backups', () => {
  for (const form of ['cardboard-flip', 'capsule']) {
    const item = entry({ form, issuer: 'Example Mint', serial: '123', toning: 'Golden', quantity: 1, unitsPerPackage: 1 });
    const backup = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: 1, entries: [item], batches: [] });
    assert.equal(backup.entries[0].form, form);
    assert.equal(backup.entries[0].issuer, 'Example Mint');
    assert.equal(backup.entries[0].toning, 'Golden');
    assert.equal(CollectionCore.calculateHoldings([item], { silver: 30, gold: 2000 }).totals.silver.pieces, 1);
  }
  assert.throws(() => CollectionCore.validateEntry(entry({ issuer: 'x'.repeat(161) })), /issuer details/);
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

test('estimates selected circulated variants from spot and counts each piece in a package', () => {
  const item = entry({ variant: 'Mercury', collectorValuePerUnit: null });
  const first = CollectionCore.calculateHoldings([item], { silver: 45, gold: 2000 });
  const second = CollectionCore.calculateHoldings([item], { silver: 60, gold: 2000 });
  assert.ok(Math.abs(first.rows[0].retailLow - first.rows[0].melt * 1.03) < 1e-8);
  assert.ok(Math.abs(first.rows[0].retailHigh - first.rows[0].melt * 1.15) < 1e-8);
  assert.ok(Math.abs(first.rows[0].melt - 0.0714285714 * 100 * 45) < 1e-8);
  assert.ok(Math.abs(second.rows[0].retailLow / first.rows[0].retailLow - 60 / 45) < 1e-8);
  assert.equal(first.rows[0].retailSource, 'profile');
  assert.equal(first.combined.retailLow, first.rows[0].retailLow);
  assert.equal(first.combined.retailHigh, first.rows[0].retailHigh);
});

test('preserves manual package values and applies an optional additional premium to melt', () => {
  const item = entry({ variant: 'Mercury', retailPremiumPct: 20 });
  const manual = CollectionCore.calculateHoldings([item], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(manual.retailValue, 280);
  assert.equal(manual.retailLow, 280);
  assert.equal(manual.retailSource, 'manual');
  const automatic = CollectionCore.calculateHoldings([{ ...item, collectorValuePerUnit: null }], { silver: 45, gold: 2000 }).rows[0];
  assert.ok(Math.abs(automatic.retailLow - automatic.melt * 1.23) < 1e-8);
  assert.ok(Math.abs(automatic.retailHigh - automatic.melt * 1.35) < 1e-8);
  const discounted = CollectionCore.calculateHoldings([{ ...item, collectorValuePerUnit: null, retailPremiumPct: -5 }], { silver: 45, gold: 2000 }).rows[0];
  assert.ok(Math.abs(discounted.retailLow - discounted.melt * 0.98) < 1e-8);
  assert.ok(Math.abs(discounted.retailHigh - discounted.melt * 1.10) < 1e-8);
  const bounded = CollectionCore.calculateHoldings([{ ...item, variant: '', collectorValuePerUnit: null, retailPremiumPct: -100 }], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(bounded.retailLow, 0);
  assert.ok(bounded.retailHigh >= 0);
  const proof = CollectionCore.calculateHoldings([{ ...item, condition: 'Proof', collectorValuePerUnit: null, retailPremiumPct: -5 }], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(proof.retailSource, 'custom');
  assert.equal(proof.retailValue, proof.melt * 0.95);
});

test('applies custom premium ranges and per-piece floors consistently to packages', () => {
  const item = entry({
    collectorValuePerUnit: null, variant: '', fineOztPerPiece: 0.1,
    quantity: 2, unitsPerPackage: 10, retailLowPct: -10, retailHighPct: 20,
    retailPremiumPct: 5, retailFloorPerPiece: 3
  });
  const lowSpot = CollectionCore.calculateHoldings([item], { silver: 20, gold: 2000 }).rows[0];
  assert.equal(lowSpot.retailLow, 60);
  assert.equal(lowSpot.retailHigh, 60);
  const highSpot = CollectionCore.calculateHoldings([item], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(highSpot.retailLow, highSpot.melt * 0.95);
  assert.equal(highSpot.retailHigh, highSpot.melt * 1.25);
  const fixed = CollectionCore.calculateHoldings([{ ...item, collectorValuePerUnit: 10 }], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(fixed.retailValue, 20);
  const backup = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: 1, entries: [item], batches: [] });
  assert.equal(backup.entries[0].retailLowPct, -10);
  assert.equal(backup.entries[0].retailFloorPerPiece, 3);
  assert.throws(() => CollectionCore.validateEntry({ ...item, retailHighPct: null }), /Custom retail premiums/);
  assert.throws(() => CollectionCore.validateEntry({ ...item, retailLowPct: -101 }), /Custom retail premiums/);
  assert.throws(() => CollectionCore.validateEntry({ ...item, retailLowPct: 30 }), /Custom retail premiums/);
  assert.throws(() => CollectionCore.validateEntry({ ...item, retailFloorPerPiece: -1 }), /Retail floor/);
});

test('displays reviewed, limited and preliminary catalog estimates without markers', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const catalog = context.window.BB.ch2.cat;
  for (const [metal, id, available] of [
    ['silver', 'metals-silver-u-s-war-nickel', true],
    ['silver', 'metals-silver-u-s-dime', true],
    ['gold', 'metals-gold-u-s-1-00-gold-dollar', true],
    ['silver', 'ag-ca-triple-1', false],
    ['silver', 'metals-silver-u-s-trade-dollar', true]
  ]) {
    const item = catalog[metal].flat(2).flatMap((group) => group.i)
      .find((candidate) => candidate.catalogId === id);
    const range = CollectionCore.catalogRetailRange(item, metal === 'silver' ? 45 : 4000, 1);
    const expected = !available ? 'Unavail.' : `${CollectionCore.formatRetailEstimate(range.low)} – ${CollectionCore.formatRetailEstimate(range.high)}`;
    assert.equal(CollectionCore.formatCatalogRetailRange(range), expected, id);
  }
});

test('rounds displayed retail estimates upward at the agreed price thresholds', () => {
  for (const [amount, expected] of [
    [0, '$0'], [0.01, '$1'], [12, '$12'], [12.01, '$13'], [49.01, '$50'],
    [50, '$50'], [50.01, '$55'], [55, '$55'], [99.99, '$100'], [100, '$100'],
    [100.01, '$110'], [110, '$110'], [1000.01, '$1,010']
  ]) assert.equal(CollectionCore.formatRetailEstimate(amount), expected, `${amount}`);
  assert.equal(CollectionCore.formatCatalogRetailRange({ low: 49.01, high: 100.01, partial: true, provisional: false }), '$50 – $110');
  assert.throws(() => CollectionCore.formatRetailEstimate(Infinity), /finite/);
});

test('tracks automatic estimates in totals without changing values or manual amounts', () => {
  const manual = entry({ id: 'manual', quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: 12.34 });
  const automatic = entry({
    id: 'automatic', variant: 'Mercury', quantity: 2, unitsPerPackage: 1,
    collectorValuePerUnit: null
  });
  const manualOnly = CollectionCore.calculateHoldings([manual], { silver: 45, gold: 2000 });
  assert.equal(manualOnly.combined.automaticRetailEntries, 0);
  assert.equal(manualOnly.breakdown.silver[0].automaticRetailEntries, 0);
  assert.equal(manualOnly.rows[0].retailValue, 12.34);
  const mixed = CollectionCore.calculateHoldings([manual, automatic], { silver: 45, gold: 2000 });
  assert.equal(mixed.combined.automaticRetailEntries, 2);
  assert.equal(mixed.totals.silver.automaticRetailEntries, 2);
  assert.equal(mixed.breakdown.silver[0].automaticRetailEntries, 2);
  const type = mixed.breakdown.silver[0].children[0];
  assert.equal(type.children.find((child) => child.label === 'Mercury').automaticRetailEntries, 2);
  assert.equal(type.children.find((child) => child.unclassified).automaticRetailEntries, 0);
  assert.equal(mixed.rows[0].retailValue, 12.34);
  assert.equal(mixed.combined.retailLow, mixed.rows[0].retailLow + mixed.rows[1].retailLow);
  assert.equal(mixed.combined.retailHigh, mixed.rows[0].retailHigh + mixed.rows[1].retailHigh);
});

test('uses the same gram floor and shared premiums for catalog and collection', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const groups = context.window.BB.ch2.cat.silver.flat();
  const gram = groups.flatMap((group) => group.i).find((item) => item.catalogId === 'metals-silver-1-gram-combibar-round');
  const item = entry({
    catalogItemId: gram.catalogId, category: 'Gram Weights', name: gram[0], type: gram[0],
    collectorValuePerUnit: null, fineOztPerPiece: gram[3], quantity: 2, unitsPerPackage: 10
  });
  for (const spot of [10, 45, 80]) {
    const catalog = CollectionCore.catalogRetailRange(gram, spot, 20);
    const owned = CollectionCore.calculateHoldings([item], { silver: spot, gold: 2000 }).rows[0];
    assert.ok(catalog.low >= 60);
    assert.equal(owned.retailLow, catalog.low);
    assert.equal(owned.retailHigh, catalog.high);
    assert.equal(owned.retailFloorPerPiece, 3);
  }
  const custom = { ...item, catalogItemId: null };
  assert.equal(CollectionCore.calculateHoldings([custom], { silver: 45, gold: 2000 }).rows[0].retailSource, 'profile');
  assert.equal(CollectionCore.calculateHoldings([{ ...custom, fineOztPerPiece: 0.1 }], { silver: 45, gold: 2000 }).rows[0].retailValue, null);
  const dime = groups.flatMap((group) => group.i).find((item) => item.catalogId === 'metals-silver-u-s-dime');
  const range = CollectionCore.catalogRetailRange(dime, 45, 1);
  assert.equal(range.low, dime[3] * 45 * (1 + CollectionCore.retailProfile('RZ90')[0]));
  assert.equal(range.high, dime[3] * 45 * (1 + CollectionCore.retailProfile('J90')[1]));
  assert.equal(range.partial, true);
});

test('requires comparable conditions for reviewed world and U.S. silver variants', () => {
  const rows = [
    entry({ variant: 'Roosevelt', collectorValuePerUnit: null }),
    entry({ variant: 'Standing Liberty', type: 'U.S. Quarter', collectorValuePerUnit: null }),
    entry({ variant: 'Peace', type: 'U.S. Morgan / Peace / Commem Dollar', condition: 'Circulated', collectorValuePerUnit: null }),
    entry({ variant: 'Peace', type: 'U.S. Morgan / Peace / Commem Dollar', condition: 'About Uncirculated', collectorValuePerUnit: null }),
    entry({ category: 'World Sovereign & Junk Silver', type: 'United Kingdom · Royal Mint · 1 ozt', variant: 'Britannia', condition: 'Uncirculated / BU', year: 2012, collectorValuePerUnit: null }),
    entry({ category: 'World Sovereign & Junk Silver', type: 'United Kingdom · Royal Mint · 1 ozt', variant: 'Britannia', condition: 'Circulated', year: 2020, collectorValuePerUnit: null }),
    entry({ category: 'World Sovereign & Junk Silver', type: 'United Kingdom · Royal Mint · 1 ozt', variant: 'Britannia', condition: 'Uncirculated / BU', year: 2020, collectorValuePerUnit: null }),
    entry({ category: 'World Sovereign & Junk Silver', type: '80% Silver Dollar', variant: 'Voyageur', condition: 'Uncirculated / BU', collectorValuePerUnit: null })
  ].map((row, index) => ({ ...row, id: `evidence-${index}` }));
  assert.deepEqual(CollectionCore.calculateHoldings(rows, { silver: 45, gold: 2000 }).rows.map((row) => row.retailSource),
    ['profile', null, null, 'profile', null, null, 'profile', null]);
});

test('shares circulated Barber quarter and half dollar baselines without covering other conditions', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  const cases = [
    { id: 'metals-silver-u-s-quarter', lastYear: 1916, samples: [[43.83, 367.76 / 40], [44.63, 41.91 / 4]] },
    { id: 'metals-silver-u-s-half-dollar', lastYear: 1915, samples: [[43.83, 33.83 / 2], [44.63, 36.91 / 2]] }
  ];
  for (const sample of cases) {
    const item = items.find((candidate) => candidate.catalogId === sample.id);
    const coin = entry({
      catalogItemId: sample.id, type: item[0], variant: 'Barber', year: 1905,
      condition: 'Circulated', form: 'loose', quantity: 1, unitsPerPackage: 1,
      sealed: false, packageCondition: 'unknown', fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const estimate = (change = {}, silver = 44.63) =>
      CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver, gold: 3750 }).rows[0];
    for (const [spot, ask] of sample.samples) {
      assert.ok(estimate({}, spot).retailLow <= ask && estimate({}, spot).retailHigh >= ask, sample.id);
      const catalog = CollectionCore.catalogRetailRange(item, spot, 1);
      assert.ok(catalog.low <= estimate({}, spot).retailLow && catalog.high >= estimate({}, spot).retailHigh, sample.id);
      assert.equal(catalog.partial, true);
    }
    assert.equal(estimate({ year: null }).retailLow, estimate().retailLow);
    for (const change of [
      { condition: 'Unknown' }, { condition: 'Extremely Fine' }, { condition: 'Proof' },
      { form: 'graded-holder' }, { year: 1891 }, { year: sample.lastYear + 1 },
      { fineOztPerPiece: item[3] * 2 }
    ]) assert.equal(estimate(change).retailValue, null, sample.id);
    assert.equal(estimate({ collectorValuePerUnit: 25 }).retailValue, 25);
  }
});

test('values ordinary silver Roosevelt dimes using the reviewed spot-linked profile', () => {
  const item = entry({ type: 'U.S. Dime', variant: 'Roosevelt', year: 1964, collectorValuePerUnit: null });
  const estimate = (change = {}, spot = 45) => CollectionCore.calculateHoldings([{ ...item, ...change }], { silver: spot, gold: 2000 }).rows[0];
  const [low, high] = CollectionCore.retailProfile('RZ90');
  assert.equal(estimate().retailLow, estimate().melt * (1 + low));
  assert.equal(estimate().retailHigh, estimate().melt * (1 + high));
  assert.ok(Math.abs(estimate({}, 60).retailValue / estimate().retailValue - 60 / 45) < 1e-8);
  const roll = estimate({ form: 'roll', quantity: 2, unitsPerPackage: 50 });
  assert.ok(Math.abs(roll.retailValue - estimate({ quantity: 1, unitsPerPackage: 1 }).retailValue * 100) < 1e-8);
  for (const change of [{ year: 1945 }, { year: 1965 }, { condition: 'Proof' }, { condition: 'Uncirculated / BU' }, { form: 'graded-holder' }, { fineOztPerPiece: 1 }, { metal: 'gold' }]) {
    assert.equal(estimate(change).retailValue, null);
  }
});

test('uses a limited mixed-grade range for common pre-1921 Morgan dollars', () => {
  const item = entry({
    catalogItemId: 'metals-silver-u-s-morgan-peace-commem-dollar',
    type: 'U.S. Morgan / Peace / Commem Dollar', variant: 'Morgan', year: 1900,
    condition: 'Fine', form: 'loose', quantity: 1, unitsPerPackage: 1, sealed: false,
    packageCondition: 'unknown', fineOztPerPiece: 0.7734, collectorValuePerUnit: null
  });
  const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...item, ...change }], { silver: 43.82, gold: 4000 }).rows[0];
  assert.ok(estimate().retailLow <= 38.89);
  assert.ok(estimate().retailHigh >= 49.54);
  for (const condition of ['Good', 'Very Fine', 'Extremely Fine']) assert.equal(estimate({ condition }).retailSource, 'profile');
  for (const change of [
    { year: 1877 }, { year: 1921 }, { condition: 'Unknown' }, { condition: 'Circulated' },
    { year: 1900, condition: 'About Uncirculated' }, { condition: 'Proof' }, { form: 'graded-holder' },
    { fineOztPerPiece: 1 }
  ]) assert.equal(estimate(change).retailValue, null);
  assert.equal(estimate({ year: 1921, collectorValuePerUnit: 60 }).retailValue, 60);
});

test('limits sampled 1921 Morgan estimates to matching conditions', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-u-s-morgan-peace-commem-dollar');
  for (const [condition, lowAsk, highAsk, spot] of [
    ['Circulated', 43.31, 44.50, 34.25 / item[3]],
    ['About Uncirculated', 47.36, 47.54, 43.82],
    ['Uncirculated / BU', 50.93, 52.36, 43.82]
  ]) {
    const coin = entry({
      catalogItemId: item.catalogId, type: item[0], variant: 'Morgan', year: 1921, condition,
      form: 'loose', sealed: false, packageCondition: 'unknown',
      quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: spot, gold: 3732.06 }).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.equal(catalog.partial, true);
    assert.ok(estimate().retailLow <= lowAsk && estimate().retailHigh >= highAsk);
    assert.ok(catalog.low <= estimate().retailLow && catalog.high >= estimate().retailHigh);
    for (const change of [
      { year: null }, { year: 1900 }, { year: 2021 }, { variant: 'Modern commemorative' },
      { condition: 'Proof' }, { condition: 'Fine' }, { form: 'graded-holder' }, { fineOztPerPiece: 1 }
    ]) assert.equal(estimate(change).retailValue, null);
    assert.equal(estimate({ collectorValuePerUnit: 80 }).retailValue, 80);
  }
});

test('shares the mixed circulated Peace dollar guide only with matching holdings', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-u-s-morgan-peace-commem-dollar');
  const coin = entry({
    catalogItemId: item.catalogId, type: item[0], variant: 'Peace', year: 1923, condition: 'Circulated',
    form: 'loose', sealed: false, packageCondition: 'unknown',
    quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
  });
  const spot = 34.27 / item[3];
  const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: spot, gold: 3732 }).rows[0];
  const catalog = CollectionCore.catalogRetailRange(item, spot, 1);
  assert.ok(estimate().retailLow <= 41.13 && estimate().retailHigh >= 45.51);
  assert.ok(catalog.partial && catalog.low <= estimate().retailLow && catalog.high >= estimate().retailHigh);
  assert.equal(estimate({ year: null }).retailLow, estimate().retailLow);
  assert.equal(estimate({ year: 1922 }).retailLow, estimate().retailLow);
  assert.equal(estimate({ year: 1935 }).retailLow, estimate().retailLow);
  assert.deepEqual(
    [estimate({ condition: 'About Uncirculated' }).retailLow, estimate({ condition: 'About Uncirculated' }).retailHigh],
    CollectionCore.retailProfile('PEA').map((premium) => 34.27 * (1 + premium))
  );
  for (const change of [
    { year: 1921 }, { year: 1936 }, { variant: 'Modern commemorative' },
    { condition: 'Unknown' }, { condition: 'Fine' }, { condition: 'Proof' },
    { form: 'graded-holder' }, { fineOztPerPiece: 1 }, { metal: 'gold' }
  ]) assert.equal(estimate(change).retailValue, null);
  assert.equal(estimate({ year: 1921, collectorValuePerUnit: 80 }).retailValue, 80);
});

test('limits the BU Peace dollar guide to common sampled issues', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-u-s-morgan-peace-commem-dollar');
  const coin = entry({
    catalogItemId: item.catalogId, type: item[0], variant: 'Peace', year: 1922, condition: 'Uncirculated / BU',
    form: 'loose', sealed: false, packageCondition: 'unknown', quantity: 1, unitsPerPackage: 1,
    fineOztPerPiece: item[3], collectorValuePerUnit: null
  });
  const spot = 34.27 / item[3];
  const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: spot, gold: 3745.50 }).rows[0];
  const range = CollectionCore.catalogRetailRange(item, spot, 1);
  assert.ok(estimate().retailLow <= 48.67 && estimate().retailHigh >= 53.51);
  assert.ok(range.partial && range.low <= estimate().retailLow && range.high >= estimate().retailHigh);
  for (const year of [null, 1925]) assert.equal(estimate({ year }).retailLow, estimate().retailLow);
  for (const change of [
    { year: 1921 }, { year: 1926 }, { variant: 'Morgan' }, { condition: 'Proof' },
    { form: 'graded-holder' }, { fineOztPerPiece: 1 }
  ]) assert.equal(estimate(change).retailValue, null);
  assert.equal(estimate({ year: 1921, collectorValuePerUnit: 80 }).retailValue, 80);
});

test('values an intact ten-piece fractional gold CombiBar as a complete sheet', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-gold-1-10-ozt-bar-round');
  const sheet = entry({
    catalogItemId: item.catalogId, metal: 'gold', category: 'Troy Ounce Bars & Rounds',
    type: item[0], variant: 'Struck Bar', condition: 'Unknown', form: 'combi-sheet',
    sealed: true, packageCondition: 'intact', quantity: 1, unitsPerPackage: 10,
    fineOztPerPiece: 0.1, collectorValuePerUnit: null
  });
  const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...sheet, ...change }], { silver: 44, gold: 3745.50 }).rows[0];
  const range = CollectionCore.catalogRetailRange(item, 3745.50, 10);
  assert.ok(estimate().retailLow <= 4169.13 && estimate().retailHigh >= 4254.20);
  assert.ok(range.partial && range.low <= estimate().retailLow && range.high >= estimate().retailHigh);
  assert.equal(estimate({ quantity: 2 }).retailLow, estimate().retailLow * 2);
  assert.equal(estimate({ condition: 'Uncirculated / BU' }).retailLow, estimate().retailLow);
  for (const change of [
    { unitsPerPackage: 9 }, { form: 'combi-strip' }, { packageCondition: 'opened', sealed: false },
    { variant: 'Round' }, { condition: 'Proof' }, { fineOztPerPiece: 0.25 }
  ]) assert.equal(estimate(change).retailValue, null);
  assert.equal(estimate({ collectorValuePerUnit: 4200 }).retailValue, 4200);
});

test('shares new common pre-1933 gold grade samples with matching collection items', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i);
  const cases = [
    ['metals-gold-u-s-2-50-quarter-eagle', 'Indian Head', 'Extremely Fine', 1925, 452.82, 638.03, 665.69],
    ['metals-gold-u-s-5-00-half-eagle', 'Liberty Head', 'Very Fine', 1900, 906.01, 976.07, 996.17],
    ['metals-gold-u-s-10-00-eagle', 'Liberty Head', 'Very Fine', 1900, 1812.02, 1887.91, 1898.29]
  ];
  for (const [id, variant, condition, year, melt, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, metal: 'gold', category: 'Obsolete U.S. Pre-1933 & Commem Gold',
      type: item[0], variant, condition, year, form: 'loose', sealed: false, packageCondition: 'unknown',
      quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const spot = melt / item[3];
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver: 44, gold: spot }).rows[0];
    const range = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.ok(estimate().retailLow <= lowAsk && estimate().retailHigh >= highAsk, id);
    assert.ok(range.partial && range.low <= estimate().retailLow && range.high >= estimate().retailHigh, id);
    assert.equal(estimate({ year: null }).retailLow, estimate().retailLow, id);
    for (const change of [
      { variant: 'Modern commemorative' }, { condition: 'Proof' }, { condition: 'Unknown' },
      { form: 'graded-holder' }, { year: 1800 }, { fineOztPerPiece: item[3] * 2 }
    ]) assert.equal(estimate(change).retailValue, null, id);
    assert.equal(estimate({ collectorValuePerUnit: 1234 }).retailValue, 1234, id);
  }
});

test('limits Canadian silver dollar estimates to the sampled years and mixed condition', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-80-silver-dollar');
  const coin = entry({
    catalogItemId: item.catalogId, category: 'World Sovereign & Junk Silver',
    type: item[0], variant: 'Voyageur', year: 1960, condition: 'Unknown', form: 'loose',
    sealed: false, packageCondition: 'unknown',
    quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
  });
  const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: 43.82, gold: 3732.06 }).rows[0];
  const catalog = CollectionCore.catalogRetailRange(item, 43.82, 1);
  assert.equal(catalog.partial, true);
  assert.ok(catalog.low <= 28.17 && catalog.high >= 28.32);
  assert.equal(estimate().retailLow, catalog.low);
  assert.equal(estimate({ variant: 'Commemorative', year: 1967 }).retailHigh, catalog.high);
  for (const change of [
    { year: null }, { year: 1957 }, { year: 1968 }, { variant: '' }, { condition: 'Uncirculated / BU' },
    { condition: 'Proof' }, { form: 'graded-holder' }, { fineOztPerPiece: 1 }
  ]) assert.equal(estimate(change).retailValue, null);
  assert.equal(estimate({ year: 1948, collectorValuePerUnit: 90 }).retailValue, 90);
});

test('shares the sampled fractional Libertad and Gold Panda guides with eligible collection items', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const catalog = context.window.BB.ch2.cat;
  for (const [metal, id, type, variant, lowSpot, lowAsk, highSpot, highAsk] of [
    ['silver', 'ag-mx-lib-half', 'Mexico · Casa de Moneda · 1/2 ozt', 'Libertad', 45.11, 54.96, 43.82, 109.99],
    ['silver', 'ag-mx-lib-quarter', 'Mexico · Casa de Moneda · 1/4 ozt', 'Libertad', 45.11, 27.48, 43.82, 89.99],
    ['gold', 'metals-gold-1g-gold-panda', '1g Gold Panda', 'Bullion', 3732.06, 290, 3732.06, 355.45]
  ]) {
    const item = catalog[metal].flat().flatMap((group) => group.i).find((candidate) => candidate.catalogId === id);
    const coin = entry({
      catalogItemId: id, metal, category: metal === 'silver' ? 'World Sovereign & Junk Silver' : 'World Bullion Coins',
      type, variant, year: 2026, condition: 'Uncirculated / BU', form: 'loose',
      sealed: false, packageCondition: 'unknown', fineOztPerPiece: item[3],
      quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, spot = highSpot) => CollectionCore.calculateHoldings(
      [{ ...coin, ...change }], { silver: metal === 'silver' ? spot : 45, gold: metal === 'gold' ? spot : 3732.06 }
    ).rows[0];
    const range = CollectionCore.catalogRetailRange(item, highSpot, 1);
    assert.equal(range.partial, true);
    assert.equal(range.provisional, false);
    assert.equal(estimate().retailLow, range.low);
    assert.equal(estimate().retailHigh, range.high);
    assert.ok(estimate({}, lowSpot).retailLow <= lowAsk);
    assert.ok(estimate().retailHigh >= highAsk);
    assert.ok(Math.abs(estimate({}, highSpot * 2).retailLow / estimate().retailLow - 2) < 1e-10);
    for (const year of [null, 2025]) assert.equal(estimate({ year }).retailSource, 'profile');
    for (const change of [
      { year: metal === 'silver' ? 1990 : 2015 }, { condition: 'Proof' }, { form: 'graded-holder' },
      { fineOztPerPiece: 1 }, { variant: 'Other' }
    ]) assert.equal(estimate(change).retailValue, null, `${id}: ${JSON.stringify(change)}`);
    assert.equal(estimate({ collectorValuePerUnit: 123 }).retailValue, 123);
    if (metal === 'silver') assert.equal(estimate({ grossOztPerPiece: item[3], fineness: 0.999 }).retailSource, 'profile');
  }
});

test('limits the sampled metric Gold Panda estimates to 2026 BU coins', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  for (const [grams, euroAsk, euroMelt, dollarAsk] of [
    [30, 3593, 3337.14, 5413.98], [15, 1868, 1668.57, 2486.99], [8, 1054, 889.90, 1338.73]
  ]) {
    const id = `metals-gold-${grams}g-gold-panda`;
    const item = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i)
      .find((candidate) => candidate.catalogId === id);
    const coin = entry({
      catalogItemId: id, metal: 'gold', category: 'World Bullion Coins',
      type: `${grams}g Gold Panda`, variant: 'Bullion', year: 2026, condition: 'Uncirculated / BU',
      form: 'loose', sealed: false, packageCondition: 'unknown',
      fineOztPerPiece: item[3], quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, spot = 3747) => CollectionCore.calculateHoldings(
      [{ ...coin, ...change }], { silver: 44, gold: spot }
    ).rows[0];
    const range = CollectionCore.catalogRetailRange(item, 3747, 1);
    assert.equal(range.partial, true);
    assert.equal(range.provisional, false);
    assert.equal(estimate().retailLow, range.low);
    assert.equal(estimate().retailHigh, range.high);
    assert.ok(estimate({}, euroMelt / item[3]).retailLow <= euroAsk);
    assert.ok(estimate().retailHigh >= dollarAsk);
    assert.equal(estimate({ grossOztPerPiece: item[3], fineness: 0.999 }).retailSource, 'profile');
    for (const change of [
      { year: null }, { year: 2025 }, { year: 2027 }, { condition: 'Proof' },
      { form: 'graded-holder' }, { fineOztPerPiece: 1.5 }, { variant: 'Other' }
    ]) assert.equal(estimate(change).retailValue, null, `${id}: ${JSON.stringify(change)}`);
    assert.equal(estimate({ year: 2025, collectorValuePerUnit: 123 }).retailValue, 123);
  }
});

test('shares fractional gold round and bar guides only with supported forms', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  for (const [label, weight, quotes, hasLooseBar, hasAssayBar] of [
    ['1/20', 0.05, [[252.38, 3747.90], [252.79, 3744.90]], false, false],
    ['1/10', 0.1, [[433.78, 3747.90], [479.99, 3744.90]], true, false],
    ['1/4', 0.25, [[996.97, 3747.90], [1124.95, 3765.52]], false, false],
    ['1/2', 0.5, [[1998.94, 3747.90], [2190.77, 3744.90]], true, true]
  ]) {
    const type = `${label} ozt Bar / Round`;
    const item = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i)
      .find((candidate) => candidate[0] === type);
    const coin = entry({
      catalogItemId: item.catalogId, metal: 'gold', category: 'Troy Ounce Bars & Rounds',
      type, variant: 'Round', condition: 'Unknown', form: 'loose', sealed: false,
      packageCondition: 'unknown', fineOztPerPiece: weight, quantity: 1, unitsPerPackage: 1,
      collectorValuePerUnit: null
    });
    const estimate = (change = {}, spot = 3747.90) => CollectionCore.calculateHoldings(
      [{ ...coin, ...change }], { silver: 44, gold: spot }
    ).rows[0];
    const range = CollectionCore.catalogRetailRange(item, 3747.90, 1);
    assert.equal(range.partial, true);
    assert.equal(range.provisional, false);
    assert.ok(range.low <= estimate().retailLow && range.high >= estimate().retailHigh);
    assert.ok(estimate({}, quotes[0][1]).retailLow <= quotes[0][0]);
    assert.ok(estimate({}, quotes[1][1]).retailHigh >= quotes[1][0]);
    assert.equal(estimate({ variant: 'Struck Bar' }).retailSource === 'profile', hasLooseBar);
    assert.equal(estimate({ variant: 'Struck Bar', form: 'assay-card', sealed: true, packageCondition: 'intact' }).retailSource === 'profile', hasAssayBar);
    if (weight === 0.1) {
      assert.ok(estimate({ variant: 'Struck Bar' }, 3729).retailLow <= 420.49);
      assert.ok(estimate({ variant: 'Struck Bar' }, 3747.90).retailHigh >= 423.78);
    }
    if (weight === 0.5) {
      const bar = { variant: 'Struck Bar' };
      const assay = { ...bar, form: 'assay-card', sealed: true, packageCondition: 'intact' };
      assert.ok(estimate(bar, 3728.96).retailLow <= 1961.11);
      assert.ok(estimate(bar, 3744.90).retailHigh >= 2059.70);
      assert.ok(estimate(assay, 3766.40).retailLow <= 2059.02);
      assert.ok(estimate(assay, 3747.90).retailHigh >= 2103.95);
      assert.ok(range.low <= estimate(bar).retailLow && range.high >= estimate(assay).retailHigh);
    }
    assert.equal(estimate({ form: 'assay-card', sealed: true, packageCondition: 'intact' }).retailSource === 'profile', weight !== 0.05);
    for (const change of [
      { variant: 'Poured Bar' }, { variant: '' }, { condition: 'Proof' }, { condition: 'Damaged' },
      { form: 'graded-holder' }, { fineOztPerPiece: 2 },
      { form: 'assay-card', sealed: false, packageCondition: 'opened' }
    ]) assert.equal(estimate(change).retailValue, null, `${type}: ${JSON.stringify(change)}`);
    assert.equal(estimate({ collectorValuePerUnit: 123 }).retailValue, 123);
  }
});

test('uses separate ungraded silver Eisenhower BU and proof guides', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-u-s-40-eisenhower-dollar');
  const catalog = CollectionCore.catalogRetailRange(item, 43.82, 1);
  assert.equal(catalog.partial, true);
  for (const [variant, condition, lowAsk, highAsk] of [
    ['Uncirculated', 'Uncirculated / BU', 24.49, 24.99],
    ['Proof', 'Proof', 31, 42]
  ]) {
    const coin = silver3540Entry(item[0], variant, condition, {
      catalogItemId: item.catalogId, form: 'loose', sealed: false, packageCondition: 'unknown',
      fineOztPerPiece: item[3], year: 1976
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: 43.82, gold: 3732.06 }).rows[0];
    assert.ok(estimate().retailLow <= lowAsk && estimate().retailHigh >= highAsk);
    assert.ok(catalog.low <= estimate().retailLow && catalog.high >= estimate().retailHigh);
    for (const change of [{ year: 1970 }, { year: 1977 }, { fineOztPerPiece: 1 }, { form: 'graded-holder' }]) {
      assert.equal(estimate(change).retailValue, null);
    }
    assert.equal(estimate({ collectorValuePerUnit: 75 }).retailValue, 75);
  }
});

test('shares limited 1976-S uncirculated and proof silver guides', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  const cases = [
    ['ag-us-bic-quarter', '', 13.99, 26.95, 7.83, 15.99, 'type-4-silver-bi-centennial-reverse/1648'],
    ['ag-us-bic-half', '', 12.99, 24.99, 10.56, 26.99, 'kennedy-half-dollar/125'],
    ['metals-silver-u-s-1976-s-40-bicentennial-set', 'Uncirculated', 37.91, 89.99, 37.91, 59.99, 'mint-sets/931']
  ];
  for (const [id, variant, lowAsk, highAsk, proofLow, proofHigh, guide] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = silver3540Entry(item[0], variant, 'Uncirculated / BU', {
      catalogItemId: id, form: 'loose', sealed: false, packageCondition: 'unknown',
      fineOztPerPiece: item[3], year: 1976
    });
    const estimate = (change = {}, silver = 43.82) => CollectionCore.calculateHoldings(
      [{ ...owned, ...change }], { silver, gold: 4000 }
    ).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, 43.82, 1);
    assert.equal(catalog.partial, true, id);
    assert.equal(catalog.provisional, false, id);
    assert.ok(catalog.low <= lowAsk && catalog.high >= highAsk, id);
    const bu = estimate();
    assert.ok(catalog.low <= bu.retailLow && catalog.high >= bu.retailHigh, id);
    assert.ok(bu.retailLow <= lowAsk && bu.retailHigh >= highAsk, id);
    assert.ok(Math.abs(estimate({}, 87.64).retailLow / bu.retailLow - 2) < 1e-12, id);
    assert.equal(estimate({ year: null }).retailSource, 'profile', id);
    for (const change of [
      { year: 1975 }, { year: 1977 }, { condition: 'Circulated' },
      { form: 'graded-holder' }, { fineOztPerPiece: item[3] * 2 }, { variant: 'Other' }
    ]) assert.equal(estimate(change).retailValue, null, id);
    const proofVariant = variant ? 'Proof' : '';
    const proof = estimate({ variant: proofVariant, condition: 'Proof' });
    assert.equal(proof.retailSource, 'profile', id);
    assert.ok(proof.retailLow <= proofLow && proof.retailHigh >= proofHigh, id);
    assert.ok(catalog.low <= proof.retailLow && catalog.high >= proof.retailHigh, id);
    assert.ok(Math.abs(estimate({ variant: proofVariant, condition: 'Proof' }, 87.64).retailHigh / proof.retailHigh - 2) < 1e-12, id);
    for (const change of [
      { year: 1975 }, { year: 1977 }, { fineOztPerPiece: item[3] * 2 },
      { form: 'graded-holder' }, { variant: 'Other' }
    ]) assert.equal(estimate({ variant: proofVariant, condition: 'Proof', ...change }).retailValue, null, id);
    assert.equal(estimate({ variant: proofVariant, condition: 'Proof', collectorValuePerUnit: 90 }).retailValue, 90, id);
    assert.ok(item[6][0][1].startsWith('https://www.pcgs.com/prices/detail/' + guide), id);
    if (variant) {
      assert.equal(estimate({ condition: 'Proof' }).retailValue, null, id);
      assert.equal(estimate({ fineOztPerPiece: 0.5381 }).retailSource, 'profile', id);
      assert.equal(estimate({ variant: 'Proof', condition: 'Proof', fineOztPerPiece: 0.5381 }).retailSource, 'profile', id);
      assert.ok(item[6].some((link) => link[1].startsWith('https://www.pcgs.com/prices/detail/proof-sets/932/')), id);
    }
  }
});

test('shares limited 2 and 5 ounce Libertad guides with matching bullion holdings', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  for (const [id, weight, lowAsk, highAsk] of [
    ['ag-mx-lib-2', 2, 188.76, 288.76],
    ['ag-mx-lib-5', 5, 354.40, 447.80]
  ]) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, category: 'World Sovereign & Junk Silver', type: item.worldType,
      variant: 'Libertad', condition: 'Uncirculated / BU', year: 2024, form: 'loose',
      sealed: false, packageCondition: 'unknown', fineOztPerPiece: weight,
      quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, silver = 43.82) => CollectionCore.calculateHoldings(
      [{ ...owned, ...change }], { silver, gold: 4000 }
    ).rows[0];
    const range = CollectionCore.catalogRetailRange(item, 43.82, 1);
    assert.equal(range.partial, true, id);
    assert.equal(range.provisional, false, id);
    assert.equal(estimate().retailLow, range.low, id);
    assert.equal(estimate().retailHigh, range.high, id);
    assert.ok(range.low <= lowAsk && range.high >= highAsk, id);
    assert.ok(Math.abs(estimate({}, 87.64).retailLow / range.low - 2) < 1e-12, id);
    assert.equal(estimate({ year: null }).retailSource, 'profile', id);
    assert.equal(estimate({ grossOztPerPiece: weight, fineness: 0.999 }).retailSource, 'profile', id);
    for (const change of [
      { year: 1995 }, { condition: 'Proof' }, { condition: 'Circulated' },
      { form: 'graded-holder' }, { fineOztPerPiece: 1 }, { variant: 'Other' }
    ]) assert.equal(estimate(change).retailValue, null, `${id}: ${JSON.stringify(change)}`);
    assert.equal(estimate({ condition: 'Proof', collectorValuePerUnit: 400 }).retailValue, 400, id);
  }
});

test('shares the sampled Swan, Koala and fractional Libertad guides', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  for (const [id, year, wrongYear, allowBlank, lowAsk, highAsk] of [
    ['ag-au-swan-1', 2026, 2016, true, 61.55, 62.56],
    ['ag-au-koala-half', 2012, 2013, false, 47.28, 49.00],
    ['ag-mx-lib-tenth', 2024, 1990, true, 54.44, 74.44],
    ['ag-mx-lib-twentieth', 2023, 1990, true, 32.22, 47.22]
  ]) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, category: 'World Sovereign & Junk Silver', type: item.worldType,
      variant: item.worldVariant, year, condition: 'Uncirculated / BU', form: 'loose',
      sealed: false, packageCondition: 'unknown', fineOztPerPiece: item[3],
      quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, silver = 44.38) => CollectionCore.calculateHoldings(
      [{ ...owned, ...change }], { silver, gold: 4000 }
    ).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, 44.38, 1);
    assert.equal(catalog.partial, true, id);
    assert.equal(catalog.provisional, false, id);
    assert.equal(estimate().retailLow, catalog.low, id);
    assert.equal(estimate().retailHigh, catalog.high, id);
    assert.ok(catalog.low <= lowAsk && catalog.high >= highAsk, id);
    assert.ok(Math.abs(estimate({}, 88.76).retailHigh / catalog.high - 2) < 1e-12, id);
    assert.equal(estimate({ year: null }).retailSource, allowBlank ? 'profile' : null, id);
    assert.equal(estimate({ grossOztPerPiece: item[3], fineness: id === 'ag-au-swan-1' ? 0.9999 : 0.999 }).retailSource, 'profile', id);
    for (const change of [
      { year: wrongYear }, { condition: 'Proof' }, { condition: 'Circulated' },
      { form: 'graded-holder' }, { fineOztPerPiece: item[3] * 2 }, { variant: 'Other' }
    ]) assert.equal(estimate(change).retailValue, null, `${id}: ${JSON.stringify(change)}`);
    assert.equal(estimate({ condition: 'Proof', collectorValuePerUnit: 90 }).retailValue, 90, id);
    assert.ok(item[6][0][1].startsWith('https://www.pcgs.com/prices/detail/'), id);
  }
});

test('shares the 2015 Panda and 2025 Big Five samples only with matching collection coins', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  for (const [id, year, spot, lowAsk, highAsk] of [
    ['metals-silver-1-ozt-silver-panda', 2015, 44.23, 69.12, 69.55],
    ['ag-za-big-five-1', 2025, 44.56, 147.99, 179.99]
  ]) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, category: 'World Sovereign & Junk Silver', type: item.worldType,
      variant: item.worldVariant, year, condition: 'Uncirculated / BU', form: 'loose',
      sealed: false, packageCondition: 'unknown', fineOztPerPiece: 1,
      quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, silver = spot) => CollectionCore.calculateHoldings(
      [{ ...owned, ...change }], { silver, gold: 4000 }
    ).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.equal(catalog.partial, true, id);
    assert.equal(estimate().retailLow, catalog.low, id);
    assert.equal(estimate().retailHigh, catalog.high, id);
    assert.ok(catalog.low <= lowAsk && catalog.high >= highAsk, id);
    assert.ok(Math.abs(estimate({}, spot * 2).retailHigh / catalog.high - 2) < 1e-12, id);
    assert.equal(estimate({ grossOztPerPiece: 1, fineness: 0.999 }).retailSource, 'profile', id);
    for (const change of [
      { year: null }, { year: year - 1 }, { condition: 'Proof' }, { condition: 'Circulated' },
      { form: 'graded-holder' }, { fineOztPerPiece: 0.5 }, { variant: 'Other' }
    ]) assert.equal(estimate(change).retailValue, null, `${id}: ${JSON.stringify(change)}`);
    assert.equal(estimate({ condition: 'Proof', collectorValuePerUnit: 300 }).retailValue, 300, id);
  }
});

test('shares the 2025 Rockies sample only with matching collection coins', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'ag-ca-rockies-2');
  const owned = entry({
    catalogItemId: item.catalogId, category: 'World Sovereign & Junk Silver',
    type: item.worldType, variant: item.worldVariant, year: 2025,
    condition: 'Uncirculated / BU', form: 'loose', sealed: false, packageCondition: 'unknown',
    fineOztPerPiece: 2, quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
  });
  const estimate = (change = {}, silver = 44.24) => CollectionCore.calculateHoldings(
    [{ ...owned, ...change }], { silver, gold: 4000 }
  ).rows[0];
  const catalog = CollectionCore.catalogRetailRange(item, 44.24, 1);
  assert.equal(catalog.partial, true);
  assert.equal(estimate().retailLow, catalog.low);
  assert.equal(estimate().retailHigh, catalog.high);
  assert.ok(catalog.low <= 94.67 && catalog.high >= 94.67);
  const otherSpot = CollectionCore.catalogRetailRange(item, 43.95, 1);
  assert.ok(otherSpot.low <= 100.88 && otherSpot.high >= 100.88);
  assert.ok(Math.abs(estimate({}, 88.48).retailHigh / catalog.high - 2) < 1e-12);
  assert.equal(estimate({ grossOztPerPiece: 2, fineness: 0.9999 }).retailSource, 'profile');
  for (const change of [
    { year: null }, { year: 2024 }, { condition: 'Proof' }, { condition: 'Circulated' },
    { form: 'graded-holder' }, { fineOztPerPiece: 1 }, { variant: 'Twin Maples' }
  ]) {
    const row = estimate(change);
    if (change.variant) assert.notEqual(row.retailLow, catalog.low);
    else assert.equal(row.retailValue, null, JSON.stringify(change));
  }
  assert.equal(estimate({ condition: 'Proof', collectorValuePerUnit: 150 }).retailValue, 150);
});

test('limits the Trade Dollar sample to ungraded 1877 Philadelphia XF coins', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-u-s-trade-dollar');
  const owned = entry({
    catalogItemId: item.catalogId, category: 'U.S. 90% Silver Coins', type: item[0],
    variant: '', year: '1877', condition: 'Extremely Fine', form: 'loose',
    sealed: false, packageCondition: 'unknown',
    fineOztPerPiece: 0.7874, quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
  });
  const estimate = (change = {}, silver = 44.56) => CollectionCore.calculateHoldings(
    [{ ...owned, ...change }], { silver, gold: 4000 }
  ).rows[0];
  const catalog = CollectionCore.catalogRetailRange(item, 44.56, 1);
  assert.equal(catalog.partial, true);
  assert.equal(estimate().retailLow, catalog.low);
  assert.equal(estimate().retailHigh, catalog.high);
  assert.ok(catalog.low <= 425 && catalog.high >= 549);
  assert.ok(Math.abs(estimate({}, 89.12).retailHigh / catalog.high - 2) < 1e-12);
  assert.equal(estimate({ year: '1877-P' }).retailSource, 'profile');
  for (const change of [
    { year: null }, { year: '1877-S' }, { year: '1878' }, { condition: 'Very Fine' },
    { condition: 'Proof' }, { form: 'graded-holder' }, { fineOztPerPiece: 1 }, { variant: 'Other' }
  ]) assert.equal(estimate(change).retailValue, null, JSON.stringify(change));
  assert.equal(estimate({ year: '1877-S', collectorValuePerUnit: 500 }).retailValue, 500);
});

test('provides clearly labeled PCGS series guides for researched world coin families', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = Object.values(context.window.BB.ch2.cat).flat(2).flatMap((group) => group.i);
  for (const [id, guide] of [
    ['ag-au-kook-1', 'kookaburra-bullion-silver/5111'],
    ['ag-ca-triple-1', 'maple-leafs-bullion-special-issues/4468'],
    ['ag-mx-lib-quarter', 'silver-bullion-coinage/5429'],
    ['metals-silver-30g-silver-panda', 'trade-coinage/3781'],
    ['metals-gold-1g-gold-panda', 'gold/3812'],
    ['metals-gold-5-pesos', 'mexico/1423'],
    ['metals-gold-half-sovereign', 'half-sovereign/3921']
  ]) {
    const item = items.find((candidate) => candidate.catalogId === id);
    assert.match(item[6][0][0], /guide/i);
    assert.ok(item[6][0][1].startsWith('https://www.pcgs.com/prices/detail/' + guide));
  }
  assert.equal(items.find((item) => item.catalogId === 'ag-ca-triple-1')[3], 1);
});
test('shares reviewed gold bullion estimates between catalog and collection', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i);
  const eagle = items.find((item) => item.catalogId === 'metals-gold-1-ozt-amer-gold-eagle-buffalo');
  const owned = entry({
    catalogItemId: eagle.catalogId, metal: 'gold', category: 'Current U.S. Bullion Coins',
    type: eagle[0], variant: 'American Gold Eagle', condition: 'Uncirculated / BU', year: 2020,
    form: 'loose', quantity: 1, unitsPerPackage: 1, sealed: false, packageCondition: 'unknown',
    fineOztPerPiece: 1, collectorValuePerUnit: null
  });
  const estimate = (item, spot = 4000) => CollectionCore.calculateHoldings([item], { silver: 45, gold: spot }).rows[0];
  const eagleRow = estimate(owned);
  assert.equal(eagleRow.retailLow, 4000 * (1 + CollectionCore.retailProfile('AE1')[0]));
  assert.equal(estimate(owned, 5000).retailLow / eagleRow.retailLow, 1.25);
  const buffalo = estimate({ ...owned, variant: 'American Gold Buffalo' });
  const catalog = CollectionCore.catalogRetailRange(eagle, 4000, 1);
  assert.equal(catalog.partial, true);
  assert.equal(catalog.low, Math.min(eagleRow.retailLow, buffalo.retailLow));
  assert.equal(catalog.high, Math.max(eagleRow.retailHigh, buffalo.retailHigh));
  for (const change of [
    { variant: '' }, { condition: 'Proof' }, { form: 'graded-holder' },
    { variant: 'American Gold Buffalo', year: 2005 }, { fineOztPerPiece: 0.1 }
  ]) assert.equal(estimate({ ...owned, ...change }).retailValue, null);
  assert.equal(estimate({ ...owned, collectorValuePerUnit: 4500 }).retailValue, 4500);

  const tenth = items.find((item) => item.catalogId === 'metals-gold-1-10-ozt-amer-gold-eagle-buffalo');
  const fraction = { ...owned, catalogItemId: tenth.catalogId, type: tenth[0], fineOztPerPiece: 0.1 };
  assert.equal(estimate(fraction).retailLow, CollectionCore.catalogRetailRange(tenth, 4000, 1).low);
  assert.equal(estimate({ ...fraction, variant: 'American Gold Buffalo' }).retailValue, null);
  assert.equal(CollectionCore.catalogRetailRange(tenth, 4000, 1).partial, true);

  const maple = items.find((item) => item.catalogId === 'metals-gold-1-ozt-gold-maple-leaf');
  const mapleOwned = { ...owned, catalogItemId: maple.catalogId, category: 'World Bullion Coins', type: maple[0], variant: 'Bullion' };
  assert.equal(estimate(mapleOwned).retailLow, CollectionCore.catalogRetailRange(maple, 4000, 1).low);
  assert.equal(estimate({ ...mapleOwned, condition: 'Circulated' }).retailValue, null);

  for (const [id, minYear] of [['metals-gold-1-ozt-gold-philharmonic', 1989], ['metals-gold-1-ozt-gold-britannia', 2013]]) {
    const coin = items.find((item) => item.catalogId === id);
    const coinOwned = { ...mapleOwned, catalogItemId: id, type: coin[0], year: minYear };
    const catalogRange = CollectionCore.catalogRetailRange(coin, 4000, 1);
    assert.equal(catalogRange.provisional, false);
    assert.equal(estimate(coinOwned).retailLow, catalogRange.low);
    assert.equal(estimate({ ...coinOwned, year: minYear - 1 }).retailValue, null);
    assert.equal(estimate({ ...coinOwned, variant: 'Proof' }).retailValue, null);
    assert.equal(estimate({ ...coinOwned, fineOztPerPiece: 0.5 }).retailValue, null);
    assert.equal(estimate({ ...coinOwned, form: 'graded-holder' }).retailValue, null);
  }

  for (const [id, weight, minYear, lowAsk, highAsk] of [
    ['metals-gold-1-10-ozt-gold-philharmonic', 0.1, 1991, 410.13, 428.09],
    ['metals-gold-1-4-ozt-gold-philharmonic', 0.25, 1989, 1022.26, 1034.94]
  ]) {
    const coin = items.find((item) => item.catalogId === id);
    const coinOwned = { ...mapleOwned, catalogItemId: id, type: coin[0], fineOztPerPiece: weight, year: minYear };
    const catalogRange = CollectionCore.catalogRetailRange(coin, 4000, 1);
    assert.equal(catalogRange.partial, true);
    assert.equal(catalogRange.provisional, false);
    assert.equal(estimate(coinOwned).retailLow, catalogRange.low);
    assert.equal(estimate(coinOwned).retailHigh, catalogRange.high);
    assert.equal(estimate({ ...coinOwned, year: null }).retailLow, catalogRange.low);
    const observed = CollectionCore.catalogRetailRange(coin, 3732.06, 1);
    assert.ok(observed.low <= lowAsk);
    assert.ok(observed.high >= highAsk);
    for (const change of [
      { year: minYear - 1 }, { variant: 'Proof' }, { condition: 'Circulated' },
      { form: 'graded-holder' }, { fineOztPerPiece: 1 }
    ]) assert.equal(estimate({ ...coinOwned, ...change }).retailValue, null);
    assert.equal(estimate({ ...coinOwned, collectorValuePerUnit: 1200 }).retailValue, 1200);
  }

  const britanniaTenth = items.find((item) => item.catalogId === 'metals-gold-1-10-ozt-gold-britannia');
  const britanniaOwned = { ...mapleOwned, catalogItemId: britanniaTenth.catalogId, type: britanniaTenth[0], fineOztPerPiece: 0.1, year: 2013 };
  const britanniaCatalog = CollectionCore.catalogRetailRange(britanniaTenth, 4000, 1);
  assert.equal(britanniaCatalog.partial, true);
  assert.equal(britanniaCatalog.provisional, false);
  assert.equal(estimate(britanniaOwned).retailLow, britanniaCatalog.low);
  assert.equal(estimate(britanniaOwned).retailHigh, britanniaCatalog.high);
  assert.equal(estimate({ ...britanniaOwned, year: null }).retailLow, britanniaCatalog.low);
  for (const change of [
    { year: 2012 }, { variant: 'Proof' }, { condition: 'Circulated' },
    { form: 'graded-holder' }, { fineOztPerPiece: 0.25 }
  ]) assert.equal(estimate({ ...britanniaOwned, ...change }).retailValue, null);
  assert.equal(estimate({ ...britanniaOwned, year: 2012, collectorValuePerUnit: 500 }).retailValue, 500);
  const britanniaQuarter = items.find((item) => item.catalogId === 'metals-gold-1-4-ozt-gold-britannia');
  const quarterOwned = { ...britanniaOwned, catalogItemId: britanniaQuarter.catalogId, type: britanniaQuarter[0], fineOztPerPiece: 0.25 };
  const quarterCatalog = CollectionCore.catalogRetailRange(britanniaQuarter, 4000, 1);
  assert.equal(quarterCatalog.partial, true);
  assert.equal(estimate(quarterOwned).retailLow, quarterCatalog.low);
  assert.equal(estimate(quarterOwned).retailHigh, quarterCatalog.high);
  const observedQuarter = CollectionCore.catalogRetailRange(britanniaQuarter, 3732.06, 1);
  assert.ok(observedQuarter.low <= 1000.94);
  assert.ok(observedQuarter.high >= 1022.26);
  assert.equal(estimate({ ...quarterOwned, year: 2012 }).retailValue, null);
  assert.equal(estimate({ ...quarterOwned, condition: 'Proof' }).retailValue, null);
  assert.equal(estimate({ ...quarterOwned, collectorValuePerUnit: 1100 }).retailValue, 1100);
  const mapleTenth = items.find((item) => item.catalogId === 'metals-gold-1-10-ozt-gold-maple-leaf');
  const mapleTenthOwned = { ...mapleOwned, catalogItemId: mapleTenth.catalogId, type: mapleTenth[0], fineOztPerPiece: 0.1, year: 1982 };
  const mapleTenthCatalog = CollectionCore.catalogRetailRange(mapleTenth, 4000, 1);
  assert.equal(mapleTenthCatalog.partial, true);
  assert.equal(estimate(mapleTenthOwned).retailLow, mapleTenthCatalog.low);
  assert.equal(estimate(mapleTenthOwned).retailHigh, mapleTenthCatalog.high);
  assert.equal(estimate({ ...mapleTenthOwned, year: 1981 }).retailValue, null);
  assert.equal(estimate({ ...mapleTenthOwned, variant: 'Proof' }).retailValue, null);
  assert.equal(estimate({ ...mapleTenthOwned, condition: 'Circulated' }).retailValue, null);
  assert.equal(estimate({ ...mapleTenthOwned, form: 'graded-holder' }).retailValue, null);
  const observedMaple = CollectionCore.catalogRetailRange(mapleTenth, 3732.06, 1);
  assert.ok(observedMaple.low <= 416.50);
  assert.ok(observedMaple.high >= 486.14);

  const mapleHalf = items.find((item) => item.catalogId === 'metals-gold-1-2-ozt-gold-maple-leaf');
  const mapleHalfOwned = { ...mapleOwned, catalogItemId: mapleHalf.catalogId, type: mapleHalf[0], fineOztPerPiece: 0.5, year: 1986 };
  const mapleHalfCatalog = CollectionCore.catalogRetailRange(mapleHalf, 4000, 1);
  assert.equal(mapleHalfCatalog.partial, true);
  assert.equal(mapleHalfCatalog.provisional, false);
  assert.equal(estimate(mapleHalfOwned).retailLow, mapleHalfCatalog.low);
  assert.equal(estimate(mapleHalfOwned).retailHigh, mapleHalfCatalog.high);
  const observedHalf = CollectionCore.catalogRetailRange(mapleHalf, 3732.06, 1);
  assert.ok(observedHalf.low <= 2014.30);
  assert.ok(observedHalf.high >= 2032.35);
  for (const change of [
    { year: 1985 }, { variant: 'Proof' }, { condition: 'Circulated' },
    { form: 'graded-holder' }, { fineOztPerPiece: 0.25 }
  ]) assert.equal(estimate({ ...mapleHalfOwned, ...change }).retailValue, null);
  assert.equal(estimate({ ...mapleHalfOwned, year: null }).retailLow, mapleHalfCatalog.low);
  assert.equal(estimate({ ...mapleHalfOwned, collectorValuePerUnit: 2200 }).retailValue, 2200);
  const mapleQuarter = items.find((item) => item.catalogId === 'metals-gold-1-4-ozt-gold-maple-leaf');
  assert.equal(estimate({ ...mapleHalfOwned, catalogItemId: mapleQuarter.catalogId, type: mapleQuarter[0], fineOztPerPiece: 0.25 }).retailLow,
    CollectionCore.catalogRetailRange(mapleQuarter, 4000, 1).low);

  const bar = items.find((item) => item.catalogId === 'metals-gold-1-ozt-gold-assay-bar');
  const barOwned = { ...owned, catalogItemId: bar.catalogId, category: 'Troy Ounce Bars & Rounds', type: bar[0], variant: '', form: 'assay-card', packageCondition: 'intact' };
  assert.equal(estimate(barOwned).retailLow, CollectionCore.catalogRetailRange(bar, 4000, 1).low);
  assert.equal(estimate({ ...barOwned, packageCondition: 'opened' }).retailValue, null);
  assert.equal(estimate({ ...barOwned, condition: 'Circulated' }).retailValue, null);
  const gramBar = items.find((item) => item.catalogId === 'metals-gold-5-gram-assay-bar');
  const gramOwned = { ...barOwned, catalogItemId: gramBar.catalogId, category: 'Gram Bars & CombiBars', type: gramBar[0], fineOztPerPiece: gramBar[3] };
  const gramCatalog = CollectionCore.catalogRetailRange(gramBar, 4000, 1);
  assert.equal(gramCatalog.provisional, false);
  assert.equal(estimate(gramOwned).retailLow, gramCatalog.low);
  assert.ok(Math.abs(estimate(gramOwned, 5000).retailLow / estimate(gramOwned).retailLow - 1.25) < 1e-12);
  for (const change of [
    { packageCondition: 'opened' }, { form: 'loose', packageCondition: 'unknown' },
    { condition: 'Proof' }, { condition: 'Circulated' }, { fineOztPerPiece: 1 }, { variant: 'Collectible' }
  ]) assert.equal(estimate({ ...gramOwned, ...change }).retailValue, null);
});

test('shares the new limited gold coin and assay-bar ranges with eligible collection items', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i);
  const cases = [
    ['metals-gold-1-20-ozt-gold-maple-leaf', 0.05, 2026, 3732.06, 246.85, 250.97],
    ['metals-gold-1-4-ozt-gold-maple-leaf', 0.25, 1982, 3732.06, 1021.49, 1027.95],
    ['metals-gold-1-10-ozt-gold-krugerrand', 0.1, 1980, 3732.06, 423.06, 432.56],
    ['metals-gold-1-4-ozt-gold-krugerrand', 0.25, 1980, 3732.06, 1003.81, 1025.06],
    ['metals-gold-1-2-ozt-gold-krugerrand', 0.5, 1980, 3732.06, 1986.06, 1992.32],
    ['metals-gold-1-ozt-gold-krugerrand', 1, 1967, 3731.42, 3842.23, 3843.03],
    ['metals-gold-1-gram-combibar-assay-bar', 1 / 31.1034768, null, 3731.42, 134.21, 149.39],
    ['metals-gold-2-gram-gold-bar', 2 / 31.1034768, null, 3742.34, 270.66, 295.90],
    ['metals-gold-2-5-gram-assay-bar', 2.5 / 31.1034768, null, 3731.42, 326.28, 350.87],
    ['metals-gold-10-gram-assay-bar', 10 / 31.1034768, null, 3731.42, 1263.63, 1275.76],
    ['metals-gold-20-gram-assay-bar', 20 / 31.1034768, null, 3731.42, 2482.78, 2537.03],
    ['metals-gold-50-gram-assay-bar', 50 / 31.1034768, null, 3732.06, 6124.48, 6139.16],
    ['metals-gold-100-gram-assay-bar', 100 / 31.1034768, null, 3731.42, 12224.63, 12823.48]
  ];
  for (const [id, weight, minYear, spot, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const coin = minYear !== null;
    const owned = entry({
      catalogItemId: id, metal: 'gold', category: coin ? 'World Bullion Coins' : 'Gram Bars & CombiBars',
      type: item[0], variant: coin ? 'Bullion' : '', condition: 'Uncirculated / BU',
      form: coin ? 'loose' : 'assay-card', sealed: !coin, packageCondition: coin ? 'unknown' : 'intact', year: minYear,
      fineOztPerPiece: item[3], quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver: 45, gold: spot }).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.equal(catalog.partial, true, id);
    assert.equal(catalog.provisional, false, id);
    assert.ok(catalog.low <= lowAsk && catalog.high >= highAsk, id);
    assert.equal(estimate().retailLow, catalog.low, id);
    assert.equal(estimate().retailHigh, catalog.high, id);
    for (const change of [{ condition: 'Proof' }, { form: 'graded-holder' }, { fineOztPerPiece: weight * 2 }]) {
      assert.equal(estimate(change).retailValue, null, id);
    }
    if (coin) {
      assert.equal(estimate({ year: minYear - 1 }).retailValue, null, id);
      if (id === 'metals-gold-1-20-ozt-gold-maple-leaf') {
        assert.equal(estimate({ year: null }).retailValue, null, id);
        assert.equal(estimate({ year: 2027 }).retailValue, null, id);
      } else {
        assert.equal(estimate({ year: null }).retailLow, catalog.low, id);
      }
      assert.equal(estimate({ variant: 'Proof' }).retailValue, null, id);
      assert.equal(estimate({ condition: 'Circulated' }).retailValue, null, id);
    } else {
      assert.equal(estimate({ packageCondition: 'opened' }).retailValue, null, id);
      assert.equal(estimate({ form: 'combi-sheet' }).retailValue, null, id);
    }
    assert.equal(estimate({ collectorValuePerUnit: 42 }).retailValue, 42, id);
  }
});

test('shares limited silver bar and world bullion guides with matching collection entries', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  const cases = [
    ['metals-silver-20-gram-silver-bar', 'Gram Weights', '', 'Unknown', null, 43.93, 36.53, 37.76],
    ['ag-au-emu-1', 'World Sovereign & Junk Silver', 'Emu', 'Uncirculated / BU', 2018, 43.82, 55.43, 57.55],
    ['ag-gb-tudor-2', 'World Sovereign & Junk Silver', 'Tudor Beasts', 'Uncirculated / BU', 2022, 44.23, 98.87, 107.06]
  ];
  for (const [id, category, variant, condition, year, spot, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, metal: 'silver', category, type: item.worldType || item[0], variant, condition, year,
      form: 'loose', sealed: false, packageCondition: 'unknown',
      fineOztPerPiece: item[3], quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, silver = spot) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver, gold: 4000 }).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.equal(catalog.partial, true, id);
    assert.ok(catalog.low <= lowAsk && catalog.high >= highAsk, id);
    assert.equal(estimate().retailLow, catalog.low, id);
    assert.equal(estimate().retailHigh, catalog.high, id);
    assert.ok(Math.abs(estimate({}, spot * 2).retailLow / catalog.low - 2) < 1e-12, id);
    for (const change of [{ condition: 'Proof' }, { form: 'graded-holder' }, { fineOztPerPiece: item[3] * 2 }, { variant: 'Other' }]) {
      assert.equal(estimate(change).retailValue, null, id);
    }
    if (year !== null) {
      assert.equal(estimate({ year: year - 1 }).retailValue, null, id);
      assert.equal(estimate({ condition: 'Circulated' }).retailValue, null, id);
      assert.equal(estimate({ year: null }).retailLow, catalog.low, id);
      assert.equal(estimate({ fineOztPerPiece: item[3] * 0.9999 }).retailSource, 'profile', id);
    } else {
      assert.equal(estimate({ fineOztPerPiece: item[3] * 0.999 }).retailSource, 'profile', id);
      assert.equal(estimate({ condition: 'Uncirculated / BU' }).retailValue, null, id);
    }
    assert.equal(estimate({ condition: 'Proof', collectorValuePerUnit: 90 }).retailValue, 90, id);
  }
  const emu = items.find((item) => item.catalogId === 'ag-au-emu-1');
  assert.equal(emu[6][0][1], 'https://www.pcgs.com/prices/detail/1-dollar/5078/most-active');
});

test('shares limited historical gold ranges only with matching collection entries', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i);
  const cases = [
    ['metals-gold-1-ducat', 'Restrike', 'About Uncirculated', 1915, 443.95, 457.61],
    ['metals-gold-100-corona', 'Restrike', 'Unknown', 1915, 3708.13, 3710.58],
    ['metals-gold-2-pesos', 'Restrike', 'About Uncirculated', 1945, 253.03, 253.58],
    ['metals-gold-2-5-pesos', 'Restrike', 'Uncirculated / BU', 1945, 262.66, 284.91],
    ['metals-gold-20-pesos-azteca', '', 'Unknown', 1959, 1865.36, 1893.78],
    ['metals-gold-50-pesos-centenario', '', 'Unknown', 1947, 4648.58, 4684.26],
    ['metals-gold-10-gulden', '', 'Unknown', 1925, 759.71, 776.16],
    ['metals-gold-20-francs', 'Swiss', 'About Uncirculated', 1935, 733.03, 735.04],
    ['metals-gold-20-francs', 'French', 'About Uncirculated', 1908, 734.57, 747.92],
    ['metals-gold-gold-sovereign', '', 'Unknown', 1925, 922.94, 949.18]
  ];
  for (const [id, variant, condition, year, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, metal: 'gold', category: 'World Fractional & Historical Gold',
      type: item[0], variant, condition, year, form: 'loose', sealed: false,
      packageCondition: 'unknown', fineOztPerPiece: item[3], quantity: 1,
      unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver: 45, gold: 3732.06 }).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, 3732.06, 1);
    assert.equal(catalog.partial, true, id);
    assert.equal(catalog.provisional, false, id);
    assert.ok(estimate().retailLow <= lowAsk && estimate().retailHigh >= highAsk, id);
    assert.ok(catalog.low <= estimate().retailLow && catalog.high >= estimate().retailHigh, id);
    for (const change of [
      { condition: 'Proof' }, { condition: 'Damaged' }, { form: 'graded-holder' },
      { fineOztPerPiece: item[3] * 2 }, { variant: 'Proof' }
    ]) assert.equal(estimate(change).retailValue, null, id);
    assert.equal(estimate({ collectorValuePerUnit: 1234 }).retailValue, 1234, id);
    if (variant) {
      assert.equal(estimate({ year: null }).retailValue, null, id);
      assert.equal(estimate({ variant: '' }).retailValue, null, id);
      assert.equal(estimate({ year: 1800 }).retailValue, null, id);
    } else {
      assert.equal(estimate({ year: null }).retailLow, estimate().retailLow, id);
      assert.equal(estimate({ condition: 'Circulated' }).retailValue, null, id);
    }
  }
});

test('shares broad small bar and historical gold guides while excluding mismatched items', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const cases = [
    ['silver', 'metals-silver-5-gram-silver-bar', 'Gram Weights', 'Struck', 'Unknown', 'loose', 'unknown', null, 43.82, 9.96, 26.99],
    ['silver', 'metals-silver-10-gram-silver-bar', 'Gram Weights', 'Struck', 'Unknown', 'loose', 'unknown', null, 43.82, 18.10, 22.28],
    ['gold', 'metals-gold-0-5-gram-assay-gold-bar', 'Gram Bars & CombiBars', '', 'Unknown', 'assay-card', 'intact', null, 3732.06, 87.90, 97.69],
    ['gold', 'metals-gold-5-pesos', 'World Fractional & Historical Gold', '', 'Unknown', 'loose', 'unknown', 1955, 3731.42, 474.04, 531.46],
    ['gold', 'metals-gold-half-sovereign', 'World Fractional & Historical Gold', '', 'Unknown', 'loose', 'unknown', 1911, 3713.26, 484.07, 526.03],
    ['gold', 'metals-gold-10-20-corona', 'World Fractional & Historical Gold', 'Restrike', 'Unknown', 'loose', 'unknown', 1912, 4077, 412, 469]
  ];
  for (const [metal, id, category, variant, condition, form, packageCondition, year, spot, lowAsk, highAsk] of cases) {
    const item = context.window.BB.ch2.cat[metal].flat().flatMap((group) => group.i).find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, metal, category, type: item[0], variant, condition, form,
      sealed: form === 'assay-card', packageCondition, year, fineOztPerPiece: item[3],
      quantity: 1, unitsPerPackage: 1, collectorValuePerUnit: null
    });
    const estimate = (change = {}, nextSpot = spot) => CollectionCore.calculateHoldings(
      [{ ...owned, ...change }], { silver: metal === 'silver' ? nextSpot : 45, gold: metal === 'gold' ? nextSpot : 4000 }
    ).rows[0];
    const range = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.equal(range.partial, true, id);
    assert.equal(range.provisional, false, id);
    assert.ok(range.low <= lowAsk && range.high >= highAsk, id);
    assert.equal(estimate().retailLow, range.low, id);
    assert.equal(estimate().retailHigh, range.high, id);
    assert.ok(Math.abs(estimate({}, spot * 2).retailLow / estimate().retailLow - 2) < 1e-10, id);
    if (id === 'metals-gold-10-20-corona') {
      assert.equal(CollectionCore.catalogRetailRange(item, spot, 2).low, range.low * 2);
      assert.equal(estimate({ year: 1891 }).retailValue, null, id);
    }
    for (const change of [{ fineOztPerPiece: item[3] * 2 }, { condition: 'Proof' }, { form: 'graded-holder', packageCondition: 'unknown', sealed: false }]) {
      assert.equal(estimate(change).retailValue, null, id);
    }
    if (metal === 'silver') assert.equal(estimate({ grossOztPerPiece: item[3], fineness: 0.999 }).retailSource, 'profile', id);
    if (form === 'assay-card') assert.equal(estimate({ packageCondition: 'opened' }).retailValue, null, id);
    assert.equal(estimate({ collectorValuePerUnit: 123 }).retailValue, 123, id);
  }
});

test('estimates ordinary silver bars and generic rounds without valuing collector brands', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  const bar = items.find((item) => item.catalogId === 'metals-silver-1-ozt-generic-bar-round');
  const owned = entry({
    catalogItemId: bar.catalogId, type: bar[0], category: 'Full Troy Ounce & Heavy Bars',
    variant: 'Struck Bar', form: 'loose', quantity: 1, unitsPerPackage: 1, sealed: false, packageCondition: 'unknown',
    fineOztPerPiece: 1, collectorValuePerUnit: null
  });
  const estimate = (item) => CollectionCore.calculateHoldings([item], { silver: 45, gold: 4000 }).rows[0];
  const catalog = CollectionCore.catalogRetailRange(bar, 45, 1);
  assert.equal(catalog.partial, true);
  assert.equal(estimate(owned).retailHigh, catalog.high);
  const round = { ...owned, variant: 'Round', condition: 'Unknown' };
  assert.equal(estimate(round).retailLow, catalog.low);
  assert.notEqual(estimate(round).retailHigh, estimate(owned).retailHigh);
  assert.equal(estimate({ ...round, condition: 'Circulated' }).retailValue, null);
  assert.equal(estimate({ ...round, fineOztPerPiece: 0.5 }).retailValue, null);
  assert.equal(estimate({ ...round, form: 'graded-holder' }).retailValue, null);
  assert.equal(estimate({ ...owned, variant: 'Johnson Matthey' }).retailValue, null);
  assert.equal(estimate({ ...owned, condition: 'Proof' }).retailValue, null);
  const five = items.find((item) => item.catalogId === 'metals-silver-5-ozt-bar-round');
  const fiveOwned = { ...owned, catalogItemId: five.catalogId, type: five[0], fineOztPerPiece: 5, condition: 'Unknown' };
  assert.equal(estimate(fiveOwned).retailLow, CollectionCore.catalogRetailRange(five, 45, 1).low);
  assert.equal(CollectionCore.catalogRetailRange(five, 45, 1).partial, true);
  assert.equal(estimate({ ...fiveOwned, variant: 'Round' }).retailValue, null);
  assert.equal(estimate({ ...fiveOwned, condition: 'Circulated' }).retailValue, null);
  assert.equal(estimate({ ...fiveOwned, fineOztPerPiece: 1 }).retailValue, null);
  const ten = items.find((item) => item.catalogId === 'metals-silver-10-ozt-silver-bar');
  const tenOwned = { ...owned, catalogItemId: ten.catalogId, type: ten[0], variant: '', fineOztPerPiece: 10 };
  assert.equal(estimate(tenOwned).retailHigh, CollectionCore.catalogRetailRange(ten, 45, 1).high);
  assert.equal(estimate({ ...tenOwned, fineOztPerPiece: 1 }).retailValue, null);
});

test('shares limited fractional round and larger silver bar samples with matching entries', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const catalog = context.window.BB.ch2.cat;
  const items = catalog.silver.flat().flatMap((group) => group.i);
  const cases = [
    ['metals-silver-1-10-ozt-bar-round', 'Fractional Troy Ounce', 'Round', 6.11, 6.43],
    ['metals-silver-1-4-ozt-bar-round', 'Fractional Troy Ounce', 'Round', 13.05, 13.59],
    ['metals-silver-1-2-ozt-bar-round', 'Fractional Troy Ounce', 'Round', 23.90, 24.18],
    ['metals-silver-2-ozt-round-coin', 'Full Troy Ounce & Heavy Bars', 'Round', 92.86, 95.14],
    ['metals-silver-100-gram-silver-bar', 'Gram Weights', 'Poured', 148, 156.90],
    ['metals-silver-1-kilogram-silver-bar', 'Full Troy Ounce & Heavy Bars', 'Struck', 1447, 1492.92],
    ['metals-silver-100-ozt-silver-bar', 'Full Troy Ounce & Heavy Bars', '', 4525, 4545.10]
  ];
  for (const [id, category, variant, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, category, type: item[0], variant, condition: 'Unknown', form: 'loose', sealed: false, packageCondition: 'unknown',
      quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver: 43.82, gold: 3732.06 }).rows[0];
    const range = CollectionCore.catalogRetailRange(item, 43.82, 1);
    assert.equal(range.partial, true, id);
    assert.equal(range.provisional, false, id);
    assert.ok(range.low <= lowAsk && range.high >= highAsk, id);
    assert.equal(estimate().retailLow, range.low, id);
    assert.equal(estimate().retailHigh, range.high, id);
    for (const change of [
      { condition: 'Proof' }, { condition: 'Uncirculated / BU' }, { condition: 'Damaged' },
      { form: 'graded-holder' }, { variant: 'Collectible' }, { fineOztPerPiece: item[3] * 2 }
    ]) assert.equal(estimate(change).retailValue, null, id);
    assert.equal(estimate({ collectorValuePerUnit: 123 }).retailValue, 123, id);
    if (variant === 'Round') assert.equal(estimate({ variant: id.includes('round-coin') ? 'Coin' : 'Poured Bar' }).retailValue, null, id);
  }
  assert.deepEqual(CollectionCore.catalogClassifications(catalog, 'silver', 'Full Troy Ounce & Heavy Bars', '2 ozt Round / Coin').variants, ['Round', 'Coin']);
});

test('limits new historical gold guides to their sampled coin types and conditions', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i);
  const cases = [
    {
      id: 'metals-gold-u-s-1-00-gold-dollar', category: 'Obsolete U.S. Pre-1933 & Commem Gold',
      variant: 'Liberty Head', condition: 'Extremely Fine', year: 1852, lowAsk: 538.20, highAsk: 564.99,
      excluded: [{ variant: 'Indian Princess' }, { condition: 'Circulated' }, { condition: 'Unknown' }, { year: 1848 }, { year: 1855 }]
    },
    {
      id: 'metals-gold-10-francs', category: 'World Fractional & Historical Gold',
      variant: 'French', condition: 'Circulated', year: 1905, lowAsk: 395.22, highAsk: 412.54,
      excluded: [{ variant: 'Swiss' }, { variant: '' }, { condition: 'Proof' }, { year: 1853 }, { year: 1922 }]
    }
  ];
  for (const sample of cases) {
    const item = items.find((candidate) => candidate.catalogId === sample.id);
    const owned = entry({
      catalogItemId: sample.id, metal: 'gold', category: sample.category, type: item[0],
      variant: sample.variant, condition: sample.condition, year: sample.year, form: 'loose',
      sealed: false, packageCondition: 'unknown', quantity: 1, unitsPerPackage: 1,
      fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver: 43.82, gold: 3748.70 }).rows[0];
    const range = CollectionCore.catalogRetailRange(item, 3748.70, 1);
    assert.equal(range.partial, true, sample.id);
    assert.equal(range.provisional, false, sample.id);
    assert.ok(estimate().retailLow <= sample.lowAsk && estimate().retailHigh >= sample.highAsk, sample.id);
    assert.ok(range.low <= estimate().retailLow && range.high >= estimate().retailHigh, sample.id);
    assert.equal(estimate({ year: null }).retailLow, estimate().retailLow, sample.id);
    if (sample.variant === 'French') assert.equal(estimate({ condition: 'Unknown' }).retailLow, estimate().retailLow);
    for (const change of [...sample.excluded, { form: 'graded-holder' }, { fineOztPerPiece: item[3] * 2 }]) {
      assert.equal(estimate(change).retailValue, null, sample.id);
    }
    assert.equal(estimate({ collectorValuePerUnit: 1234 }).retailValue, 1234, sample.id);
  }
});

test('shares common pre-1933 gold samples only with the matching design, grade and weight', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.gold.flat().flatMap((group) => group.i);
  const cases = [
    ['metals-gold-u-s-2-50-quarter-eagle', 'Liberty Head', 'Extremely Fine', 1900, 642.73, 644.56],
    ['metals-gold-u-s-2-50-quarter-eagle', 'Indian Head', 'Very Fine', 1925, 627.73, 689.52],
    ['metals-gold-u-s-5-00-half-eagle', 'Liberty Head', 'Extremely Fine', 1900, 945.39, 975.90],
    ['metals-gold-u-s-5-00-half-eagle', 'Indian Head', 'Extremely Fine', 1925, 1028.24, 1030.47],
    ['metals-gold-u-s-5-00-half-eagle', 'Indian Head', 'About Uncirculated', 1925, 1005.24, 1055.47],
    ['metals-gold-u-s-10-00-eagle', 'Liberty Head', 'About Uncirculated', 1900, 1885.49, 1901.70],
    ['metals-gold-u-s-10-00-eagle', 'Liberty Head', 'Extremely Fine', 1900, 1870.10, 1875.49],
    ['metals-gold-u-s-10-00-eagle', 'Indian Head', 'Very Fine', 1925, 1941.15, 1951.70],
    ['metals-gold-u-s-10-00-eagle', 'Indian Head', 'About Uncirculated', 1925, 1969.29, 2112.08],
    ['metals-gold-u-s-20-00-double-eagle', 'Liberty Head', 'About Uncirculated', 1900, 3735.61, 3758.32],
    ['metals-gold-u-s-20-00-double-eagle', 'Liberty Head', 'Extremely Fine', 1900, 3730.61, 3756.73],
    ['metals-gold-u-s-20-00-double-eagle', 'Saint-Gaudens', 'About Uncirculated', 1925, 3730.42, 3755.61],
    ['metals-gold-u-s-20-00-double-eagle', 'Saint-Gaudens', 'Extremely Fine', 1925, 3793.03, 3812.28]
  ];
  for (const [id, variant, condition, year, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const owned = entry({
      catalogItemId: id, metal: 'gold', category: 'Obsolete U.S. Pre-1933 & Commem Gold',
      type: item[0], variant, condition, year, form: 'loose', sealed: false, packageCondition: 'unknown',
      quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...owned, ...change }], { silver: 43.82, gold: 3732.06 }).rows[0];
    const range = CollectionCore.catalogRetailRange(item, 3732.06, 1);
    assert.equal(range.partial, true, id);
    assert.equal(range.provisional, false, id);
    assert.ok(estimate().retailLow <= lowAsk && estimate().retailHigh >= highAsk, id);
    assert.ok(range.low <= estimate().retailLow && range.high >= estimate().retailHigh, id);
    assert.equal(estimate({ year: null }).retailLow, estimate().retailLow, id);
    assert.equal(estimate({ year: variant === 'Liberty Head' ? 1925 : 1900 }).retailValue, null, id);
    for (const change of [
      { variant: 'Modern commemorative' }, { condition: 'Proof' }, { condition: 'Unknown' },
      { form: 'graded-holder' }, { year: 1800 }, { fineOztPerPiece: item[3] * 2 }
    ]) assert.equal(estimate(change).retailValue, null, id);
    assert.equal(estimate({ collectorValuePerUnit: 1234 }).retailValue, 1234, id);
  }
});

test('limits Lunar silver estimates to sampled weights, years and bullion condition', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i);
  const cases = [
    ['ag-au-lunar-half', 2027, 44.23, 27.47, 27.61],
    ['ag-au-lunar-1', 2026, 43.82, 50.41, 89.56],
    ['ag-au-lunar-1', 2027, 44.23, 49.95, 53.39],
    ['ag-au-lunar-2', 2026, 44.23, 103.26, 103.36],
    ['ag-au-lunar-2', 2027, 44.23, 103.76, 105.70],
    ['ag-au-lunar-5', 2026, 44.23, 347.80, 348.15],
    ['ag-au-lunar-5', 2027, 44.23, 251.15, 260.90]
  ];
  for (const [id, year, spot, lowAsk, highAsk] of cases) {
    const item = items.find((candidate) => candidate.catalogId === id);
    const coin = entry({
      catalogItemId: id, category: 'World Sovereign & Junk Silver',
      type: item.worldType, variant: 'Lunar', year, condition: 'Uncirculated / BU',
      form: 'loose', sealed: false, packageCondition: 'unknown',
      quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: spot, gold: 3732.06 }).rows[0];
    const range = CollectionCore.catalogRetailRange(item, spot, 1);
    assert.equal(range.partial, true, id);
    assert.ok(estimate().retailLow <= lowAsk && estimate().retailHigh >= highAsk, `${id} ${year}`);
    assert.ok(range.low <= estimate().retailLow && range.high >= estimate().retailHigh, id);
    assert.notEqual(estimate({ fineOztPerPiece: item[3] * 0.9999 }).retailValue, null, id);
    for (const change of [
      { year: null }, { year: 2025 }, { year: 2028 }, { variant: 'Other' }, { condition: 'Proof' },
      { condition: 'Unknown' }, { form: 'graded-holder' }, { fineOztPerPiece: item[3] * 2 }
    ]) assert.equal(estimate(change).retailValue, null, id);
    assert.equal(estimate({ year: null, collectorValuePerUnit: 125 }).retailValue, 125, id);
  }
});

test('leaves unclassified and graded items unvalued unless a premium is provided', () => {
  const base = entry({ collectorValuePerUnit: null });
  const items = [
    { ...base, id: 'unknown', variant: '' },
    { ...base, id: 'seated', variant: 'Seated Liberty' },
    { ...base, id: 'wrong-type', type: 'U.S. Quarter', variant: 'Mercury' },
    { ...base, id: 'graded', variant: 'Mercury', form: 'graded-holder' },
    { ...base, id: 'proof', variant: 'Mercury', condition: 'Proof' },
    { ...base, id: 'damaged', variant: 'Mercury', condition: 'Damaged' },
    { ...base, id: 'custom', variant: 'Seated Liberty', retailPremiumPct: 200 }
  ];
  const result = CollectionCore.calculateHoldings(items, { silver: 45, gold: 2000 });
  assert.deepEqual(result.rows.slice(0, 6).map((row) => row.retailValue), [null, null, null, null, null, null]);
  assert.equal(result.rows[6].retailSource, 'custom');
  assert.equal(result.rows[6].retailValue, result.rows[6].melt * 3);
  assert.equal(result.combined.retailEntries, 2);
});

test('values common bullion Silver Eagles from spot and excludes collector issues', () => {
  const eagle = entry({
    catalogItemId: 'metals-silver-1-ozt-amer-silver-eagle',
    name: '1 ozt Amer. Silver Eagle',
    type: '1 ozt Amer. Silver Eagle',
    category: 'U.S. Sovereign Bullion',
    variant: 'Bullion',
    condition: 'Uncirculated / BU',
    form: 'tube',
    quantity: 2,
    unitsPerPackage: 20,
    fineOztPerPiece: 1,
    collectorValuePerUnit: null
  });
  const row = CollectionCore.calculateHoldings([eagle], { silver: 45, gold: 2000 }).rows[0];
  const [low, high] = CollectionCore.retailProfile('ASE');
  assert.equal(row.retailLow, 40 * 45 * (1 + low));
  assert.equal(row.retailHigh, 40 * 45 * (1 + high));
  assert.equal(CollectionCore.calculateHoldings([eagle], { silver: 60, gold: 2000 }).rows[0].retailLow, 40 * 60 * (1 + low));

  const unsupported = [
    { year: '1996' }, { year: 1985 }, { variant: 'Proof' }, { variant: 'Uncirculated' },
    { variant: '' }, { condition: 'Proof' }, { condition: 'Circulated' }, { form: 'graded-holder' }
  ].map((change) => ({ ...eagle, ...change }));
  assert.ok(CollectionCore.calculateHoldings(unsupported, { silver: 45, gold: 2000 }).rows.every((item) => item.retailValue === null));
  const manual = CollectionCore.calculateHoldings([{ ...eagle, collectorValuePerUnit: 1200 }], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(manual.retailValue, 2400);
  const custom = CollectionCore.calculateHoldings([{ ...eagle, year: '1996', retailPremiumPct: 30 }], { silver: 45, gold: 2000 }).rows[0];
  assert.equal(custom.retailSource, 'custom');
  assert.equal(custom.retailLow, custom.melt * 1.3);

  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const catalogEagle = context.window.BB.ch2.cat.silver.flat(2).flatMap((group) => group.i)
    .find((item) => item.catalogId === eagle.catalogItemId);
  assert.equal(catalogEagle.premiumCode, 'ASE');
});

test('validates and retains optional retail premiums in versioned backups', () => {
  const item = entry({ retailPremiumPct: 42.5 });
  const backup = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: 1, entries: [item], batches: [] });
  assert.equal(backup.entries[0].retailPremiumPct, 42.5);
  assert.throws(() => CollectionCore.validateEntry({ ...item, retailPremiumPct: -101 }), /premium modifier/);
  assert.throws(() => CollectionCore.validateEntry({ ...item, retailPremiumPct: '42.5' }), /premium modifier/);
  const negative = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: 1, entries: [{ ...item, retailPremiumPct: -5 }], batches: [] });
  assert.equal(negative.entries[0].retailPremiumPct, -5);
});

test('applies signed 35% and 40% silver profiles to exact supported item conditions', () => {
  const items = [
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { year: 'unknown' }),
    silver3540Entry('U.S. 40% Kennedy Half Dollar', 'Kennedy silver clad', 'Circulated', { year: '1969-D' })
  ];
  const expected = [[-0.11, 0.09], [-0.01, 0.33]];
  const rows = CollectionCore.calculateHoldings(items, { silver: 100, gold: 2000 }).rows;
  rows.forEach((row, index) => {
    assert.equal(row.retailSource, 'profile');
    assert.equal(row.retailLow, row.melt * (1 + expected[index][0]));
    assert.equal(row.retailHigh, row.melt * (1 + expected[index][1]));
  });
  assert.ok(rows[0].retailLow < rows[0].melt);

  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const catalog = context.window.BB.ch2.cat;
  assert.deepEqual(
    CollectionCore.catalogClassifications(catalog, 'silver', 'U.S. 35% & 40% Partial Silver', 'U.S. 1976-S 40% Bicentennial Set').variants,
    ['Uncirculated', 'Proof']
  );
});

test('keeps 35% and 40% automatic profiles off unsupported variants, conditions, and known years', () => {
  const base = [
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Proof'),
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Uncirculated / BU'),
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { year: 1941 }),
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { year: '1942-D' }),
    silver3540Entry('U.S. 40% Kennedy Half Dollar', 'Kennedy silver clad', 'Uncirculated / BU'),
    silver3540Entry('U.S. 40% Kennedy Half Dollar', 'Kennedy silver clad', 'Circulated', { year: 1970 }),
    silver3540Entry('U.S. 40% Kennedy Half Dollar', 'Kennedy silver clad', 'Circulated', { year: '1970-D' }),
    silver3540Entry('U.S. 40% Eisenhower Dollar', 'Uncirculated', 'Circulated', { year: 1971 }),
    silver3540Entry('U.S. 40% Eisenhower Dollar', 'Uncirculated', 'Uncirculated / BU', { year: 1976 }),
    silver3540Entry('U.S. 40% Eisenhower Dollar', 'Proof', 'Proof', { year: 1971 }),
    silver3540Entry('U.S. 40% Eisenhower Dollar', 'Uncirculated', 'About Uncirculated', { year: 1971 }),
    silver3540Entry('U.S. 40% Eisenhower Dollar', 'Uncirculated', 'Circulated', { year: 1970 }),
    silver3540Entry('U.S. 1976-S 40% Bicentennial Set', 'Proof', 'Uncirculated / BU', { year: 1976 }),
    silver3540Entry('U.S. 1976-S 40% Bicentennial Set', 'Uncirculated', 'Uncirculated / BU', { year: 1976 }),
    silver3540Entry('U.S. 1976-S 40% Bicentennial Set', 'Proof', 'Proof', { year: 1976 }),
    silver3540Entry('U.S. 1976-S 40% Bicentennial Set', 'Proof', 'Proof', { year: 1975 }),
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { category: 'U.S. 90% Silver Coins' }),
    silver3540Entry('U.S. War Nickel', 'Mercury', 'Circulated'),
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { form: 'graded-holder' }),
    silver3540Entry('U.S. 40% Kennedy Half Dollar', 'Kennedy silver clad', 'Circulated', { form: 'graded-holder' })
  ];
  const rows = CollectionCore.calculateHoldings(base, { silver: 100, gold: 2000 }).rows;
  assert.deepEqual(rows.map((row) => row.retailValue), Array(base.length).fill(null));

  const custom = CollectionCore.calculateHoldings([
    silver3540Entry('U.S. 40% Eisenhower Dollar', 'Proof', 'Proof', { retailPremiumPct: 20 }),
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { form: 'graded-holder', retailPremiumPct: 20 })
  ], { silver: 100, gold: 2000 }).rows;
  assert.ok(custom.every((row) => row.retailSource === 'custom'));
  assert.ok(custom.every((row) => row.retailLow === row.melt * 1.2 && row.retailHigh === row.melt * 1.2));

  const manual = CollectionCore.calculateHoldings([
    silver3540Entry('U.S. War Nickel', 'Jefferson wartime nickel', 'Circulated', { collectorValuePerUnit: 25 })
  ], { silver: 100, gold: 2000 }).rows[0];
  assert.equal(manual.retailSource, 'manual');
  assert.equal(manual.retailValue, 25);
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
  const backup = CollectionCore.validateBackup({ format: CollectionCore.FORMAT, version: 1, entries: pieces, batches: [{ id: 'batch-1', createdAt: base.createdAt, entryIds: pieces.map((piece) => piece.id) }] });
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
  const result = CollectionCore.calculateHoldings([entry({ catalogItemId: nickel.catalogId, name: nickel[0], fineOztPerPiece: nickel[3], quantity: 1, unitsPerPackage: 40 })], { silver: 30, gold: 2000 });
  assert.equal(result.totals.other.fineOzt, 0);
  assert.equal(result.totals.other.pieces, 40);
});

test('groups non-precious catalog coins separately without changing saved metals or combined totals', () => {
  const nickel = entry({ id: 'nickel', catalogItemId: 'metals-silver-u-s-buffalo-nickel', name: 'U.S. Buffalo Nickel', category: 'U.S. Non-Silver Coins', fineOztPerPiece: 0, quantity: 1, unitsPerPackage: 40, purchaseCostPerUnit: 10, collectorValuePerUnit: 15 });
  const trump = entry({ id: 'trump', metal: 'gold', catalogItemId: 'metals-gold-2026-p-1-trump-circulating-coin', name: '2026-P $1 Trump Circulating Coin', category: '2026 Semiquincentennial (Trump)', fineOztPerPiece: 0, quantity: 1, unitsPerPackage: 1, purchaseCostPerUnit: 5, collectorValuePerUnit: null });
  const privy = { ...trump, id: 'privy', catalogItemId: 'metals-gold-2026-p-1-trump-july-4th-privy', name: '2026-P $1 Trump · July 4th Privy' };
  const gold = entry({ id: 'gold', metal: 'gold', catalogItemId: 'metals-gold-1-ozt-amer-gold-eagle-buffalo', name: '1 ozt Amer. Gold Eagle / Buffalo', fineOztPerPiece: 1, quantity: 1, unitsPerPackage: 1, purchaseCostPerUnit: 2000, collectorValuePerUnit: 2100 });
  const unknown = entry({ id: 'unknown', catalogItemId: null, name: 'Unidentified item', fineOztPerPiece: 0, quantity: 1, unitsPerPackage: 1, purchaseCostPerUnit: 1, collectorValuePerUnit: null });
  const result = CollectionCore.calculateHoldings([nickel, trump, privy, gold, unknown], { silver: 30, gold: 2000 });
  assert.deepEqual(result.rows.map((row) => row.group), ['other', 'other', 'other', 'gold', 'silver']);
  assert.equal(result.totals.other.pieces, 42);
  assert.equal(result.totals.other.cost, 20);
  assert.equal(result.totals.other.retailValue, 15);
  assert.equal(result.totals.gold.pieces, 1);
  assert.equal(result.totals.silver.pieces, 1);
  assert.equal(result.combined.cost, 2021);
  assert.equal(result.combined.retailEntries, 2);
  assert.equal(result.breakdown.other.length, 2);
  assert.equal(CollectionCore.matchesCollectionFilter(nickel, { metal: 'other', category: 'U.S. Non-Silver Coins', type: 'U.S. Buffalo Nickel' }), true);
  assert.equal(CollectionCore.matchesCollectionFilter(nickel, { metal: 'silver' }), false);
  assert.equal(CollectionCore.matchesCollectionFilter({ ...nickel, catalogItemId: null }, { metal: 'other' }), true);
  assert.equal(CollectionCore.matchesCollectionFilter({ ...nickel, fineOztPerPiece: 1 }, { metal: 'silver' }), true);
  assert.equal(nickel.metal, 'silver');
  assert.equal(trump.metal, 'gold');
});

test('converts custom gram weights to troy ounces and rejects unknown units', () => {
  assert.equal(CollectionCore.weightToOzt(31.1034768, 'g'), 1);
  assert.equal(CollectionCore.weightToOzt(1, 'ozt'), 1);
  assert.throws(() => CollectionCore.weightToOzt(1, 'oz'), /unit must be ozt or g/);
});

test('totals the fine weight of a multi-piece strip using gross weight and fineness', () => {
  const strip = entry({
    form: 'combi-strip', quantity: 1, unitsPerPackage: 5,
    grossOztPerPiece: CollectionCore.weightToOzt(1, 'g'),
    fineOztPerPiece: 0, fineness: 0.999
  });
  const row = CollectionCore.calculateHoldings([strip], { silver: 43.4, gold: 3700 }).rows[0];
  assert.ok(Math.abs(row.fineOzt - CollectionCore.weightToOzt(4.995, 'g')) < 1e-12);
  assert.equal(row.cost, 120);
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
    batches: [],
    photos: []
  };
  const validated = CollectionCore.validateBackup(backup);
  assert.equal(validated.entries.length, 1);
  assert.equal(validated.entries[0].type, '');
  assert.equal(validated.entries[0].variant, '');
  assert.throws(() => CollectionCore.validateBackup({ ...backup, version: 99 }), /Unsupported/);
  assert.throws(() => CollectionCore.validateBackup({ ...backup, entries: [validEntry, validEntry] }), /duplicate entry IDs/);
});

test('validates photo backups without silently dropping data', () => {
  const photo = { entryId: 'entry-1', side: 'front', data: 'data:image/jpeg;base64,/9j/2Q==' };
  const legacy = { format: CollectionCore.FORMAT, version: 1, entries: [entry()], batches: [] };
  const backup = { ...legacy, version: 2, photos: [photo] };
  assert.deepEqual(CollectionCore.validateBackup(legacy).photos, []);
  assert.deepEqual(CollectionCore.validateBackup(backup).photos, [photo]);
  const maxData = 'data:image/jpeg;base64,' + 'A'.repeat(999976);
  assert.equal(CollectionCore.validateBackup({ ...backup, photos: [{ ...photo, data: maxData }] }).photos[0].data.length, 999999);
  assert.throws(() => CollectionCore.validateBackup({ ...legacy, photos: [photo] }), /cannot contain photos/);
  assert.throws(() => CollectionCore.validateBackup({ ...backup, photos: undefined }), /photos array/);
  assert.throws(() => CollectionCore.validateBackup({ ...backup, photos: [photo, photo] }), /duplicate photos/);
  assert.throws(() => CollectionCore.validateBackup({ ...backup, photos: [{ ...photo, entryId: 'missing' }] }), /missing entry/);
  for (const invalid of [
    { ...photo, side: 'left' },
    { ...photo, data: 'data:image/png;base64,AAAA' },
    { ...photo, data: 'data:image/jpeg;base64,abc!' },
    { ...photo, data: 'data:image/jpeg;base64,' },
    { ...photo, data: 'data:image/jpeg;base64,' + 'A'.repeat(1000000) }
  ]) assert.throws(() => CollectionCore.validateBackup({ ...backup, photos: [invalid] }), /invalid photo/);
  assert.throws(() => CollectionCore.validateBackup({ ...backup, photos: Array(20001).fill(photo) }), /supported Vault size/);
  const manyPhotos = Array.from({ length: 210 }, (_, i) => ({ entryId: String(i), side: 'front', data: maxData }));
  const ids = new Set(manyPhotos.map((item) => item.entryId));
  assert.equal(CollectionCore.validatePhotos(manyPhotos.slice(0, 209), ids).length, 209);
  assert.throws(() => CollectionCore.validatePhotos(manyPhotos, ids), /200 MiB aggregate limit/);
});

test('catalog identifiers are unique and independent of catalog position', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const products = Object.values(context.window.BB.ch2.cat).flat(2).flatMap((group) => group.i);
  const ids = products.map((product) => product.catalogId);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^(?:metals-(?:silver|gold)|ag)-[a-z0-9-]+$/.test(id)));
  const original = products[0].catalogId;
  products.reverse();
  assert.equal(products.at(-1).catalogId, original);
});

test('values supported world series by country, weight and variant without valuing special issues', () => {
  const base = entry({
    category: 'World Sovereign & Junk Silver',
    type: 'Australia · Perth Mint · 1 ozt',
    variant: 'Kangaroo',
    condition: 'Uncirculated / BU',
    form: 'loose',
    sealed: false,
    packageCondition: 'unknown',
    collectorValuePerUnit: null,
    quantity: 1,
    unitsPerPackage: 1,
    fineOztPerPiece: 1
  });
  const items = [
    base,
    { ...base, id: 'koala', variant: 'Koala' },
    { ...base, id: 'unknown', variant: 'Lunar' },
    { ...base, id: 'wrong-weight', type: 'Australia · Perth Mint · 1/2 ozt' },
    { ...base, id: 'proof', condition: 'Proof' },
    { ...base, id: 'graded', form: 'graded-holder' },
    { ...base, id: 'legacy', type: '', name: '1 ozt Kangaroo', variant: 'Bullion', catalogItemId: 'metals-silver-1-ozt-kangaroo' }
  ];
  const rows = CollectionCore.calculateHoldings(items, { silver: 100, gold: 2000 }).rows;
  assert.deepEqual(rows.map((row) => row.retailLow), [105, 118, null, null, null, null, 105]);
  assert.equal(rows[1].retailHigh, 155);
  const adjusted = CollectionCore.calculateHoldings([{ ...base, retailPremiumPct: 20 }], { silver: 100, gold: 2000 }).rows[0];
  assert.equal(adjusted.retailLow, 125);
});

test('world catalog classifications group series under their country, mint and weight', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const choices = CollectionCore.catalogClassifications(context.window.BB.ch2.cat, 'silver', 'World Sovereign & Junk Silver', 'Australia · Perth Mint · 1 ozt');
  assert.ok(choices.types.includes('Australia · Perth Mint · 1 ozt'));
  assert.deepEqual(Array.from(choices.variants), ['Kangaroo', 'Koala', 'Kookaburra', 'Lunar', 'Swan', 'Emu']);
});

test('limits the 30 g silver Panda estimate to the sampled 2026 BU issue', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const item = context.window.BB.ch2.cat.silver.flat().flatMap((group) => group.i)
    .find((candidate) => candidate.catalogId === 'metals-silver-30g-silver-panda');
  const coin = entry({
    catalogItemId: item.catalogId, category: 'World Sovereign & Junk Silver',
    type: item.worldType, variant: item.worldVariant, year: 2026, condition: 'Uncirculated / BU',
    form: 'loose', sealed: false, packageCondition: 'unknown',
    quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
  });
  const estimate = (change = {}) => CollectionCore.calculateHoldings([{ ...coin, ...change }], { silver: 43.82, gold: 4000 }).rows[0];
  const range = CollectionCore.catalogRetailRange(item, 43.82, 1);
  assert.equal(range.partial, true);
  assert.equal(estimate().retailLow, range.low);
  assert.equal(estimate().retailHigh, range.high);
  assert.ok(range.low <= 75.17);
  assert.ok(range.high >= 97.97);
  for (const change of [
    { year: null }, { year: 2025 }, { year: 2027 }, { condition: 'Proof' },
    { condition: 'Circulated' }, { form: 'graded-holder' }, { fineOztPerPiece: 1 }
  ]) assert.equal(estimate(change).retailValue, null);
  assert.equal(estimate({ year: 2025, collectorValuePerUnit: 90 }).retailValue, 90);
});

test('world catalog profiles match the estimate used for each series and unsupported series remain manual', () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve('../bb-database.js'), 'utf8'), context);
  const items = context.window.BB.ch2.cat.silver[0].flatMap((group) => group.i).filter((item) => item.worldType);
  for (const item of items) {
    const coin = entry({
      catalogItemId: item.catalogId, category: 'World Sovereign & Junk Silver',
      type: item.worldType, variant: item.worldVariant, condition: 'Uncirculated / BU',
      year: item.catalogId === 'ag-au-koala-half' ? 2012 : item.catalogId === 'metals-silver-1-ozt-silver-panda' ? 2015
        : ['ag-za-big-five-1', 'ag-ca-rockies-2'].includes(item.catalogId) ? 2025
          : ['metals-silver-30g-silver-panda', 'ag-mx-lib-half', 'ag-mx-lib-quarter'].includes(item.catalogId) ? 2026 : null,
      form: 'loose', sealed: false, packageCondition: 'unknown',
      quantity: 1, unitsPerPackage: 1, fineOztPerPiece: item[3], collectorValuePerUnit: null
    });
    const row = CollectionCore.calculateHoldings([coin], { silver: 100, gold: 2000 }).rows[0];
    const catalog = CollectionCore.catalogRetailRange(item, 100, 1);
    if (!catalog || item.worldVariant === 'Lunar') assert.equal(row.retailValue, null, item[0]);
    else {
      assert.equal(row.retailLow, catalog.low, item[0]);
      assert.equal(row.retailHigh, catalog.high, item[0]);
    }
  }
});

test('rejects inconsistent batch membership and numeric overflow', () => {
  const item = entry({ batchId: 'batch-1' });
  const backup = {
    format: CollectionCore.FORMAT,
    version: 1,
    entries: [item],
    batches: [{ id: 'batch-1', createdAt: item.createdAt, entryIds: [] }]
  };
  assert.throws(() => CollectionCore.validateBackup(backup), /membership do not match/);
  assert.throws(() => CollectionCore.calculateHoldings([entry({ quantity: 1000000, purchaseCostPerUnit: Number.MAX_VALUE })], { silver: 30, gold: 2000 }), /numeric range/);
});
