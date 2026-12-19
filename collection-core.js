(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CollectionCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const FORMAT = 'precious-metals-collection';
  const VERSION = 2;
  const MAX_PHOTO_DATA_LENGTH = 200 * 1024 * 1024;
  const FORMS = ['loose', 'cardboard-flip', 'capsule', 'roll', 'tube', 'assay-card', 'combi-strip', 'combi-sheet', 'graded-holder', 'other'];
  const PACKAGE_CONDITIONS = ['intact', 'opened', 'damaged', 'unknown'];
  const ITEM_CONDITIONS = ['Unknown', 'Uncirculated / BU', 'Proof', 'About Uncirculated', 'Extremely Fine', 'Very Fine', 'Fine', 'Good', 'Circulated', 'Damaged', 'Other'];
  const TROY_OUNCE_GRAMS = 31.1034768;
  const WORLD_SILVER_CATEGORY = 'World Sovereign';
  const LEGACY_WORLD_SILVER_CATEGORY = 'World Sovereign & Junk Silver';
  const canonicalCategory = (category) =>
    category === LEGACY_WORLD_SILVER_CATEGORY ? WORLD_SILVER_CATEGORY : category;
  const displayCategory = canonicalCategory;
  const RP = {
    J90: [0.03, 0.15],
    RZ90: [0.028, 0.085],
    B90: [0.05, 0.20], BQ90: [0.174, 0.315], BH90: [0.080, 0.158],
    H90: [0.05, 0.17],
    MOR: [0.147, 0.462], TD77: [11.112, 14.648],
    M21C: [0.264, 0.300], M21AU: [0.397, 0.403], M21BU: [0.502, 0.545],
    PEA: [0.24, 0.31], PEAC: [0.200, 0.328], PEABU: [0.420, 0.562],
    COM: [0.05, 0.31],
    WN35: [-0.11, 0.09],
    KH40: [-0.01, 0.33],
    EI40: [0.40, 1.35],
    EU40: [0.75, 1.35],
    EP40: [1.238, 2.033],
    SU40: [0.608, 2.819], BQ40: [3.320, 7.323], BH40: [1.004, 2.856],
    SP40: [0.608, 1.546], BQP40: [1.417, 3.938], BHP40: [0.629, 3.165],
    AK1: [0.05, 0.25], AKO: [0.18, 0.55], AKK: [0.15, 0.35], AEMU: [0.264, 0.314],
    ASWN: [0.386, 0.410], AKOH: [1.130, 1.209],
    APH: [0.05, 0.25], CML: [0.08, 0.25], CTM: [0.05, 0.35], CROCK: [0.069, 0.148], C80: [0.071, 0.078],
    CP1: [0.562, 0.573], CP30: [0.778, 1.319], ML1: [0.90, 1.40],
    MLH: [1.436, 4.021], MLQ: [1.436, 7.215], MLT: [11.266, 15.774], ML20: [13.520, 20.280],
    ML2O: [1.153, 2.295], ML5O: [0.617, 1.044], GP1G: [1.416, 1.963],
    GP30G: [0.076, 0.499], GP15G: [0.119, 0.377], GP8G: [0.184, 0.390],
    AUR20: [0.346, 0.351], AUR10: [0.157, 0.282], AUR4: [0.064, 0.196], AUR2: [0.066, 0.171],
    AUB10: [0.127, 0.131], AUB10S: [0.113, 0.136], AUB2: [0.051, 0.101], AUB2A: [0.093, 0.123],
    SAK: [0.05, 0.25], SAB5: [2.321, 3.040], GBB: [0.05, 0.20], GBT: [0.117, 0.211], ASE: [0.10, 0.45],
    AG1G: [1.75, 2.85], AG1B: [0.05, 0.26], AG1R: [0.02, 0.17], AG5B: [0.06, 0.07], AG10B: [0.03, 0.13],
    AGR10: [0.394, 0.468], AGR4: [0.191, 0.241], AGR2: [0.09, 0.104], AGR2O: [0.059, 0.086],
    AG5G: [0.413, 2.832], AG10G: [0.284, 0.582], AG20G: [0.293, 0.337],
    AG100G: [0.05, 0.114], AGKG: [0.027, 0.06], AG100O: [0.032, 0.038],
    LU27H: [0.242, 0.249], LU26A: [0.15, 1.044], LU27A: [0.129, 0.208],
    LU26B: [0.167, 0.169], LU27B: [0.172, 0.195], LU26C: [0.572, 0.575], LU27C: [0.135, 0.180],
    AE10: [0.13, 0.16], AE4: [0.09, 0.13], AE2: [0.07, 0.10], AE1: [0.045, 0.09],
    AB1: [0.05, 0.12], AM1: [0.035, 0.06], AU1B: [0.01, 0.055], AU5G: [0.095, 0.14],
    AUPH: [0.035, 0.06], AUBR: [0.035, 0.06], AUBR10: [0.095, 0.126],
    AUBR4: [0.072, 0.096], AM10: [0.116, 0.303], AM2: [0.079, 0.09],
    AUPH10: [0.098, 0.148], AUPH4: [0.095, 0.11],
    AM20: [0.322, 0.345], AM4: [0.094, 0.102],
    KR10: [0.133, 0.16], KR4: [0.075, 0.099], KR2: [0.064, 0.068], KR1: [0.029, 0.03],
    AU05G: [0.465, 0.629], AU1G: [0.118, 0.246], AU2G: [0.124, 0.230], AU25G: [0.087, 0.17], AU10G: [0.053, 0.064],
    AU20G: [0.034, 0.058], AU50G: [0.02, 0.024], AU100G: [0.018, 0.07],
    DU1: [0.074, 0.108], CO10: [0.031, 0.174], CO100: [0.013, 0.015], MX2: [0.406, 0.410], MX5: [0.053, 0.182],
    MX25: [0.167, 0.267], MX20: [0.036, 0.053], MX50: [0.033, 0.042],
    NL10: [0.045, 0.069], FRF10: [0.129, 0.180], CHF20: [0.052, 0.055], FRF20: [0.054, 0.074], GBH: [0.107, 0.204], GB1: [0.05, 0.081],
    USL5: [0.047, 0.081], USL10: [0.044, 0.054], USL20: [0.034, 0.041],
    USL1: [1.966, 2.114], USL25: [0.424, 0.429], USI25: [0.391, 0.529], USI5: [0.138, 0.142],
    USI25XF: [0.409, 0.471], USL5VF: [0.077, 0.100], USL10VF: [0.041, 0.048],
    USL10XF: [0.035, 0.039], USL20XF: [0.033, 0.041],
    USI5AU: [0.113, 0.170], USI10VF: [0.075, 0.081], USI10AU: [0.090, 0.170],
    USSG20AU: [0.033, 0.041], USSG20XF: [0.050, 0.056]
  };
  const RF = { AG1G: 3 };
  const NON_PRECIOUS_COINS = new Map([
    ['metals-silver-u-s-buffalo-nickel', ['silver', 'U.S. Buffalo Nickel']],
    ['metals-gold-2026-p-1-trump-circulating-coin', ['gold', '2026-P $1 Trump Circulating Coin']],
    ['metals-gold-2026-p-1-trump-july-4th-privy', ['gold', '2026-P $1 Trump · July 4th Privy']]
  ]);
  const REVIEWED = new Set(['J90', 'RZ90', 'H90', 'MOR', 'TD77', 'M21AU', 'M21BU', 'PEA', 'WN35', 'KH40', 'EU40', 'EP40', 'SU40', 'SP40', 'BQ40', 'BH40', 'BQP40', 'BHP40', 'AK1', 'AKO', 'AKK', 'ASWN', 'AKOH', 'APH', 'CML', 'CTM', 'CROCK', 'C80', 'CP1', 'CP30', 'ML1', 'MLH', 'MLQ', 'MLT', 'ML20', 'ML2O', 'ML5O', 'GP1G', 'GP30G', 'GP15G', 'GP8G', 'SAK', 'SAB5', 'GBB', 'ASE', 'AG1G', 'AG1B', 'AG1R', 'AG5B', 'AG10B', 'AE10', 'AE4', 'AE2', 'AE1', 'AB1', 'AM1', 'AU1B', 'AU5G', 'AUPH', 'AUBR', 'AUBR10', 'AUBR4', 'AM10', 'AM2', 'AUPH10', 'AUPH4', 'AM20', 'AM4', 'KR10', 'KR4', 'KR2', 'KR1', 'AU1G', 'AU25G', 'AU10G', 'AU20G', 'AU50G', 'AU100G', 'DU1', 'CO100', 'MX2', 'MX25', 'MX20', 'MX50', 'NL10', 'CHF20', 'FRF20', 'GB1', 'AGR10', 'AGR4', 'AGR2', 'AGR2O', 'AG100G', 'AGKG', 'AG100O', 'USL5', 'USL10', 'USL20', 'LU27H', 'LU26A', 'LU27A', 'LU26B', 'LU27B', 'LU26C', 'LU27C', 'USL25', 'USI25', 'USI5', 'USL10XF', 'USL20XF', 'USI5AU', 'USI10VF', 'USI10AU', 'USSG20AU', 'USSG20XF', 'AG5G', 'AG10G', 'AU05G', 'CO10', 'MX5', 'GBH', 'AEMU', 'GBT', 'AG20G', 'AU2G']);
  ['AUR20', 'AUR10', 'AUR4', 'AUR2', 'AUB10', 'AUB10S', 'AUB2', 'AUB2A', 'FRF10', 'USL1', 'BQ90', 'BH90', 'M21C', 'PEAC', 'PEABU', 'USI25XF', 'USL5VF', 'USL10VF'].forEach((code) => REVIEWED.add(code));
  const RC = {
    'metals-silver-u-s-dime': ['J90', 'RZ90', 'B90'],
    'metals-silver-u-s-quarter': ['J90', 'BQ90'],
    'metals-silver-u-s-half-dollar': ['H90', 'BH90'],
    'metals-silver-u-s-morgan-peace-commem-dollar': ['MOR', 'M21C', 'M21AU', 'M21BU', 'PEA', 'PEAC', 'PEABU', 'COM'],
    'metals-silver-u-s-trade-dollar': ['TD77'],
    'metals-silver-u-s-40-eisenhower-dollar': ['EI40', 'EU40', 'EP40'],
    'metals-silver-u-s-1976-s-40-bicentennial-set': ['SU40', 'SP40'],
    'ag-us-bic-quarter': ['BQ40', 'BQP40'],
    'ag-us-bic-half': ['BH40', 'BHP40'],
    'metals-silver-1-ozt-generic-bar-round': ['AG1B', 'AG1R'],
    'metals-silver-5-ozt-bar-round': ['AG5B'],
    'metals-silver-10-ozt-silver-bar': ['AG10B'],
    'metals-silver-1-10-ozt-bar-round': ['AGR10'],
    'metals-silver-1-4-ozt-bar-round': ['AGR4'],
    'metals-silver-1-2-ozt-bar-round': ['AGR2'],
    'metals-silver-2-ozt-round-coin': ['AGR2O'],
    'metals-silver-100-gram-silver-bar': ['AG100G'],
    'metals-silver-5-gram-silver-bar': ['AG5G'],
    'metals-silver-10-gram-silver-bar': ['AG10G'],
    'metals-silver-20-gram-silver-bar': ['AG20G'],
    'metals-silver-1-kilogram-silver-bar': ['AGKG'],
    'metals-silver-100-ozt-silver-bar': ['AG100O'],
    'ag-au-lunar-half': ['LU27H'],
    'ag-au-lunar-1': ['LU26A', 'LU27A'],
    'ag-au-lunar-2': ['LU26B', 'LU27B'],
    'ag-au-lunar-5': ['LU26C', 'LU27C'],
    'metals-gold-u-s-1-00-gold-dollar': ['USL1'],
    'metals-gold-u-s-2-50-quarter-eagle': ['USL25', 'USI25', 'USI25XF'],
    'metals-gold-u-s-5-00-half-eagle': ['USL5', 'USL5VF', 'USI5', 'USI5AU'],
    'metals-gold-u-s-10-00-eagle': ['USL10', 'USL10XF', 'USL10VF', 'USI10VF', 'USI10AU'],
    'metals-gold-u-s-20-00-double-eagle': ['USL20', 'USL20XF', 'USSG20AU', 'USSG20XF'],
    'metals-gold-1-10-ozt-amer-gold-eagle-buffalo': ['AE10'],
    'metals-gold-1-4-ozt-amer-gold-eagle-buffalo': ['AE4'],
    'metals-gold-1-2-ozt-amer-gold-eagle-buffalo': ['AE2'],
    'metals-gold-1-ozt-amer-gold-eagle-buffalo': ['AE1', 'AB1'],
    'metals-gold-1-ozt-gold-maple-leaf': ['AM1'],
    'metals-gold-30g-gold-panda': ['GP30G'],
    'metals-gold-15g-gold-panda': ['GP15G'],
    'metals-gold-8g-gold-panda': ['GP8G'],
    'metals-gold-1g-gold-panda': ['GP1G'],
    'metals-gold-1-10-ozt-gold-maple-leaf': ['AM10'],
    'metals-gold-1-2-ozt-gold-maple-leaf': ['AM2'],
    'metals-gold-1-20-ozt-gold-maple-leaf': ['AM20'],
    'metals-gold-1-4-ozt-gold-maple-leaf': ['AM4'],
    'metals-gold-1-ozt-gold-philharmonic': ['AUPH'],
    'metals-gold-1-10-ozt-gold-philharmonic': ['AUPH10'],
    'metals-gold-1-4-ozt-gold-philharmonic': ['AUPH4'],
    'metals-gold-1-10-ozt-gold-krugerrand': ['KR10'],
    'metals-gold-1-4-ozt-gold-krugerrand': ['KR4'],
    'metals-gold-1-2-ozt-gold-krugerrand': ['KR2'],
    'metals-gold-1-ozt-gold-krugerrand': ['KR1'],
    'metals-gold-1-ozt-gold-britannia': ['AUBR'],
    'metals-gold-1-10-ozt-gold-britannia': ['AUBR10'],
    'metals-gold-1-4-ozt-gold-britannia': ['AUBR4'],
    'metals-gold-1-ozt-gold-assay-bar': ['AU1B'],
    'metals-gold-1-20-ozt-bar-round': ['AUR20'],
    'metals-gold-1-10-ozt-bar-round': ['AUR10', 'AUB10', 'AUB10S'],
    'metals-gold-1-4-ozt-bar-round': ['AUR4'],
    'metals-gold-1-2-ozt-bar-round': ['AUR2', 'AUB2', 'AUB2A'],
    'metals-gold-5-gram-assay-bar': ['AU5G'],
    'metals-gold-1-gram-combibar-assay-bar': ['AU1G'],
    'metals-gold-0-5-gram-assay-gold-bar': ['AU05G'],
    'metals-gold-2-gram-gold-bar': ['AU2G'],
    'metals-gold-2-5-gram-assay-bar': ['AU25G'],
    'metals-gold-10-gram-assay-bar': ['AU10G'],
    'metals-gold-20-gram-assay-bar': ['AU20G'],
    'metals-gold-50-gram-assay-bar': ['AU50G'],
    'metals-gold-100-gram-assay-bar': ['AU100G'],
    'metals-gold-1-ducat': ['DU1'],
    'metals-gold-10-20-corona': ['CO10'],
    'metals-gold-100-corona': ['CO100'],
    'metals-gold-2-pesos': ['MX2'],
    'metals-gold-5-pesos': ['MX5'],
    'metals-gold-2-5-pesos': ['MX25'],
    'metals-gold-20-pesos-azteca': ['MX20'],
    'metals-gold-50-pesos-centenario': ['MX50'],
    'metals-gold-10-gulden': ['NL10'],
    'metals-gold-10-francs': ['FRF10'],
    'metals-gold-20-francs': ['CHF20', 'FRF20'],
    'metals-gold-gold-sovereign': ['GB1'],
    'metals-gold-half-sovereign': ['GBH']
  };
  const GOLD_GRAM_BARS = new Map([
    ['0.5 Gram Assay Gold Bar', [0.5, 'AU05G']],
    ['1 Gram CombiBar / Assay Bar', [1, 'AU1G']],
    ['2 Gram Gold Bar', [2, 'AU2G']],
    ['2.5 Gram Assay Bar', [2.5, 'AU25G']],
    ['5 Gram Assay Bar', [5, 'AU5G']],
    ['10 Gram Assay Bar', [10, 'AU10G']],
    ['20 Gram Assay Bar', [20, 'AU20G']],
    ['50 Gram Assay Bar', [50, 'AU50G']],
    ['100 Gram Assay Bar', [100, 'AU100G']]
  ]);
  const LIMITED_SILVER_BULLION = new Map([
    ['5 Gram Silver Bar', ['Gram Weights', 5 / TROY_OUNCE_GRAMS, 'AG5G', ['', 'Poured', 'Struck']]],
    ['10 Gram Silver Bar', ['Gram Weights', 10 / TROY_OUNCE_GRAMS, 'AG10G', ['', 'Poured', 'Struck']]],
    ['20 Gram Silver Bar', ['Gram Weights', 20 / TROY_OUNCE_GRAMS, 'AG20G', ['', 'Poured', 'Struck']]],
    ['1/10 ozt Bar / Round', ['Fractional Troy Ounce', 0.1, 'AGR10', ['Round']]],
    ['1/4 ozt Bar / Round', ['Fractional Troy Ounce', 0.25, 'AGR4', ['Round']]],
    ['1/2 ozt Bar / Round', ['Fractional Troy Ounce', 0.5, 'AGR2', ['Round']]],
    ['2 ozt Round / Coin', ['Full Troy Ounce & Heavy Bars', 2, 'AGR2O', ['Round']]],
    ['100 Gram Silver Bar', ['Gram Weights', 100 / TROY_OUNCE_GRAMS, 'AG100G', ['', 'Poured', 'Struck']]],
    ['1 Kilogram Silver Bar', ['Full Troy Ounce & Heavy Bars', 1000 / TROY_OUNCE_GRAMS, 'AGKG', ['', 'Poured', 'Struck']]],
    ['100 ozt Silver Bar', ['Full Troy Ounce & Heavy Bars', 100, 'AG100O', ['', 'Poured', 'Struck']]]
  ]);
  const LIMITED_US_GOLD = new Map([
    ['U.S. $1.00 Gold Dollar', [
      [0.0484, 'USL1', 'Liberty Head', 'Extremely Fine', 1849, 1854]
    ]],
    ['U.S. $2.50 Quarter Eagle', [
      [0.1209, 'USL25', 'Liberty Head', 'Extremely Fine', 1840, 1907],
      [0.1209, 'USI25', 'Indian Head', 'Very Fine', 1908, 1929],
      [0.1209, 'USI25XF', 'Indian Head', 'Extremely Fine', 1908, 1929]
    ]],
    ['U.S. $5.00 Half Eagle', [
      [0.2419, 'USL5', 'Liberty Head', 'Extremely Fine', 1839, 1908],
      [0.2419, 'USL5VF', 'Liberty Head', 'Very Fine', 1839, 1908],
      [0.2419, 'USI5', 'Indian Head', 'Extremely Fine', 1908, 1929],
      [0.2419, 'USI5AU', 'Indian Head', 'About Uncirculated', 1908, 1929]
    ]],
    ['U.S. $10.00 Eagle', [
      [0.4838, 'USL10', 'Liberty Head', 'About Uncirculated', 1838, 1907],
      [0.4838, 'USL10XF', 'Liberty Head', 'Extremely Fine', 1838, 1907],
      [0.4838, 'USL10VF', 'Liberty Head', 'Very Fine', 1838, 1907],
      [0.4838, 'USI10VF', 'Indian Head', 'Very Fine', 1907, 1933],
      [0.4838, 'USI10AU', 'Indian Head', 'About Uncirculated', 1907, 1933]
    ]],
    ['U.S. $20.00 Double Eagle', [
      [0.9675, 'USL20', 'Liberty Head', 'About Uncirculated', 1849, 1907],
      [0.9675, 'USL20XF', 'Liberty Head', 'Extremely Fine', 1849, 1907],
      [0.9675, 'USSG20AU', 'Saint-Gaudens', 'About Uncirculated', 1907, 1933],
      [0.9675, 'USSG20XF', 'Saint-Gaudens', 'Extremely Fine', 1907, 1933]
    ]]
  ]);
  const LUNAR_SILVER = new Map([
    ['Australia · Perth Mint · 1/2 ozt', [0.5, new Map([[2027, 'LU27H']])]],
    ['Australia · Perth Mint · 1 ozt', [1, new Map([[2026, 'LU26A'], [2027, 'LU27A']])]],
    ['Australia · Perth Mint · 2 ozt', [2, new Map([[2026, 'LU26B'], [2027, 'LU27B']])]],
    ['Australia · Perth Mint · 5 ozt', [5, new Map([[2026, 'LU26C'], [2027, 'LU27C']])]]
  ]);
  const LIMITED_GOLD = new Set([
    'metals-gold-1-20-ozt-gold-maple-leaf', 'metals-gold-1-4-ozt-gold-maple-leaf',
    'metals-gold-1-10-ozt-gold-krugerrand', 'metals-gold-1-4-ozt-gold-krugerrand',
    'metals-gold-1-2-ozt-gold-krugerrand', 'metals-gold-1-ozt-gold-krugerrand',
    'metals-gold-1-gram-combibar-assay-bar', 'metals-gold-2-5-gram-assay-bar',
    'metals-gold-10-gram-assay-bar', 'metals-gold-20-gram-assay-bar',
    'metals-gold-50-gram-assay-bar', 'metals-gold-100-gram-assay-bar',
    'metals-gold-1-ducat', 'metals-gold-100-corona', 'metals-gold-2-pesos',
    'metals-gold-2-5-pesos', 'metals-gold-20-pesos-azteca', 'metals-gold-50-pesos-centenario',
    'metals-gold-10-gulden', 'metals-gold-10-francs', 'metals-gold-20-francs', 'metals-gold-gold-sovereign',
    'metals-gold-u-s-1-00-gold-dollar', 'metals-gold-u-s-2-50-quarter-eagle', 'metals-gold-u-s-5-00-half-eagle', 'metals-gold-u-s-10-00-eagle', 'metals-gold-u-s-20-00-double-eagle',
    'metals-gold-30g-gold-panda', 'metals-gold-15g-gold-panda', 'metals-gold-8g-gold-panda',
    'metals-gold-1-20-ozt-bar-round', 'metals-gold-1-10-ozt-bar-round',
    'metals-gold-1-4-ozt-bar-round', 'metals-gold-1-2-ozt-bar-round',
    'metals-gold-1g-gold-panda', 'metals-gold-0-5-gram-assay-gold-bar',
    'metals-gold-10-20-corona', 'metals-gold-5-pesos', 'metals-gold-half-sovereign', 'metals-gold-2-gram-gold-bar'
  ]);
  const LIMITED_SILVER = new Set([
    'metals-silver-1-10-ozt-bar-round', 'metals-silver-1-4-ozt-bar-round',
    'metals-silver-1-2-ozt-bar-round', 'metals-silver-2-ozt-round-coin',
    'metals-silver-100-gram-silver-bar', 'metals-silver-1-kilogram-silver-bar', 'metals-silver-100-ozt-silver-bar',
    'ag-au-lunar-half', 'ag-au-lunar-1', 'ag-au-lunar-2', 'ag-au-lunar-5',
    'metals-silver-80-silver-dollar', 'ag-mx-lib-half', 'ag-mx-lib-quarter', 'metals-silver-5-gram-silver-bar', 'metals-silver-10-gram-silver-bar',
    'metals-silver-20-gram-silver-bar', 'ag-au-emu-1', 'ag-gb-tudor-2',
    'ag-us-bic-quarter', 'ag-us-bic-half', 'ag-mx-lib-2', 'ag-mx-lib-5',
    'ag-au-swan-1', 'ag-au-koala-half', 'ag-mx-lib-tenth', 'ag-mx-lib-twentieth',
    'metals-silver-u-s-trade-dollar', 'metals-silver-1-ozt-silver-panda', 'ag-za-big-five-1', 'ag-ca-rockies-2'
  ]);
  const GOLD_EAGLES = new Map([
    ['1/10 ozt Amer. Gold Eagle / Buffalo', [0.1, 'AE10']],
    ['1/4 ozt Amer. Gold Eagle / Buffalo', [0.25, 'AE4']],
    ['1/2 ozt Amer. Gold Eagle / Buffalo', [0.5, 'AE2']],
    ['1 ozt Amer. Gold Eagle / Buffalo', [1, 'AE1']]
  ]);
  const RW = new Map([
    ['Australia · Perth Mint · 1 ozt', new Map([['Kangaroo', 'AK1'], ['Koala', 'AKO'], ['Kookaburra', 'AKK'], ['Emu', 'AEMU'], ['Swan', 'ASWN']])],
    ['Australia · Perth Mint · 1/2 ozt', new Map([['Koala', 'AKOH']])],
    ['Austria · Austrian Mint · 1 ozt', new Map([['Philharmonic', 'APH']])],
    ['Canada · Royal Canadian Mint · 1 ozt', new Map([['Maple Leaf', 'CML']])],
    ['Canada · Royal Canadian Mint · 2 ozt', new Map([['Twin Maples', 'CTM'], ['The Rockies', 'CROCK']])],
    ['80% Silver Dollar', new Map([['Voyageur', 'C80'], ['Commemorative', 'C80']])],
    ['China · 1 ozt', new Map([['Panda (older issue)', 'CP1']])],
    ['China · 30 g', new Map([['Panda', 'CP30']])],
    ['Mexico · Casa de Moneda · 1 ozt', new Map([['Libertad', 'ML1']])],
    ['Mexico · Casa de Moneda · 1/2 ozt', new Map([['Libertad', 'MLH']])],
    ['Mexico · Casa de Moneda · 1/4 ozt', new Map([['Libertad', 'MLQ']])],
    ['Mexico · Casa de Moneda · 1/10 ozt', new Map([['Libertad', 'MLT']])],
    ['Mexico · Casa de Moneda · 1/20 ozt', new Map([['Libertad', 'ML20']])],
    ['Mexico · Casa de Moneda · 2 ozt', new Map([['Libertad', 'ML2O']])],
    ['Mexico · Casa de Moneda · 5 ozt', new Map([['Libertad', 'ML5O']])],
    ['South Africa · South African Mint · 1 ozt', new Map([['Krugerrand', 'SAK'], ['Big Five', 'SAB5']])],
    ['United Kingdom · Royal Mint · 1 ozt', new Map([['Britannia', 'GBB']])],
    ['United Kingdom · Royal Mint · 2 ozt', new Map([['Tudor Beasts', 'GBT']])]
  ]);
  const LEGACY_WORLD = new Map([
    ['metals-silver-1-ozt-kangaroo', ['1 ozt Kangaroo', 'AK1']],
    ['metals-silver-1-ozt-philharmonic', ['1 ozt Philharmonic', 'APH']],
    ['metals-silver-1-ozt-maple-leaf', ['1 ozt Maple Leaf', 'CML']],
    ['metals-silver-1-ozt-silver-panda', ['1 ozt Silver Panda', 'CP1']],
    ['metals-silver-30g-silver-panda', ['30g Silver Panda', 'CP30']],
    ['metals-silver-1-ozt-libertad', ['1 ozt Libertad', 'ML1']],
    ['metals-silver-1-ozt-krugerrand', ['1 ozt Krugerrand', 'SAK']],
    ['metals-silver-1-ozt-britannia', ['1 ozt Britannia', 'GBB']]
  ]);
  const R90 = new Map([
    ['U.S. Dime', new Map([['Roosevelt', 'RZ90'], ['Mercury', 'J90'], ['Barber', 'B90']])],
    ['U.S. Quarter', new Map([['Washington', 'J90'], ['Standing Liberty', 'J90'], ['Barber', 'BQ90']])],
    ['U.S. Half Dollar', new Map([['Kennedy (1964)', 'H90'], ['Franklin', 'H90'], ['Walking Liberty', 'H90'], ['Barber', 'BH90']])],
    ['U.S. Morgan / Peace / Commem Dollar', new Map([['Morgan', 'MOR'], ['Peace', 'PEA'], ['Modern commemorative', 'COM']])]
  ]);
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
    'U.S. 1976-S 40% Bicentennial Set': ['Uncirculated', 'Proof'],
    'U.S. Buffalo Nickel': ['Type 1 (raised mound)', 'Type 2 (recessed ground)'],
    '1 Ducat': ['Original', 'Restrike'],
    '10 / 20 Corona': ['Original', 'Restrike'],
    '100 Corona': ['Original', 'Restrike'],
    '2 Pesos': ['Original', 'Restrike'],
    '2.5 Pesos': ['Original', 'Restrike'],
    '10 Francs': ['Swiss', 'French'],
    '20 Francs': ['Swiss', 'French']
  };

  function catalogClassifications(catalog, metal, category, type) {
    category = canonicalCategory(category, metal);
    const groups = (catalog[metal] || []).flat().filter((group) => group.g === category);
    if (!groups.length) return { types: [], variants: [] };
    const items = groups.flatMap((group) => group.i);
    const types = items.map((item) => item.worldType || item[0]);
    const bullionFamily = /Gram Weights|Fractional Troy Ounce|Full Troy Ounce & Heavy Bars|Gram Bars & CombiBars|Troy Ounce Bars & Rounds/.test(category);
    if (bullionFamily) {
      types.push('Round', 'Poured Bar', 'Struck Bar', 'CombiBar');
    }
    const worldVariants = items.filter((item) => item.worldType === type).map((item) => item.worldVariant);
    let variants = worldVariants.length ? worldVariants : SERIES[type] || [];
    if (/Amer\. Gold Eagle \/ Buffalo/.test(type)) variants = type.startsWith('1 ozt ') ? ['American Gold Eagle', 'American Gold Buffalo'] : ['American Gold Eagle'];
    else if (['Round', 'Poured Bar', 'Struck Bar', 'CombiBar'].includes(type)) {
      variants = ['APMEX', 'Asahi', 'PAMP Suisse', 'Perth Mint', 'Royal Canadian Mint', 'Scottsdale Mint', 'Sunshine Mint', 'Valcambi'];
    } else if (bullionFamily && /Bar \/ Round/.test(type)) {
      variants = ['Round', 'Poured Bar', 'Struck Bar'];
    } else if (bullionFamily && type === '2 ozt Round / Coin') {
      variants = ['Round', 'Coin'];
    } else if (bullionFamily && /Bar/.test(type)) {
      variants = ['Poured', 'Struck'];
    } else if (!worldVariants.length && ['U.S. Sovereign Bullion', WORLD_SILVER_CATEGORY, 'World Bullion Coins'].includes(category) && type && type !== '80% Silver Dollar') {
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

  function roundRetailEstimate(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('Retail amount must be a finite number.');
    const amount = Math.max(0, value);
    const increment = amount > 100 ? 10 : amount > 50 ? 5 : 1;
    const rounded = Math.ceil(amount / increment) * increment;
    if (!Number.isFinite(rounded)) throw new RangeError('Retail amount exceeds the supported numeric range.');
    return rounded;
  }

  function formatRetailEstimate(value) {
    return '$' + roundRetailEstimate(value).toLocaleString('en-US', { maximumFractionDigits: 0 });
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
    if (!isObject(entry)) throw new TypeError('Vault entry must be an object.');
    if (typeof entry.id !== 'string' || !entry.id.trim()) throw new TypeError('Vault entry is missing its ID.');
    if (typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 200) throw new TypeError('Vault entry has an invalid name.');
    if (entry.metal !== 'silver' && entry.metal !== 'gold') throw new TypeError('Vault entry has an invalid metal.');
    if (!FORMS.includes(entry.form)) throw new TypeError('Vault entry has an invalid form.');
    if (!Number.isSafeInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 1000000) throw new TypeError('Vault quantity must be a positive whole number no greater than 1,000,000.');
    if (!Number.isSafeInteger(entry.unitsPerPackage) || entry.unitsPerPackage < 1 || entry.unitsPerPackage > 1000000) throw new TypeError('Units per package must be a positive whole number no greater than 1,000,000.');
    if (entry.quantity * entry.unitsPerPackage > 1000000000) throw new RangeError('Vault entry exceeds the supported item count.');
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
    if (entry.retailPremiumPct != null && (typeof entry.retailPremiumPct !== 'number'
      || !Number.isFinite(entry.retailPremiumPct) || entry.retailPremiumPct < -100)) {
      throw new TypeError('Retail premium modifier must be blank or a percentage of at least -100%.');
    }
    if (entry.retailFloorPerPiece != null && !isFiniteNonNegative(entry.retailFloorPerPiece)) {
      throw new TypeError('Retail floor per piece must be blank or a non-negative amount.');
    }
    const low = entry.retailLowPct, high = entry.retailHighPct;
    if ((low == null) !== (high == null) || (low != null &&
      (typeof low !== 'number' || typeof high !== 'number' || !Number.isFinite(low) || !Number.isFinite(high) || low < -100 || high < low))) {
      throw new TypeError('Custom retail premiums must both be provided, at least -100%, and ordered low to high.');
    }
    if (typeof entry.sealed !== 'boolean') throw new TypeError('Sealed status must be true or false.');
    if (!PACKAGE_CONDITIONS.includes(entry.packageCondition)) throw new TypeError('Vault entry has an invalid package condition.');
    if (entry.form === 'loose' && (entry.sealed || entry.packageCondition !== 'unknown')) throw new TypeError('Loose items cannot have package sealing details.');
    if (typeof entry.purchaseDate !== 'string' || (entry.purchaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(entry.purchaseDate))) {
      throw new TypeError('Purchase date must use YYYY-MM-DD format.');
    }
    if (typeof entry.createdAt !== 'string' || !Number.isFinite(Date.parse(entry.createdAt))) throw new TypeError('Vault entry has an invalid creation date.');
    if (typeof entry.updatedAt !== 'string' || !Number.isFinite(Date.parse(entry.updatedAt))) throw new TypeError('Vault entry has an invalid update date.');
    if (entry.batchId !== null && (typeof entry.batchId !== 'string' || !entry.batchId.trim())) throw new TypeError('Vault entry has an invalid batch ID.');
    if (entry.catalogItemId !== null && (typeof entry.catalogItemId !== 'string' || entry.catalogItemId.length > 200)) throw new TypeError('Vault entry has an invalid catalog item ID.');
    if (typeof entry.category !== 'string' || entry.category.length > 160) throw new TypeError('Vault entry has an invalid category.');
    ['type', 'variant'].forEach((field) => {
      if (entry[field] != null && (typeof entry[field] !== 'string' || entry[field].length > 160)) {
        throw new TypeError(`Vault entry has an invalid ${field}.`);
      }
    });
    ['issuer', 'serial', 'toning'].forEach((field) => {
      if (entry[field] != null && (typeof entry[field] !== 'string' || entry[field].length > 160)) {
        throw new TypeError(`Vault entry has invalid ${field} details.`);
      }
    });
    if (typeof entry.condition !== 'string' || entry.condition.length > 100) throw new TypeError('Vault entry has an invalid condition.');
    if (typeof entry.description !== 'string' || entry.description.length > 2000) throw new TypeError('Vault entry has an invalid description.');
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
    return { ...entry, category: canonicalCategory(entry.category, entry.metal), type: entry.type ? entry.type.trim() : '', variant: entry.variant ? entry.variant.trim() : '' };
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

  function issueYear(entry) {
    if (typeof entry.year === 'number') return Number.isInteger(entry.year) ? entry.year : null;
    if (typeof entry.year !== 'string') return null;
    const matches = entry.year.match(/\d{4}/g) || [];
    return matches.length === 1 ? Number(matches[0]) : null;
  }

  function silver3540Profile(entry) {
    if (entry.metal !== 'silver' || entry.category !== 'U.S. 35% & 40% Partial Silver' || entry.form === 'graded-holder') return null;
    const year = issueYear(entry);
    if (entry.type === 'U.S. War Nickel' && entry.variant === 'Jefferson wartime nickel'
      && !/^1942-d$/i.test(String(entry.year || '').trim())
      && entry.condition === 'Circulated' && (year == null || (year >= 1942 && year <= 1945))) return 'WN35';
    if (entry.type === 'U.S. 40% Kennedy Half Dollar' && entry.variant === 'Kennedy silver clad'
      && entry.condition === 'Circulated' && (year == null || (year >= 1965 && year <= 1969))) return 'KH40';
    if (entry.type === 'U.S. 40% Eisenhower Dollar' && entry.variant === 'Uncirculated'
      && (year == null || (year >= 1971 && year <= 1976))) {
      if (entry.condition === 'Circulated') return 'EI40';
      if (entry.condition === 'Uncirculated / BU') return 'EU40';
    }
    if (entry.type === 'U.S. 40% Eisenhower Dollar' && entry.variant === 'Proof'
      && entry.condition === 'Proof' && (year == null || (year >= 1971 && year <= 1976))) return 'EP40';
    if (entry.type === 'U.S. 1976-S 40% Bicentennial Set'
      && (year == null || year === 1976)) {
      if (entry.variant === 'Uncirculated' && entry.condition === 'Uncirculated / BU') return 'SU40';
      if (entry.variant === 'Proof' && entry.condition === 'Proof') return 'SP40';
    }
    if ((year == null || year === 1976) && !entry.variant) {
      if (entry.type === 'U.S. 1976-S 40% Bicentennial Quarter') {
        if (entry.condition === 'Uncirculated / BU') return 'BQ40';
        if (entry.condition === 'Proof') return 'BQP40';
      }
      if (entry.type === 'U.S. 1976-S 40% Bicentennial Half') {
        if (entry.condition === 'Uncirculated / BU') return 'BH40';
        if (entry.condition === 'Proof') return 'BHP40';
      }
    }
    return null;
  }

  function retailProfile(code) {
    if (!Object.prototype.hasOwnProperty.call(RP, code)) throw new TypeError(`Unknown retail profile: ${code}`);
    return RP[code].slice();
  }

  function rangeFromMelt(melt, pieces, range, floor) {
    const minimum = (floor == null ? 0 : floor) * pieces;
    const low = Math.max(minimum, melt * (1 + range[0]));
    const high = Math.max(minimum, melt * (1 + range[1]));
    if (!Number.isFinite(low) || !Number.isFinite(high)) throw new RangeError('Retail valuation exceeds the supported numeric range.');
    return { low, high };
  }

  function catalogRetailRange(item, spot, pieces) {
    const codes = RC[item.catalogId] || (item.premiumCode ? [item.premiumCode] : []);
    const supported = codes.filter((code) => REVIEWED.has(code));
    const ranges = supported.map(retailProfile);
    const silver = /^(?:metals-silver|ag)-/.test(item.catalogId);
    const provisional = !silver && !ranges.length && Array.isArray(item[4]);
    if (provisional) ranges.push(item[4]);
    if (!ranges.length) return null;
    const range = [Math.min(...ranges.map((value) => value[0])), Math.max(...ranges.map((value) => value[1]))];
    const partial = codes.length > 1 || LIMITED_GOLD.has(item.catalogId) || LIMITED_SILVER.has(item.catalogId) || ['metals-silver-1-ozt-generic-bar-round', 'metals-silver-5-ozt-bar-round', 'metals-silver-30g-silver-panda', 'metals-gold-1-10-ozt-gold-britannia', 'metals-gold-1-4-ozt-gold-britannia', 'metals-gold-1-10-ozt-gold-maple-leaf', 'metals-gold-1-2-ozt-gold-maple-leaf', 'metals-gold-1-10-ozt-gold-philharmonic', 'metals-gold-1-4-ozt-gold-philharmonic'].includes(item.catalogId)
      || /^metals-gold-1-(?:10|4|2)-ozt-amer-gold-eagle-buffalo$/.test(item.catalogId);
    return { ...rangeFromMelt(item[3] * pieces * spot, pieces, range, RF[item.premiumCode]), partial, provisional };
  }

  function formatCatalogRetailRange(range) {
    if (!range) return 'Unavail.';
    return `${formatRetailEstimate(range.low)} – ${formatRetailEstimate(range.high)}`;
  }

  function worldSilverProfile(entry) {
    if (entry.metal !== 'silver' || entry.category !== WORLD_SILVER_CATEGORY) return null;
    const variants = RW.get(entry.type || entry.name);
    const code = variants && variants.get(entry.variant);
    if (code) return code;
    const legacy = LEGACY_WORLD.get(entry.catalogItemId);
    if (legacy && (!entry.type || entry.type === legacy[0])
      && ['', 'Bullion', 'Uncirculated'].includes(entry.variant)) return legacy[1];
    return null;
  }

  function retailEstimate(entry, melt, pieces) {
    if (entry.collectorValuePerUnit !== null) {
      const value = entry.collectorValuePerUnit * entry.quantity;
      return { low: value, high: value, source: 'manual' };
    }
    const variants = entry.metal === 'silver' && entry.category === 'U.S. 90% Silver Coins'
      ? R90.get(entry.type || entry.name) : null;
    let code = variants && variants.get(entry.variant);
    if (code && (!REVIEWED.has(code)
      || (code === 'J90' && !['Mercury', 'Washington'].includes(entry.variant))
      || (code === 'PEA' && entry.condition !== 'About Uncirculated'))) code = null;
    const premium = entry.retailPremiumPct;
    const collectibleCondition = entry.form === 'graded-holder'
      || ['Proof', 'Uncirculated / BU', 'Damaged', 'Other'].includes(entry.condition);
    const profileCode = silver3540Profile(entry);
    const worldCode = worldSilverProfile(entry);
    const year = issueYear(entry);
    const commonEagle = entry.metal === 'silver' && entry.category === 'U.S. Sovereign Bullion'
      && (entry.type || entry.name) === '1 ozt Amer. Silver Eagle' && entry.variant === 'Bullion'
      && entry.condition === 'Uncirculated / BU' && entry.form !== 'graded-holder'
      && (year == null || (year >= 1986 && year !== 1996));
    const finePerPiece = entry.grossOztPerPiece != null && entry.fineness != null
      ? entry.grossOztPerPiece * entry.fineness : entry.fineOztPerPiece;
    if (code === 'RZ90' && ((year != null && (year < 1946 || year > 1964))
      || Math.abs(finePerPiece - 0.0715) >= 0.00015)) code = null;
    if (code === 'MOR' && ((year != null && (year < 1878 || year > 1904))
      || !['Good', 'Fine', 'Very Fine', 'Extremely Fine'].includes(entry.condition)
      || Math.abs(finePerPiece - 0.7734) >= 0.0001)) code = null;
    if (['BQ90', 'BH90'].includes(code) && (entry.condition !== 'Circulated'
      || (year != null && (year < 1892 || year > (code === 'BQ90' ? 1916 : 1915)))
      || Math.abs(finePerPiece - (code === 'BQ90' ? 0.25 / 1.4 : 0.5 / 1.4)) >= 0.0002)) code = null;
    const nearWeight = (weight) => Math.abs(finePerPiece - weight) < 0.0001;
    const peaceCirculated = entry.metal === 'silver' && entry.category === 'U.S. 90% Silver Coins'
      && entry.type === 'U.S. Morgan / Peace / Commem Dollar' && entry.variant === 'Peace'
      && entry.condition === 'Circulated' && entry.form !== 'graded-holder'
      && nearWeight(0.7734) && (year == null || (year >= 1922 && year <= 1935));
    const peaceBU = entry.metal === 'silver' && entry.category === 'U.S. 90% Silver Coins'
      && entry.type === 'U.S. Morgan / Peace / Commem Dollar' && entry.variant === 'Peace'
      && entry.condition === 'Uncirculated / BU' && entry.form !== 'graded-holder'
      && nearWeight(0.7734) && (year == null || (year >= 1922 && year <= 1925));
    const tradeDollar = entry.metal === 'silver' && entry.category === 'U.S. 90% Silver Coins'
      && entry.type === 'U.S. Trade Dollar' && !entry.variant
      && /^1877(?:-p)?$/i.test(String(entry.year || '').trim())
      && entry.condition === 'Extremely Fine' && entry.form !== 'graded-holder' && nearWeight(0.7874);
    const morgan1921 = entry.metal === 'silver' && entry.category === 'U.S. 90% Silver Coins'
      && entry.type === 'U.S. Morgan / Peace / Commem Dollar' && entry.variant === 'Morgan'
      && year === 1921 && nearWeight(0.7734) && entry.form !== 'graded-holder'
      ? entry.condition === 'Circulated' ? 'M21C'
        : entry.condition === 'About Uncirculated' ? 'M21AU'
        : entry.condition === 'Uncirculated / BU' ? 'M21BU' : null
      : null;
    const canadianDollar = worldCode === 'C80' && year >= 1958 && year <= 1967
      && nearWeight(0.60) && entry.form !== 'graded-holder' && entry.condition === 'Unknown';
    const ordinaryBar = entry.form !== 'graded-holder'
      && !['Proof', 'Damaged', 'Other'].includes(entry.condition);
    const limitedSilver = LIMITED_SILVER_BULLION.get(entry.type);
    const limitedSilverCode = entry.metal === 'silver' && limitedSilver && entry.category === limitedSilver[0]
      && (nearWeight(limitedSilver[1]) || (['AG5G', 'AG10G', 'AG20G'].includes(limitedSilver[2]) && nearWeight(limitedSilver[1] * 0.999)))
      && limitedSilver[3].includes(entry.variant || '')
      && entry.form !== 'graded-holder' && entry.condition === 'Unknown' ? limitedSilver[2] : null;
    const lunar = LUNAR_SILVER.get(entry.type);
    const lunarCode = entry.metal === 'silver' && entry.category === WORLD_SILVER_CATEGORY
      && entry.variant === 'Lunar' && entry.condition === 'Uncirculated / BU' && entry.form !== 'graded-holder'
      && lunar && (nearWeight(lunar[0]) || nearWeight(lunar[0] * 0.9999)) ? lunar[1].get(year) : null;
    const silverBar = entry.metal === 'silver' && entry.category === 'Full Troy Ounce & Heavy Bars' && ordinaryBar
      ? entry.type === '1 ozt Generic Bar / Round' && nearWeight(1) && ['Poured Bar', 'Struck Bar'].includes(entry.variant)
        ? 'AG1B'
        : entry.type === '1 ozt Generic Bar / Round' && nearWeight(1) && entry.variant === 'Round'
          && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)
          ? 'AG1R'
        : entry.type === '5 ozt Bar / Round' && nearWeight(5)
          && ['Poured Bar', 'Struck Bar'].includes(entry.variant)
          && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)
          ? 'AG5B'
        : entry.type === '10 ozt Silver Bar' && nearWeight(10) && ['', 'Poured', 'Struck'].includes(entry.variant || '')
          ? 'AG10B' : null
      : null;
    const eagle = GOLD_EAGLES.get(entry.type || entry.name);
    let goldProfile = null;
    const usGold = (LIMITED_US_GOLD.get(entry.type) || []).find((sample) =>
      entry.variant === sample[2] && entry.condition === sample[3] && nearWeight(sample[0])
      && (year == null || (year >= sample[4] && year <= sample[5])));
    if (entry.metal === 'gold' && entry.category === 'Obsolete U.S. Pre-1933 & Commem Gold'
      && usGold && entry.form !== 'graded-holder') goldProfile = usGold[1];
    if (entry.metal === 'gold' && entry.form !== 'graded-holder' && entry.condition === 'Uncirculated / BU') {
      if (entry.category === 'Current U.S. Bullion Coins' && eagle && nearWeight(eagle[0])) {
        if (entry.variant === 'American Gold Eagle' && (year == null || year >= 1986)) goldProfile = eagle[1];
        if (entry.variant === 'American Gold Buffalo' && eagle[0] === 1 && (year == null || year >= 2006)) goldProfile = 'AB1';
      } else if (entry.category === 'World Bullion Coins' && entry.type === '1 ozt Gold Maple Leaf'
        && entry.variant === 'Bullion' && nearWeight(1) && (year == null || year >= 1979)) {
        goldProfile = 'AM1';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion' && nearWeight(1)) {
        if (entry.type === '1 ozt Gold Philharmonic' && (year == null || year >= 1989)) goldProfile = 'AUPH';
        if (entry.type === '1 ozt Gold Britannia' && (year == null || year >= 2013)) goldProfile = 'AUBR';
        if (entry.type === '1 ozt Gold Krugerrand' && (year == null || year >= 1967)) goldProfile = 'KR1';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/10 ozt Gold Britannia' && nearWeight(0.1) && (year == null || year >= 2013)) {
        goldProfile = 'AUBR10';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/4 ozt Gold Britannia' && nearWeight(0.25) && (year == null || year >= 2013)) {
        goldProfile = 'AUBR4';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/10 ozt Gold Maple Leaf' && nearWeight(0.1) && (year == null || year >= 1982)) {
        goldProfile = 'AM10';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/2 ozt Gold Maple Leaf' && nearWeight(0.5) && (year == null || year >= 1986)) {
        goldProfile = 'AM2';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/4 ozt Gold Maple Leaf' && nearWeight(0.25) && (year == null || year >= 1982)) {
        goldProfile = 'AM4';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/20 ozt Gold Maple Leaf' && nearWeight(0.05) && year === 2026) {
        goldProfile = 'AM20';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion' && year === 2026
        && ['30g Gold Panda', '15g Gold Panda', '8g Gold Panda'].includes(entry.type)) {
        const panda = {
          '30g Gold Panda': [30, 'GP30G'], '15g Gold Panda': [15, 'GP15G'], '8g Gold Panda': [8, 'GP8G']
        }[entry.type];
        if (panda && (nearWeight(panda[0] / TROY_OUNCE_GRAMS)
          || nearWeight(panda[0] * 0.999 / TROY_OUNCE_GRAMS))) goldProfile = panda[1];
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1g Gold Panda' && (year == null || year >= 2016)
        && (nearWeight(1 / TROY_OUNCE_GRAMS) || nearWeight(0.999 / TROY_OUNCE_GRAMS))) {
        goldProfile = 'GP1G';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/10 ozt Gold Krugerrand' && nearWeight(0.1) && (year == null || year >= 1980)) {
        goldProfile = 'KR10';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/4 ozt Gold Krugerrand' && nearWeight(0.25) && (year == null || year >= 1980)) {
        goldProfile = 'KR4';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/2 ozt Gold Krugerrand' && nearWeight(0.5) && (year == null || year >= 1980)) {
        goldProfile = 'KR2';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/10 ozt Gold Philharmonic' && nearWeight(0.1) && (year == null || year >= 1991)) {
        goldProfile = 'AUPH10';
      } else if (entry.category === 'World Bullion Coins' && entry.variant === 'Bullion'
        && entry.type === '1/4 ozt Gold Philharmonic' && nearWeight(0.25) && (year == null || year >= 1989)) {
        goldProfile = 'AUPH4';
      }
    }
    if (entry.metal === 'gold' && entry.category === 'World Fractional & Historical Gold' && entry.form !== 'graded-holder') {
      const auOrBu = ['About Uncirculated', 'Uncirculated / BU'].includes(entry.condition);
      if (entry.type === '10 / 20 Corona' && ['Original', 'Restrike', ''].includes(entry.variant || '')
        && ['Unknown', 'Circulated', 'About Uncirculated', 'Uncirculated / BU'].includes(entry.condition)
        && nearWeight(0.098) && (year == null || (year >= 1892 && year <= 1916))) goldProfile = 'CO10';
      else if (entry.type === '1 Ducat' && entry.variant === 'Restrike' && year === 1915
        && auOrBu && (nearWeight(0.1107) || nearWeight(0.1106))) goldProfile = 'DU1';
      else if (entry.type === '100 Corona' && entry.variant === 'Restrike' && year === 1915
        && entry.condition === 'Unknown' && nearWeight(0.9802)) goldProfile = 'CO100';
      else if (entry.type === '2 Pesos' && entry.variant === 'Restrike' && year === 1945
        && auOrBu && nearWeight(0.0482)) goldProfile = 'MX2';
      else if (entry.type === '2.5 Pesos' && entry.variant === 'Restrike' && year === 1945
        && auOrBu && nearWeight(0.0603)) goldProfile = 'MX25';
      else if (entry.type === '10 Francs' && entry.variant === 'French'
        && ['Unknown', 'Circulated'].includes(entry.condition) && nearWeight(0.0933)
        && (year == null || (year >= 1854 && year <= 1914))) goldProfile = 'FRF10';
      else if (entry.type === '20 Francs' && entry.condition === 'About Uncirculated' && nearWeight(0.1867)) {
        if (entry.variant === 'Swiss' && year >= 1897 && year <= 1949) goldProfile = 'CHF20';
        if (entry.variant === 'French' && year >= 1899 && year <= 1914) goldProfile = 'FRF20';
      } else if (entry.condition === 'Unknown' && !entry.variant) {
        if (entry.type === '5 Pesos' && nearWeight(0.1206)
          && (year == null || (year >= 1905 && year <= 1955))) goldProfile = 'MX5';
        if (entry.type === 'Half Sovereign' && nearWeight(0.1177)
          && (year == null || year >= 1817)) goldProfile = 'GBH';
        if (entry.type === '20 Pesos (Azteca)' && nearWeight(0.4823)
          && (year == null || (year >= 1917 && year <= 1921) || year === 1959)) goldProfile = 'MX20';
        if (entry.type === '50 Pesos (Centenario)' && nearWeight(1.2057)
          && (year == null || (year >= 1921 && year <= 1947))) goldProfile = 'MX50';
        if (entry.type === '10 Gulden' && nearWeight(0.1947)
          && (year == null || (year >= 1818 && year <= 1933))) goldProfile = 'NL10';
        if (entry.type === 'Gold Sovereign' && nearWeight(0.2354)
          && (year == null || year >= 1817)) goldProfile = 'GB1';
      }
    }
    const fractionalGold = {
      '1/20 ozt Bar / Round': [0.05, 'AUR20', null, null],
      '1/10 ozt Bar / Round': [0.1, 'AUR10', 'AUB10', null],
      '1/4 ozt Bar / Round': [0.25, 'AUR4', null, null],
      '1/2 ozt Bar / Round': [0.5, 'AUR2', 'AUB2', 'AUB2A']
    }[entry.type];
    if (entry.metal === 'gold' && entry.category === 'Troy Ounce Bars & Rounds'
      && fractionalGold && nearWeight(fractionalGold[0])) {
      if (entry.variant === 'Round' && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)
        && (entry.form === 'loose' || (fractionalGold[0] !== 0.05
          && entry.form === 'assay-card' && entry.packageCondition === 'intact'))) goldProfile = fractionalGold[1];
      else if (entry.variant === 'Struck Bar') {
        if (entry.form === 'loose' && entry.condition === 'Unknown') goldProfile = fractionalGold[2];
        if (entry.form === 'assay-card' && entry.packageCondition === 'intact'
          && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)) goldProfile = fractionalGold[3];
        if (fractionalGold[0] === 0.1 && entry.form === 'combi-sheet' && entry.unitsPerPackage === 10
          && entry.packageCondition === 'intact' && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)) goldProfile = 'AUB10S';
      }
    }
    if (entry.metal === 'gold' && entry.category === 'Troy Ounce Bars & Rounds'
      && entry.type === '1 ozt Gold Assay Bar' && entry.form === 'assay-card'
      && entry.packageCondition === 'intact' && ordinaryBar && nearWeight(1)
      && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)
      && ['', 'Poured', 'Struck'].includes(entry.variant || '')) goldProfile = 'AU1B';
    const goldGramBar = GOLD_GRAM_BARS.get(entry.type);
    if (entry.metal === 'gold' && entry.category === 'Gram Bars & CombiBars'
      && goldGramBar && entry.form === 'assay-card'
      && entry.packageCondition === 'intact' && ordinaryBar && nearWeight(goldGramBar[0] / TROY_OUNCE_GRAMS)
      && ['Unknown', 'Uncirculated / BU'].includes(entry.condition)
      && ['', 'Poured', 'Struck'].includes(entry.variant || '')) goldProfile = goldGramBar[1];
    const gram = entry.metal === 'silver' && entry.category === 'Gram Weights'
      && (entry.catalogItemId === 'metals-silver-1-gram-combibar-round'
        || (!entry.catalogItemId && entry.type === '1 Gram CombiBar / Round'))
      && Math.abs(finePerPiece - 1 / TROY_OUNCE_GRAMS) < 0.0001
      && entry.form !== 'graded-holder' && entry.condition !== 'Proof';
    let profile = null;
    let profileFloor = null;
    if (profileCode && REVIEWED.has(profileCode)
      && (!['EU40', 'EP40'].includes(profileCode) || nearWeight(0.3161))
      && (!['BQ40', 'BQP40'].includes(profileCode) || nearWeight(0.0739))
      && (!['BH40', 'BHP40'].includes(profileCode) || nearWeight(0.1479))
      && (!['SU40', 'SP40'].includes(profileCode) || Math.abs(finePerPiece - 0.5379) < 0.0003)) profile = RP[profileCode];
    else if (goldProfile) profile = RP[goldProfile];
    else if (tradeDollar) profile = RP.TD77;
    else if (morgan1921) profile = RP[morgan1921];
    else if (peaceCirculated) profile = RP.PEAC;
    else if (peaceBU) profile = RP.PEABU;
    else if (canadianDollar) profile = RP.C80;
    else if (lunarCode) profile = RP[lunarCode];
    else if (limitedSilverCode) profile = RP[limitedSilverCode];
    else if (silverBar) profile = RP[silverBar];
    else if (commonEagle) profile = RP.ASE;
    else if (gram) { profile = RP.AG1G; profileFloor = RF.AG1G; }
    else if (worldCode && worldCode !== 'C80' && REVIEWED.has(worldCode) && entry.form !== 'graded-holder'
      && entry.condition === 'Uncirculated / BU' && (worldCode !== 'GBB' || year == null || year >= 2013)
      && (worldCode !== 'AEMU' || ((year == null || year >= 2018) && (nearWeight(1) || nearWeight(0.9999))))
      && (worldCode !== 'ASWN' || ((year == null || year >= 2017) && (nearWeight(1) || nearWeight(0.9999))))
      && (worldCode !== 'AKOH' || (year === 2012 && (nearWeight(0.5) || nearWeight(0.5 * 0.999))))
      && (worldCode !== 'SAB5' || (year === 2025 && (nearWeight(1) || nearWeight(0.999))))
      && (worldCode !== 'CP1' || (year === 2015 && (nearWeight(1) || nearWeight(0.999))))
      && (worldCode !== 'CROCK' || (year === 2025 && (nearWeight(2) || nearWeight(2 * 0.9999))))
      && (worldCode !== 'GBT' || ((year == null || year >= 2022) && (nearWeight(2) || nearWeight(2 * 0.9999))))
      && (!['MLH', 'MLQ'].includes(worldCode) || ((year == null || year >= 1991)
        && (nearWeight(worldCode === 'MLH' ? 0.5 : 0.25) || nearWeight((worldCode === 'MLH' ? 0.5 : 0.25) * 0.999))))
      && (!['MLT', 'ML20'].includes(worldCode) || ((year == null || year >= 1991)
        && (nearWeight(worldCode === 'MLT' ? 0.1 : 0.05) || nearWeight((worldCode === 'MLT' ? 0.1 : 0.05) * 0.999))))
      && (!['ML2O', 'ML5O'].includes(worldCode) || ((year == null || year >= 1996)
        && (nearWeight(worldCode === 'ML2O' ? 2 : 5) || nearWeight((worldCode === 'ML2O' ? 2 : 5) * 0.999))))
      && (worldCode !== 'CP30' || (year === 2026 && (nearWeight(30 / TROY_OUNCE_GRAMS) || nearWeight(30 * 0.999 / TROY_OUNCE_GRAMS))))) profile = RP[worldCode];
    else if (code && !collectibleCondition) profile = RP[code];
    const customRange = entry.retailLowPct != null ? [entry.retailLowPct / 100, entry.retailHighPct / 100] : null;
    const floor = entry.retailFloorPerPiece == null ? profileFloor : entry.retailFloorPerPiece;
    if ((!profile && !customRange && premium == null && floor == null) || (melt === 0 && floor == null && !profile)) return null;
    const modifier = (premium == null ? 0 : premium) / 100;
    const range = customRange || profile || [0, 0];
    return { ...rangeFromMelt(melt, pieces, [range[0] + modifier, range[1] + modifier], floor), source: customRange || !profile ? 'custom' : 'profile', floorPerPiece: floor };
  }

  function createBreakdownNode(label) {
    return { label, entries: 0, pieces: 0, formCounts: {}, fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailEntries: 0, automaticRetailEntries: 0, children: new Map(), unclassified: null };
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
      if (values.retailSource !== 'manual') node.automaticRetailEntries += entry.quantity;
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
        automaticRetailEntries: node.unclassified.automaticRetailEntries,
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
      automaticRetailEntries: node.automaticRetailEntries,
      children
    };
  }

  function collectionGroup(entry) {
    const finePerPiece = entry.grossOztPerPiece != null && entry.fineness != null
      ? entry.grossOztPerPiece * entry.fineness : entry.fineOztPerPiece;
    if (finePerPiece !== 0) return entry.metal;
    const known = entry.catalogItemId ? NON_PRECIOUS_COINS.get(entry.catalogItemId) : null;
    if (known && known[0] === entry.metal) return 'other';
    if (!entry.catalogItemId && Array.from(NON_PRECIOUS_COINS.values()).some(([metal, name]) =>
      metal === entry.metal && (entry.type === name || entry.name === name))) return 'other';
    return entry.metal;
  }

  function calculateHoldings(entries, spots) {
    if (!Array.isArray(entries)) throw new TypeError('Holdings must be an array.');
    if (!isObject(spots)) throw new TypeError('Spot prices must be provided.');
    const totals = {
      silver: { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailLow: 0, retailHigh: 0, retailEntries: 0, automaticRetailEntries: 0, entries: 0, pieces: 0 },
      gold: { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailLow: 0, retailHigh: 0, retailEntries: 0, automaticRetailEntries: 0, entries: 0, pieces: 0 },
      other: { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailLow: 0, retailHigh: 0, retailEntries: 0, automaticRetailEntries: 0, entries: 0, pieces: 0 }
    };
    const categories = {};
    const breakdown = { silver: new Map(), gold: new Map(), other: new Map() };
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
      const retail = retailEstimate(entry, melt, itemCount);
      const retailValue = retail ? retail.low / 2 + retail.high / 2 : null;
      if (![fineOzt, melt, cost, retailValue === null ? 0 : retailValue, retail ? retail.low : 0, retail ? retail.high : 0].every(Number.isFinite)) {
        throw new RangeError('Vault valuation exceeds the supported numeric range.');
      }
      const group = collectionGroup(entry);
      const summary = totals[group];
      summary.fineOzt += fineOzt;
      summary.melt += melt;
      summary.cost += cost;
      if (retailValue !== null) {
        summary.retailValue += retailValue;
        summary.retailLow += retail.low;
        summary.retailHigh += retail.high;
        summary.retailEntries += entry.quantity;
        if (retail.source !== 'manual') summary.automaticRetailEntries += entry.quantity;
      }
      summary.entries += entry.quantity;
      summary.pieces += itemCount;
      const categoryKey = `${group}:${entry.category || 'Uncategorized'}`;
      if (!categories[categoryKey]) categories[categoryKey] = { metal: group, category: entry.category || 'Uncategorized', entries: 0, pieces: 0, fineOzt: 0, melt: 0, cost: 0, retailValue: 0 };
      categories[categoryKey].entries += entry.quantity;
      categories[categoryKey].pieces += itemCount;
      categories[categoryKey].fineOzt += fineOzt;
      categories[categoryKey].melt += melt;
      categories[categoryKey].cost += cost;
      if (retailValue !== null) categories[categoryKey].retailValue += retailValue;
      const familyName = entry.category.trim() || 'Uncategorized';
      const families = breakdown[group];
      if (!families.has(familyName)) families.set(familyName, createBreakdownNode(familyName));
      const family = families.get(familyName);
      const values = { itemCount, fineOzt, melt, cost, retailValue, retailSource: retail && retail.source };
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
      return { id: entry.id, metal: entry.metal, group, category: entry.category, type: entry.type, variant: entry.variant, quantity: entry.quantity, unitsPerPackage: entry.unitsPerPackage, itemCount, fineOzt, melt, cost, retailValue, retailLow: retail ? retail.low : null, retailHigh: retail ? retail.high : null, retailSource: retail ? retail.source : null, retailFloorPerPiece: retail && retail.floorPerPiece != null ? retail.floorPerPiece : null };
    });
    const combined = ['silver', 'gold', 'other'].reduce((sum, metal) => {
      const total = totals[metal];
      sum.fineOzt += total.fineOzt;
      sum.melt += total.melt;
      sum.cost += total.cost;
      sum.retailValue += total.retailValue;
      sum.retailLow += total.retailLow;
      sum.retailHigh += total.retailHigh;
      sum.retailEntries += total.retailEntries;
      sum.automaticRetailEntries += total.automaticRetailEntries;
      sum.entries += total.entries;
      sum.pieces += total.pieces;
      return sum;
    }, { fineOzt: 0, melt: 0, cost: 0, retailValue: 0, retailLow: 0, retailHigh: 0, retailEntries: 0, automaticRetailEntries: 0, entries: 0, pieces: 0 });
    if (![combined.retailValue, combined.retailLow, combined.retailHigh].every(Number.isFinite)) {
      throw new RangeError('Vault valuation exceeds the supported numeric range.');
    }
    const serializedBreakdown = {
      silver: Array.from(breakdown.silver.values()).sort((a, b) => a.label.localeCompare(b.label)).map((node) => serializeBreakdownNode(node, 'Unclassified items')),
      gold: Array.from(breakdown.gold.values()).sort((a, b) => a.label.localeCompare(b.label)).map((node) => serializeBreakdownNode(node, 'Unclassified items')),
      other: Array.from(breakdown.other.values()).sort((a, b) => a.label.localeCompare(b.label)).map((node) => serializeBreakdownNode(node, 'Unclassified items'))
    };
    return { rows, totals, categories: Object.values(categories), breakdown: serializedBreakdown, combined };
  }

  function matchesCollectionFilter(entry, filter) {
    if (!isObject(entry)) throw new TypeError('Vault entry must be an object.');
    if (!isObject(filter)) throw new TypeError('Vault filter must be an object.');
    if (collectionGroup(entry) !== filter.metal) return false;
    const category = typeof entry.category === 'string' ? canonicalCategory(entry.category.trim(), entry.metal) || 'Uncategorized' : 'Uncategorized';
    const name = typeof entry.name === 'string' ? entry.name.trim() : '';
    const type = typeof entry.type === 'string' ? entry.type.trim() || name || 'Unnamed holding' : name || 'Unnamed holding';
    const variant = typeof entry.variant === 'string' ? entry.variant.trim() : '';
    if (filter.category != null && category !== canonicalCategory(filter.category, entry.metal)) return false;
    if (filter.type != null && type !== filter.type) return false;
    if (filter.hasVariant && variant !== (filter.variant || '')) return false;
    return true;
  }

  function validatePhotos(photos, entryIds) {
    if (!Array.isArray(photos)) throw new TypeError('Photos must be an array.');
    if (photos.length > 20000) throw new RangeError('Photos exceed the supported Vault size.');
    const seen = new Set();
    let totalLength = 0;
    return photos.map((photo) => {
      if (!isObject(photo) || typeof photo.entryId !== 'string' || !photo.entryId.trim() ||
        (photo.side !== 'front' && photo.side !== 'back') || typeof photo.data !== 'string' ||
        photo.data.length > 1000000 ||
        !/^data:image\/jpeg;base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{4})$/.test(photo.data)) {
        throw new TypeError('Vault contains an invalid photo or JPEG data URL.');
      }
      totalLength += photo.data.length;
      if (totalLength > MAX_PHOTO_DATA_LENGTH) throw new RangeError('Photos exceed the 200 MiB aggregate limit.');
      if (!entryIds.has(photo.entryId)) throw new TypeError('Photo refers to a missing entry.');
      const key = JSON.stringify([photo.entryId, photo.side]);
      if (seen.has(key)) throw new TypeError('Vault contains duplicate photos.');
      seen.add(key);
      return { entryId: photo.entryId, side: photo.side, data: photo.data };
    });
  }

  function validateBackup(backup) {
    if (!isObject(backup) || backup.format !== FORMAT || (backup.version !== 1 && backup.version !== VERSION)) {
      throw new TypeError('Unsupported Vault backup format or version.');
    }
    if (backup.version === 1 && Object.prototype.hasOwnProperty.call(backup, 'photos')) {
      throw new TypeError('Version 1 backups cannot contain photos.');
    }
    if (backup.version === VERSION && !Array.isArray(backup.photos)) {
      throw new TypeError('Version 2 backups must include a photos array.');
    }
    if (!Array.isArray(backup.entries) || !Array.isArray(backup.batches)) throw new TypeError('Backup must include entries and batches arrays.');
    if (backup.entries.length > 10000 || backup.batches.length > 10000) throw new RangeError('Backup exceeds the supported Vault size.');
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
    const photos = validatePhotos(backup.version === 1 ? [] : backup.photos, entryIds);
    return { format: FORMAT, version: VERSION, entries, batches, photos };
  }

  return { FORMAT, VERSION, MAX_PHOTO_DATA_LENGTH, FORMS, PACKAGE_CONDITIONS, ITEM_CONDITIONS, FINENESS_PRESETS, displayCategory, canonicalCategory, catalogClassifications, retailProfile, catalogRetailRange, formatCatalogRetailRange, splitLooseEntry, parseFineness, formatCurrency, roundRetailEstimate, formatRetailEstimate, weightToOzt, parseGrossWeight, validateEntry, validatePhotos, calculateHoldings, matchesCollectionFilter, validateBackup };
});
