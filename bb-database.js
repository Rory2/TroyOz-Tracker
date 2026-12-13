/* Troy-O'z Tracker Database v1.0 (bb-database-v1.js) */
window.BB = (() => {
  /*== CHAPTER 1: CORE CONSTANTS, FLAGS, LINKS & LOT PRESETS ==*/
  const G = 31.1035,
    P = 'https://www.pcgs.com/prices/detail/',
    B = 'https://www.pcgs.com/prices/bullioncoins',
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
  const cat = {
    silver: [
      [
        {
          g: 'U.S. 90% Silver Coins',
          i: [
            ['U.S. Dime', `Roosevelt / Mercury / Barber / Seated Liberty (1964 & Prior)|${S9}`, .10, .10 / 1.4, [.02, .10], [[1, '1 Coin'], [10, '10 Coins'], [50, 'Roll of 50']], [['Barber Dime (1892–1916)', P + 'barber-dime/702/most-active'], ['Mercury Dime (1916–1945)', P + 'mercury-dime/703/most-active'], ['Roosevelt Dime (1946–1964)', P + 'roosevelt-dime/98/most-active']], 'US'],
            ['U.S. Quarter', `Washington / Standing Liberty / Barber / Seated Liberty (1964 & Prior)|${S9}`, .25, .25 / 1.4, [.02, .10], [[1, '1 Coin'], [4, '4 Coins'], [40, 'Roll of 40']], [['Barber Quarter (1892–1916)', P + 'barber-quarter/716/most-active'], ['Standing Liberty Quarter (1916–1930)', P + 'standing-liberty-quarter/111/most-active'], ['Washington Quarter (1932–1964)', P + 'washington-quarter/112/most-active']], 'US'],
            ['U.S. Half Dollar', `Walking Liberty / Franklin / Barber / Seated / 1964 Kennedy|${S9}`, .50, .50 / 1.4, [.04, .14], [[1, '1 Coin'], [2, '2 Coins'], [20, 'Roll of 20']], [['Barber Half Dollar (1892–1915)', P + 'barber-half-dollar/732/most-active'], ['Walking Liberty Half Dollar (1916–1947)', P + 'walking-liberty-half-dollar/733/most-active'], ['Franklin Half Dollar (1948–1963)', P + 'franklin-half-dollar/734/most-active'], ['Kennedy Half Dollar (1964)', P + 'kennedy-half-dollar/125/most-active']], 'US'],
            ['U.S. Morgan / Peace / Commem Dollar', `U.S. Silver Dollar (1878–1935 & Modern 90% Commem)|${S9}`, 1.00, .7734, [.12, .26], [[1, '1 Coin'], [5, '5 Coins'], [20, 'Roll of 20']], [['Morgan Dollar (1878–1921)', P + 'morgan-dollar/744/most-active'], ['Peace Dollar (1921–1935)', P + 'peace-dollar/26/most-active']], 'US'],
            ['U.S. Trade Dollar', `420 Grains Trade Coinage (1873–1885)|${S9}`, 1.00, .7874, [.25, .60], 0, [['Trade Dollar (1873–1885)', P + 'trade-dollar/743/most-active']], 'US']
          ]
        },
        {
          g: 'U.S. 35% & 40% Partial Silver',
          i: [
            ['U.S. War Nickel', 'Jefferson Nickel (1942–1945)|35% Silver', .05, .05626, [0, .06], [[1, '1 Coin'], [10, '10 Coins'], [40, 'Roll of 40']], [['Jefferson Nickel (1942–1945)', P + 'jefferson-nickel/84/most-active']], 'US'],
            ['U.S. 40% Kennedy Half Dollar', `Silver Clad Issue (1965–1970)|${S4}`, .50, .1479, [0, .06], [[1, '1 Coin'], [10, '10 Coins'], [20, 'Roll of 20']], [['Kennedy Half Dollar (1965–1970)', P + 'kennedy-half-dollar/125/most-active']], 'US'],
            ['U.S. 40% Eisenhower Dollar', `Silver Unc / Proof Issue (1971–1976)|${S4}`, 1.00, .3161, [.03, .12], R20, [['Eisenhower Dollar (1971–1976)', P + 'ike-dollar/31/most-active']], 'US'],
            ['U.S. 1976-S 40% Bicentennial Set', `3-Coin Quarter, Half & Dollar Set|${S4}`, 1.75, .5381, [.05, .16], 0, 0, 'US']
          ]
        },
        {
          g: 'U.S. Sovereign Bullion',
          i: [
            ['1 ozt Amer. Silver Eagle', `${UM} Sovereign|${F9}`, 'o:1', 1, [.09, .18], T20, [['American Silver Eagle', P + 'silver-eagles/939/most-active']], 'US']
          ]
        },
        {
          g: 'World Sovereign & Junk Silver',
          i: [
            ['1 ozt Kangaroo', `Australia · Perth Mint|${F4}`, 'o:1', 1, [.07, .15], T25, 0, 'AU'],
            ['1 ozt Philharmonic', `Austria · Austrian Mint|${F9}`, 'o:1', 1, [.07, .14], T20, 0, 'AT'],
            ['1 ozt Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:1', 1, [.07, .15], T25, [['Canadian Maple Leaf (1 oz)', B]], 'CA'],
            ['80% Silver Dollar', 'Canada · Pre-1968 Voyageur / Commemorative|.800 Fine', '1 Dollar CAD', .60, [.01, .09], R20, 0, 'CA'],
            ['1 ozt Silver Panda', `China · Pre-2016 Troy Ounce Issue|${F9}`, 'o:1', 1, [.18, .32], P30, 0, 'CN'],
            ['30g Silver Panda', `${CM}|${F9}`, 'g:30', 30 / G, [.16, .28], P30, 0, 'CN'],
            ['1 ozt Libertad', `Mexico · Casa de Moneda|${F9}`, 'o:1', 1, [.22, .38], T25, [['Mexican Libertads (1 oz)', B]], 'MX'],
            ['1 ozt Krugerrand', `South Africa · South African Mint|${F9}`, 'o:1', 1, [.07, .14], T25, 0, 'ZA'],
            ['1 ozt Britannia', `United Kingdom · Royal Mint|${F9}`, 'o:1', 1, [.07, .15], T25, 0, 'GB']
          ]
        },
        {
          g: 'U.S. Non-Silver Coins',
          i: [
            ['U.S. Buffalo Nickel', '1913–1938 · Copper / nickel · No silver|Face Value Exception', .05, 0, null, [[1, '1 Coin'], [10, '10 Coins'], [40, 'Roll of 40']], [['Buffalo Nickel (1913–1938)', P + 'buffalo-nickel/83/most-active']], 'US']
          ]
        }
      ],
      [
        {
          g: 'Gram Weights',
          i: [
            ['1/10 Gram Silver', `Micro Fractional Piece|${F9}`, 'g:0.1', .1 / G, [.30, .65], [[1, '1 Piece'], [10, '10 Pieces'], [50, '50 Pieces']]],
            ['1 Gram CombiBar / Round', `Breakable Valcambi Sheet / Piece|${F9}`, 'g:1', 1 / G, [.25, .50], [[1, '1 Gram'], [10, '10g Strip'], [100, '100g Sheet']]],
            ['5 Gram Silver Bar', `${MI}|${F9}`, 'g:5', 5 / G, [.20, .38], B10],
            ['10 Gram Silver Bar', `${MI}|${F9}`, 'g:10', 10 / G, [.16, .32], B10],
            ['20 Gram Silver Bar', `${MI}|${F9}`, 'g:20', 20 / G, [.14, .28], B10],
            ['100 Gram Silver Bar', `Cast or Minted Metric Bar|${F9}`, 'g:100', 100 / G, [.08, .16], B5]
          ]
        },
        {
          g: 'Fractional Troy Ounce',
          i: [
            [`1/10 ozt ${BR}`, `${PM}|${F9}`, 'g:3.11', .1, [.22, .42], [[1, '1 Piece'], [10, '10 Pieces'], [50, 'Tube of 50']]],
            [`1/4 ozt ${BR}`, `${PM}|${F9}`, 'g:7.78', .25, [.16, .32], [[1, '1 Piece'], [4, '4 Pieces'], [40, 'Tube of 40']]],
            [`1/2 ozt ${BR}`, `${PM}|${F9}`, 'g:15.55', .5, [.12, .25], [[1, '1 Piece'], [2, '2 Pieces'], [20, 'Tube of 20']]]
          ]
        },
        {
          g: 'Full Troy Ounce & Heavy Bars',
          i: [
            [`1 ozt Generic ${BR}`, `${PM}|${F9}`, 'g:31.10', 1, [.04, .11], [[1, '1 Piece'], [10, '10 Pieces'], [20, 'Tube of 20']]],
            ['2 ozt Round / Coin', `Double Troy Ounce Bullion|${F9}`, 'g:62.21', 2, [.07, .15], B5],
            [`5 ozt ${BR}`, `Cast or Minted Bullion|${F9}`, 'g:155.5', 5, [.05, .12], B5],
            ['10 ozt Silver Bar', `Standard Stacker Bullion Bar|${F9}`, 'g:311.0', 10, [.04, .10], 0, [['10 Ounce Silver Bars', B]]],
            ['1 Kilogram Silver Bar', `32.1507 Troy Ounce Cast / Minted Bar|${F9}`, 'g:1000', 1000 / G, [.035, .08]],
            ['100 ozt Silver Bar', `Heavy Investment Bullion Bar|${F9}`, 'g:3110.35', 100, [.025, .065], 0, [['100 Ounce Silver Bars', B]]]
          ]
        }
      ]
    ],
    gold: [
      [
        {
          g: 'Current U.S. Bullion Coins',
          i: [
            ['1/10 ozt Amer. Gold Eagle / Buffalo', `${UM} (22k / 24k)|${F2}`, 'o:.1', .1, [.10, .18], G10, [['American Gold Eagles', P + 'gold-eagles/793/most-active']], 'US'],
            ['1/4 ozt Amer. Gold Eagle / Buffalo', `${UM} (22k / 24k)|${F2}`, 'o:.25', .25, [.07, .14], G4, [['American Gold Eagles', P + 'gold-eagles/793/most-active']], 'US'],
            ['1/2 ozt Amer. Gold Eagle / Buffalo', `${UM} (22k / 24k)|${F2}`, 'o:.5', .5, [.05, .10], G2, [['American Gold Eagles', P + 'gold-eagles/793/most-active']], 'US'],
            ['1 ozt Amer. Gold Eagle / Buffalo', `${UM}|22k (.9167) / 24k (.9999) Fine`, 'o:1', 1, [.03, .065], 0, [['American Gold Eagles', P + 'gold-eagles/793/most-active'], ['American Gold Buffalos', P + 'gold-buffalos/1651/most-active']], 'US']
          ]
        },
        {
          g: 'Obsolete U.S. Pre-1933 & Commem Gold',
          i: [
            ['U.S. $1.00 Gold Dollar', `Pre-1890 Liberty / Indian Princess|${F0}`, 1.00, .0484, [.30, .55], 0, [['Gold Dollar (1849–1889)', P + 'gold-dollar/51/most-active']], 'US'],
            ['U.S. $2.50 Quarter Eagle', `${P3}|${F0}`, 2.50, .1209, [.12, .24], 0, [['Liberty Head $2.50 (1840–1907)', P + 'liberty-head-2-5/758/most-active'], ['Indian Head $2.50 (1908–1929)', P + 'indian-2-5/759/most-active']], 'US'],
            ['U.S. $3.00 Indian Princess', `Pre-1890 Obsolete Gold|${F0}`, 3.00, .1451, [.45, .85], 0, [['Three Dollar Gold (1854–1889)', P + 'three-dollar/760/most-active']], 'US'],
            ['U.S. $5.00 Half Eagle', `${P3} / Modern Commem $5|${F0}`, 5.00, .2419, [.08, .16], 0, [['Liberty Head $5.00 (1839–1908)', P + 'liberty-head-5/61/most-active'], ['Indian Head $5.00 (1908–1929)', P + 'indian-5/771/most-active']], 'US'],
            ['U.S. $10.00 Eagle', `${P3} / Modern Commem $10|${F0}`, 10.00, .4838, [.05, .11], 0, [['Liberty Head $10.00 (1838–1907)', P + 'type-2-no-motto-1839-1866/64/most-active'], ['Indian Head $10.00 (1907–1933)', P + 'indian-10/65/most-active']], 'US'],
            ['U.S. $20.00 Double Eagle', `Pre-1933 Liberty / Saint-Gaudens|${F0}`, 20.00, .9675, [.04, .085], 0, [['Liberty Head $20.00 (1849–1907)', P + 'liberty-head-20/66/most-active'], ['Saint-Gaudens $20.00 (1907–1933)', P + 'st-gaudens-20/67/most-active']], 'US']
          ]
        },
        {
          g: '2026 Semiquincentennial (Trump)',
          i: [
            ['1 ozt 2026-W $250 Trump Gold Proof', `${UM} Semiquincentennial (1776~2026)|${F4}`, 'o:1', 1, [.55, .85], 0, 0, 'US'],
            ['2026-P $1 Trump Circulating Coin', `${UM} · Manganese-Brass (0 ozt Precious)|Face Value Exception`, FV1, 0, [3.00, 5.50], [[1, '1 Coin'], [25, 'Roll of 25'], [100, 'Bag of 100']], 0, 'US'],
            ['2026-P $1 Trump · July 4th Privy', `${UM} · 250k Mintage Privy (0 ozt Precious)|Face Value Exception`, FV1, 0, [218.00, 295.00], 0, 0, 'US']
          ]
        },
        {
          g: 'World Bullion Coins',
          i: [
            ['1/10 ozt Gold Philharmonic', `Austria · Austrian Mint|${F4}`, 'o:.1', .1, [.09, .16], G10, 0, 'AT'],
            ['1/4 ozt Gold Philharmonic', `Austria · Austrian Mint|${F4}`, 'o:.25', .25, [.06, .12], G4, 0, 'AT'],
            ['1 ozt Gold Philharmonic', `Austria · Austrian Mint|${F4}`, 'o:1', 1, [.025, .055], 0, 0, 'AT'],
            ['1/20 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.05', .05, [.13, .24], G10, 0, 'CA'],
            ['1/10 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.1', .1, [.09, .17], G10, 0, 'CA'],
            ['1/4 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.25', .25, [.06, .12], G4, 0, 'CA'],
            ['1/2 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:.5', .5, [.045, .09], G2, 0, 'CA'],
            ['1 ozt Gold Maple Leaf', `Canada · Royal Canadian Mint|${F4}`, 'o:1', 1, [.025, .055], 0, [['Canadian Maple Leaf (1 oz)', B]], 'CA'],
            ['30g Gold Panda', `${CM}|${F9}`, 'g:30', 30 / G, [.05, .10], 0, 0, 'CN'],
            ['15g Gold Panda', `${CM}|${F9}`, 'g:15', 15 / G, [.07, .13], 0, 0, 'CN'],
            ['8g Gold Panda', `${CM}|${F9}`, 'g:8', 8 / G, [.09, .16], 0, 0, 'CN'],
            ['3g Gold Panda', `${CM}|${F9}`, 'g:3', 3 / G, [.12, .22], [[1, '3g'], [5, '15g (5x)']], 0, 'CN'],
            ['1g Gold Panda', `${CM}|${F9}`, 'g:1', 1 / G, [.18, .32], [[1, '1g'], [5, '5g'], [10, '10g']], 0, 'CN'],
            ['1/10 ozt Gold Krugerrand', `${ZA}|${F2}`, 'o:.1', .1, [.09, .16], G10, 0, 'ZA'],
            ['1/4 ozt Gold Krugerrand', `${ZA}|${F2}`, 'o:.25', .25, [.06, .12], G4, 0, 'ZA'],
            ['1/2 ozt Gold Krugerrand', `${ZA}|${F2}`, 'o:.5', .5, [.045, .09], G2, 0, 'ZA'],
            ['1 ozt Gold Krugerrand', `South Africa · South African Mint|${F2}`, 'o:1', 1, [.025, .055], 0, [['South African Krugerrand (1 oz)', B]], 'ZA'],
            ['1/10 ozt Gold Britannia', `United Kingdom · Royal Mint|${F4}`, 'o:.1', .1, [.09, .16], G10, 0, 'GB'],
            ['1/4 ozt Gold Britannia', `United Kingdom · Royal Mint|${F4}`, 'o:.25', .25, [.06, .12], G4, 0, 'GB'],
            ['1 ozt Gold Britannia', `United Kingdom · Royal Mint (2013+)|${F4}`, 'o:1', 1, [.025, .055], 0, 0, 'GB']
          ]
        },
        {
          g: 'World Fractional & Historical Gold',
          i: [
            ['1 Ducat', 'Austria · Sovereign Coin|.986 Fine', '1 Ducat', .1107, [.06, .12], 0, 0, 'AT'],
            ['10 / 20 Corona', `${AT} (Select Qty)|${F0}`, '10 Corona', .0980, [.07, .13], [[1, '10 Corona'], [2, '20 Corona (2x)']], [['Austrian 20 Corona', B]], 'AT'],
            ['100 Corona', `${AT}|${F0}`, '100 Corona', .9802, [.025, .055], 0, [['Austrian 100 Corona', B]], 'AT'],
            ['2 Pesos', `${MX} Restrike / Original|${F0}`, '2 Pesos', .0482, [.10, .20], 0, [['Mexican 2 Pesos', B]], 'MX'],
            ['2.5 Pesos', `${MX} Restrike / Original|${F0}`, '2.5 Pesos', .0603, [.09, .18], 0, [['Mexican 2.5 Pesos', B]], 'MX'],
            ['5 Pesos', `${MX}|${F0}`, '5 Pesos', .1206, [.07, .14], 0, [['Mexican 5 Pesos', B]], 'MX'],
            ['20 Pesos (Azteca)', `${MX}|${F0}`, '20 Pesos', .4823, [.04, .085], 0, [['Mexican 20 Pesos', B]], 'MX'],
            ['50 Pesos (Centenario)', `${MX} (37.5g Pure Gold)|${F0}`, '50 Pesos', 1.2057, [.03, .065], 0, [['Mexican 50 Pesos', B]], 'MX'],
            ['10 Gulden', `Netherlands · Kingdom of Netherlands|${F0}`, '10 Gulden', .1947, [.05, .10], 0, 0, 'NL'],
            ['10 Francs', `Swiss / French · Latin Monetary Union|${F0}`, '10 Francs', .0933, [.07, .14], G2, 0, 'SF'],
            ['20 Francs', `Swiss / French · Latin Monetary Union|${F0}`, '20 Francs', .1867, [.045, .09], 0, [['Swiss / French 20 Francs', B]], 'SF'],
            ['Half Sovereign', `United Kingdom · Crown Gold|${F2}`, '1/2 Sovereign', .1177, [.07, .14], G2, 0, 'GB'],
            ['Gold Sovereign', `United Kingdom · Crown Gold|${F2}`, '1 Sovereign', .2354, [.045, .09], 0, [['British Sovereigns', B]], 'GB']
          ]
        }
      ],
      [
        {
          g: 'Gram Bars & CombiBars',
          i: [
            ['0.5 Gram Assay Gold Bar', `${SA}|${F4}`, 'g:0.5', .5 / G, [.18, .32], [[1, '0.5g'], [5, '2.5g (5x)'], [10, '5g (10x)']]],
            ['1 Gram CombiBar / Assay Bar', `Valcambi / ${SA}|${F4}`, 'g:1', 1 / G, [.12, .24], [[1, '1 Gram'], [5, '5g Strip'], [10, '10g Strip'], [20, '20g Sheet']]],
            ['2 Gram Gold Bar', `${SA}|${F4}`, 'g:2', 2 / G, [.10, .20], [[1, '1 Bar'], [5, '5 Bars']]],
            ['2.5 Gram Assay Bar', `${SA}|${F4}`, 'g:2.5', 2.5 / G, [.09, .18], [[1, '1 Bar'], [5, '5 Bars']]],
            ['5 Gram Assay Bar', `${SA}|${F4}`, 'g:5', 5 / G, [.07, .14], [[1, '1 Bar'], [5, '5 Bars']]],
            ['10 Gram Assay Bar', `${SA}|${F4}`, 'g:10', 10 / G, [.05, .10]],
            ['20 Gram Assay Bar', `${SA}|${F4}`, 'g:20', 20 / G, [.035, .075]],
            ['50 Gram Assay Bar', `${SA}|${F4}`, 'g:50', 50 / G, [.025, .05]],
            ['100 Gram Assay Bar', `${SA}|${F4}`, 'g:100', 100 / G, [.02, .042]]
          ]
        },
        {
          g: 'Troy Ounce Bars & Rounds',
          i: [
            [`1/20 ozt ${BR}`, `${PM}|${F4}`, 'g:1.56', .05, [.12, .22], G10],
            [`1/10 ozt ${BR}`, `${SA} / Round|${F4}`, 'g:3.11', .1, [.08, .16], G10],
            [`1/4 ozt ${BR}`, `${SA} / Round|${F4}`, 'g:7.78', .25, [.06, .12], G4],
            [`1/2 ozt ${BR}`, `${SA} / Round|${F4}`, 'g:15.55', .5, [.04, .08], G2],
            ['1 ozt Gold Assay Bar', `${SA}|${F4}`, 'g:31.10', 1, [.02, .048]]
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
          ['U.S. 90% Silver:', ['Pre-1965 Dimes, Quarters, Half Dollars, Morgan/Peace Dollars (1878–1935), and Modern 90% Commems are calculated at {90%} pure silver.', 'U.S. Trade Dollars (1873–1885) are 420 grains of {90%} silver ({0.7874 ozt}).']],
          ['U.S. 40% & 35% Silver:', ['1965–1970 Kennedy Halves, 1971–1976 Silver Ike Dollars, and 1976-S 3-Coin Sets are {40%} fine.', '1942–1945 Wartime Jefferson Nickels are {35%} fine.']],
          ['Buffalo Nickels:', ['1913–1938 Buffalo nickels are 75% copper and 25% nickel, with {0.0000 ozt} of precious metal. Bids use {$0.05 face value} per coin; collectible value is not estimated.']],
          ['World Sovereign Silver:', ['Eagles, Krugerrands, Britannias, Philharmonics, Libertads, and Pandas (30g post-2015; 1 ozt pre-2016) are {.999} fine.', 'Maples and Kangaroos are {.9999} fine.', 'Pre-1968 Canadian Dollars are {.800} fine.']]
        ]),
        rNote([
          ['Standard .999 Fine:', ['All silver bars, rounds, and CombiBars are calculated at {.999} fine silver unless noted.']]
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

  for (const metal of Object.keys(cat)) {
    for (const section of cat[metal]) {
      for (const group of section) {
        for (const item of group.i) {
          const slug = item[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          item.catalogId = `metals-${metal}-${slug}`;
        }
      }
    }
  }

  return {
    version: '1.0',
    ch1: { G, P, B, FL, F9, F4, F0, F2, S9, S4, UM, P3, MX, ZA, AT, MI, CM, SA, PM, BR, FV1, T10, T20, T25, R20, P30, G10, G4, G2, B5, B10 },
    ch2: { cat },
    ch3: { notes }
  };
})();

