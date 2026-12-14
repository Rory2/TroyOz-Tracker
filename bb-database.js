/* Troy-O'z Tracker Database v1.0 (bb-database-v1.js) */
window.BB = (() => {
  /*== CHAPTER 1: CORE CONSTANTS, FLAGS, LINKS & LOT PRESETS ==*/
  const G = 31.1035,
    P = 'https://www.pcgs.com/prices/detail/',
    B = 'https://www.pcgs.com/prices/bullioncoins',
    MAPLE = [['PCGS Maple Leaf series guide', P + 'maple-leafs-bullion-special-issues/4468/grades-25-60']],
    LIBERTAD = [['PCGS Mexican silver bullion guide', P + 'silver-bullion-coinage/5429/grades-25-60']],
    PANDA_SILVER = [['PCGS Silver Panda series guide', P + 'trade-coinage/3781/most-active']],
    PANDA_GOLD = [['PCGS Gold Panda series guide', P + 'gold/3812/all']],
    FL = { US: '🇺🇸', CA: '🇨🇦', ZA: '🇿🇦', GB: '🇬🇧', AT: '🇦🇹', AU: '🇦🇺', CN: '🇨🇳', MX: '🇲🇽', SF: '🇨🇭🇫🇷', NL: '🇳🇱' },
    F9 = '.999 Fine',
    F4 = '.9999 Fine',
    F0 = '90% (.900) Fine',
    F2 = '22k (.9167) Fine',
    S9 = '90% Silver',
    S4 = '40% Silver',
    UM = 'United States Mint',
    P3 = 'Pre-1933 Liberty / Indian',
    MX = 'Mexico · Sovereign Coin',
    ZA = 'South Africa · Fractional',
    AT = 'Austria · Gold Restrike',
    MI = 'Minted Ingot / Fractional Bar',
    CM = 'China · 2016+ Metric Issue',
    SA = 'Sealed Assay Card',
    PM = 'Private Mint Bullion',
    BR = 'Bar / Round',
    FV1 = 1.00,
    T10 = [[1, '1 Coin'], [10, 'Tube of 10']],
    T20 = [[1, '1 Coin'], [20, 'Tube of 20']],
    T25 = [[1, '1 Coin'], [25, 'Tube of 25']],
    R20 = [[1, '1 Coin'], [20, 'Roll of 20']],
    P30 = [[1, '1 Coin'], [15, 'Tray of 15'], [30, 'Sheet of 30']],
    G10 = [[1, '1 Coin'], [5, '5 Coins'], [10, '10 Coins']],
    G4 = [[1, '1 Coin'], [2, '2 Coins'], [4, '4 Coins']],
    G2 = [[1, '1 Coin'], [2, '2 Coins']],
    B5 = [[1, '1 Piece'], [5, '5 Pieces']],
    B10 = [[1, '1 Bar'], [5, '5 Bars'], [10, '10 Bars']];

  /*== CHAPTER 2: SILVER & GOLD COIN / BULLION CATALOG ==*/
  /* Item schema: [title, "variant|fineness", spec, pureOzt, [lowPrem, highPrem], lots, pcgsLinks, countryCode] */
  const I = (id, item) => Object.assign(item, { catalogId: id });
  const R = (id, item, premiumCode) => Object.assign(I(id, item), { premiumCode });
  const W = (id, type, variant, fineness, spec, fineOzt, premiumCode, lots, links, country) =>
    Object.assign(I(id, [`${type} · ${variant}`, `${variant}|${fineness}`, spec, fineOzt, null, lots, links, country]), {
      worldType: type, worldVariant: variant, premiumCode
    });
  const legacyIds = {
    silver: [
      ["metals-silver-u-s-dime","metals-silver-u-s-quarter","metals-silver-u-s-half-dollar","metals-silver-u-s-morgan-peace-commem-dollar","metals-silver-u-s-trade-dollar","metals-silver-u-s-war-nickel","metals-silver-u-s-40-kennedy-half-dollar","metals-silver-u-s-40-eisenhower-dollar","metals-silver-u-s-1976-s-40-bicentennial-set","metals-silver-1-ozt-amer-silver-eagle","metals-silver-1-ozt-kangaroo","metals-silver-1-ozt-philharmonic","metals-silver-1-ozt-maple-leaf","metals-silver-80-silver-dollar","metals-silver-1-ozt-silver-panda","metals-silver-30g-silver-panda","metals-silver-1-ozt-libertad","metals-silver-1-ozt-krugerrand","metals-silver-1-ozt-britannia","metals-silver-u-s-buffalo-nickel"],
      ["metals-silver-1-10-gram-silver","metals-silver-1-gram-combibar-round","metals-silver-5-gram-silver-bar","metals-silver-10-gram-silver-bar","metals-silver-20-gram-silver-bar","metals-silver-100-gram-silver-bar","metals-silver-1-10-ozt-bar-round","metals-silver-1-4-ozt-bar-round","metals-silver-1-2-ozt-bar-round","metals-silver-1-ozt-generic-bar-round","metals-silver-2-ozt-round-coin","metals-silver-5-ozt-bar-round","metals-silver-10-ozt-silver-bar","metals-silver-1-kilogram-silver-bar","metals-silver-100-ozt-silver-bar"]
    ],
    gold: [
      ["metals-gold-1-10-ozt-amer-gold-eagle-buffalo","metals-gold-1-4-ozt-amer-gold-eagle-buffalo","metals-gold-1-2-ozt-amer-gold-eagle-buffalo","metals-gold-1-ozt-amer-gold-eagle-buffalo","metals-gold-u-s-1-00-gold-dollar","metals-gold-u-s-2-50-quarter-eagle","metals-gold-u-s-3-00-indian-princess","metals-gold-u-s-5-00-half-eagle","metals-gold-u-s-10-00-eagle","metals-gold-u-s-20-00-double-eagle","metals-gold-1-ozt-2026-w-250-trump-gold-proof","metals-gold-2026-p-1-trump-circulating-coin","metals-gold-2026-p-1-trump-july-4th-privy","metals-gold-1-10-ozt-gold-philharmonic","metals-gold-1-4-ozt-gold-philharmonic","metals-gold-1-ozt-gold-philharmonic","metals-gold-1-20-ozt-gold-maple-leaf","metals-gold-1-10-ozt-gold-maple-leaf","metals-gold-1-4-ozt-gold-maple-leaf","metals-gold-1-2-ozt-gold-maple-leaf","metals-gold-1-ozt-gold-maple-leaf","metals-gold-30g-gold-panda","metals-gold-15g-gold-panda","metals-gold-8g-gold-panda","metals-gold-3g-gold-panda","metals-gold-1g-gold-panda","metals-gold-1-10-ozt-gold-krugerrand","metals-gold-1-4-ozt-gold-krugerrand","metals-gold-1-2-ozt-gold-krugerrand","metals-gold-1-ozt-gold-krugerrand","metals-gold-1-10-ozt-gold-britannia","metals-gold-1-4-ozt-gold-britannia","metals-gold-1-ozt-gold-britannia","metals-gold-1-ducat","metals-gold-10-20-corona","metals-gold-100-corona","metals-gold-2-pesos","metals-gold-2-5-pesos","metals-gold-5-pesos","metals-gold-20-pesos-azteca","metals-gold-50-pesos-centenario","metals-gold-10-gulden","metals-gold-10-francs","metals-gold-20-francs","metals-gold-half-sovereign","metals-gold-gold-sovereign"],
      ["metals-gold-0-5-gram-assay-gold-bar","metals-gold-1-gram-combibar-assay-bar","metals-gold-2-gram-gold-bar","metals-gold-2-5-gram-assay-bar","metals-gold-5-gram-assay-bar","metals-gold-10-gram-assay-bar","metals-gold-20-gram-assay-bar","metals-gold-50-gram-assay-bar","metals-gold-100-gram-assay-bar","metals-gold-1-20-ozt-bar-round","metals-gold-1-10-ozt-bar-round","metals-gold-1-4-ozt-bar-round","metals-gold-1-2-ozt-bar-round","metals-gold-1-ozt-gold-assay-bar"]
    ]
  };
  const cat = {
    silver: [
      [
        {
          g: 'U.S. 90% Silver Coins',
          i: [
            I('metals-silver-u-s-dime', ['U.S. Dime', `Roosevelt / Mercury / Barber / Seated Liberty (1964 & Prior)|${S9}`, .10, .10 / 1.4, [.02, .10], [[1, '1 Coin'], [10, '10 Coins'], [50, 'Roll of 50']], [['Barber Dime (1892–1916)', P + 'barber-dime/702/most-active'], ['Mercury Dime (1916–1945)', P + 'mercury-dime/703/most-active'], ['Roosevelt Dime (1946–1964)', P + 'roosevelt-dime/98/most-active']], 'US']),
            I('metals-silver-u-s-quarter', ['U.S. Quarter', `Washington / Standing Liberty / Barber / Seated Liberty (1964 & Prior)|${S9}`, .25, .25 / 1.4, [.02, .10], [[1, '1 Coin'], [4, '4 Coins'], [40, 'Roll of 40']], [['Barber Quarter (1892–1916)', P + 'barber-quarter/716/most-active'], ['Standing Liberty Quarter (1916–1930)', P + 'standing-liberty-quarter/111/most-active'], ['Washington Quarter (1932–1964)', P + 'washington-quarter/112/most-active']], 'US']),
            I('metals-silver-u-s-half-dollar', ['U.S. Half Dollar', `Walking Liberty / Franklin / Barber / Seated / 1964 Kennedy|${S9}`, .50, .50 / 1.4, [.04, .14], [[1, '1 Coin'], [2, '2 Coins'], [20, 'Roll of 20']], [['Barber Half Dollar (1892–1915)', P + 'barber-half-dollar/732/most-active'], ['Walking Liberty Half Dollar (1916–1947)', P + 'walking-liberty-half-dollar/733/most-active'], ['Franklin Half Dollar (1948–1963)', P + 'franklin-half-dollar/734/most-active'], ['Kennedy Half Dollar (1964)', P + 'kennedy-half-dollar/125/most-active']], 'US']),
            I('metals-silver-u-s-morgan-peace-commem-dollar', ['U.S. Morgan / Peace / Commem Dollar', `U.S. Silver Dollar (1878–1935 & Modern 90% Commem)|${S9}`, 1.00, .7734, [.12, .26], [[1, '1 Coin'], [5, '5 Coins'], [20, 'Roll of 20']], [['Morgan Dollar (1878–1921)', P + 'morgan-dollar/744/most-active'], ['Peace Dollar (1921–1935)', P + 'peace-dollar/26/most-active']], 'US']),
            I('metals-silver-u-s-trade-dollar', ['U.S. Trade Dollar', `420 Grains Trade Coinage (1873–1885)|${S9}`, 1.00, .7874, [.25, .60], 0, [['Trade Dollar (1873–1885)', P + 'trade-dollar/743/most-active']], 'US'])
          ]
        },
        {
          g: 'U.S. 35% & 40% Partial Silver',
          i: [
            R('metals-silver-u-s-war-nickel', ['U.S. War Nickel', 'Jefferson Nickel (1942–1945)|35% Silver', .05, .05626, null, [[1, '1 Coin'], [10, '10 Coins'], [40, 'Roll of 40']], [['Jefferson Nickel (1942–1945)', P + 'jefferson-nickel/84/most-active']], 'US'], 'WN35'),
            R('metals-silver-u-s-40-kennedy-half-dollar', ['U.S. 40% Kennedy Half Dollar', `Circulated 1965–1969 (1970 varies)|${S4}`, .50, .1479, null, [[1, '1 Coin'], [10, '10 Coins'], [20, 'Roll of 20']], [['Kennedy Half Dollar (1965–1970)', P + 'kennedy-half-dollar/125/most-active']], 'US'], 'KH40'),
            I('metals-silver-u-s-40-eisenhower-dollar', ['U.S. 40% Eisenhower Dollar', `Silver Unc / Proof Issue (1971–1976)|${S4}`, 1.00, .3161, null, R20, [['Eisenhower Dollar (1971–1976)', P + 'ike-dollar/31/most-active']], 'US']),
            I('metals-silver-u-s-1976-s-40-bicentennial-set', ['U.S. 1976-S 40% Bicentennial Set', `3-Coin Quarter, Half & Dollar Set|${S4}`, 1.75, .5379, null, 0, [['PCGS Mint Sets guide', P + 'mint-sets/931/most-active/ms'], ['PCGS Proof Sets guide', P + 'proof-sets/932/most-active']], 'US']),
            I('ag-us-bic-quarter', ['U.S. 1976-S 40% Bicentennial Quarter', `Silver Set Issue|${S4}`, .25, .0739, null, 0, [['PCGS 1976-S silver quarter guide', P + 'type-4-silver-bi-centennial-reverse/1648/most-active']], 'US']),
            I('ag-us-bic-half', ['U.S. 1976-S 40% Bicentennial Half', `Silver Set Issue|${S4}`, .50, .1479, null, 0, [['Kennedy Half Dollar', P + 'kennedy-half-dollar/125/most-active']], 'US'])
          ]
        },
        {
          g: 'U.S. Non-Silver Coins',
          i: [
            I('metals-silver-u-s-buffalo-nickel', ['U.S. Buffalo Nickel', '1913–1938 · Copper / nickel · No silver|Face Value Exception', .05, 0, null, [[1, '1 Coin'], [10, '10 Coins'], [40, 'Roll of 40']], [['Buffalo Nickel (1913–1938)', P + 'buffalo-nickel/83/most-active']], 'US'])
          ]
        },
        {
          g: 'U.S. Sovereign Bullion',
          i: [
            R('metals-silver-1-ozt-amer-silver-eagle', ['1 ozt Amer. Silver Eagle', `${UM} Sovereign|${F9}`, 'o:1', 1, null, T20, [['American Silver Eagle', P + 'silver-eagles/939/most-active']], 'US'], 'ASE')
          ]
        },
        {
          g: 'World Sovereign & Junk Silver',
          i: [
            W('metals-silver-1-ozt-kangaroo', 'Australia · Perth Mint · 1 ozt', 'Kangaroo', F4, 'o:1', 1, 'AK1', T25, 0, 'AU'),
            W('ag-au-koala-1', 'Australia · Perth Mint · 1 ozt', 'Koala', 'Fineness varies by year', 'o:1', 1, 'AKO', T20, [['PCGS Koala bullion guide', P + 'koala-bullion/5134/most-active']], 'AU'),
            W('ag-au-kook-1', 'Australia · Perth Mint · 1 ozt', 'Kookaburra', 'Fineness varies by year', 'o:1', 1, 'AKK', T20, [['PCGS Silver Kookaburra guide', P + 'kookaburra-bullion-silver/5111/grades-1-20']], 'AU'),
            W('ag-au-lunar-1', 'Australia · Perth Mint · 1 ozt', 'Lunar', 'Fineness varies by year', 'o:1', 1, null, T20, 0, 'AU'),
            W('ag-au-swan-1', 'Australia · Perth Mint · 1 ozt', 'Swan', F4, 'o:1', 1, 'ASWN', T20, [['PCGS Australian dollar guide', P + '1-dollar/5078/most-active']], 'AU'),
            W('ag-au-emu-1', 'Australia · Perth Mint · 1 ozt', 'Emu', F4, 'o:1', 1, 'AEMU', T20, [['PCGS Australian dollar guide', P + '1-dollar/5078/most-active']], 'AU'),
            W('ag-au-koala-half', 'Australia · Perth Mint · 1/2 ozt', 'Koala', F9, 'o:.5', .5, 'AKOH', T20, [['PCGS Koala bullion guide', P + 'koala-bullion/5134/most-active']], 'AU'),
            W('ag-au-lunar-half', 'Australia · Perth Mint · 1/2 ozt', 'Lunar', 'Fineness varies by year', 'o:.5', .5, null, T20, 0, 'AU'),
            W('ag-au-lunar-2', 'Australia · Perth Mint · 2 ozt', 'Lunar', 'Fineness varies by year', 'o:2', 2, null, 0, 0, 'AU'),
            W('ag-au-lunar-5', 'Australia · Perth Mint · 5 ozt', 'Lunar', 'Fineness varies by year', 'o:5', 5, null, 0, 0, 'AU'),
            W('metals-silver-1-ozt-philharmonic', 'Austria · Austrian Mint · 1 ozt', 'Philharmonic', F9, 'o:1', 1, 'APH', T20, 0, 'AT'),
            W('metals-silver-1-ozt-maple-leaf', 'Canada · Royal Canadian Mint · 1 ozt', 'Maple Leaf', F4, 'o:1', 1, 'CML', T25, MAPLE, 'CA'),
            W('ag-ca-triple-1', 'Canada · Royal Canadian Mint · 1 ozt', 'Triple Maple', F4, 'o:1', 1, null, T25, MAPLE, 'CA'),
            W('ag-ca-eagle-1-5', 'Canada · Royal Canadian Mint · 1 1/2 ozt', 'Bald Eagle with Claws', F4, 'o:1.5', 1.5, null, 0, 0, 'CA'),
            W('ag-ca-twin-2', 'Canada · Royal Canadian Mint · 2 ozt', 'Twin Maples', F4, 'o:2', 2, 'CTM', 0, MAPLE, 'CA'),
            W('ag-ca-bull-bear-2', 'Canada · Royal Canadian Mint · 2 ozt', 'Bull and Bear', F4, 'o:2', 2, null, 0, 0, 'CA'),
            W('ag-ca-rockies-2', 'Canada · Royal Canadian Mint · 2 ozt', 'The Rockies', F4, 'o:2', 2, 'CROCK', 0, [['PCGS Canada coin guide', P + 'canada/1027/all']], 'CA'),
            R('metals-silver-80-silver-dollar', ['80% Silver Dollar', 'Canada · Pre-1968 Voyageur / Commemorative|.800 Fine', '1 Dollar CAD', .60, null, R20, [['PCGS Canada coin guide', P + 'canada/1027/all']], 'CA'], 'C80'),
            W('metals-silver-1-ozt-silver-panda', 'China · 1 ozt', 'Panda (older issue)', F9, 'o:1', 1, 'CP1', P30, PANDA_SILVER, 'CN'),
            W('ag-cn-dragon-1', 'China · 1 ozt', 'Lunar Dragon (older issue)', F9, 'o:1', .999, null, 0, 0, 'CN'),
            W('metals-silver-30g-silver-panda', 'China · 30 g', 'Panda', F9, 'g:30', 30 / G, 'CP30', P30, PANDA_SILVER, 'CN'),
            W('ag-cn-dragon-30', 'China · 30 g', 'Lunar Dragon', F9, 'g:30', 30 * .999 / G, null, 0, 0, 'CN'),
            W('metals-silver-1-ozt-libertad', 'Mexico · Casa de Moneda · 1 ozt', 'Libertad', F9, 'o:1', 1, 'ML1', T25, LIBERTAD, 'MX'),
            W('ag-mx-lib-half', 'Mexico · Casa de Moneda · 1/2 ozt', 'Libertad', F9, 'o:.5', .5, 'MLH', 0, LIBERTAD, 'MX'),
            W('ag-mx-lib-quarter', 'Mexico · Casa de Moneda · 1/4 ozt', 'Libertad', F9, 'o:.25', .25, 'MLQ', 0, LIBERTAD, 'MX'),
            W('ag-mx-lib-tenth', 'Mexico · Casa de Moneda · 1/10 ozt', 'Libertad', F9, 'o:.1', .1, 'MLT', 0, LIBERTAD, 'MX'),
            W('ag-mx-lib-twentieth', 'Mexico · Casa de Moneda · 1/20 ozt', 'Libertad', F9, 'o:.05', .05, 'ML20', 0, LIBERTAD, 'MX'),
            W('ag-mx-lib-2', 'Mexico · Casa de Moneda · 2 ozt', 'Libertad', F9, 'o:2', 2, 'ML2O', 0, LIBERTAD, 'MX'),
            W('ag-mx-lib-5', 'Mexico · Casa de Moneda · 5 ozt', 'Libertad', F9, 'o:5', 5, 'ML5O', 0, LIBERTAD, 'MX'),
            W('metals-silver-1-ozt-krugerrand', 'South Africa · South African Mint · 1 ozt', 'Krugerrand', F9, 'o:1', 1, 'SAK', T25, 0, 'ZA'),
            W('ag-za-big-five-1', 'South Africa · South African Mint · 1 ozt', 'Big Five', F9, 'o:1', 1, 'SAB5', 0, 0, 'ZA'),
            W('metals-silver-1-ozt-britannia', 'United Kingdom · Royal Mint · 1 ozt', 'Britannia', 'Fineness varies by year', 'o:1', 1, 'GBB', T25, 0, 'GB'),
            W('ag-gb-tudor-2', 'United Kingdom · Royal Mint · 2 ozt', 'Tudor Beasts', F4, 'o:2', 2, 'GBT', 0, 0, 'GB')
          ]
        }
      ],
      [
        {
          g: 'Gram Weights',
          i: [
            I('metals-silver-1-10-gram-silver', ['1/10 Gram Silver', `Micro Fractional Piece|${F9}`, 'g:0.1', .1 / G, [.30, .65], [[1, '1 Piece'], [10, '10 Pieces'], [50, '50 Pieces']]]),
            R('metals-silver-1-gram-combibar-round', ['1 Gram CombiBar / Round', `Breakable Valcambi Sheet / Piece|${F9}`, 'g:1', 1 / G, null, [[1, '1 Gram'], [10, '10g Strip'], [100, '100g Sheet']]], 'AG1G'),
            I('metals-silver-5-gram-silver-bar', ['5 Gram Silver Bar', `${MI}|${F9}`, 'g:5', 5 / G, [.20, .38], B10]),
            I('metals-silver-10-gram-silver-bar', ['10 Gram Silver Bar', `${MI}|${F9}`, 'g:10', 10 / G, [.16, .32], B10]),
            I('metals-silver-20-gram-silver-bar', ['20 Gram Silver Bar', `${MI}|${F9}`, 'g:20', 20 / G, [.14, .28], B10]),
            I('metals-silver-100-gram-silver-bar', ['100 Gram Silver Bar', `Cast or Minted Metric Bar|${F9}`, 'g:100', 100 / G, [.08, .16], B5])
          ]
        },
        {
          g: 'Fractional Troy Ounce',
          i: [
            I('metals-silver-1-10-ozt-bar-round', [`1/10 ozt ${BR}`, `${PM}|${F9}`, 'g:3.11', .1, [.22, .42], [[1, '1 Piece'], [10, '10 Pieces'], [50, 'Tube of 50']]]),
            I('metals-silver-1-4-ozt-bar-round', [`1/4 ozt ${BR}`, `${PM}|${F9}`, 'g:7.78', .25, [.16, .32], [[1, '1 Piece'], [4, '4 Pieces'], [40, 'Tube of 40']]]),
            I('metals-silver-1-2-ozt-bar-round', [`1/2 ozt ${BR}`, `${PM}|${F9}`, 'g:15.55', .5, [.12, .25], [[1, '1 Piece'], [2, '2 Pieces'], [20, 'Tube of 20']]])
          ]
        },
        {
          g: 'Full Troy Ounce & Heavy Bars',
          i: [
            I('metals-silver-1-ozt-generic-bar-round', [`1 ozt Generic ${BR}`, `${PM}|${F9}`, 'g:31.10', 1, [.04, .11], [[1, '1 Piece'], [10, '10 Pieces'], [20, 'Tube of 20']]]),
            I('metals-silver-2-ozt-round-coin', ['2 ozt Round / Coin', `Double Troy Ounce Bullion|${F9}`, 'g:62.21', 2, [.07, .15], B5]),
            I('metals-silver-5-ozt-bar-round', [`5 ozt ${BR}`, `Cast or Minted Bullion|${F9}`, 'g:155.5', 5, [.05, .12], B5]),
            I('metals-silver-10-ozt-silver-bar', ['10 ozt Silver Bar', `Standard Stacker Bullion Bar|${F9}`, 'g:311.0', 10, [.04, .10], 0, [['10 Ounce Silver Bars', B]]]),
            I('metals-silver-1-kilogram-silver-bar', ['1 Kilogram Silver Bar', `32.1507 Troy Ounce Cast / Minted Bar|${F9}`, 'g:1000', 1000 / G, [.035, .08]]),
            I('metals-silver-100-ozt-silver-bar', ['100 ozt Silver Bar', `Heavy Investment Bullion Bar|${F9}`, 'g:3110.35', 100, [.025, .065], 0, [['100 Ounce Silver Bars', B]]])
          ]
        }
      ]
    ],
    gold: [
      [
        {
          g: 'Current U.S. Bullion Coins',
          i: [
            I('metals-gold-1-10-ozt-amer-gold-eagle-buffalo', ['1/10 ozt Amer. Gold Eagle / Buffalo', `${UM} (22k / 24k)|${F2}`, 'o:.1', .1, [.10, .18], G10, [['American Gold Eagles', P + 'gold-eagles/793/most-active']], 'US']),
            I('metals-gold-1-4-ozt-amer-gold-eagle-buffalo', ['1/4 ozt Amer. Gold Eagle / Buffalo', `${UM} (22k / 24k)|${F2}`, 'o:.25', .25, [.07, .14], G4, [['American Gold Eagles', P + 'gold-eagles/793/most-active']], 'US']),
            I('metals-gold-1-2-ozt-amer-gold-eagle-buffalo', ['1/2 ozt Amer. Gold Eagle / Buffalo', `${UM} (22k / 24k)|${F2}`, 'o:.5', .5, [.05, .10], G2, [['American Gold Eagles', P + 'gold-eagles/793/most-active']], 'US']),
            I('metals-gold-1-ozt-amer-gold-eagle-buffalo', ['1 ozt Amer. Gold Eagle / Buffalo', `${UM}|22k (.9167) / 24k (.9999) Fine`, 'o:1', 1, [.03, .065], 0, [['American Gold Eagles', P + 'gold-eagles/793/most-active'], ['American Gold Buffalos', P + 'gold-buffalos/1651/most-active']], 'US'])
          ]
        },
        {
          g: 'Obsolete U.S. Pre-1933 & Commem Gold',
          i: [
            I('metals-gold-u-s-1-00-gold-dollar', ['U.S. $1.00 Gold Dollar', `Pre-1890 Liberty / Indian Princess|${F0}`, 1.00, .0484, [.30, .55], 0, [['Gold Dollar (1849–1889)', P + 'gold-dollar/51/most-active']], 'US']),
            I('metals-gold-u-s-2-50-quarter-eagle', ['U.S. $2.50 Quarter Eagle', `${P3}|${F0}`, 2.50, .1209, [.12, .24], 0, [['Liberty Head $2.50 (1840–1907)', P + 'liberty-head-2-5/758/most-active'], ['Indian Head $2.50 (1908–1929)', P + 'indian-2-5/759/most-active']], 'US']),
            I('metals-gold-u-s-3-00-indian-princess', ['U.S. $3.00 Indian Princess', `Pre-1890 Obsolete Gold|${F0}`, 3.00, .1451, [.45, .85], 0, [['Three Dollar Gold (1854–1889)', P + 'three-dollar/760/most-active']], 'US']),
            I('metals-gold-u-s-5-00-half-eagle', ['U.S. $5.00 Half Eagle', `${P3} / Modern Commem $5|${F0}`, 5.00, .2419, [.08, .16], 0, [['Liberty Head $5.00 (1839–1908)', P + 'liberty-head-5/61/most-active'], ['Indian Head $5.00 (1908–1929)', P + 'indian-5/771/most-active']], 'US']),
            I('metals-gold-u-s-10-00-eagle', ['U.S. $10.00 Eagle', `${P3} / Modern Commem $10|${F0}`, 10.00, .4838, [.05, .11], 0, [['Liberty Head $10.00 (1838–1907)', P + 'type-2-no-motto-1839-1866/64/most-active'], ['Indian Head $10.00 (1907–1933)', P + 'indian-10/65/most-active']], 'US']),
            I('metals-gold-u-s-20-00-double-eagle', ['U.S. $20.00 Double Eagle', `Pre-1933 Liberty / Saint-Gaudens|${F0}`, 20.00, .9675, [.04, .085], 0, [['Liberty Head $20.00 (1849–1907)', P + 'liberty-head-20/66/most-active'], ['Saint-Gaudens $20.00 (1907–1933)', P + 'st-gaudens-20/67/most-active']], 'US'])
          ]
        },
        {
          g: '2026 Semiquincentennial (Trump)',
          i: [
            I('metals-gold-1-ozt-2026-w-250-trump-gold-proof', ['1 ozt 2026-W $250 Trump Gold Proof', `${UM} Semiquincentennial (1776~2026)|${F4}`, 'o:1', 1, [.55, .85], 0, 0, 'US']),
            I('metals-gold-2026-p-1-trump-circulating-coin', ['2026-P $1 Trump Circulating Coin', `${UM} · Manganese-Brass (0 ozt Precious)|Face Value Exception`, FV1, 0, [3.00, 5.50], [[1, '1 Coin'], [25, 'Roll of 25'], [100, 'Bag of 100']], 0, 'US']),
            I('metals-gold-2026-p-1-trump-july-4th-privy', ['2026-P $1 Trump · July 4th Privy', `${UM} · 250k Mintage Privy (0 ozt Precious)|Face Value Exception`, FV1, 0, [218.00, 295.00], 0, 0, 'US'])
          ]
        },
        {
          g: 'World Bullion Coins',
          i: [
            I('metals-gold-1-10-ozt-gold-philharmonic', ['1/10 ozt Gold Philharmonic', `Austria · Austrian Mint|${F4}`, 'o:.1', .1, [.09, .16], G10, 0, 'AT']),
            I('metals-gold-1-4-ozt-gold-philharmonic', ['1/4 ozt Gold Philharmonic', `Austria · Austrian Mint|${F4}`, 'o:.25', .25, [.06, .12], G4, 0, 'AT']),
            I('metals-gold-1-ozt-gold-philharmonic', ['1 ozt Gold Philharmonic', `Austria · Austrian Mint|${F4}`, 'o:1', 1, [.025, .055], 0, 0, 'AT']),
            I('metals-gold-1-20-ozt-gold-maple-leaf', ['1/20 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.05', .05, [.13, .24], G10, MAPLE, 'CA']),
            I('metals-gold-1-10-ozt-gold-maple-leaf', ['1/10 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.1', .1, [.09, .17], G10, MAPLE, 'CA']),
            I('metals-gold-1-4-ozt-gold-maple-leaf', ['1/4 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.25', .25, null, G4, MAPLE, 'CA']),
            I('metals-gold-1-2-ozt-gold-maple-leaf', ['1/2 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.5', .5, [.045, .09], G2, MAPLE, 'CA']),
            I('metals-gold-1-ozt-gold-maple-leaf', ['1 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:1', 1, [.025, .055], 0, MAPLE, 'CA']),
            I('metals-gold-30g-gold-panda', ['30g Gold Panda', `${CM}|${F9}`, 'g:30', 30 / G, [.05, .10], 0, PANDA_GOLD, 'CN']),
            I('metals-gold-15g-gold-panda', ['15g Gold Panda', `${CM}|${F9}`, 'g:15', 15 / G, [.07, .13], 0, PANDA_GOLD, 'CN']),
            I('metals-gold-8g-gold-panda', ['8g Gold Panda', `${CM}|${F9}`, 'g:8', 8 / G, [.09, .16], 0, PANDA_GOLD, 'CN']),
            I('metals-gold-3g-gold-panda', ['3g Gold Panda', `${CM}|${F9}`, 'g:3', 3 / G, [.12, .22], [[1, '3g'], [5, '15g (5x)']], PANDA_GOLD, 'CN']),
            I('metals-gold-1g-gold-panda', ['1g Gold Panda', `${CM}|${F9}`, 'g:1', 1 / G, [.18, .32], [[1, '1g'], [5, '5g'], [10, '10g']], PANDA_GOLD, 'CN']),
            I('metals-gold-1-10-ozt-gold-krugerrand', ['1/10 ozt Gold Krugerrand', `${ZA}|${F2}`, 'o:.1', .1, [.09, .16], G10, 0, 'ZA']),
            I('metals-gold-1-4-ozt-gold-krugerrand', ['1/4 ozt Gold Krugerrand', `${ZA}|${F2}`, 'o:.25', .25, [.06, .12], G4, 0, 'ZA']),
            I('metals-gold-1-2-ozt-gold-krugerrand', ['1/2 ozt Gold Krugerrand', `${ZA}|${F2}`, 'o:.5', .5, [.045, .09], G2, 0, 'ZA']),
            I('metals-gold-1-ozt-gold-krugerrand', ['1 ozt Gold Krugerrand', `South Africa · South African Mint|${F2}`, 'o:1', 1, null, 0, [['South African Krugerrand (1 oz)', B]], 'ZA']),
            I('metals-gold-1-10-ozt-gold-britannia', ['1/10 ozt Gold Britannia', `United Kingdom · Royal Mint|${F4}`, 'o:.1', .1, [.09, .16], G10, 0, 'GB']),
            I('metals-gold-1-4-ozt-gold-britannia', ['1/4 ozt Gold Britannia', `United Kingdom · Royal Mint|${F4}`, 'o:.25', .25, null, G4, 0, 'GB']),
            I('metals-gold-1-ozt-gold-britannia', ['1 ozt Gold Britannia', `United Kingdom · Royal Mint (2013+)|${F4}`, 'o:1', 1, [.025, .055], 0, 0, 'GB'])
          ]
        },
        {
          g: 'World Fractional & Historical Gold',
          i: [
            I('metals-gold-1-ducat', ['1 Ducat', 'Austria · Sovereign Coin|.986 Fine', '1 Ducat', .1107, [.06, .12], 0, 0, 'AT']),
            I('metals-gold-10-20-corona', ['10 / 20 Corona', `${AT} (Select Qty)|${F0}`, '10 Corona', .0980, [.07, .13], [[1, '10 Corona'], [2, '20 Corona (2x)']], [['PCGS bullion overview', B]], 'AT']),
            I('metals-gold-100-corona', ['100 Corona', `${AT}|${F0}`, '100 Corona', .9802, [.025, .055], 0, [['Austrian 100 Corona', B]], 'AT']),
            I('metals-gold-2-pesos', ['2 Pesos', `${MX} Restrike / Original|${F0}`, '2 Pesos', .0482, [.10, .20], 0, [['Mexican 2 Pesos', B]], 'MX']),
            I('metals-gold-2-5-pesos', ['2.5 Pesos', `${MX} Restrike / Original|${F0}`, '2.5 Pesos', .0603, [.09, .18], 0, [['Mexican 2.5 Pesos', B]], 'MX']),
            I('metals-gold-5-pesos', ['5 Pesos', `${MX}|${F0}`, '5 Pesos', .1206, [.07, .14], 0, [['PCGS Mexico coin guide', P + 'mexico/1423/grades-25-60']], 'MX']),
            I('metals-gold-20-pesos-azteca', ['20 Pesos (Azteca)', `${MX}|${F0}`, '20 Pesos', .4823, [.04, .085], 0, [['Mexican 20 Pesos', B]], 'MX']),
            I('metals-gold-50-pesos-centenario', ['50 Pesos (Centenario)', `${MX} (37.5g Pure Gold)|${F0}`, '50 Pesos', 1.2057, [.03, .065], 0, [['Mexican 50 Pesos', B]], 'MX']),
            I('metals-gold-10-gulden', ['10 Gulden', `Netherlands · Kingdom of Netherlands|${F0}`, '10 Gulden', .1947, [.05, .10], 0, 0, 'NL']),
            I('metals-gold-10-francs', ['10 Francs', `Swiss / French · Latin Monetary Union|${F0}`, '10 Francs', .0933, [.07, .14], G2, 0, 'SF']),
            I('metals-gold-20-francs', ['20 Francs', `Swiss / French · Latin Monetary Union|${F0}`, '20 Francs', .1867, [.045, .09], 0, [['Swiss / French 20 Francs', B]], 'SF']),
            I('metals-gold-half-sovereign', ['Half Sovereign', `United Kingdom · Crown Gold|${F2}`, '1/2 Sovereign', .1177, [.07, .14], G2, [['PCGS historical half sovereign guide (1817–1937)', P + 'half-sovereign/3921/grades-25-60']], 'GB']),
            I('metals-gold-gold-sovereign', ['Gold Sovereign', `United Kingdom · Crown Gold|${F2}`, '1 Sovereign', .2354, [.045, .09], 0, [['British Sovereigns', B]], 'GB'])
          ]
        }
      ],
      [
        {
          g: 'Gram Bars & CombiBars',
          i: [
            I('metals-gold-0-5-gram-assay-gold-bar', ['0.5 Gram Assay Gold Bar', `${SA}|${F4}`, 'g:0.5', .5 / G, [.18, .32], [[1, '0.5g'], [5, '2.5g (5x)'], [10, '5g (10x)']]]),
            I('metals-gold-1-gram-combibar-assay-bar', ['1 Gram CombiBar / Assay Bar', `Valcambi / ${SA}|${F4}`, 'g:1', 1 / G, [.12, .24], [[1, '1 Gram'], [5, '5g Strip'], [10, '10g Strip'], [20, '20g Sheet']]]),
            I('metals-gold-2-gram-gold-bar', ['2 Gram Gold Bar', `${SA}|${F4}`, 'g:2', 2 / G, [.10, .20], [[1, '1 Bar'], [5, '5 Bars']]]),
            I('metals-gold-2-5-gram-assay-bar', ['2.5 Gram Assay Bar', `${SA}|${F4}`, 'g:2.5', 2.5 / G, [.09, .18], [[1, '1 Bar'], [5, '5 Bars']]]),
            I('metals-gold-5-gram-assay-bar', ['5 Gram Assay Bar', `${SA}|${F4}`, 'g:5', 5 / G, [.07, .14], [[1, '1 Bar'], [5, '5 Bars']]]),
            I('metals-gold-10-gram-assay-bar', ['10 Gram Assay Bar', `${SA}|${F4}`, 'g:10', 10 / G, [.05, .10]]),
            I('metals-gold-20-gram-assay-bar', ['20 Gram Assay Bar', `${SA}|${F4}`, 'g:20', 20 / G, [.035, .075]]),
            I('metals-gold-50-gram-assay-bar', ['50 Gram Assay Bar', `${SA}|${F4}`, 'g:50', 50 / G, [.025, .05]]),
            I('metals-gold-100-gram-assay-bar', ['100 Gram Assay Bar', `${SA}|${F4}`, 'g:100', 100 / G, [.02, .042]])
          ]
        },
        {
          g: 'Troy Ounce Bars & Rounds',
          i: [
            I('metals-gold-1-20-ozt-bar-round', [`1/20 ozt ${BR}`, `${PM}|${F4}`, 'g:1.56', .05, [.12, .22], G10]),
            I('metals-gold-1-10-ozt-bar-round', [`1/10 ozt ${BR}`, `${SA} / Round|${F4}`, 'g:3.11', .1, [.08, .16], G10]),
            I('metals-gold-1-4-ozt-bar-round', [`1/4 ozt ${BR}`, `${SA} / Round|${F4}`, 'g:7.78', .25, [.06, .12], G4]),
            I('metals-gold-1-2-ozt-bar-round', [`1/2 ozt ${BR}`, `${SA} / Round|${F4}`, 'g:15.55', .5, [.04, .08], G2]),
            I('metals-gold-1-ozt-gold-assay-bar', ['1 ozt Gold Assay Bar', `${SA}|${F4}`, 'g:31.10', 1, [.02, .048]])
          ]
        }
      ]
    ]
  };

  /*== CHAPTER 3: PURITY & FINENESS DISCLOSURE NOTES ==*/
  const rNote = a => a.map(s => `<h4>${s[0]}</h4><ul class="plist">${s[1].map(l => `<li>${l.replace(/\{([^}]+)\}/g, '<em>$1</em>')}</li>`).join('')}</ul>`).join(''),
    notes = {
      silver: [
        rNote([
          ['U.S. 90% Silver:', ['The listed standard silver dimes, quarters, halves, Morgan and Peace dollars, and specified 90% commemoratives are calculated at {90%} fineness; not every early coin or modern commemorative is 90%.', 'U.S. Trade Dollars (1873–1885) are 420 grains of {90%} silver ({0.7874 ozt}). Circulated coins can contain less silver due to wear.']],
          ['U.S. 40% & 35% Silver:', ['1965–1970 silver Kennedy halves and the listed silver Ike and 1976-S Bicentennial issues are {40%} fine. Not all Ikes or Bicentennial coins are silver; an S mintmark alone is not proof.', 'Silver wartime Jefferson nickels (1942–1945) are {35%} fine and have a large mintmark above Monticello. Not all 1942 nickels are silver; 1942-D is not.']],
          ['Buffalo Nickels:', ['1913–1938 Buffalo nickels are 75% copper and 25% nickel, with {0.0000 ozt} of precious metal. Bids use {$0.05 face value} per coin; collectible value is not estimated.']],
          ['U.S. Sovereign Silver:', ['American Silver Eagles contain {1 ozt} of {.999} fine silver.']],
          ['World Sovereign Silver:', ['The listed Philharmonics, Libertads, Krugerrands, Big Five, Pandas and Chinese Lunar Dragons are {.999} fine; listed Canadian bullion, Kangaroos, Swans, Emus and Tudor Beasts are {.9999} fine.', 'Silver Britannias dated 1997–2012 are {.958} fine; 2013 onward are {.999}. Perth Koala, Kookaburra and Lunar fineness varies by issue; verify the date.', 'The listed pre-1968 Canadian silver dollars are {.800} fine. The catalog uses stated fine silver content; verify weight and purity for the specific issue.']]
        ]),
        rNote([
          ['Standard .999 Fine:', ['Listed silver bars, rounds, and CombiBars are assumed {.999} fine unless noted. Catalog weights represent fine silver; verify actual fineness and whether a marked weight is gross or fine.']]
        ])
      ],
      gold: [
        rNote([
          ['U.S. Bullion & 2026 SemiQ:', ['Contain their full stated troy ounce of pure gold.', 'Gold Eagles are {22k (.9167)}; Gold Buffalos and the 2026-W $250 Trump Proof are {24k (.9999)}.', '2026-P $1 Trump Coins are struck in {.999999 pure MAGA} containing 100% confidence, also 88.5% copper, 6% zinc, 3.5% manganese, and 2% nickel—with {0.0000 ozt} of precious metal, backed strictly by {$1.00 Face} value.']],
          ['Pre-1933 & Modern Commem U.S. Gold:', ['Circulated Pre-1933 U.S. gold coins ($1.00 through $20.00) and Modern Commem $5/$10 coins are calculated at {90% (.900)} pure gold.']],
          ['World Sovereign Gold:', ['Krugerrands and British Sovereigns / Half Sovereigns are {22k (.9167)}.', 'Maples, Britannias (2013+), and Philharmonics are {24k (.9999)}.', 'Chinese Pandas (30g/15g/8g/3g/1g) are {.999}.', 'Mexican Pesos, LMU 10/20 Francs, Austrian Coronas, and Dutch Gulden are {90%}.', 'Austrian Ducats are {98.6% (.986)}.']]
        ]),
        rNote([
          ['Standard .9999 Fine:', ['Gold bars, CombiBars, and assay cards are calculated at {.9999} fine gold unless noted ({.999} for generic rounds).']]
        ])
      ]
    };

  return {
    version: '1.0',
    ch1: { G, P, B, FL, F9, F4, F0, F2, S9, S4, UM, P3, MX, ZA, AT, MI, CM, SA, PM, BR, FV1, T10, T20, T25, R20, P30, G10, G4, G2, B5, B10 },
    ch2: { cat, legacyIds },
    ch3: { notes }
  };
})();

