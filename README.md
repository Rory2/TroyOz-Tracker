# Troy-O'z Tracker (`AUCTION` | `STACK`)

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm_Noncommercial_1.0.0-blue.svg)](https://polyformproject.org/licenses/noncommercial/1.0.0)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-gold.svg)](https://rory2.github.io/TroyOz-Tracker/)

**Troy-O'z Tracker** is a mobile-first Progressive Web App (PWA) for precious metals buyers, auction hunters, and stackers. Tap the hallmark logo to switch between **Auction Mode** (`AUCTION`) and **Stacker Mode** (`STACK`).

---

## What the Project Does

* **Dual-Mode Terminal (`AUCTION` ↔ `STACK`):**
  * **Auction Mode:** Built for high-speed live bidding (eBay, Whatnot, HiBid, estate sales). Calculates a `Budget Bid` per lot using your target and per-item vs. combined shipping.
  * **Stacker Mode:** Built for inventory tallying, macro trend checks, and numismatic research. Unlocks the multi-lot Basket into an interactive editable modal, links coin rows directly to **PCGS** Coin & Series Guides, and opens **12-month TradingView spot charts** on long-press.
* **Vault:** Record purchases and custom items with costs, item details, optional photos, and retail values. Track melt against current spot and export your locally stored Vault as a JSON backup.
* **Instant Lot Grading (`Auction Calc`):** Long-press any row in Auction Mode to enter a live ask/bid and immediately grade the deal from **Emerald** (`≤ -5.0%` bargain) to **Crimson** (`> +5.0%` over target).
* **Catalog Search:** Search silver and gold by name, description, country, or category, then jump to the selected catalog row.
* **Roll & Tube Multiplier Drawer:** Tap any left-side national flag or globe rail to scale single coins into full mint rolls or tubes (e.g., 50-coin U.S. Dime rolls) with automatic face value and troy ounce (`ozt`) math.

---

## Why It Is Useful

* **Thumb-Driven Gesture HUD:** Color-coded **Press** (Cyan), **Long-Press** (Coral-Rose), and **Swipe** (Lavender) interactions pack full terminal power into a clean, single-screen mobile interface without menu clutter.
* **Lightweight & Offline Capable:** Dependency-free vanilla JavaScript and Service Worker caching support offline use after an initial online visit. Fresh spot prices and external references require a connection.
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

The Vault stores holdings locally in browser-managed IndexedDB, separate from the basket. Use **Record as Owned** in the basket or **Add custom item** in the Vault to record quantities, cost, form, condition, fineness, and optional identifying details. Checked basket lines are removed only after a successful save. **Duplicate** creates a separate entry; review highlighted serial and certification numbers.

The overview groups holdings by metal and category and shows quantities, total fine weight, melt, cost, and optional retail values. Melt uses the current spot prices and recorded fineness. Certain non-precious items, such as Buffalo nickels, appear under **Other** and are excluded from silver/gold ratios. Browse item details with a swipe or the Previous / Next buttons. Browser or device Back returns from an enlarged photo to its item, then to that item in the Vault list, when supported by the browser or app wrapper.

### Photos

Add optional front and back photos when editing an entry or adding a custom item. Choose a camera or file image, adjust the crop or use the full photo, select **Use photo**, and save the entry. Coin crops permanently replace the area outside the circle with a dark background; slab and rectangular crops retain their rectangular shape. Only the resized crop is stored; duplicates do not copy photos. Owned-item rows show the front photo, or the back if no front is available. Source images are limited to 20 MiB and the Vault to 200 MiB of encoded photo data.

Photos are browser-managed site data, not guaranteed copies in your phone's photo library. Clearing site data can delete them. Keep originals and backups separately. **iPhone photo features have not yet been tested.**

### Backups

Use **Export** to download a JSON backup containing entries and photos; confirm it was saved somewhere safe. The Vault may remind you to export after changes. Browser and installed-app storage may be separate, so back up before switching devices or clearing site data.

**Import** validates a backup before offering **Merge** (add new IDs, preserving existing entries) or **Replace** (remove the current Vault and restore the backup). Export the destination Vault first if needed. Version 1 backups without photos remain supported; backup files are limited to 250 MiB.

### Optional device lock

Export a backup, then choose **Enable device lock** and follow the passkey prompt. A supported browser and HTTPS are required; setup is separate for each browser or installed app. The Vault locks after five minutes of inactivity. To disable it, choose **Disable device lock** and verify; reload other open tabs after changing the setting.

The lock is a privacy screen, **not encryption** for stored data or backups. There is no in-app passkey recovery. Keep a safe backup and access to your passkey provider's recovery options.

### Retail estimates and research

Catalog and Vault estimates are spot-linked shopping guides, **not appraisals or buyback offers**. They use observed asking-price snapshots that can become stale; shipping and tax may be excluded. Date, mintmark, grade, condition, packaging, and collectible premiums can substantially change value. Long-press supported catalog rows in Stacker mode for PCGS research links.

* **Silver:** Selected common U.S. silver, bullion coins, generic rounds and bars, and certain world issues have researched ranges. Coverage depends on the matching item, weight, date, and condition; scarce dates, proofs, slabs, and other unsupported items need individual research.
* **Gold:** Selected bullion coins, assay bars, and historical coins have limited ranges. Some older catalog assumptions are not applied automatically in the Vault. Historical coin ranges are bullion baselines, not date- or mintmark-specific valuations.
* **Overrides:** When no supported estimate exists, enter a custom premium, per-piece floor, or fixed retail value. Fixed values take precedence. The provisional 1 g floor is $3 per piece, including pieces in a package; override it when inappropriate for an intact sheet.

Estimates apply only when the item matches the supported profile. **Unavail.** means no supported catalog estimate, and incomplete retail totals are marked **Partial**. Earlier detailed [silver research](https://github.com/Rory2/TroyOz-Tracker/blob/0456315726da4fb5e8d9f3efa0b2524991f5727f/README.md#silver-price-research) and [gold research](https://github.com/Rory2/TroyOz-Tracker/blob/0456315726da4fb5e8d9f3efa0b2524991f5727f/README.md#gold-price-research) retain the original sources, samples, and eligibility limitations; these historical prices are not live quotes.

For detailed workflows and troubleshooting, see the [user guide](./guide.html).

---

## Where to Get Help

* **Bug Reports & Feature Requests:** Open an issue on the [GitHub Issues](https://github.com/rory2/TroyOz-Tracker/issues) page with details on your device/browser and the specific coin row or calculation involved.

---

## Maintainer & Contributing

* **Maintainer:** [@rory2](https://github.com/rory2)
* **Contributions:** Community bug fixes, coin/bar database additions (`bb-database.js`), and UI refinements for noncommercial use are welcome via Pull Request. Please keep all pull requests dependency-free (vanilla HTML/CSS/JS) to preserve fast offline loading.
* **Catalog IDs:** Keep existing IDs unchanged when renaming or moving items, and assign each new item a unique ID to preserve saved selections.

---

## License

Copyright © 2026 [@rory2](https://github.com/rory2).

This project is licensed under the **[PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)**. Personal and noncommercial use, study, and modification are welcome; commercial use, resale, or monetized hosting is prohibited without a separate commercial license from the maintainer.
