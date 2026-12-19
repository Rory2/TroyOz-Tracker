# Troy-O'z Tracker (`AUCTION` | `STACK`)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm_Noncommercial_1.0.0-blue.svg)](https://polyformproject.org/licenses/noncommercial/1.0.0)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-gold.svg)](https://rory2.github.io/TroyOz-Tracker/)

**Troy-O'z Tracker** is a lightweight, zero-latency, mobile-first Progressive Web App (PWA) built for precious metals buyers, auction hunters, and stackers. Tapping the top hallmark logo seamlessly flips the entire terminal between **Auction Mode** (`AUCTION`) and **Stacker Mode** (`STACK`).

---

## What the Project Does

* **Dual-Mode Terminal (`AUCTION` ↔ `STACK`):**
  * **Auction Mode:** Built for high-speed live bidding (eBay, Whatnot, HiBid, estate sales). Calculates a `Budget Bid` per lot using your target and per-item vs. combined shipping.
  * **Stacker Mode:** Built for inventory tallying, macro trend checks, and numismatic research. Unlocks the multi-lot Basket into an interactive editable modal, links coin rows directly to **PCGS** Coin & Series Guides, and opens **12-month TradingView spot charts** on long-press.
* **Vault:** Record actual basket purchases as owned pieces or packages, including cost, condition, fineness, sealed status, assay/card or grading details, and optional retail values. Melt is recalculated from current spot in a Web Worker; Vault data lives in IndexedDB and can be backed up as versioned JSON.
* **Instant Lot Grading (`Auction Calc`):** Long-press any row in Auction Mode to enter a live ask/bid and immediately grade the deal from **Emerald** (`≤ -5.0%` bargain) to **Crimson** (`> +5.0%` over target).
* **Catalog Search:** Search silver and gold by name, description, country, or category, then jump to the selected catalog row.
* **Roll & Tube Multiplier Drawer:** Tap any left-side national flag or globe rail to scale single coins into full mint rolls or tubes (e.g., 50-coin U.S. Dime rolls) with automatic face value and troy ounce (`ozt`) math.

---

## Why It Is Useful

* **Thumb-Driven Gesture HUD:** Color-coded **Press** (Cyan), **Long-Press** (Coral-Rose), and **Swipe** (Lavender) interactions pack full terminal power into a clean, single-screen mobile interface without menu clutter.
* **Lightweight & Offline Capable:** Written in dependency-free vanilla JavaScript with Service Worker (`sw.js`) caching for instant offline access on coin show floors.
* **Reverse-Target Discipline:** Instead of calculating premiums *after* you see a price, Troy-O'z Tracker starts from your chosen `Target $ / Troy Ounce` and shows your Budget Bid before the hammer falls.

---

## Getting Started

