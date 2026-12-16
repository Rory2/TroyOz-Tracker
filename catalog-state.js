(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CatalogState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const VERSION = 2;

  function groupWorldCountries(items) {
    const countries = new Map();
    items.forEach((item, index) => {
      const code = item[7];
      const name = (item.worldType || item[1]).split(' · ')[0];
      if (!code || !name) throw new Error(`Missing country for catalog item: ${item.catalogId}`);
      if (!countries.has(code)) countries.set(code, { code, name, items: [] });
      const spec = item[2];
      const weight = typeof spec === 'string' && spec.startsWith('g:') ? Number(spec.slice(2)) / 31.1035
        : typeof spec === 'string' && spec.startsWith('o:') ? Number(spec.slice(2)) : item[3];
      if (!Number.isFinite(weight) || weight < 0) throw new Error(`Invalid weight for catalog item: ${item.catalogId}`);
      countries.get(code).items.push({ item, index, weight });
    });
    return Array.from(countries.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((country) => ({ ...country, items: country.items.sort((a, b) => a.weight - b.weight || a.index - b.index) }));
  }

  function indexCatalog(catalog) {
    const index = new Map();
    Object.entries(catalog).forEach(([metal, sections]) => sections.forEach((section, s) => {
      let i = 0;
      section.forEach((group) => group.i.forEach((item) => {
        const id = item.catalogId;
        if (typeof id !== 'string' || !id || index.has(id)) throw new Error(`Missing or duplicate catalog ID: ${id}`);
        index.set(id, { m: metal, s, i: i++, it: item, group: group.g });
      }));
    }));
    return index;
  }

  function searchCatalog(index, query) {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return Array.from(index, ([id, entry]) => {
      const { it, m, group } = entry;
      const text = [m, group, it[0], it[1], it[2], it.worldType, it.worldVariant].join(' ').toLowerCase();
      return { id, ...entry, text };
    }).filter(entry => terms.every(term => entry.text.includes(term)));
  }

  function collectionItemShapes(entry, catalogName) {
    let barHint = false;
    for (const description of [entry.variant, entry.type, entry.name, catalogName]) {
      if (!description) continue;
      const round = /\bround\b/i.test(description);
      const bar = /bar\b/i.test(description);
      if (round && bar) return barHint ? ['bar'] : ['round', 'bar'];
      if (round) return ['round'];
      if (bar) return ['bar'];
      if (/\b(?:poured|stamped|struck)\b/i.test(description)) barHint = true;
    }
    return [barHint ? 'bar' : 'round'];
  }

  function migrate(state, legacyIds, index) {
    if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('Invalid saved app state.');
    const version = state.stateVersion == null ? 1 : state.stateVersion;
    if (version !== 1 && version !== VERSION) throw new Error(`Unsupported saved app state version: ${version}`);
    const metal = state.curM == null ? 'silver' : state.curM;
    const section = state.curS == null ? 0 : state.curS;
    if (!['silver', 'gold'].includes(metal) || ![0, 1].includes(section)) throw new Error('Invalid saved catalog selection.');
    const oldId = (key) => {
      const match = /^(silver|gold)-(0|1)-(\d+)$/.exec(key);
      const id = match && legacyIds[match[1]][Number(match[2])][Number(match[3])];
      if (!id || !index.has(id)) throw new Error(`Cannot migrate saved catalog item: ${key}`);
      return id;
    };
    const result = { ...state, stateVersion: VERSION };
    ['bsk', 'qtyM', 'lotM'].forEach((field) => {
      const input = state[field] == null ? {} : state[field];
      if (typeof input !== 'object' || Array.isArray(input)) throw new Error(`Invalid saved ${field}.`);
      const output = {};
      Object.entries(input).forEach(([key, value]) => {
        const id = version === 1 ? oldId(key) : key;
        if (!index.has(id) || Object.prototype.hasOwnProperty.call(output, id)) {
          throw new Error(`Cannot resolve saved catalog item: ${key}`);
        }
        output[id] = value;
      });
      result[field] = output;
    });
    const selected = version === 1
      ? oldId(`${metal}-${section}-${state.selI == null ? 0 : state.selI}`)
      : state.selectedId;
    const found = index.get(selected);
    if (!found || found.m !== metal || found.s !== section) throw new Error('Cannot resolve the saved catalog selection.');
    result.curM = metal;
    result.curS = section;
    result.selectedId = selected;
    delete result.selI;
    return { state: result, migrated: version === 1 };
  }

  return { VERSION, indexCatalog, searchCatalog, migrate, groupWorldCountries, collectionItemShapes };
});
