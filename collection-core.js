(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CollectionCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const FORMAT = 'precious-metals-collection';
  const VERSION = 1;
  const FORMS = ['loose', 'roll', 'tube', 'assay-card', 'combi-strip', 'combi-sheet', 'graded-holder', 'other'];
  const PACKAGE_CONDITIONS = ['intact', 'opened', 'damaged', 'unknown'];
  const ITEM_CONDITIONS = ['Unknown', 'Uncirculated / BU', 'Proof', 'About Uncirculated', 'Extremely Fine', 'Very Fine', 'Fine', 'Good', 'Circulated', 'Damaged', 'Other'];
  const TROY_OUNCE_GRAMS = 31.1034768;
  const FINENESS_PRESETS = [
    ['35% silver', 0.35], ['40% silver', 0.4], ['90% (.900)', 0.9],
    ['.625', 0.625], ['.720', 0.72], ['.800', 0.8], ['.833', 0.833], ['.835', 0.835], ['.9167 (22k)', 0.9167],
    ['.925 Sterling', 0.925], ['.958 Britannia', 0.958], ['.986', 0.986],
    ['.990', 0.99], ['.999', 0.999], ['.9999', 0.9999], ['.99999', 0.99999],
    ['24k (pure)', 1], ['23k (.9583)', 0.9583], ['21k (.875)', 0.875], ['18k (.750)', 0.75], ['14k (.585)', 0.585], ['12k (.500)', 0.5], ['10k (.417)', 0.417], ['9k (.375)', 0.375]
  ];
  const SERIES = {
    'U.S. Dime': ['Roosevelt', 'Mercury', 'Barber', 'Seated Liberty'],
    'U.S. Quarter': ['Washington', 'Standing Liberty', 'Barber', 'Seated Liberty'],
    'U.S. Half Dollar': ['Kennedy (1964)', 'Franklin', 'Walking Liberty', 'Barber', 'Seated Liberty'],
    'U.S. Morgan / Peace / Commem Dollar': ['Morgan', 'Peace', 'Modern commemorative'],
    'U.S. War Nickel': ['Jefferson wartime nickel'],
    'U.S. 40% Kennedy Half Dollar': ['Kennedy silver clad'],
    'U.S. $1.00 Gold Dollar': ['Liberty Head', 'Indian Princess'],
    'U.S. $2.50 Quarter Eagle': ['Liberty Head', 'Indian Head'],
    'U.S. $5.00 Half Eagle': ['Liberty Head', 'Indian Head', 'Modern commemorative'],
    'U.S. $10.00 Eagle': ['Liberty Head', 'Indian Head', 'Modern commemorative'],
    'U.S. $20.00 Double Eagle': ['Liberty Head', 'Saint-Gaudens'],
    '80% Silver Dollar': ['Voyageur', 'Commemorative'],
    'U.S. 40% Eisenhower Dollar': ['Uncirculated', 'Proof'],
    'U.S. Buffalo Nickel': ['Type 1 (raised mound)', 'Type 2 (recessed ground)'],
    '10 / 20 Corona': ['Original', 'Restrike'],
    '100 Corona': ['Original', 'Restrike'],
    '2 Pesos': ['Original', 'Restrike'],
    '2.5 Pesos': ['Original', 'Restrike'],
    '10 Francs': ['Swiss', 'French'],
    '20 Francs': ['Swiss', 'French']
  };

  function catalogClassifications(catalog, metal, category, type) {
    const groups = (catalog[metal] || []).flat().filter((group) => group.g === category);
    if (!groups.length) return { types: [], variants: [] };
    const types = groups.flatMap((group) => group.i.map((item) => item[0]));
    const bullionFamily = /Gram Weights|Fractional Troy Ounce|Full Troy Ounce & Heavy Bars|Gram Bars & CombiBars|Troy Ounce Bars & Rounds/.test(category);
    if (bullionFamily) {
      types.push('Round', 'Poured Bar', 'Struck Bar', 'CombiBar');
    }
    let variants = SERIES[type] || [];
    if (/Amer\. Gold Eagle \/ Buffalo/.test(type)) variants = type.startsWith('1 ozt ') ? ['American Gold Eagle', 'American Gold Buffalo'] : ['American Gold Eagle'];
    else if (['Round', 'Poured Bar', 'Struck Bar', 'CombiBar'].includes(type)) {
      variants = ['APMEX', 'Asahi', 'PAMP Suisse', 'Perth Mint', 'Royal Canadian Mint', 'Scottsdale Mint', 'Sunshine Mint', 'Valcambi'];
    } else if (bullionFamily && /Bar \/ Round/.test(type)) {
      variants = ['Round', 'Poured Bar', 'Struck Bar'];
    } else if (bullionFamily && /Bar/.test(type)) {
      variants = ['Poured', 'Struck'];
    } else if (['U.S. Sovereign Bullion', 'World Sovereign & Junk Silver', 'World Bullion Coins'].includes(category) && type && type !== '80% Silver Dollar') {
      variants = ['Bullion', 'Proof', 'Uncirculated'];
    }
    return { types: Array.from(new Set(types)), variants: variants.slice() };
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isFiniteNonNegative(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
  }

  function parseFineness(description) {
    const text = String(description || '').split('|').pop();
    const percent = text.match(/(\d+(?:\.\d+)?)\s*%/);
    if (percent) {
      const value = Number(percent[1]) / 100;
      return value > 0 && value <= 1 ? value : null;
    }
    const decimal = text.match(/(?:^|[^\d])(0?\.\d{3,6})(?=$|[^\d])/);
    if (!decimal) return null;
    const value = Number(decimal[1]);
    return value > 0 && value <= 1 ? value : null;
  }

  function formatCurrency(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('Currency amount must be a finite number.');
    const amount = Math.max(0, value);
    const digits = amount > 999.99 ? 0 : 2;
    return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function weightToOzt(value, unit) {
    if (!isFiniteNonNegative(value)) throw new TypeError('Weight must be a non-negative number.');
    if (unit === 'ozt') return value;
    if (unit === 'g') return value / TROY_OUNCE_GRAMS;
    throw new TypeError('Weight unit must be ozt or g.');
  }

  function parseGrossWeight(raw) {
    const text = String(raw == null ? '' : raw).trim();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) throw new TypeError('Gross weight must be a non-negative number.');
    const fraction = text.split('.')[1] || '';
    if (fraction.length > 5) throw new RangeError('Gross weight can have no more than five decimal places.');
    const value = Number(text);
    if (!isFiniteNonNegative(value)) throw new TypeError('Gross weight must be a non-negative number.');
    return value;
  }

  function validateEntry(entry) {
    if (!isObject(entry)) throw new TypeError('Collection entry must be an object.');
    if (typeof entry.id !== 'string' || !entry.id.trim()) throw new TypeError('Collection entry is missing its ID.');
    if (typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 200) throw new TypeError('Collection entry has an invalid name.');
    if (entry.metal !== 'silver' && entry.metal !== 'gold') throw new TypeError('Collection entry has an invalid metal.');
    if (!FORMS.includes(entry.form)) throw new TypeError('Collection entry has an invalid form.');
    if (!Number.isSafeInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 1000000) throw new TypeError('Collection quantity must be a positive whole number no greater than 1,000,000.');
    if (!Number.isSafeInteger(entry.unitsPerPackage) || entry.unitsPerPackage < 1 || entry.unitsPerPackage > 1000000) throw new TypeError('Units per package must be a positive whole number no greater than 1,000,000.');
    if (entry.quantity * entry.unitsPerPackage > 1000000000) throw new RangeError('Collection entry exceeds the supported item count.');
    if (!isFiniteNonNegative(entry.fineOztPerPiece)) throw new TypeError('Fine ounces per piece must be a non-negative number.');
    if (entry.fineness != null && (!isFiniteNonNegative(entry.fineness) || entry.fineness === 0 || entry.fineness > 1)) {
      throw new TypeError('Fineness must be blank or a value greater than 0 and no greater than 1.');
    }
    if (entry.grossOztPerPiece != null && !isFiniteNonNegative(entry.grossOztPerPiece)) {
      throw new TypeError('Gross ounces per piece must be blank or a non-negative number.');
    }
    if (!isFiniteNonNegative(entry.purchaseCostPerUnit)) throw new TypeError('Purchase cost must be a non-negative number.');
    if (entry.collectorValuePerUnit !== null && !isFiniteNonNegative(entry.collectorValuePerUnit)) {
      throw new TypeError('Collector value must be blank or a non-negative number.');
    }
    if (typeof entry.sealed !== 'boolean') throw new TypeError('Sealed status must be true or false.');
    if (!PACKAGE_CONDITIONS.includes(entry.packageCondition)) throw new TypeError('Collection entry has an invalid package condition.');
    if (entry.form === 'loose' && (entry.sealed || entry.packageCondition !== 'unknown')) throw new TypeError('Loose items cannot have package sealing details.');
    if (typeof entry.purchaseDate !== 'string' || (entry.purchaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(entry.purchaseDate))) {
      throw new TypeError('Purchase date must use YYYY-MM-DD format.');
    }
    if (typeof entry.createdAt !== 'string' || !Number.isFinite(Date.parse(entry.createdAt))) throw new TypeError('Collection entry has an invalid creation date.');
    if (typeof entry.updatedAt !== 'string' || !Number.isFinite(Date.parse(entry.updatedAt))) throw new TypeError('Collection entry has an invalid update date.');
    if (entry.batchId !== null && (typeof entry.batchId !== 'string' || !entry.batchId.trim())) throw new TypeError('Collection entry has an invalid batch ID.');
    if (entry.catalogItemId !== null && (typeof entry.catalogItemId !== 'string' || entry.catalogItemId.length > 200)) throw new TypeError('Collection entry has an invalid catalog item ID.');
    if (typeof entry.category !== 'string' || entry.category.length > 160) throw new TypeError('Collection entry has an invalid category.');
    ['type', 'variant'].forEach((field) => {
      if (entry[field] != null && (typeof entry[field] !== 'string' || entry[field].length > 160)) {
        throw new TypeError(`Collection entry has an invalid ${field}.`);
      }
    });
    ['serial', 'toning'].forEach((field) => {
      if (entry[field] != null && (typeof entry[field] !== 'string' || entry[field].length > 160)) {
        throw new TypeError(`Collection entry has invalid ${field} details.`);
      }
    });
    if (typeof entry.condition !== 'string' || entry.condition.length > 100) throw new TypeError('Collection entry has an invalid condition.');
    if (typeof entry.description !== 'string' || entry.description.length > 2000) throw new TypeError('Collection entry has an invalid description.');
    if (entry.collectorValueSource !== null && (typeof entry.collectorValueSource !== 'string' || entry.collectorValueSource.length > 160)) {
      throw new TypeError('Collector value source is too long.');
    }
    if (entry.collectorValueAsOf !== null && (typeof entry.collectorValueAsOf !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.collectorValueAsOf))) {
      throw new TypeError('Collector value date must use YYYY-MM-DD format.');
    }
    if (!isObject(entry.assay) || typeof entry.assay.issuer !== 'string' || entry.assay.issuer.length > 160 || typeof entry.assay.serial !== 'string' || entry.assay.serial.length > 160) {
      throw new TypeError('Assay details are invalid.');
    }
    if (!isObject(entry.grading) || typeof entry.grading.service !== 'string' || entry.grading.service.length > 160 || typeof entry.grading.grade !== 'string' || entry.grading.grade.length > 80 || typeof entry.grading.labelId !== 'string' || entry.grading.labelId.length > 160) {
      throw new TypeError('Grading details are invalid.');
    }
    return { ...entry, type: entry.type ? entry.type.trim() : '', variant: entry.variant ? entry.variant.trim() : '' };
  }

  function splitLooseEntry(entry, details, makeId) {
    validateEntry(entry);
    if (!Array.isArray(details) || !details.length) return [entry];
    if (entry.form !== 'loose' || entry.quantity !== details.length) {
      throw new TypeError('Add one individual details row for each loose piece.');
    }
    if (entry.serial || entry.toning) throw new TypeError('Use either the single-item fields or the individual details rows, not both.');
    return details.map((detail) => validateEntry({ ...entry, id: makeId(), quantity: 1, serial: detail.serial, toning: detail.toning }));
  }

  function createBreakdownNode(label) {
    return { label, entries: 0, pieces: 0, formCounts: {}, fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailEntries: 0, children: new Map(), unclassified: null };
  }

  function addToBreakdown(node, entry, values) {
    node.entries += entry.quantity;
    node.pieces += values.itemCount;
    node.formCounts[entry.form] = (node.formCounts[entry.form] || 0) + entry.quantity;
    node.fineOzt += values.fineOzt;
    node.melt += values.melt;
    node.cost += values.cost;
    if (values.retailValue !== null) {
      node.retailValue += values.retailValue;
      node.retailEntries += entry.quantity;
    }
  }

  function serializeBreakdownNode(node, unclassifiedLabel) {
    const children = Array.from(node.children.values())
      .sort((a, b) => a.label.localeCompare(b.label))
      .map((child) => serializeBreakdownNode(child, 'Unspecified variant'));
    if (node.unclassified && node.children.size) {
      children.push({
        label: unclassifiedLabel,
        unclassified: true,
        entries: node.unclassified.entries,
        pieces: node.unclassified.pieces,
        formCounts: { ...node.unclassified.formCounts },
        fineOzt: node.unclassified.fineOzt,
        melt: node.unclassified.melt,
        cost: node.unclassified.cost,
        retailValue: node.unclassified.retailValue,
        retailEntries: node.unclassified.retailEntries,
        children: []
      });
    }
    return {
      label: node.label,
      entries: node.entries,
      pieces: node.pieces,
      formCounts: { ...node.formCounts },
      fineOzt: node.fineOzt,
      melt: node.melt,
      cost: node.cost,
      retailValue: node.retailValue,
      retailEntries: node.retailEntries,
      children
    };
  }

  function calculateHoldings(entries, spots) {
    if (!Array.isArray(entries)) throw new TypeError('Holdings must be an array.');
    if (!isObject(spots)) throw new TypeError('Spot prices must be provided.');
    const totals = {
      silver: { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailEntries: 0, entries: 0, pieces: 0 },
      gold: { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailEntries: 0, entries: 0, pieces: 0 }
    };
    const categories = {};
    const breakdown = { silver: new Map(), gold: new Map() };
    const rows = entries.map((raw) => {
      const entry = validateEntry(raw);
      const spot = spots[entry.metal];
      if (!isFiniteNonNegative(spot)) throw new TypeError(`A valid ${entry.metal} spot price is required.`);
      const itemCount = entry.quantity * entry.unitsPerPackage;
      const fineOztPerPiece = entry.grossOztPerPiece != null && entry.fineness != null
        ? entry.grossOztPerPiece * entry.fineness
        : entry.fineOztPerPiece;
      const fineOzt = fineOztPerPiece * itemCount;
      const melt = fineOzt * spot;
      const cost = entry.purchaseCostPerUnit * entry.quantity;
      const retailValue = entry.collectorValuePerUnit == null ? null : entry.collectorValuePerUnit * entry.quantity;
      if (![fineOzt, melt, cost, retailValue === null ? 0 : retailValue].every(Number.isFinite)) {
        throw new RangeError('Collection valuation exceeds the supported numeric range.');
      }
      const summary = totals[entry.metal];
      summary.fineOzt += fineOzt;
      summary.melt += melt;
      summary.cost += cost;
      if (retailValue !== null) {
        summary.retailValue += retailValue;
        summary.retailEntries += entry.quantity;
      }
      summary.entries += entry.quantity;
      summary.pieces += itemCount;
      const categoryKey = `${entry.metal}:${entry.category || 'Uncategorized'}`;
      if (!categories[categoryKey]) categories[categoryKey] = { metal: entry.metal, category: entry.category || 'Uncategorized', entries: 0, pieces: 0, fineOzt: 0, melt: 0, cost: 0, retailValue: 0 };
      categories[categoryKey].entries += entry.quantity;
      categories[categoryKey].pieces += itemCount;
      categories[categoryKey].fineOzt += fineOzt;
      categories[categoryKey].melt += melt;
      categories[categoryKey].cost += cost;
      if (retailValue !== null) categories[categoryKey].retailValue += retailValue;
      const familyName = entry.category.trim() || 'Uncategorized';
      const families = breakdown[entry.metal];
      if (!families.has(familyName)) families.set(familyName, createBreakdownNode(familyName));
      const family = families.get(familyName);
      const values = { itemCount, fineOzt, melt, cost, retailValue };
      addToBreakdown(family, entry, values);
      const typeName = entry.type.trim();
      const variantName = entry.variant.trim();
      const resolvedType = typeName || entry.name.trim() || 'Unnamed holding';
      if (!family.children.has(resolvedType)) family.children.set(resolvedType, createBreakdownNode(resolvedType));
      const type = family.children.get(resolvedType);
      addToBreakdown(type, entry, values);
      if (variantName) {
        if (!type.children.has(variantName)) type.children.set(variantName, createBreakdownNode(variantName));
        addToBreakdown(type.children.get(variantName), entry, values);
      } else {
        if (!type.unclassified) type.unclassified = createBreakdownNode('Unspecified variant');
        addToBreakdown(type.unclassified, entry, values);
      }
      return { id: entry.id, metal: entry.metal, category: entry.category, type: entry.type, variant: entry.variant, quantity: entry.quantity, unitsPerPackage: entry.unitsPerPackage, itemCount, fineOzt, melt, cost, retailValue };
    });
    const combined = ['silver', 'gold'].reduce((sum, metal) => {
      const total = totals[metal];
      sum.fineOzt += total.fineOzt;
      sum.melt += total.melt;
      sum.cost += total.cost;
      sum.retailValue += total.retailValue;
      sum.retailEntries += total.retailEntries;
      sum.entries += total.entries;
      sum.pieces += total.pieces;
      return sum;
    }, { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailEntries: 0, entries: 0, pieces: 0 });
    const serializedBreakdown = {
      silver: Array.from(breakdown.silver.values()).sort((a, b) => a.label.localeCompare(b.label)).map((node) => serializeBreakdownNode(node, 'Unclassified items')),
      gold: Array.from(breakdown.gold.values()).sort((a, b) => a.label.localeCompare(b.label)).map((node) => serializeBreakdownNode(node, 'Unclassified items'))
    };
    return { rows, totals, categories: Object.values(categories), breakdown: serializedBreakdown, combined };
  }

  function matchesCollectionFilter(entry, filter) {
    if (!isObject(entry)) throw new TypeError('Collection entry must be an object.');
    if (!isObject(filter)) throw new TypeError('Collection filter must be an object.');
    if (entry.metal !== filter.metal) return false;
    const category = typeof entry.category === 'string' ? entry.category.trim() || 'Uncategorized' : 'Uncategorized';
    const name = typeof entry.name === 'string' ? entry.name.trim() : '';
    const type = typeof entry.type === 'string' ? entry.type.trim() || name || 'Unnamed holding' : name || 'Unnamed holding';
    const variant = typeof entry.variant === 'string' ? entry.variant.trim() : '';
    if (filter.category != null && category !== filter.category) return false;
    if (filter.type != null && type !== filter.type) return false;
    if (filter.hasVariant && variant !== (filter.variant || '')) return false;
    return true;
  }

  function validateBackup(backup) {
    if (!isObject(backup) || backup.format !== FORMAT || backup.version !== VERSION) {
      throw new TypeError('Unsupported collection backup format or version.');
    }
    if (!Array.isArray(backup.entries) || !Array.isArray(backup.batches)) throw new TypeError('Backup must include entries and batches arrays.');
    if (backup.entries.length > 10000 || backup.batches.length > 10000) throw new RangeError('Backup exceeds the supported collection size.');
    const entries = backup.entries.map((entry) => validateEntry(entry));
    const batches = backup.batches.map((batch) => {
      if (!isObject(batch) || typeof batch.id !== 'string' || !batch.id.trim() || typeof batch.createdAt !== 'string' || !Number.isFinite(Date.parse(batch.createdAt)) || !Array.isArray(batch.entryIds) || batch.entryIds.some((id) => typeof id !== 'string')) {
        throw new TypeError('Backup contains an invalid entry batch.');
      }
      return batch;
    });
    const entryIds = new Set();
    const entriesById = new Map();
    entries.forEach((entry) => {
      if (entryIds.has(entry.id)) throw new TypeError('Backup contains duplicate entry IDs.');
      entryIds.add(entry.id);
      entriesById.set(entry.id, entry);
    });
    const batchIds = new Set();
    const batchMembership = new Map();
    batches.forEach((batch) => {
      if (batchIds.has(batch.id)) throw new TypeError('Backup contains duplicate batch IDs.');
      batchIds.add(batch.id);
      const members = new Set();
      batch.entryIds.forEach((id) => {
        if (!entryIds.has(id)) throw new TypeError('Backup batch refers to a missing entry.');
        if (members.has(id)) throw new TypeError('Backup batch contains duplicate entry IDs.');
        if (entriesById.get(id).batchId !== batch.id) throw new TypeError('Backup entry and batch membership do not match.');
        members.add(id);
        batchMembership.set(id, batch.id);
      });
    });
    if (entries.some((entry) => entry.batchId && !batchIds.has(entry.batchId))) {
      throw new TypeError('Backup entry refers to a missing batch.');
    }
    if (entries.some((entry) => entry.batchId && batchMembership.get(entry.id) !== entry.batchId)) {
      throw new TypeError('Backup entry and batch membership do not match.');
    }
    return { format: FORMAT, version: VERSION, entries, batches };
  }

  return { FORMAT, VERSION, FORMS, PACKAGE_CONDITIONS, ITEM_CONDITIONS, FINENESS_PRESETS, catalogClassifications, splitLooseEntry, parseFineness, formatCurrency, weightToOzt, parseGrossWeight, validateEntry, calculateHoldings, matchesCollectionFilter, validateBackup };
});