### Option 1: Install as a Mobile App (Recommended)
1. Open **[https://rory2.github.io/TroyOz-Tracker/](https://rory2.github.io/TroyOz-Tracker/)** in Safari (iOS) or Chrome (Android).
2. Tap the **Share** button (iOS) or **Menu (`⋮`)** (Android) and select **Add to Home Screen** / **Install App**.
3. Launch **Troy-O'z Tracker** directly from your home screen in full-screen standalone mode.

If the link opens inside Messages on iPhone, tap **Install on iPhone** in the app for copy-and-paste instructions. Export a Vault backup before switching: browser and installed-app storage may be separate.

### Option 2: Run Locally
Because Progressive Web Apps require HTTP/HTTPS to register a Service Worker, serve the repository folder using any lightweight local server:

```bash
git clone https://github.com/rory2/TroyOz-Tracker.git
cd TroyOz-Tracker
python3 -m http.server 8080
```
Then visit `http://localhost:8080` in your browser.

The [user guide](./guide.html) is also linked at the bottom of the app. Its expandable sections include illustrated walkthroughs with example data, worked examples, Vault and backup details, troubleshooting, and a gesture map.

Budget Bid is the maximum item price before shipping that keeps the item price plus shipping within the target. The entered shipping is charged once per basket line in per-item mode or once for the entire basket in combined mode. Catalog and Auction Calc values treat the item as a standalone line. Basket line amounts are before shipping; the combined budget deducts total shipping. Budgets round down to cents, and “No bid” means shipping alone exceeds the target. Taxes and other fees are not included.

### Focused Vault Tests

Run the dependency-free valuation and backup-schema tests with:

```bash
node --test tests/budget-core.test.js tests/app-target.test.js tests/collection-core.test.js tests/catalog-state.test.js tests/collection-lock.test.js tests/collection-ui.test.js tests/collection-store.test.js
```
The photo and IndexedDB browser test requires Chrome or Edge and Node's `WebSocket`; it is skipped when either is unavailable. Set `CHROME_BIN` to use a browser in another location.

---

## Quick Gesture Reference

| Control / Element | Press (Tap) | Long-Press | Swipe |
| :--- | :--- | :--- | :--- |
| **Hallmark Logo (`TROY-O'Z TRACKER`)** | Toggle `AUCTION` ↔ `STACK` mode | Reset all fields & defaults | — |
| **Spot Readout (`Ag` / `Au`)** | Refresh live spot feed | Open 12m TradingView chart | — |
| **`Use Spot ±%` Pill** | Set target to spot | Choose a `-10%` to `+20%` target that follows spot updates | — |
| **Vault** | Open Vault | — | — |
| **Search icon** | Search the silver and gold catalog | — | — |
| **`Shipping ⇄` Label** | Flip Per-Item ↔ Combined shipping | — | — |
| **Coin / Bar Row** | Select item; in Stacker mode, tap the selected row to adjust quantity | **Auction:** Grade Ask (`Auction Calc`)<br>**Stacker:** Open PCGS Coin Guide, where available | **Stacker:** Add or remove item from Basket |
| **Left Flag / Globe Rail** | Open Roll / Tube multiplier drawer | — | — |
| **Basket Bar** | **Stacker:** Open editable Basket modal | Clear basket | — |
| **Vault item details** | Previous / Next buttons browse entries | — | Browse previous / next entry |

## Vault

The Vault is stored locally in the browser's IndexedDB database and is separate from the basket's saved UI state. Choose **Record as Owned** from the basket to confirm the actual quantity, form, package condition, and per-item or per-package cost. Checked lines are removed from the saved basket only after the Vault save succeeds; unchecked lines remain. You can also use **Add custom item** in the Vault to record items that are not in the catalog.

From an item's details, choose **Duplicate** to create a separate entry with its existing details. Copied serial and certification numbers are highlighted for review. The optional device lock restarts its five-minute inactivity timer while you interact with the Vault.

Add optional front and back photos when editing an entry or adding a custom item. Choose an image using the device's camera or file picker, adjust the crop or keep the full photo, then choose **Use photo** and save the entry. Photos are resized and stored in the local Vault; duplicates start without photos. Source photos must be at most 20 MiB, and the Vault supports up to 200 MiB of encoded photo data. iPhone photo features have not yet been tested. Photos are included in Vault backups, which can be large; imports are limited to 250 MiB and version 1 backups without photos remain supported. An occasional reminder appears in the Vault when changes need backing up. An export starts a download but cannot confirm that the file was saved.

Vault photos are stored in browser-managed site data, not automatically in your photo library. Clearing site data can remove them, and a camera photo is not guaranteed to be kept separately by the phone. Keep a backup somewhere safe. The device lock does not encrypt photos or backups.

Open Vault with the Vault pill. The heading shows a person and the round or bar symbols represented in the Vault; owned-item rows also show their corresponding symbols. An unspecified Bar / Round type shows both symbols, and items without shape details use the catalog's round default. Melt uses the current silver and gold spot prices and recorded fineness where available; purchase cost and optional retail values remain separate. Category totals are stacked by metal and expand through family, type, and variant, with the selected metal above its owned items. Rows show counts, total melt, total paid, and the sum of retail estimate midpoints. Retail is green or red against paid cost; incomplete estimates are marked Partial and remain neutral. The ratio basis can be changed from the ratio bar. Custom items support troy ounces or grams, common fractional shortcuts, and gross weights to five decimal places. Slab details appear only when the item form is set to **Slabbed**; **Original** is available as a package / holder condition. The four Vault totals share a compact dashboard panel, with Import and Export controls below the disclaimer.

Catalog prices are broad, spot-linked shopping guides, not grade-specific appraisals. In Stacker mode, long-press a coin with a PCGS link to open its series or country guide for more specific research. A guide may not list every date, size or special issue.

Category totals group Buffalo nickels and non-gold Trump dollars with zero recorded precious metal under **Other**, beneath Gold; Other is hidden when empty. Their precious-metal melt is $0; cost and recorded market values remain in combined totals, but Other is excluded from silver/gold ratios. Gold Buffalo coins and the Trump gold proof remain under Gold. The category header's Mkt label compares the combined retail midpoint with total cost, and stays neutral when any holding lacks a retail value. Item details summarize gross weight per piece (or recorded fine weight if gross is unavailable), melt, cost and retail; total weights and notes appear below. Weight is shown in grams and troy ounces, with the item's identified unit first in the summary; if no unit can be identified, troy ounces are shown first. Displayed weights and premium percentages are rounded without changing stored values or calculations unless edited. Browse entries in newest-first Vault order with a horizontal swipe or the Previous / Next buttons; X returns to the Vault overview.

Use **Export** for a versioned JSON backup. Imports are validated before writing and offer an explicit merge (new IDs only) or replace choice. Earlier backups remain valid; when Type is blank, the entry name groups it under its category, and recorded variants appear beneath it. The Vault disclaimer appears at the bottom of the overview.

### Optional device lock

Export a backup first, then choose **Enable device lock** in the Vault and follow the device's passkey prompt. A supported browser and HTTPS are required; verification may use biometrics or the device PIN, depending on the device. Setup is separate for each browser or installed app storage. Reload any other open tabs after changing this setting; they retain their previous lock state until reloaded. To turn it off, open the Vault and choose **Disable device lock**, then verify again.

Once enabled, opening the Vault or recording a basket requires verification. Access expires after five minutes of inactivity; interaction with the open Vault restarts the timer. After expiry, verify again. An unsaved form is kept while the app remains open, but not after a reload or closure.

This is a privacy screen, **not encryption or protection against someone with access to the browser's stored data**. Keep an exported backup somewhere safe and retain access to your passkey or its provider's recovery options. There is no in-app passkey recovery; clearing site data can also delete the Vault.

On opening the Vault, the old category “World Sovereign & Junk Silver” is renamed to “World Sovereign” in saved holdings. Older backups are normalized on import. If another app tab blocks the upgrade, close the other tab and retry.

The Form list includes cardboard flips and clear capsules. Gold types include Raw. Issuer and single-piece serial numbers can be recorded separately; use Notes for toning. Previously saved toning remains visible and is retained when editing.

Retail prices can vary widely. Market estimates use spot-based multipliers informed by observed premiums. The shared catalog and Vault model covers selected common circulated U.S. silver, common bullion Silver Eagles, and selected world and gold bullion. Choose the appropriate category, type, variant, fine weight and condition: Roosevelt dimes require a 1946–1964 silver issue and circulated or unknown condition; Morgan dollars require 1878–1904 and Good through Extremely Fine, or 1921 and Circulated, AU or BU; Peace dollars require About Uncirculated, Circulated for 1922–1935, or BU for 1922–1925; world bullion and common Silver Eagles require Uncirculated / BU. The 30 g Silver Panda, 30 g, 15 g and 8 g Gold Pandas, and 1/20 ozt Gold Maple estimates require the 2026 issue. Known pre-2013 Britannias, 1996 Silver Eagles, 1970 Kennedy halves, 1942-D nickels, proofs and graded holders do not receive their respective common-issue estimates. A blank year can receive a common-issue estimate except for the issue-specific Lunar and 1921 Morgan estimates, the 2026-only estimates and the date-restricted historical coins described below. Estimates can be preliminary or limited to certain variants and conditions. **Unavail.** indicates no supported catalog estimate.

Gold's reviewed shared profiles cover common bullion Gold Eagles in four weights, the 1 ozt Gold Buffalo, Gold Philharmonics in 1 ozt, 1/4 ozt and 1/10 ozt sizes, Gold Maple Leafs in 1 ozt, 1/2 ozt, 1/4 ozt and 1/10 ozt sizes plus the 2026 1/20 ozt issue, Gold Krugerrands in four weights, modern Gold Britannias in 1 ozt, 1/4 ozt and 1/10 ozt sizes, and selected assay bars. Select the corresponding type and variant and Uncirculated / BU condition for coins; Britannias dated before 2013, 1/10 and 1/4 ozt Maples dated before 1982, 1/2 ozt Maples dated before 1986, 1/10 ozt Philharmonics dated before 1991, 1/4 ozt Philharmonics dated before 1989, fractional Krugerrands dated before 1980 and 1 ozt Krugerrands dated before 1967 are excluded. The assay bars require the Assay / Card form, Original package condition, and Unknown or BU item condition. The 5 g profile is based on marketplace asks, separately documented below. The 1 ozt generic silver row has separate profiles for Poured Bar or Struck Bar variants and ordinary new Round variants. For rounds select Unknown or Uncirculated / BU condition; collectible designs and circulated rounds may differ. The 5 ozt profile covers ordinary poured or struck bars in Unknown or BU condition, not rounds or collector brands. The 10 ozt profile covers ordinary bars, not collector brands. Weight, condition and packaging matter, and key dates, damaged goods, opened assay cards, proofs and slabs can differ.

Selected historical gold coins also have limited bullion-baseline estimates, described in the research below. These are not numismatic valuations: the Vault requires the specified date, variant and condition where applicable. Mixed-condition random-year samples require Unknown condition rather than implying a specific grade.

The fractional 1/10, 1/4 and 1/2 ozt silver ranges cover generic rounds only, not bars; the 2 ozt range covers generic rounds, not coins. The 100 g, kilo and 100 ozt ranges cover ordinary bars. For these mixed or variably described samples, Vault estimates require Unknown condition, the matching type, variant and fine weight, and an ungraded form. Select Round for the 2 ozt item; an unspecified variant does not identify a round. Collector pieces and damaged items are not covered. Selected pre-1933 U.S. gold baselines require the matching Liberty, Indian or Saint-Gaudens design, listed grade, correct fine weight and ungraded form. A blank date uses a common-date baseline; scarce dates and mintmarks need individual research.

Perth Lunar silver estimates require the Lunar variant, BU condition, matching weight and a sampled year: 2027 for 1/2 ozt, or 2026 or 2027 for 1, 2 and 5 ozt. The catalog range combines the sampled years, not all Lunar issues. Other years, an unspecified year, proofs, colorized coins and graded coins are not covered. The mixed-condition Canadian 80% dollar baseline requires a specified 1958–1967 year, Voyageur or Commemorative variant, Unknown condition, 0.60 ozt fine silver and an ungraded form.

Some gold catalog prices use older, unreviewed premium assumptions, not the multi-dealer profiles below. They remain visible for continuity but are not automatically applied to Vault records; enter custom estimates or fixed values until reviewed. Reviewed gold and silver catalog ranges use the same profiles as eligible Vault items; grouped catalog rows can include unsupported variants.

The research is incomplete for Standing Liberty coins, Barber dimes and other Barber grades, other grades of 1921 Morgan dollars, collectible Morgan dollars, modern commemoratives, circulated 40% Eisenhower dollars, other Canadian dollar years and grades, other Panda issues, and many generic/fractional bullion products. These and unsupported collectibles require a custom estimate or fixed retail value; the catalog shows **Unavail.** when no supported estimate exists. An S mintmark alone does not prove a Bicentennial coin is silver. The catalog uses 0.5379 ozt fine silver for the three-coin set; older entries with the previous 0.5381-ozt weight remain eligible for either set estimate.

For 1 g pieces, the provisional spot-linked range includes a $3 minimum per piece, as requested. The available sample mixes different 1 g bar products and does not establish a specific CombiBar or round price. A 100-piece sheet therefore has a $300 minimum even when intact sheets sell for less; override the floor and range or enter a fixed package value when appropriate. The estimate is not an appraisal of packaging or collectible premiums.

The form previews the applicable spot-linked range and per-piece floor as item details change. Suggested values appear as placeholders, not saved fixed overrides. Displayed estimated retail amounts round up to whole dollars through $50, $5 increments above $50 through $100, and $10 increments above $100. Totals are rounded after adding the underlying amounts; manual-only retail values and totals retain their usual formatting. Rounding does not change saved values, melt, bids, costs or calculations. A signed custom premium adjustment (minimum -100%) shifts both ends of the researched range; values are never below zero and the applicable floor still applies. An entered floor overrides the automatic floor and scales with every piece, including packages. A fixed manual retail value takes precedence and is per piece or package as entered. Without a reviewed range, a custom adjustment or floor uses melt as its baseline. Existing saved low/high custom ranges remain available when editing older entries and remain included in backups; old backups remain valid. The retail ratio uses range midpoints, and totals exclude entries without values.

### Silver price research

The December 13, 2026 [mixed-grade Peace dollar sample](https://bullionhunters.com/p/1922-1935-peace-silver-dollar-vg-xf-random-year.html) lists quantity-one cash asks of $41.13 from [BOLD](https://www.boldpreciousmetals.com/product/2408/silver-peace-dollar-random-date-vg) and $45.51 from [APMEX](https://www.apmex.com/product/159/1922-1935-peace-silver-dollar-vg-xf-random-year), before shipping and tax. Against the comparison site's $34.27 melt reference, the range is 20.0–32.8% over melt. BOLD describes VG and APMEX VG–XF; both listings and their availability were checked directly, with prices changing between checks. Select Circulated for this mixed-grade baseline, not a specific grade. It requires the correct weight, an ungraded form, and a 1922–1935 date or blank year; the 1921 issue and collectible dates and mintmarks need individual research.

The [BU Peace dollar sample](https://bullionhunters.com/p/1922-1935-peace-silver-dollar-bu-random-year.html) showed Monument at $48.67 and [APMEX](https://www.apmex.com/product/170/1922-1925-peace-silver-dollar-bu-random-year) at $53.51, or 42.0–56.2% over the same $34.27 melt reference. Both offers describe 1922–1925 coins; APMEX's listing and availability were checked directly, while Monument's price and stock came from the comparison page. The Vault guide requires BU, matching weight, an ungraded form and a 1922–1925 date or blank year. It does not appraise later or scarce issues.

#### Circulated Barber quarters and halves

These December 13, 2026 mixed-grade, random-date bullion snapshots exclude shipping and tax. They cover ordinary ungraded circulated coins, not specific grades, scarce dates or mintmarks. Vault estimates require the Barber variant, Circulated condition, the matching weight and an ungraded form; a blank year uses the common-date baseline.

| Sample | Cash asks | Spot references | Range over catalog melt |
|---|---|---|---|
| Barber quarters | [SD Bullion](https://sdbullion.com/barber-quarters-circulated-10-dollar-face-value) $367.76 per 40 coins; [APMEX](https://www.apmex.com/product/82407/1-00-face-value-barber-quarters-avg-circ) $41.91 per 4 coins | $43.83 and $44.63/ozt | 17.4–31.5% |
| Barber halves | [Bullion Standard](https://findbullionprices.com/p/1-Face-Value-90-Silver-Barber-Half-Dollars/) $33.83 per 2 coins; [APMEX](https://www.apmex.com/product/82408/1-00-face-value-barber-halves-avg-circ) $36.91 per 2 coins | $43.83 and $44.63/ozt | 8.0–15.8% |

SD's quarter price is for a 40-coin roll, not a single coin; it is divided by 40 for comparison with APMEX's four-coin lot and may include a quantity discount. Bullion Standard's half-dollar ask and the $43.83 spot reference came from FindBullionPrices; its product description was checked directly. The second spot reference is APMEX's separately observed price. Premiums use the catalog's approximate circulated fine weights and are rounded outward.

#### 2025 Canadian Rockies

The 2 ozt bullion guide uses two December 13, 2026 single-coin USD asks before shipping and tax. [Miles Franklin](https://milesfranklin.com/product/2-ounce-silver-royal-canadian-mint-the-rockies-2025/) was indexed at $94.67 with $44.24/ozt silver; its directly checked price was $95.66. [Ausecure](https://www.ausecure.com/product/2-ounce-silver-royal-canadian-mint-the-rockies-2025/) showed $100.88 with $43.95/ozt silver. The separate snapshots imply a 6.9–14.8% premium over the nominal 2 ozt melt, rounded outward. Prices and spot can change, and the Miles Franklin indexed price and direct price differed.

The catalog range is a small retail snapshot. Vault estimates require the 2025 issue, BU condition, matching silver weight and an ungraded form; other dates and conditions remain unsupported.

#### 2015 Panda, 2025 Big Five and 1877 Trade Dollar

These December 13, 2026 single-coin USD asks exclude tax and shipping. They are small snapshots, not appraisals or buyback offers; premiums are rounded outward against the stated silver spot reference.

| Sample | Asks | Spot | Range over melt |
| :--- | :--- | :--- | :--- |
| 2015 1 ozt Panda, BU in capsule | [Bullion Exchanges and APMEX](https://bullionhunters.com/p/2015-1-oz-chinese-silver-panda-10-yuan-999-fine.html) 69.12 and 69.55 | $44.23/ozt | 56.2–57.3% |
| 2025 1 ozt Big Five, BU in blister | APMEX [Rhino](https://www.apmex.com/product/320150/2025-south-africa-1-oz-silver-big-five-rhino-bu-in-blister-pack) 147.99; [Lion](https://www.apmex.com/product/311238/2025-south-africa-1-oz-silver-big-five-lion-bu-in-blister-pack) 179.99 | [APMEX](https://www.apmex.com/silver-price) $44.56/ozt | 232.1–304.0% |
| 1877 Philadelphia Trade Dollar, XF | [Golden Eagle](https://www.goldeneaglecoin.com/item/us-trade-dollar-1877-xf) 425; [APMEX](https://www.apmex.com/product/44075/1877-trade-dollar-xf) 549 | APMEX $44.56/ozt | 1111.2–1464.8% |

The Panda comparison page supplies the spot reference and quantity-one asks; APMEX was checked directly, while Bullion Exchanges blocked direct access. The Big Five examples are different animals from one dealer, so the band is only a rough guide, not a price for every design. Golden Eagle lists 1877 and 1877-S separately, although its 1877 description mentions San Francisco; confirm the actual mintmark. Vault estimates require the specified year, matching weight and an ungraded form, plus BU for the Panda and Big Five or XF and Philadelphia (no mintmark, or `1877-P`) for the Trade Dollar. Other years, grades and mintmarks remain unsupported. Trade Dollar collector premiums may not track silver spot, and cleaned, damaged or counterfeit coins can differ substantially.

The Triple Maple bullion issue is distinct from the proof; the Bald Eagle with Claws is distinct from the 2020 eagle. The remaining unavailable rows lack sufficient verified matching offers, and are not estimated from different issues, weights or currencies.

#### Fractional Libertads, Koala and Swan

These December 13, 2026 single-coin asks exclude shipping and tax. Premiums use Golden Eagle's contemporaneous $44.38/ozt silver ask as a reference and are rounded outward. They are small retail samples, not sold prices or appraisals.

| Item | Sample asks, USD | Range over reference |
| :--- | :--- | :--- |
| 1/10 ozt Libertad, BU | Golden Eagle [2024](https://www.goldeneaglecoin.com/item/mexican-silver-libertad-1-10-ounce-2024) 54.44; [2023](https://www.goldeneaglecoin.com/item/2023-1-10-oz-mexican-silver-libertad) 74.44 | 1126.6–1577.4% |
| 1/20 ozt Libertad, BU | Golden Eagle [2023](https://www.goldeneaglecoin.com/item/2023-1-20-oz-mexican-silver-libertad) 32.22; [2024](https://www.goldeneaglecoin.com/item/mexican-silver-libertad-1-20-ounce-2024) 47.22 | 1352.0–2028.0% |
| 1/2 ozt Koala, 2012 BU | [APMEX](https://www.apmex.com/product/62656/2012-australia-1-2-oz-silver-koala-bu) 47.28; [Dazzling Coins](https://dazzlingcoins.com/koala-1-2-oz-silver-coin-bu-australia-2012/) 49.00 | 113.0–120.9% |
| 1 ozt Swan, BU | APMEX [2026](https://www.apmex.com/product/327973/2026-australia-1-oz-silver-10th-anniversary-swan-bu) 61.55; [random year](https://www.apmex.com/product/224503/1-oz-australian-silver-swan-bu-random-year) 62.56 | 38.6–41.0% |

The Libertad samples mix years from one seller; the Swan samples are two offers from one seller and the random-year coin could overlap the dated issue. The Koala sample covers only 2012; Dazzling Coins' table gives an inconsistent gram weight, but its title and description identify the half-ounce silver issue. Vault estimates require BU condition, matching silver weight and an ungraded form. The Koala requires 2012; Swan requires 2017 onward or an unspecified year; fractional Libertads require 1991 onward or an unspecified year. Proofs, colorized coins, graded coins and collectible dates may differ.

#### 1976-S Bicentennial silver

These December 13, 2026 single-item asks exclude shipping and use $43.82/ozt silver spot. The ranges are broad retail snapshots for ungraded **40% silver**, not ordinary copper-nickel clad coins. Separate ranges apply to uncirculated and proof items.

| Item | Sample asks, USD | Range over spot |
| :--- | :--- | :--- |
| Quarter, uncirculated | [APMEX](https://www.apmex.com/product/6487/1976-s-40-silver-washington-quarter-bu) 13.99; [Littleton](https://www.littletoncoin.com/shop/1976-s-washington-quarter-bicentennial-reverse-silver-clad-1595-wc) 26.95 | 332.0–732.3% |
| Half dollar, uncirculated | [USA Coin Book seller](https://www.usacoinbook.com/coins/2905/half-dollars/kennedy/1976-S/silver/) 12.99; [APMEX](https://www.apmex.com/product/6023/1976-s-40-silver-kennedy-half-dollar-bu) 24.99 | 100.4–285.6% |
| Three-coin set, uncirculated | [Golden Eagle](https://www.goldeneaglecoin.com/item/uncirculated-mint-set-1976_s-3pc) 37.91; [APMEX](https://www.apmex.com/product/1244/1976-s-bicentennial-silver-uncirculated-set) 89.99 | 60.8–281.9% |
| Quarter, proof | [Golden Eagle](https://www.goldeneaglecoin.com/item/proof-washington-quarter-1976_s-40-silver) 7.83; [APMEX](https://www.apmex.com/product/18589/1976-s-40-silver-washington-quarter-gem-proof) 15.99 | 141.7–393.8% |
| Half dollar, proof | [Golden Eagle](https://www.goldeneaglecoin.com/item/kennedy-half-dollar-1976_s-proof-silver) 10.56; [APMEX](https://www.apmex.com/product/18593/1976-s-40-silver-kennedy-half-dollar-gem-proof) 26.99 | 62.9–316.5% |
| Three-coin set, proof | [Golden Eagle](https://www.goldeneaglecoin.com/item/1976-proof-set-silver-3pc) 37.91; [APMEX](https://www.apmex.com/product/1156/1976-s-bicentennial-silver-proof-set) 59.99 | 60.8–154.6% |

The USA Coin Book ask was obtained from an indexed listing because the site blocked direct access. Littleton's listing describes an uncirculated quarter; direct availability was not confirmed. Golden Eagle's uncirculated set and proof half descriptions contain inaccurate generic design details, and its proof-set description gives clad weights for the quarter and half; APMEX's proof-set metadata also lists a different silver weight. The product titles identify the intended silver issues; the set calculations use independently established content, not those descriptions. These small samples mix marketplace and dealer pricing and can change substantially. Catalog ranges encompass both finishes; Vault estimates require matching condition, silver weight, ungraded form and 1976 or an unspecified year. For the set, select the matching Uncirculated or Proof variant. The [silver content](https://bullionpricecheck.com/melt-value/bicentennial-40-percent-silver-coins) is approximately 0.0739, 0.1479 and 0.3161 ozt for quarter, half and dollar respectively.

#### Larger silver Libertads

At $43.82/ozt silver on December 13, 2026, the 2 ozt BU guide uses Golden Eagle's [2024](https://www.goldeneaglecoin.com/item/mexican-silver-libertad-2-ounce-2024) $188.76 and [2020](https://www.goldeneaglecoin.com/item/mexican-silver-libertad-2-ounce-2020) $288.76 asks, giving 115.3–229.5% over spot. These are two different dates from one dealer, not independent dealer comparisons; the 2024 listing also incorrectly refers to the Lunar series in its prose.

The 5 ozt BU guide uses [Golden Eagle's 2023](https://www.goldeneaglecoin.com/item/mexican-silver-libertad-5-ounce-2023) $354.40 and [APMEX's 2024](https://www.apmex.com/product/301582/2024-mexico-5-oz-silver-libertad-bu) $447.80 single-item asks, giving 61.7–104.4% over spot. Golden Eagle's [category](https://www.goldeneaglecoin.com/buy-silver/mexican-silver-libertads/5-ounce-silver-libertads) describes its 5 ozt coins as BU, although the individual 2023 listing does not explicitly say so. Prices exclude shipping and tax. Both guides mix years and are not date-specific appraisals; Vault estimates require BU condition, the matching weight, an ungraded form, and a year from 1996 onward or an unspecified year.

#### Broad recent comparisons

The following are item asks only, excluding shipping and tax. They are snapshots, not live quotes or sold prices. Each catalog range represents the sampled products, not every date or condition:

* **40% Eisenhower dollars:** [1971-S BU in blue packaging](https://findbullionprices.com/p/1971-1976-40-Silver-Eisenhower-Dollar-Off-Quality-Random-Year/) $24.49 and [random-year BU](https://bullionhunters.com/p/1971-1976-40-silver-eisenhower-dollar-bu-random.html) $24.99; [proof](https://findbullionprices.com/p/1971-1976-40-Silver-Eisenhower-Dollar-Proof-Coin-Random-Year/) marketplace asks $31 and $42. At $43.82 silver, the catalog combines the BU and proof bands. In the Vault choose the matching variant and condition, 0.3161 ozt fine silver and an ungraded form. Verify the coin is actually silver; 1976-S also exists in copper-nickel.
* **2026 BU Libertads:** [1/2 ozt](https://ouncescout.com/silver/money-metals-3974-2026-libertad-silver-coin-1-2-troy-ounce-999-pure) $54.96 and [1/4 ozt](https://ouncescout.com/silver/money-metals-3972-2026-libertad-silver-coin-1-4-troy-ounce-999-pure) $27.48 at Money Metals on December 10, with silver at $45.11; [SD 1/2 ozt](https://sdbullion.com/2026-1-2-oz-mexican-silver-libertad-coin-bu) $109.99 and [SD 1/4 ozt](https://sdbullion.com/2026-1-4-oz-mexican-silver-libertad-coin-bu) $89.99 on December 13, using approximately $43.82 silver. The resulting spot-relative bands are unusually wide and combine different-day snapshots. They are also used as rough guides for other BU years from 1991, not year-specific appraisals; Vault estimates require matching weight and an ungraded form. Scarce dates and proofs can differ substantially.
* **2026 BU 1 g Gold Panda:** a [sealed marketplace listing](https://findbullionprices.com/p/2026-china-1-gram-gold-panda-bu-sealed/) was $290 and [APMEX](https://www.apmex.com/product/322486/2026-china-1-gram-gold-panda-bu-sealed) displayed $355.45 by check, against approximately $3,732.06 gold. Other marketplace results were graded coins and excluded. This is also a rough guide for other BU 1 g issues from 2016, not a year-specific appraisal. The Vault estimate requires the Bullion variant, BU condition, matching weight and an ungraded form; the comparison coins were mint-sealed.
* **2026 BU 30 g, 15 g and 8 g Gold Pandas:** on December 13, [The Silver Mountain 30 g](https://www.thesilvermountain.nl/en/30-gram-gold-panda-coin-from-2026), [15 g](https://www.thesilvermountain.nl/en/15-gram-gold-panda-coin-2026) and [8 g](https://www.thesilvermountain.nl/en/8-gram-gold-panda-coin-2026) were €3,593, €1,868 and €1,054, with respective displayed metal values of €3,337.14, €1,668.57 and €889.90. [APMEX 30 g](https://www.apmex.com/product/322476/2026-china-30-gram-gold-panda-bu-sealed), [15 g](https://www.apmex.com/product/322483/2026-china-15-gram-gold-panda-bu-sealed) and [8 g](https://www.apmex.com/product/322484/2026-china-8-gram-gold-panda-bu-sealed) were $5,413.98, $2,486.99 and $1,338.73 with gold approximately $3,747/ozt. The resulting spot-relative bands are 7.6–49.9%, 11.9–37.7% and 18.4–39.0%. These are two geographically different retail markets, not currency-converted local prices; premiums were normalized against each source's own metal value. Offers were BU in original packaging, and the wide bands are limited snapshots, not completed sales. The catalog rows span dates but represent only this sampled issue; Vault estimates require 2026, Bullion, BU, matching weight and an ungraded form. Other years are unsupported in the Vault; the 3 g catalog estimate remains provisional.
* **Fractional gold rounds and bars:** December 13 single-piece asks, excluding shipping and tax, give these approximate spot-relative ranges. APMEX and PAMP are among the app's listed brands; unspecified brands are mixed bullion, not brand-specific valuations.

  | Size and sample | Asking prices; corresponding gold spot | Guide |
  | :--- | :--- | :--- |
  | 1/20 ozt round | [APMEX secondary market](https://www.apmex.com/product/45497/1-20-oz-gold-round-secondary-market) $252.38 at $3,747.90; [Money Metals random BU](https://www.moneymetals.com/buy/gold/rounds/1-20-oz-gold-rounds) $252.79 at $3,744.90 | 34.6–35.1% |
  | 1/10 ozt round | [APMEX in TEP](https://www.apmex.com/product/157143/1-10-oz-gold-round-apmex-in-tep-package) $433.78 at $3,747.90; [Money Metals random](https://www.moneymetals.com/buy/gold/rounds/1-10-oz-gold-rounds) $479.99 at $3,744.90 | 15.7–28.2% |
  | 1/4 ozt round | [APMEX in TEP](https://www.apmex.com/product/157122/1-4-oz-gold-round-apmex-in-tep-package) $996.97 at $3,747.90; [Money Metals random BU](https://www.moneymetals.com/14-oz-random-design-gold-round-9999-pure/1802) $1,124.95 at an implied $3,765.52 | 6.4–19.6% |
  | 1/2 ozt round | [APMEX in TEP](https://www.apmex.com/product/157121/1-2-oz-gold-round-apmex-in-tep-package) $1,998.94 at $3,747.90; [Money Metals random](https://www.moneymetals.com/buy/gold/rounds/1-2-oz-gold-rounds) $2,190.77 at $3,744.90 | 6.6–17.1% |
  | 1/10 ozt bar, mixed condition | [BullionStar](https://findbullionprices.com/p/tenth-oz-gold-bar-secondary-market/) $420.49 at approximately $3,729; [APMEX](https://www.apmex.com/product/45516/1-10-oz-gold-bar-secondary-market) $423.78 at $3,747.90 | 12.7–13.1% |
  | 1/2 ozt bar, mixed condition | [SD](https://www.findbullionprices.com/p/1-2-oz-Gold-Bar-Secondary-Market/) $1,961.11 at $3,728.96; [Money Metals](https://www.moneymetals.com/gold-bar-12-ounce/123) $2,059.70 at an implied $3,744.90 | 5.1–10.1% |
  | 1/2 ozt PAMP bar in assay | [Bullion Trading Fortuna](https://bulliontradingllc.com/product/1-2-oz-pamp-fortuna-gold-minted-bar/) $2,059.02 at $3,766.40; [APMEX Rosa](https://www.apmex.com/product/50194/1-2-oz-gold-bar-pamp-suisse-rosa-in-assay) $2,103.95 at $3,747.90 | 9.3–12.3% |

  Money Metals prices and availability are from indexed pages because direct access was blocked; its two bar and quarter-round spot references are inferred from the listed single-piece over-spot amounts. BullionStar's price is from the comparison page; its listing says packaging varies. SD's price was checked directly. The round samples mix packaged and random designs, and the quarter-ounce APMEX round was on sale. These narrow samples provide rough guides, not separate verified packaging or mint premiums. Vault estimates require the matching type, weight and Round or Struck Bar variant, and exclude proofs, damage and graded holders. Rounds support loose items and, except 1/20 ozt, intact assay-card form; the bar baseline requires loose and Unknown condition, while the 1/2 ozt assay-bar guide requires intact assay and Unknown or BU condition. Poured bars, 1/4 ozt bars, 1/20 ozt bars and individual 1/10 ozt assay bars remain unsupported in the Vault. Catalog ranges encompass only the supported examples, not every bar or round.

* **Intact 10 × 1/10 ozt gold CombiBar:** On December 13, [Bullion Hunters](https://bullionhunters.com/p/10-x-1-10-oz-gold-valcambi-combibar-9999-fine-i.html) listed one sealed Valcambi sheet at $4,169.13 from Provident and $4,254.20 from [APMEX](https://www.apmex.com/product/83827/10-x-1-10-oz-gold-valcambi-combibar-in-assay), excluding shipping and tax. Against the site's $3,745.50/ozt reference the range is 11.3–13.6%. APMEX's sealed-sheet description and availability were checked directly; Provident's price and stock are from the comparison page. For the Vault select 1/10 ozt Struck Bar, CombiBar sheet, 10 pieces per package, Original package condition, and Unknown or BU condition. This is a Valcambi-based proxy for that sheet format, not a quote for a loose segment, a damaged sheet or every mint.
* **5 g and 10 g silver bars:** [Copper State's generic 5 g bar](https://copperstatecoin.com/product/1872-5g-generic-silver-bar) was $9.96; an unencapsulated [Geiger 5 g bar](https://www.findbullionprices.com/p/5-gram-geiger-square-silver-bar/) was $26.99. These different products produce a deliberately wide guide, not a brand-specific appraisal. For 10 g generic bars, [Hero and SD](https://metalsradar.com/en/product/10g-silver-bar/) listed $18.10 and $22.28; Hero was sold out. Silver was approximately $43.82. Vault estimates require the matching bar type and weight, Unknown condition and an ungraded form.
* **0.5 g gold assay bar:** [Miles Franklin's sealed Valcambi bar](https://milesfranklin.com/product/1-2-gram-gold-valcambi-bar/) was $87.90; a [sealed Valcambi marketplace listing](https://findbullionprices.com/p/1-2-gram-gold-bar/) was $97.69. Gold was approximately $3,732.06. Vault estimates require Assay / Card form, Original package condition, Unknown or BU condition and matching weight.
* **Mexican 5 pesos:** [Golden Eagle and APMEX](https://bullionpricecheck.com/products/mexico-5-pesos-gold) listed $474.04 and $531.46 with gold at $3,731.42. These are mixed or unspecified-condition bullion offers, not grade-specific valuations. The Vault guide requires Unknown condition, the 0.1206-ozt weight and an ungraded form.
* **British half sovereign:** [APMEX and Golden Eagle](https://bullionpricecheck.com/products/british-half-sovereign-gold) were $484.07 and $526.03 on December 11, with gold at $3,713.26. The mixed-condition guide requires Unknown condition, the 0.1177-ozt weight and an ungraded form.
* **Austrian 10 corona:** [Bullion Standard and APMEX](https://bullionspread.com/gold/austria-10-coronas-gold-coin/) were $412 and $469 on November 6, with gold approximately $4,077. The old snapshot is a rough 10-corona guide; the catalog's 20-corona selection doubles it and is not independently researched. Vault estimates cover the 0.0980-ozt 10-corona weight only. Confirm denomination and research collectible dates separately.

The following are snapshots from December 13, 2026, not live feeds. Prices are dealer asking prices before shipping and tax, not completed sales or buyback offers. Each row lists independent dealer asks used in the arithmetic mean; the sample is not an exhaustive market average. An asterisk marks a price more than 20% above or below the median of its sample, for review; flagged prices remain in the stated mean. Mixed-product samples are less directly comparable, as noted below. Ranges are rounded, indicative percentage bands informed by these samples, not guarantees that every offer falls inside them. Recheck availability, dates and conditions before relying on them. Spot was approximately $43.82–$43.85/ozt; U.S. circulated 90% samples use $1 face at 0.715 ozt fine. World estimates are common bullion, not special issues or key dates.

| Sample (quantity) | Dealer asks, USD | Mean |
| :--- | :--- | ---: |
| [Mercury dimes](https://bullionpricecheck.com/products/mercury-dimes-90-1-face) ($1 face) | Bullion Standard 33.38; Hero 34.09; ITM 35.49; Monument 36.06 | 34.76 |
| Roosevelt dimes ($5 face) | [SD](https://sdbullion.com/5-dollar-face-value-90-percent-us-silver-roosevelt-dimes) 161.36; [Monument](https://monumentmetals.com/tube-of-90-silver-roosevelt-dimes-5-face-value.html) 165.02; [APMEX](https://www.apmex.com/product/4018/90-silver-roosevelt-dimes-50-coin-roll-avg-circ) 169.99 | 165.46 |
| [Washington quarters](https://bullionpricecheck.com/products/washington-quarters-90-1-face) ($1 face) | Agate 32.59; Bullion Standard 32.79; MintBuilder 33.59; Hero 34.01; Monument 35.53 | 33.70 |
| [1964 Kennedy halves](https://bullionpricecheck.com/products/kennedy-half-dollars-1964-90-1-face) ($1 face) | Agate 33.01; Bullion Standard 33.09; APMEX 35.44; Monument 36.39 | 34.48 |
| [Franklin halves](https://bullionpricecheck.com/products/franklin-half-dollars-90-1-face) ($1 face) | Agate 33.01; Bullion Standard 33.09; MintBuilder 34.37 | 33.49 |
| [Walking Liberty halves](https://bullionpricecheck.com/products/walking-liberty-half-dollars-90-1-face) ($1 face) | Agate 33.20; Bullion Standard 33.27; MintBuilder 34.56; APMEX 35.44; Monument 36.57 | 34.61 |
| [Peace dollar, AU](https://bullionpricecheck.com/products/peace-silver-dollar-au) (one) | Agate 42.05; Bullion Standard 42.98; Monument 44.33 | 43.12 |
| Morgan dollar, pre-1921, mixed grades (one) | [Atlanta Good](https://atlantagoldandcoin.com/product/pre-21-morgan-silver-dollar-good-ag-c-044/) 38.89; [SD VG/VF](https://sdbullion.com/pre-1921-morgan-silver-dollars-vg-vf) 46.36; [Hero XF](https://www.herobullion.com/morgan-silver-dollar-coin-1878-1904-xf/) 49.54 | 44.93 |
| [War nickels](https://findbullionprices.com/p/Silver-War-Nickels-1-face-value/) (20 coins) | Monument 44.34; BGASC 51.11; APMEX 53.37 | 49.61 |
| [40% Kennedy halves](https://findbullionprices.com/p/40-percent-silver-kennedy-half-dollars/) (two coins) | MintBuilder 12.95; Silver Gold Bull 13.25; Bullion Standard 13.58; Money Metals 13.84 | 13.41 |
| [Kangaroo](https://findbullionprices.com/p/australia-silver-1-oz-kangaroo-coin/) (1 ozt) | SD Bullion 46.43; MintBuilder 46.87; PIMBEX 47.87; Silver Gold Bull 48.45; Monument 48.58 | 47.64 |
| [Koala](https://findbullionprices.com/p/Koala-1-oz-Silver-Coin-Random-Year/) (1 ozt) | Money Metals 52.03; SD Bullion 52.43; GOVMINT 66.70\* | 57.05 |
| [Kookaburra](https://findbullionprices.com/p/random-year-perth-kookaburra-1-oz-silver-coin/) (1 ozt) | Monument 50.73; Sprott 50.89; SD Bullion 55.43 | 52.35 |
| [Philharmonic](https://findbullionprices.com/p/Random-Year-1-oz-Austria-Silver-Philharmonic/) (1 ozt) | Atlanta 47.83; Monument 48.13; SD Bullion 48.43 | 48.13 |
| [Maple Leaf](https://findbullionprices.com/p/Random-Year-1-oz-Canadian-Silver-Maple-Leaf/) (1 ozt) | Bullion Standard 48.03; Silver Gold Bull 49.20; PIMBEX 49.42 | 48.88 |
| [Twin Maples](https://findbullionprices.com/p/canada-2-oz-twin-maple-leaf-silver-coin/) (2 ozt) | Bullion Standard 93.49; Safe Haven 94.69; Money Metals 110.46 | 99.55 |
| [Libertad](https://findbullionprices.com/p/Mexican-Libertad-Random-Year/) (1 ozt, random year) | BGASC 85.33; APMEX 94.56; Money Metals 103.93 | 94.61 |
| [Krugerrand](https://findbullionprices.com/p/Krugerrand-1-oz-Silver-Coin-Random-Year/) (1 ozt) | MintBuilder 46.37; Summit 47.81; Monument 47.98 | 47.39 |
| [Britannia](https://findbullionprices.com/p/Britannia-1-oz-Silver-Coins-Random-Year/) (1 ozt, modern .999) | MintBuilder 46.53; Bullion Standard 47.98; Silver Gold Bull 48.45 | 47.65 |
| [2026 Silver Panda](https://findbullionprices.com/p/2026-china-30-gram-silver-panda-bu/) (30 g, BU in capsule) | Aydin 75.17; [APMEX](https://www.apmex.com/product/322487/2026-china-30-gram-silver-panda-bu-in-capsule) 97.97 | 86.57 |
| [2026 Silver Eagle](https://bullionpricecheck.com/products/american-silver-eagle-1oz-2026) (1 ozt) | Bullion Standard 50.25; MintBuilder 50.37; Agate 50.57; Monument 51.73; APMEX 61.55\* | 52.89 |
| 1 g silver bar, mixed products | [Summit Scottsdale](https://findbullionprices.com/p/1-gram-Silver-Bar-Scottsdale-Mint/) 3.88\*; [MintBuilder and APMEX secondary market](https://findbullionprices.com/p/1-gram-Silver-Bar/) 5.36 and 5.42 | 4.89 |
| [1 ozt silver bar](https://bullionpricecheck.com/cheapest/silver-bar-1oz) | MintBuilder 46.37; Bullion Standard 47.00; Monument 47.83; Summit 49.95; SD 50.93; APMEX 55.05 | 49.52 |
| [1 ozt generic silver round](https://bullionpricecheck.com/cheapest/silver-round-1oz) | MintBuilder 44.87; Agate 46.42; BullionStar 46.62; Bullion Standard 46.69; SD 50.93 | 47.11 |
| [5 ozt silver bar](https://bullionpricecheck.com/cheapest/silver-bar-5oz) | MintBuilder 232.85; BullionStar 232.89; Atlanta 234.13 | 233.29 |
| [10 ozt silver bar](https://bullionpricecheck.com/cheapest/silver-bar-10oz) | MintBuilder 452.70; Agate 457.68; SD 458.35; Bullion Standard 468.40; Summit 493.21 | 466.07 |

War nickels and 40% Kennedy halves can trade below melt. The Koala sample combines random-year offers with a 2026 issue; an incorrectly categorized platinum offer was excluded. The 1 g row is provisional because the products and condition are not identical.

The Morgan range uses the user's requested observed span of 14.7–46.2% over melt at $43.82/ozt spot. It mixes Good, VG/VF and XF offers rather than comparing identical grades, so it is a broad, limited indication only. It does not appraise key dates, mintmarks or varieties, and does not apply to known 1921 coins, unknown/circulated grades, AU, proofs or slabs. The shared dollar catalog row also includes Peace dollars; its range does not cover every variant.

Additional 5 ozt silver-bar marketplace asks supplied by the user on December 13 were [APMEX on eBay](https://www.ebay.com/itm/143943842000) $254.30, [Pinehurst Coins on eBay](https://www.ebay.com/itm/175343116426) $254.59 and [Scottsdale Mint on eBay](https://www.ebay.com/itm/147669685096) $271.22, each shown with free delivery. These are asking prices, not confirmed sale prices; the Scottsdale Stacker is a specific branded product. They are tracked separately from the mixed-brand dealer sample above, which excludes shipping.

The Roosevelt sample uses $5 face rolls of circulated dimes and a $43.82/ozt spot reference; the mean is about 5.6% over melt using 3.575 fine ozt per roll. The modeled range is 2.8–8.5% over melt and uses the catalog's 0.0714 fine ozt per dime rather than the sample convention's 0.0715. A separate [Safe Haven $1 face listing](https://safehavenmetal.com/product/1-fv-90-silver-roosevelt-dimes/) at $33.17 required ten lots and stated a five-day-to-two-week processing period, so it was not mixed into the roll sample. Mixed Mercury/Roosevelt listings were excluded.

The 5 ozt bar comparison was revisited: Safe Haven listed $236.25 but stated a shipping delay; SD listed $257.17 for bars that may show wear. These are not treated as identical to immediate-shipment ordinary new bars. The user's eBay prices include delivery and branded products, unlike the cash-price dealer sample; they remain separate pending a broader comparable sample.

For 5 g silver bars, the broad mixed-product range above combines a generic bar with a branded Geiger bar. These are not equivalent products; brand, packaging and condition may cause substantial differences.

The following December 13 snapshots use two dealer item prices before shipping and tax, with $43.82/ozt silver spot and the catalog's nominal weights. Ranges are rounded outward; they cover only the ordinary products sampled, not all products in each row.

| Item | Observed asking prices | Spot premium range |
|---|---|---|
| [1/10 ozt generic rounds](https://findbullionprices.com/p/fractional-silver-rounds-tenth-ounce/) | Bullion Exchanges 6.11; [SD Freedom](https://sdbullion.com/1-10-oz-sd-bullion-freedom-silver-round) 6.43 | 39.4–46.8% |
| [1/4 ozt generic rounds](https://findbullionprices.com/p/quarter-ounce-fractional-silver-round/) | [MintBuilder](https://mintbuilder.com/silver-bars/14-oz-999-fine-silver-rounds) 13.05; BullionStar 13.59 | 19.1–24.1% |
| [1/2 ozt generic rounds](https://findbullionprices.com/p/half-oz-silver-sound-secondary-market/) | Summit 23.90; Bullion Standard 24.18 | 9.0–10.4% |
| [2 ozt generic rounds](https://findbullionprices.com/p/Private-Mint-2-oz-Silver-Rounds/) | BullionStar 92.86; Monument 95.14 | 5.9–8.6% |
| [100 g generic bars](https://findbullionprices.com/p/100-gram-silver-bar-random-mint/) | Summit 148.00; BullionStar 156.90 | 5.0–11.4% |
| [1 kilo generic bars](https://findbullionprices.com/p/kilo-silver-bar-secondary-market/) | [MintBuilder](https://mintbuilder.com/silver-bars/1-kilo-cast-silver-bar-999-fine-silver) 1,447.00; [SD](https://sdbullion.com/generic-1-kilo-silver-bullion-bars) 1,492.92 | 2.7–6.0% |
| [100 ozt generic bars](https://findbullionprices.com/p/100-oz-Silver-Bars/) | [MintBuilder](https://mintbuilder.com/silver-bars/100-oz-silver-cast-bar-mint-of-our-choice) 4,525.00; [Safe Haven](https://safehavenmetal.com/product/100-oz-silver-bar-brand-varies/) 4,545.10 | 3.2–3.8% |

Prices without a direct dealer link were taken from the linked comparison pages, including availability; Summit's product descriptions were checked in search results. The 1/10 ozt sample mixes a secondary-market generic round and a new Freedom design; the 2 ozt sample mixes BullionStar's BU rounds with Monument's secondary-market listing. MintBuilder's kilo bars may show wear; Safe Haven lists five-day-to-two-week processing for its 100 ozt bar. The 100 g sample includes different mints and cast or minted forms. Brands, condition and designs vary, so these small samples do not establish prices for collectible products.

The following Perth Lunar Series III BU snapshots use single-coin item asks, before shipping and tax. Premiums are rounded outward against the comparison site's contemporaneous spot reference: $43.82/ozt for the 2026 1 ozt horse and $44.23/ozt for the other samples.

| Issue | Asking prices | Spot premium range |
|---|---|---|
| [2027 Goat, 1/2 ozt](https://bullionhunters.com/p/2027-1-2-oz-silver-lunar-goat-bu-australian-per.html) | [Hero](https://www.herobullion.com/2027-1-2-oz-silver-perth-mint-lunar-year-of-the-goat-coin/) 27.47; [BOLD](https://www.boldpreciousmetals.com/product/9392/2027-1-2-oz-perth-lunar-year-of-the-goat-silver-coin) 27.61 | 24.2–24.9% |
| [2026 Horse, 1 ozt](https://findbullionprices.com/p/2026-australia-1-oz-silver-lunar-horse-series-iii/) | Summit 50.41; [APMEX](https://www.apmex.com/product/318679/2026-australia-1-oz-silver-lunar-horse-bu-series-iii) 89.56 | 15.0–104.4% |
| [2027 Goat, 1 ozt](https://bullionhunters.com/p/2027-1-oz-silver-lunar-goat-bu-australian-perth.html) | Silver Gold Bull 49.95; [Hero](https://www.herobullion.com/2027-1-oz-silver-perth-mint-lunar-year-of-the-goat-coin/) 53.39 | 12.9–20.8% |
| [2026 Horse, 2 ozt](https://bullionhunters.com/p/2026-2-oz-silver-lunar-horse-bu-australian-pert.html) | [BOLD](https://www.boldpreciousmetals.com/product/9012/2026-2-oz-perth-lunar-year-of-the-horse-silver-coin) 103.26; Bullion Exchanges 103.36 | 16.7–16.9% |
| [2027 Goat, 2 ozt](https://bullionhunters.com/p/2027-2-oz-silver-lunar-goat-bu-australian-perth.html) | Bullion Exchanges 103.76; [Hero](https://www.herobullion.com/2027-2-oz-silver-perth-mint-lunar-year-of-the-goat-coin/) 105.70 | 17.2–19.5% |
| [2026 Horse, 5 ozt](https://bullionhunters.com/p/2026-5-oz-silver-lunar-horse-bu-australian-pert.html) | [APMEX](https://www.apmex.com/product/318676/2026-australia-5-oz-silver-lunar-horse-bu-series-iii) 347.80; [BOLD](https://www.boldpreciousmetals.com/product/9013/2026-5-oz-perth-lunar-year-of-the-horse-silver-coin) 348.15 | 57.2–57.5% |
| [2027 Goat, 5 ozt](https://bullionhunters.com/p/2027-5-oz-silver-lunar-goat-bu-australian-perth.html) | Bullion Exchanges 251.15; [BOLD](https://www.boldpreciousmetals.com/product/9394/2027-5-oz-perth-lunar-year-of-the-goat-silver-coin) 260.90 | 13.5–18.0% |

Unlinked dealer prices and availability are from the comparison pages; Summit's BU product description was checked in a search index. Bullion Exchanges and Silver Gold Bull blocked direct checks. BOLD listed December 15 expected shipping; its 2027 page titles identify Goat coins although some page text and image labels incorrectly say Horse. The 2026 1 ozt offers differ greatly, and APMEX's $89.56 is its cash price rather than the comparison site's $93.29 card price. The 2026 2 ozt comparison also listed APMEX at $314.12, far above the two selected offers; the narrow range does not span it. These small, issue-specific samples do not predict older or future issues.

### Gold price research

Additional December 13, 2026 snapshots from Bullion Hunters use quantity-one cash asks, excluding shipping and tax. Premiums are rounded outward against the comparison site's displayed melt values:

| Item | Observed asking prices | Melt reference | Spot premium range |
|---|---|---|---|
| [1921 Morgan, mixed circulated](https://bullionhunters.com/p/1921-morgan-silver-dollar-vg-xf.html) | Monument 43.31; [APMEX](https://www.apmex.com/product/160/1921-p-d-or-s-mint-morgan-silver-dollars-vg-xf-random) 44.50 | $34.25/coin | 26.4–30.0% |
| [$2.50 Indian, XF](https://bullionhunters.com/p/2-5-gold-quarter-eagle-indian-head-extra-fine-xf-random-year.html) | JM Bullion 638.03; [BOLD](https://www.boldpreciousmetals.com/product/4652/2-50-indian-quarter-eagle-gold-coin-xf) 665.69 | $452.82/coin | 40.9–47.1% |
| [$5 Liberty, VF](https://bullionhunters.com/p/5-gold-half-eagle-liberty-head-very-fine-vf-ran.html) | JM Bullion 976.07; Monument 996.17 | $906.01/coin | 7.7–10.0% |
| [$10 Liberty, VF](https://bullionhunters.com/p/10-gold-eagle-liberty-head-very-fine-vf-random.html) | JM Bullion 1,887.91; Monument 1,898.29 | $1,812.02/coin | 4.1–4.8% |

These are limited common-date guides, not specific date or mintmark valuations. The 1921 Morgan sample combines Monument's VG offer with APMEX's VG–XF offer; select Circulated for this mixed-grade baseline, not a specific grade. The comparison site supplied prices and stock where dealer pages could not be checked directly; Monument and JM prices could not be independently confirmed. BOLD and APMEX descriptions and availability were checked directly, with prices moving between checks. Other dates, grades, damaged coins, proofs and slabs can differ.

The following common-bullion asking-price samples were gathered alongside the silver samples on December 13, 2026. Gold spot was about $3,731–$3,732/ozt. Averages are unweighted means of the listed independent dealers, before shipping and tax. As with silver, an asterisk flags an ask more than 20% from its sample median without removing it from the mean. They are snapshots, not live feeds or buyback offers; spot-linked ranges are indicative and can become stale as premiums change. Unless noted otherwise, known delayed offers and marketplace listings were excluded. Assay-bar and silver-bar brands can vary by dealer.

For common-date Liberty Head gold, two December 13 asks per grade were compared against $3,732.06/ozt spot and the catalog fine weights, before tax and without a shipping allowance:

The $1 Liberty Type I XF guide is a separate December 13 snapshot: [Atlas Bullion](https://atlasbullion.com/product/1-gold-liberty-type-1-xf/) asked $538.20 and [APMEX](https://www.apmex.com/product/4027/1-liberty-head-gold-dollar-type-1-xf-random-year) asked $564.99 for one, both in stock. Against a separately observed APMEX spot of approximately $3,748.70/ozt, this gives a 196.6–211.4% premium range. Atlas did not publish its own contemporaneous spot in the checked listing; the shared reference is approximate. This is a common-date XF baseline, not a quote for a specific date or mintmark. The catalog row also includes Indian Princess dollars, which are not covered.

| Item | Observed asking prices | Spot premium range |
|---|---|---|
| [$5 Half Eagle, XF](https://findbullionprices.com/p/liberty-head-5-dollar-half-eagle-gold-coin-extra-fine/) | Bullion Standard 945.39; Monument 975.90 | 4.7–8.1% |
| [$10 Eagle, AU](https://findbullionprices.com/p/10-dollar-liberty-head-gold-eagle-almost-uncirculated/) | [SD](https://sdbullion.com/10-liberty-eagle-gold-coin-au-random-year) 1,885.49; JM Bullion 1,901.70 | 4.4–5.4% |
| [$20 Double Eagle, AU](https://findbullionprices.com/p/20-Liberty-Double-Eagle-Gold-Coin-Almost-Uncirculated/) | [SD](https://sdbullion.com/20-liberty-double-eagle-gold-coin-au-random-year) 3,735.61; [Hero](https://www.herobullion.com/20-liberty-double-eagle-gold-coin-au/) 3,758.32 | 3.4–4.1% |

The $5 prices and JM's $10 price and availability are from comparison pages; Bullion Standard's XF description and JM's AU listing were checked separately. Dates and mintmarks vary. These are common bullion baselines, not valuations of proofs, slabs, scarce dates or specific mintmarks.

Additional December 13 common-date snapshots use the same $3,732.06/ozt gold spot, catalog fine weights and item prices without shipping or tax:

| Item | Observed asking prices | Spot premium range |
|---|---|---|
| [$2.50 Liberty Quarter Eagle, XF](https://findbullionprices.com/p/2-50-Liberty-Quarter-Eagle-Gold-Coin-XF/) | JM Bullion 642.73; [Bullion Standard](https://findbullionprices.com/p/250-liberty-head-coronet-quarter-eagle-gold-coin/) 644.56 | 42.4–42.9% |
| [$2.50 Indian Quarter Eagle, VF](https://findbullionprices.com/p/250-indian-head-incuse-quarter-eagle-gold-coin/) | JM Bullion 627.73; Monument 689.52 | 39.1–52.9% |
| [$5 Indian Half Eagle, XF](https://findbullionprices.com/p/5-dollar-half-eagle-indian-head-extra-fine/) | Monument 1,028.24; JM Bullion 1,030.47 | 13.8–14.2% |
| [$10 Liberty Eagle, XF](https://findbullionprices.com/p/10-dollar-liberty-head-gold-eagle-exceptionally-fine-XF/) | Bullion Standard 1,870.10; [SD](https://sdbullion.com/10-liberty-eagle-gold-coin-xf-random-year) 1,875.49 | 3.5–3.9% |
| [$20 Liberty Double Eagle, XF](https://findbullionprices.com/p/pre-1933-usmint-liberty-double-eagle-gold-coin-xf-extra-fine/) | [SD](https://sdbullion.com/20-liberty-double-eagle-gold-coin-xf-random-year) 3,730.61; Silver Gold Bull 3,756.73 | 3.3–4.1% |

Comparison pages supplied prices and availability except where dealer pages were checked directly. Bullion Standard's $2.50 Liberty and $10 Liberty descriptions confirm XF; JM listings were checked in search results. The Indian $2.50 comparison describes VF or better, so its collection estimate is limited to Very Fine. The $5 Indian comparison incorrectly includes a Silver.com Liberty coin; that offer was excluded. Ranges do not appraise scarce dates, mintmarks, proofs or slabs.

Additional December 13 snapshots use single-item cash asks without shipping or tax, with premiums rounded outward against $43.82/ozt silver and $3,732.06/ozt gold:

| Item | Observed asking prices | Spot premium range |
|---|---|---|
| [1921 Morgan, AU](https://findbullionprices.com/p/1921-morgan-silver-dollar-au/) | [Hero](https://www.herobullion.com/1921-morgan-silver-dollar-coin-au/) 47.36; Monument 47.54 | 39.7–40.3% |
| [1921 Morgan, BU](https://findbullionprices.com/p/1921-Morgan-Silver-Dollar-BU/) | Bullion Standard 50.93; Monument 52.36 | 50.2–54.5% |
| [Canadian 80% dollar, mixed condition](https://findbullionprices.com/p/Canada-Junk-Silver-Dollar/) | Bullion Standard 28.17; [MintBuilder](https://mintbuilder.com/silver-coins/canadian-silver-bu-dollar-coins-random-800-fine) 28.32 | 7.1–7.8% |
| [$5 Indian, AU](https://findbullionprices.com/p/incuse-indian-5-dollar-half-eagle-almost-uncirculated/) | [SD](https://sdbullion.com/5-indian-half-eagle-gold-coin-au-random-year) 1,005.24; JM Bullion 1,055.47 | 11.3–17.0% |
| [$10 Indian, VF](https://findbullionprices.com/p/10-dollar-indian-gold-eagle-very-fine-vf/) | Monument 1,941.15; JM Bullion 1,951.70 | 7.5–8.1% |
| [$10 Indian, AU](https://findbullionprices.com/p/10-dollar-indian-gold-eagle-almost-uncirculated-au/) | Monument 1,969.29; APMEX 2,112.08 | 9.0–17.0% |
| [$20 Saint-Gaudens, AU](https://findbullionprices.com/p/pre-1933-usmint-saint-gaudens-gold-coin-almost-uncirculated/) | Bullion Standard 3,730.42; [SD](https://sdbullion.com/20-saint-gaudens-double-eagle-gold-coin-au-random-year) 3,755.61 | 3.3–4.1% |
| [$20 Saint-Gaudens, XF](https://findbullionprices.com/p/saint-gaudens-double-eagle-gold-coin-XF/) | JM Bullion 3,793.03; Monument 3,812.28 | 5.0–5.6% |

Comparison pages supply prices and availability where the dealer page could not be checked. Bullion Standard's Canadian offer is 1958–1967 PL/BU; MintBuilder titles its random-year offer BU but also describes circulated examples. Their mixed descriptions do not establish a specific grade, and the sample does not appraise scarce dates or specific designs. The 1921 Morgan catalog range combines sampled grades with pre-1921 and Peace profiles; individual Vault estimates require the exact year and grade. The $20 XF comparison also included a VF offer, which was excluded. Gold samples are common-date indications, not appraisals of scarce dates, mintmarks, high relief, proofs or slabs.

| Sample (one coin or bar) | Dealer asks, USD | Mean |
| :--- | :--- | ---: |
| [1/10 ozt Gold Eagle](https://findbullionprices.com/p/Random-Year-tenth-oz-American-Gold-Eagle/) | MintBuilder 424.55; Bullion Exchanges 424.82; Bullion Standard 426.54; USAGOLD 429.95 | 426.47 |
| [1/4 ozt Gold Eagle](https://findbullionprices.com/p/Random-Year-quarter-oz-American-Gold-Eagle/) | MintBuilder 1,025.23; Bullion Standard 1,029.27; Safe Haven 1,040.91; PIMBEX 1,049.16; Monument 1,049.38 | 1,038.79 |
| [1/2 ozt Gold Eagle](https://findbullionprices.com/p/American-gold-eagle-half-oz-coin/) | MintBuilder 1,997.44; Safe Haven 2,020.08; Silver Gold Bull 2,021.00; Bullion Standard 2,023.23; Monument 2,037.83 | 2,019.92 |
| [1 ozt Gold Eagle](https://bullionpricecheck.com/cheapest/american-gold-eagle-1oz) | Bullion Exchanges 3,902.90; MintBuilder 3,958.89; Bullion Standard 3,983.93; Summit 3,999.24; SD 4,007.23; APMEX 4,031.59; Agate 4,052.53 | 3,990.90 |
| [1 ozt Gold Buffalo](https://bullionpricecheck.com/cheapest/american-gold-buffalo-1oz) | Bullion Exchanges 3,927.90; Bullion Standard 4,075.21; Golden Eagle 4,108.21; Summit 4,109.99; Money Metals 4,133.90; Agate 4,145.60; APMEX 4,161.59 | 4,094.63 |
| [1 ozt Gold Maple Leaf](https://bullionpricecheck.com/cheapest/canadian-gold-maple-leaf-1oz) | Golden Eagle 3,865.46; Bullion Standard 3,883.46; APMEX 3,921.59; Agate 3,952.54 | 3,905.76 |
| 1/10 ozt Gold Maple Leaf | [Bullion Standard](https://findbullionprices.com/p/Canadian-Gold-Maple-Leaf-Tenth-oz-Coin-Random-Year/) 416.50; [Summit 2026](https://findbullionprices.com/p/2026-1-10-oz-Gold-Maple-Leaf/) 439.09; [Bullion Express](https://bullionexpress.com/product/1-10-oz-canada-gold-maple-leaf/) 486.14 | 447.24 |
| [1 ozt Gold Philharmonic](https://bullionpricecheck.com/cheapest/gold-philharmonic-1oz) | BullionStar 3,869.62; Bullion Standard 3,876.36; SD 3,892.23; APMEX 3,926.59; Agate 3,948.40 | 3,902.64 |
| [1 ozt Gold Britannia](https://bullionpricecheck.com/cheapest/gold-britannia-1oz) | SD 3,862.23; APMEX 3,921.59; Agate 3,947.82 | 3,910.55 |
| [1/10 ozt Gold Britannia](https://findbullionprices.com/p/Gold-Britannia-1-10-oz-Coin/) | Bullion Standard 409.17; Monument 413.04; [BOLD 2026](https://www.boldpreciousmetals.com/product/9036/2026-1-10-oz-british-britannia-gold-coin) 420.24 | 414.15 |
| [1/4 ozt Gold Britannia](https://findbullionprices.com/p/Gold-Britannia-1-4-oz-Coin/) | Bullion Standard 1,000.94; Monument 1,022.26 | 1,011.60 |
| [1 ozt gold bar in assay](https://bullionpricecheck.com/cheapest/gold-bar-1oz) | MintBuilder 3,771.90; Atlanta 3,810.84; Bullion Standard 3,829.80; APMEX 3,901.59; Agate 3,921.49 | 3,847.12 |

The Buffalo and Maple means above correct the previous samples by excluding SD's delayed offers, which listed expected ship dates of January 11, 2027 and December 20, 2026 respectively when rechecked.

#### Additional limited gold ranges

The following December 13 snapshots use at least two asks per item. These are sample spans, not comprehensive averages; prices are single-unit asks before tax and shipping. Comparison-site prices and availability were not independently verified unless noted. The spot references are $3,732.06/ozt for FindBullionPrices (FBP) and $3,731.42/ozt for Bullion Price Check (BPC); the latter's snapshot was checked around noon ET and some prices later showed as pending. Premiums use the stated fine weights and the gram-to-troy-ounce conversion and are rounded outward.

| Item and sample | Asks, USD | Range over spot |
| :--- | :--- | :--- |
| [2026 1/20 ozt Gold Maple](https://findbullionprices.com/p/2026-1-20-oz-Canadian-Gold-Maple-Leaf-1-Coin/) | Liberty Coin on eBay 246.85; [Hero](https://www.herobullion.com/2026-1-20-oz-canadian-gold-maple-leaf-coin/) 250.97 | 32.2–34.5% |
| [1/4 ozt Gold Maple](https://findbullionprices.com/p/Canadian-Gold-Maple-Leaf-Quarter-oz-Coin-Random-Year/) | Bullion Standard 1,021.49; [Safe Haven](https://safehavenmetal.com/product/1-4-oz-gold-maple-leaf-sealed-year-varies/) 1,027.95 | 9.4–10.2% |
| [1/10 ozt Gold Krugerrand](https://findbullionprices.com/p/Krugerrand-Tenth-oz-Gold-Coin-Random-Year/) | [Hero](https://www.herobullion.com/1-10-oz-south-african-gold-krugerrand-coin/) 423.06; Summit 432.56 | 13.3–16.0% |
| [1/4 ozt Gold Krugerrand](https://findbullionprices.com/p/Krugerrand-Quarter-oz-Gold-Coin-Random-Year/) | Bullion Standard 1,003.81; Liberty Coin 1,025.06 | 7.5–9.9% |
| [1/2 ozt Gold Krugerrand](https://findbullionprices.com/p/Krugerrand-Half-oz-Gold-Coin-Random-Year/) | [Safe Haven](https://safehavenmetal.com/product/1-2-oz-gold-krugerrand-year-varies/) 1,986.06; Bullion Standard 1,992.32 | 6.4–6.8% |
| [1 ozt Gold Krugerrand](https://bullionpricecheck.com/products/krugerrand-1oz) | [SD](https://sdbullion.com/1-oz-south-african-gold-krugerrand-coin-random-year) 3,842.23; [Hero](https://www.herobullion.com/south-african-gold-krugerrand-1-oz-coin/) 3,843.03 | 2.9–3.0% |
| [1 g Valcambi bar in assay](https://bullionpricecheck.com/products/gold-bar-valcambi-1-gram) | Pure 134.21; Summit 149.39 | 11.8–24.6% |
| [2.5 g bar in assay, brand varies](https://bullionpricecheck.com/products/gold-bar-2-5-gram) | Agate 326.28; SD 350.87 | 8.7–17.0% |
| [10 g Valcambi bar in assay](https://bullionpricecheck.com/products/gold-bar-valcambi-10-gram) | Bullion Standard 1,263.63; Agate 1,275.76 | 5.3–6.4% |
| [20 g Valcambi bar in assay](https://bullionpricecheck.com/products/gold-bar-valcambi-20-gram) | BullionStar 2,482.78; Agate 2,537.03 | 3.4–5.8% |
| [50 g Valcambi bar in assay](https://findbullionprices.com/p/50-gram-valcambi-9999-fine-gold-bar/) | Monument 6,124.48; [Hero](https://www.herobullion.com/valcambi-50-gram-gold-bar/) 6,139.16 | 2.0–2.4% |
| [100 g Valcambi bar in assay](https://bullionpricecheck.com/products/gold-bar-valcambi-100-gram) | BullionStar 12,224.63; Summit 12,823.48 | 1.8–7.0% |

The 1/20 ozt Maple sample mixes an eBay listing and a direct dealer ask; Hero showed both in stock and “Coming to Pre-Sale Soon,” so availability is uncertain. Its automatic collection estimate is limited to 2026. The 1/4 Maple and 1/2 Krugerrand samples include Safe Haven's five-day-to-two-week processing period; Bullion Standard's prices came from FBP, while its descriptions specify BU. Liberty's 1/4 Krugerrand listing identified BU in search results but blocked direct access. The 1/10 Krugerrand sample includes Summit's random-year listing with condition unverified; the 1 ozt sample combines Hero's BU offer with SD's random-year offer, whose condition was not established. These coin ranges are indicative, not a guarantee of BU pricing.

The assay-bar samples are carded Valcambi products except the mixed-brand 2.5 g sample. They provide a baseline for individual intact assay cards of those weights, not a valuation of every brand. The 1 g sample does not cover CombiBar strips or sheets; the catalog's per-piece scaling is indicative for those grouped lots. The 50 g Monument quote was indirect; Hero's in-stock assay description and price were checked directly. The 100 g sample includes Summit's noon snapshot, which subsequently showed a pending price. Recheck all availability and price details before purchase.

#### Limited historical gold ranges

The French 10 francs average-circulated baseline uses December 13 single-coin asks of $395.22 from [APMEX](https://www.apmex.com/product/306690/france-gold-10-francs-random-avg-circ) (pre-sale, expected December 18) and $412.54 from [Guidance](https://www.coinguide.com/product/10-francs-gold-coin-random-year-and-varied-style-1854-1922/) (in stock, mixed French/Swiss random-year listing). Against a separately observed APMEX spot of approximately $3,748.70/ozt, the rounded-out premium range is 12.9–18.0%; Guidance's own contemporaneous spot was not established. The mixed listing does not independently verify each French design or date and contains questionable design descriptions. The Vault baseline requires French, Circulated or Unknown condition, an ungraded form, matching fine weight, and a blank year or a year from 1854–1914. It does not cover Swiss coins, scarce dates, or collector premiums.

These December 13, 2026 snapshots use two single-coin item asks, before tax and without a shipping allowance, against FBP's $3,732.06/ozt gold spot and the catalog fine weights. Premiums are rounded outward. They are bullion baselines for common coins, not estimates of scarce dates or collector value.

| Sample | Asks, USD | Range over spot |
| :--- | :--- | :--- |
| [1915 1 ducat restrike](https://findbullionprices.com/p/Austria-1-Ducat-Gold-Coin/) | Bullion Standard 443.95; [Hero](https://www.herobullion.com/austrian-1-ducat-gold-coin/) 457.61 | 7.4–10.8% |
| [1915 100 corona restrike](https://findbullionprices.com/p/Austria-100-Corona-Gold-Coins/) | [SD](https://sdbullion.com/1915-austrian-gold-100-corona-restrike) 3,708.13; JM Bullion 3,710.58 | 1.3–1.5% |
| [2 pesos](https://findbullionprices.com/p/Mexican-2-Peso-Gold-Coin/) | Summit 253.03; [APMEX](https://www.apmex.com/product/1048/mexico-gold-2-pesos-random-au-bu) 253.58 | 40.6–41.0% |
| [2.5 pesos](https://findbullionprices.com/p/Mexican-2-5-Peso-Gold-Coin/) | Monument 262.66; [APMEX](https://www.apmex.com/product/1047/mexico-gold-2-1-2-pesos-random-au-bu) 284.91 | 16.7–26.7% |
| [20 pesos](https://findbullionprices.com/p/Mexico-Gold-20-Peso/) | Monument 1,865.36; [PIMBEX](https://www.pimbex.com/purchase-bullion/20-peso-mexican-gold-coin/) 1,893.78 | 3.6–5.3% |
| [50 pesos](https://findbullionprices.com/p/50-Peso-Mexican-Gold-Coin/) | Monument 4,648.58; [PIMBEX](https://www.pimbex.com/purchase-bullion/50-peso-mexican-gold-coin/) 4,684.26 | 3.3–4.2% |
| [10 gulden](https://findbullionprices.com/p/Netherlands-10-Guilders-Gold-Coin/) | [PIMBEX](https://www.pimbex.com/purchase-bullion/10-guilder-holland-gold-coin/) 759.71; [Hero](https://www.herobullion.com/dutch-10-guilder-gold-coin/) 776.16 | 4.5–6.9% |
| [Swiss 20 francs Helvetia](https://findbullionprices.com/p/Random-Year-Swiss-20-Franc-Gold-Helvetia/) | Bullion Standard 733.03; [Safe Haven](https://safehavenmetal.com/product/switzerland-gold-20-francs-helvetia-1897-1949/) 735.04 | 5.2–5.5% |
| [French 20 francs Rooster](https://findbullionprices.com/p/20-Francs-Gold-Coin/) | Bullion Standard 734.57; [Hero](https://www.herobullion.com/france-20-franc-gold-coin-rooster/) 747.92 | 5.4–7.4% |
| [British sovereign](https://findbullionprices.com/p/Random-Year-British-Gold-Sovereign/) | APMEX 922.94; [Hero](https://www.herobullion.com/great-britain-gold-sovereign-coin-any-type/) 949.18 | 5.0–8.1% |

The ducat sample is AU+ 1915 restrikes; Vault estimates require Restrike, 1915 and AU or BU. Its actual fine weight is often quoted as 0.1106 ozt, while the catalog uses 0.1107. The corona sample combines SD's circulated restrike with JM's AU+ restrike, so Vault estimates require Restrike, 1915 and Unknown condition. JM's price and availability are from FBP and its description from an indexed listing.

The 2 and 2.5 peso offers are random-year AU–BU coins, not guaranteed 1945 restrikes; APMEX says most 2 peso stock bears the 1945 restrike date. They provide an approximate common-restrike baseline only: select Restrike, 1945 and AU or BU. Summit's 2 peso and Monument's 2.5 peso conditions were checked through indexed descriptions; their prices and availability are from FBP. The 20 and 50 peso, 10 gulden and sovereign samples are random-year, mixed or unspecified condition: select Unknown condition for their bullion baseline. The 20 peso sample includes 1917–1921 and 1959; the 50 peso sample includes 1921–1947. The Swiss Helvetia and French Rooster Vault estimates require their respective country, AU condition and a year in 1897–1949 or 1899–1914 respectively; the catalog combines both ranges. Bullion Standard's prices and availability came from FBP and its descriptions were checked directly. Safe Haven lists a five-day-to-two-week processing period. Other FBP-only prices and availability, including Monument and APMEX's sovereign, were not independently verified. Any quoted coin may differ in year or grade; recheck before purchase.

The 10 / 20 corona row scales a 10-corona fine weight by quantity rather than identifying denominations separately.

#### Additional broad price ideas

These December 13, 2026 snapshots exclude shipping and use single-item asks, rounded outward. All four catalog guides are rough, spot-linked ideas, not appraisals of every year, brand, or condition.

| Item | Sample asks, USD | Reference spot per ozt | Range over spot |
| :--- | :--- | :--- | :--- |
| [2 g gold bar](https://bullionhunters.com/p/2-gram-random-brand-gold-bar-999-fine-in-assay.html) | Bullion Exchanges 270.66; [APMEX](https://www.apmex.com/product/45506/2-gram-gold-bar-secondary-market) 295.90 | approximately 3,742.34 gold | 12.4–23.0% |
| [20 g silver bar](https://bullionferret.com/silver/bars/20g-holy-land-mint) | [Ploutos](https://ploutosgs.com/product/20-gram-silver-bar-holy-land-mint/) 36.53; [Alex Lexington](https://invest.alexlexington.com/shop/20GRSBHL) 37.76 | approximately 43.93 silver | 29.3–33.7% |
| 1 ozt Australian Emu | [SD 2024](https://sdbullion.com/2024-1-oz-australian-emu-silver-coin) 55.43; [APMEX 2026](https://www.apmex.com/product/329701/2026-australia-1-oz-silver-emu-bu) 57.55 | approximately 43.82 silver | 26.4–31.4% |
| 2 ozt Tudor Beasts | [SD 2023 Bull](https://bullionhunters.com/p/2023-gb-2-oz-silver-the-tudor-beasts-bull-of-cl.html) 98.87; [Money Metals 2024 Unicorn](https://bullionhunters.com/p/2024-gb-2-oz-silver-the-tudor-beasts-seymour-un.html) 107.06 | approximately 44.23 silver | 11.7–21.1% |

The 2 g comparison page labels both bars as in assay, but APMEX actually describes a secondary-market bar in protective packaging, potentially worn and not necessarily in assay. Bullion Exchanges describes its bar as in an assay card; its price and availability are from the comparison page because its site blocked direct access. This mixed-condition range is only a rough baseline for intact assay-card collection entries, not a confirmed two-seller assay-bar comparison.

The 20 g offers are both Holy Land Mint bars, not a survey of other brands. Ploutos requires a call to confirm limited availability; Alex Lexington calls its market-closed price indicative. The two silver coin guides mix different years or designs; the Emu asks are normalized to an approximate shared spot, while APMEX's displayed spot differed. Tudor's Money Metals quote is from the comparison page because the dealer blocked access. Vault estimates require the matching weight and ungraded BU condition for Emu (2018 onward) and Tudor Beasts (2022 onward), or unknown year; the silver bar requires unknown condition and an ordinary bar variant.

On December 13, two random-year BU offers for the 1/10 ozt Gold Philharmonic were [Bullion Standard](https://www.bullionstandard.com/metal/110-oz-austrian-philharmonic-gold-coin-year-varies-p) at $410.13 on the [comparison page](https://findbullionprices.com/p/Austria-Tenth-Oz-Gold-Philharmonic-Random-Year/) and [First Gold Group](https://www.firstgoldgroup.com/product/1-10-oz-gold-austrian-philharmonic-coin-bu-random-year/) in stock at $428.09 check/wire. Their mean was $419.11, about 12.30% over one-tenth of $3,732.06/ozt spot. The shared 9.8–14.8% range spans the offers but has limited coverage. Bullion Standard's price and availability came from the comparison page; its BU description was checked directly. Monument's random-year listing was described as circulated, Agate disclosed a 2–4 day product delay, and Summit could not be checked directly. The 1/10 ozt coin was introduced in [1991](https://www.elemetal.com/bullion/1-10-oz-austrian-gold-philharmonic).

For the 1/4 ozt Gold Philharmonic, two random-year BU asks were Monument at $1,022.26 on the [comparison page](https://findbullionprices.com/p/Austria-Quarter-Oz-Gold-Philharmonic-Random-Year/) and [First Gold Group](https://www.firstgoldgroup.com/product/1-4-oz-gold-austrian-philharmonic-coin-bu-random-year/) in stock at $1,034.94 check/wire. Their mean was $1,028.60, about 10.25% over one-quarter of $3,732.06/ozt spot. The shared 9.5–11.0% range spans these two offers but has limited coverage. Monument's price and availability came from the comparison page and its BU description from the search index because its page was blocked; Golden Eagle was out of stock and Safe Haven disclosed a processing delay. The 1/4 ozt coin dates to [1989](https://cdn.jmbullion.com/gold/gold-coins/austrian-gold-philharmonics/1-4-gold-philharmonics/?show=list).

The 1/10 ozt Britannia sample combines two random-year BU offers with one 2026 BU coin. The first two prices are from the comparison page; its seller descriptions identify BU coins. BOLD showed three in stock and an expected December 15 ship date. At $3,732.06/ozt spot the mean is about 11.0% over melt; the shared 9.5–12.6% range applies to modern BU bullion, not proof or known pre-2013 coins. Random-year stock may differ from the 2026 issue.

For the 1/4 ozt Britannia, the user requested the observed range despite only two comparable readily available BU offers. The resulting 7.2–9.6% premium range is a limited snapshot, not a three-seller average. [Safe Haven](https://safehavenmetal.com/product/1-4-oz-gold-britannia-year-varies/) listed $1,008.87 but disclosed processing of five days to two weeks; Summit's availability could not be confirmed directly.

The 1/10 ozt Maple sample combines Bullion Standard's sealed random-year BU offer, Summit's 2026 BU offer reported by the comparison site, and Bullion Express's random-year BU offer in protective packaging. The 11.6–30.3% premium range spans those asks but has limited coverage; dates and packaging differ. Summit's page could not be checked directly. USAGOLD requested an availability inquiry, Safe Haven disclosed processing delays, and PIMBEX described varied, potentially worn condition; those offers were excluded.

For the 1/2 ozt Gold Maple, two random-year BU offers were found: [Bullion Standard](https://www.bullionstandard.com/metal/12-oz-gold-maple-leaf-year-varies-sealed-p), sealed, at $2,014.30 on the [comparison page](https://findbullionprices.com/p/Canadian-Gold-Maple-Leaf-Half-oz-Coin-Random-Year/), and [Hero](https://www.herobullion.com/1-2-oz-canadian-gold-maple-leaf-coin/), in stock, at $2,032.35 check/wire. The mean is $2,023.33, or 8.43% above half of the $3,732.06/ozt reference spot. The shared 7.9–9.0% range spans the two asks but has limited coverage: packaging differs and Bullion Standard's price and availability are from the comparison page. USAGOLD required an availability inquiry; Summit's page could not be checked; and SD's and other listings did not establish equivalent BU condition. The estimate excludes proofs, graded holders and known dates before the [1986 introduction](https://online.kitco.com/Buy/3100/1-2-oz-Gold-Canadian-Maple-Leaf-Coin-9999-3100).

For the 1/4 ozt Gold Maple, [Bullion Standard](https://www.bullionstandard.com/metal/14-oz-gold-maple-leaf-sealed-year-varies-p) offered sealed BU at $1,021.49 according to the [comparison page](https://findbullionprices.com/p/Canadian-Gold-Maple-Leaf-Quarter-oz-Coin-Random-Year/). Golden Eagle's uncirculated coin was out of stock, PIMBEX described varied secondary-market condition, and Safe Haven disclosed a processing delay. That leaves no comparable second BU ask, so the catalog and automatic collection estimate are unavailable.

The 2026 30 g Silver Panda range uses two BU-in-capsule offers and spans 77.8–131.9% above the catalog's nominal 30 g melt at $43.82/ozt spot. APMEX was checked directly; Aydin's page blocked direct access, so its price and availability are from the comparison page and its product description from a search index. This small, wide sample is a limited snapshot. The catalog row covers multiple years; automatic Vault estimates require 2026, BU and the correct weight. Other dates and unspecified years remain unavailable. A separate [random-year comparison](https://findbullionprices.com/p/Chinese-Panda-30-Gram-Silver-Coin-Random-Year/) included marketplace and dealer offers with unverified packaging and issue-specific premiums; these were not mixed into the 2026 sample.

For 5 g gold bars in assay, the user supplied these December 13 Buy It Now marketplace asks, each with free delivery: [Pinehurst / Perth](https://www.ebay.com/itm/178114477831) $664.94, [Scottsdale / Valcambi](https://www.ebay.com/itm/366230921138) $684.77 and [DBS / Valcambi](https://www.ebay.com/itm/406446500000) $660.97. Their mean is $670.23, about 11.7% above $3,732.06/ozt spot. The shared 5 g profile uses a 9.5–14% spot-linked range centered near that mean. These marketplace asks include delivery; they are not completed sales or directly comparable to the cash dealer quotes above. eBay blocked direct checks, so current prices and availability are user-reported. None exceeds 20% from the sample median.

The user also supplied [ModernCoinMart / Perth](https://www.ebay.com/itm/137290840313) at $665.14 and another Perth bar at $657.77, each with free delivery. ModernCoinMart was excluded from the three-seller average because [Pinehurst acquired it](https://ir.gold.com/news-events/press-releases/detail/199/a-mark-continues-expansion-into-the-bullion-adjacent-collectible-coin-market-by-acquiring-stacks-bowers-galleries-ams-holding-llc-and-pinehurst-coin-exchange-inc); the other Perth seller's independence was not confirmed.

Separate dealer-site research found [Bullion Standard's carded random-brand bar](https://findbullionprices.com/p/5-gram-gold-bar/) at $646.88 and [Hero's new Argor-Heraeus in assay](https://www.herobullion.com/argor-heraeus-5-gram-gold-bar/) at $670.62. [SD's Valcambi in assay](https://sdbullion.com/5-gram-valcambi-gold-bar-in-assay) listed $676.57, but immediate availability was not confirmed. The comparison also listed [Agate's uncarded bar](https://agatemetals.com/product/5-gram-gold-bar-brand-varies-no-card/) at $629.62, so it was not treated as an intact-assay equivalent.

Further 1 ozt Gold Krugerrand research found [Hero's random-year BU coin](https://www.herobullion.com/south-african-gold-krugerrand-1-oz-coin/) in stock at $3,843.03 and [Bullion Standard's BU coin](https://www.bullionstandard.com/metal/1-oz-south-africa-gold-krugerrand-year-varies-p) in stock at $3,857.07, both check/wire asks. Other listings included [SD](https://sdbullion.com/1-oz-south-african-gold-krugerrand-coin-random-year) at $3,842.23, explicitly graded circulated; [PIMBEX](https://www.pimbex.com/purchase-bullion/1-oz-south-african-gold-krugerrand-coin/) at $3,845.88 with varying secondary-market condition; and [APMEX](https://www.apmex.com/product/62/south-african-1-oz-gold-krugerrand-coin-bu-random-year) at $3,906.59 on pre-sale for December 29. [Golden State Mint](https://www.goldenstatemint.com/1-oz-south-african-gold-krugerrand-coin-random-year.html) showed $3,818.90, but its payment terms and BU grade were not independently confirmed. These do not establish three comparable immediate-availability BU asks, so the catalog and automatic collection estimate remain unavailable.

The purity disclosure distinguishes [early .958 silver Britannias](https://bullion-coins.org/silver-britannia-coins) from later .999 issues and describes the large mintmark used to identify [silver war nickels](https://goldsilverledger.com/coin-guides/are-any-nickels-silver/). Check the individual issue and whether a stated weight is gross or fine; catalog weights are estimates of fine metal.

Type choices include the catalog items in the selected family; series, mint, and custom choices depend on the type. Fineness presets use familiar coin percentages, decimal fineness, or karat labels; custom fineness is entered as a decimal. For loose items, open **Serial number / toning** to record one item's details, or add one row per piece to save separately editable entries with shared purchase details. Exported backups include those details.

The custom-item form pairs related fields for portrait use. Bullion types include rounds, poured, and stamped / struck pieces; retail estimates, individual details, and notes are optional expandable sections. Notes support multiple lines and appear on the item detail page.

Buffalo nickels are listed under U.S. non-silver coins for navigation. They contain no precious metal: the auction calculation uses $0.05 face value per coin, not an estimated collectible market price. Collection totals include zero silver ounces for these coins.

World silver and both world gold coin sections are grouped under collapsed country headers, with coins ordered by nominal weight (or listed fine weight for historical denominations). The Canadian 80% dollar uses its listed fine weight. The catalog's Triple Maple is the [1 oz bullion coin](https://www.mint.ca/en/shop/coins/2025/2025-triple-maple-1-oz-9999-pure-silver-coin), not the separate [5 oz collector edition](https://www.mint.ca/en/shop/coins/2026/triple-maple-1-oz-fine-silver-coin-2026). Each series has a permanent catalog ID, independent of display order or name. Existing position-based basket selections, quantities and lot sizes migrate to IDs on first load; unresolved items stop the migration without overwriting the saved state. Keep catalog IDs unchanged when renaming or moving an item, and assign a unique ID to each new item.

Currency inputs format on blur, and displayed dollar amounts omit cents above $999.99.

---

## Where to Get Help

* **Bug Reports & Feature Requests:** Open an issue on the [GitHub Issues](https://github.com/rory2/TroyOz-Tracker/issues) page with details on your device/browser and the specific coin row or calculation involved.

---

## Maintainer & Contributing

* **Maintainer:** [@rory2](https://github.com/rory2)
* **Contributions:** Community bug fixes, coin/bar database additions (`bb-database.js`), and UI refinements for noncommercial use are welcome via Pull Request. Please keep all pull requests dependency-free (vanilla HTML/CSS/JS) to preserve fast offline loading.

---

## License

Copyright © 2026 [@rory2](https://github.com/rory2).

This project is licensed under the **[PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)**. Personal and noncommercial use, study, and modification are welcome; commercial use, resale, or monetized hosting is prohibited without a separate commercial license from the maintainer.
