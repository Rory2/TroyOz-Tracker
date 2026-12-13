# Troy-O'z Tracker (`AUCTION` | `STACK`)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm_Noncommercial_1.0.0-blue.svg)](https://polyformproject.org/licenses/noncommercial/1.0.0)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-gold.svg)](https://rory2.github.io/TroyOz-Tracker/)

**Troy-O'z Tracker** is a lightweight, zero-latency, mobile-first Progressive Web App (PWA) built for precious metals buyers, auction hunters, and stackers. Tapping the top hallmark logo seamlessly flips the entire terminal between **Auction Mode** (`AUCTION`) and **Stacker Mode** (`STACK`).

---

## What the Project Does

* **Dual-Mode Terminal (`AUCTION` ↔ `STACK`):**
  * **Auction Mode:** Built for high-speed live bidding (eBay, Whatnot, HiBid, estate sales). Calculates reverse-target `Max` bids per lot after factoring in live spot prices (`Ag` / `Au`), Gold-to-Silver Ratio (`GSR`), target spot offset (`±%`), credit card cashback (`1%–5% CB`), and per-item vs. combined shipping.
  * **Stacker Mode:** Built for inventory tallying, macro trend checks, and numismatic research. Unlocks the multi-lot Basket into an interactive editable modal, links coin rows directly to **PCGS** Coin & Series Guides, and opens **12-month TradingView spot charts** on long-press.
* **Personal Collection:** Record actual basket purchases as owned pieces or packages, including cost, condition, fineness, sealed status, assay/card or grading details, and optional retail values. Melt is recalculated from current spot in a Web Worker; collection data lives in IndexedDB and can be backed up as versioned JSON.
* **Instant Lot Grading (`Auction Calc`):** Long-press any row in Auction Mode to enter a live ask/bid and immediately grade the deal from **Emerald** (`≤ -5.0%` bargain) to **Crimson** (`> +5.0%` over target).
* **Roll & Tube Multiplier Drawer:** Tap any left-side national flag or globe rail to scale single coins into full mint rolls or tubes (e.g., 50-coin U.S. Dime rolls) with automatic face value and troy ounce (`ozt`) math.

---

## Why It Is Useful

* **Thumb-Driven Gesture HUD:** Color-coded **Press** (Cyan), **Long-Press** (Coral-Rose), and **Swipe** (Lavender) interactions pack full terminal power into a clean, single-screen mobile interface without menu clutter.
* **Lightweight & Offline Capable:** Written in dependency-free vanilla JavaScript with Service Worker (`sw.js`) caching for instant offline access on coin show floors.
* **Reverse-Target Discipline:** Instead of calculating premiums *after* you see a price, Troy-O'z Tracker starts from your disciplined `Target $ / Troy Ounce` and shows your hard maximum bid before the hammer falls.

---

## Getting Started

### Option 1: Install as a Mobile App (Recommended)
1. Open **[https://rory2.github.io/TroyOz-Tracker/](https://rory2.github.io/TroyOz-Tracker/)** in Safari (iOS) or Chrome (Android).
2. Tap the **Share** button (iOS) or **Menu (`⋮`)** (Android) and select **Add to Home Screen** / **Install App**.
3. Launch **Troy-O'z Tracker** directly from your home screen in full-screen standalone mode.

### Option 2: Run Locally
Because Progressive Web Apps require HTTP/HTTPS to register a Service Worker, serve the repository folder using any lightweight local server:

```bash
git clone https://github.com/rory2/TroyOz-Tracker.git
cd TroyOz-Tracker
python3 -m http.server 8080
```
Then visit `http://localhost:8080` in your browser.

### Focused Collection Tests

Run the dependency-free valuation and backup-schema tests with:

```bash
node --test tests/collection-core.test.js
```

---

## Quick Gesture Reference

| Control / Element | Press (Tap) | Long-Press | Swipe |
| :--- | :--- | :--- | :--- |
| **Hallmark Logo (`TROY-O'Z TRACKER`)** | Toggle `AUCTION` ↔ `STACK` mode | Reset all fields & defaults | — |
| **Spot Readout (`Ag` / `Au`)** | Refresh live spot feed | Open 12m TradingView chart | — |
| **`Use Spot ±%` Pill** | Snap target back to `0%` spot | Open `-10%` to `+20%` offset grid | — |
| **Cash Back (`1.5% CB`)** | Toggle cashback discount on/off | Select `1%–5%` cashback rate | — |
| **`Shipping ⇄` Label** | Flip Per-Item ↔ Combined shipping | — | — |
| **Coin / Bar Row** | Add active quantity to Basket | **Auction:** Grade Ask (`Auction Calc`)<br>**Stacker:** Open PCGS Coin Guide | — |
| **Left Flag / Globe Rail** | Open Roll / Tube multiplier drawer | — | — |
| **Basket Bar** | **Stacker:** Open editable Basket modal | Clear basket | — |
| **GSR Pill** | Open Personal Collection | Open Personal Collection | — |

## Personal Collection

The collection is stored locally in the browser's IndexedDB database and is separate from the basket's saved UI state. Choose **Record as Owned** from the basket to confirm the actual quantity, form, package condition, and per-item or per-package cost. Checked lines are removed from the saved basket only after the collection save succeeds; unchecked lines remain. You can also use **Add custom item** in the collection to record items that are not in the catalog.

The collection modal is available by tapping or long-pressing the GSR pill, with keyboard activation for accessibility. Melt uses the current silver and gold spot prices and recorded fineness where available; purchase cost and optional retail values remain separate. Category totals are stacked by metal and expand through family, type, and variant, with the selected metal above its owned items. Each row summarizes held forms such as rolls and loose items. The ratio basis can be changed from the ratio bar. Custom items support troy ounces or grams, common fractional shortcuts, and gross weights to five decimal places. Slab details appear only when the item form is set to **Slabbed**; **Original** is available as a package / holder condition. The four collection totals share a compact dashboard panel, with Import and Export controls below the disclaimer.

Use **Export** for a versioned JSON backup. Imports are validated before writing and offer an explicit merge (new IDs only) or replace choice. Earlier backups remain valid; when Type is blank, the entry name groups it under its category, and recorded variants appear beneath it. The collection disclaimer appears at the bottom of the overview.

Type choices include the catalog items in the selected family; series, mint, and custom choices depend on the type. Fineness presets use familiar coin percentages, decimal fineness, or karat labels; custom fineness is entered as a decimal. For loose items, open **Serial number / toning** to record one item's details, or add one row per piece to save separately editable entries with shared purchase details. Exported backups include those details.

The custom-item form pairs related fields for portrait use. Bullion types include rounds, poured, and stamped / struck pieces; retail estimates, individual details, and notes are optional expandable sections.

Buffalo nickels are listed under U.S. non-silver coins for navigation. They contain no precious metal: the auction calculation uses $0.05 face value per coin, not an estimated collectible market price. Collection totals include zero silver ounces for these coins.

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
