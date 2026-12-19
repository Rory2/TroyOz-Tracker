(function (root) {
  const core = root.CollectionCore;
  const store = root.CollectionStore;
  const lock = root.CollectionLock;
  const LOCK_DURATION = 5 * 60 * 1000;
  const formLabels = {
    loose: 'Loose',
    'cardboard-flip': 'Cardboard flip',
    capsule: 'Clear capsule',
    roll: 'Roll',
    tube: 'Tube',
    'assay-card': 'Assay / Card',
    'combi-strip': 'CombiBar strip',
    'combi-sheet': 'CombiBar sheet',
    'graded-holder': 'Slabbed',
    other: 'Other package'
  };
  const formCountNames = {
    loose: ['loose', 'loose'],
    'cardboard-flip': ['cardboard flip', 'cardboard flips'],
    capsule: ['capsule', 'capsules'],
    roll: ['roll', 'rolls'],
    tube: ['tube', 'tubes'],
    'assay-card': ['Assay / Card', 'Assay / Cards'],
    'combi-strip': ['CombiBar strip', 'CombiBar strips'],
    'combi-sheet': ['CombiBar sheet', 'CombiBar sheets'],
    'graded-holder': ['slab', 'slabs'],
    other: ['other package', 'other packages']
  };
  const formCountOrder = ['roll', 'tube', 'cardboard-flip', 'capsule', 'assay-card', 'combi-strip', 'combi-sheet', 'graded-holder', 'other', 'loose'];
  const CUSTOM_CLASSIFICATION = '__custom__';
  const WEIGHT_PRESETS = {
    gold: [
      ['1/1000 ozt', 0.001, 'ozt'],
      ['1/500 ozt', 0.002, 'ozt'],
      ['1/200 ozt', 0.005, 'ozt'],
      ['1/100 ozt', 0.01, 'ozt'],
      ['1/20 ozt', 0.05, 'ozt'],
      ['1/10 ozt', 0.1, 'ozt'],
      ['1/4 ozt', 0.25, 'ozt'],
      ['1/2 ozt', 0.5, 'ozt'],
      ['1 ozt', 1, 'ozt'],
      ['1 g', 1, 'g'],
      ['2.5 g', 2.5, 'g'],
      ['5 g', 5, 'g'],
      ['10 g', 10, 'g'],
      ['20 g', 20, 'g']
    ],
    silver: [
      ['1/10 ozt', 0.1, 'ozt'],
      ['1/4 ozt', 0.25, 'ozt'],
      ['1/2 ozt', 0.5, 'ozt'],
      ['1 ozt', 1, 'ozt'],
      ['2 ozt', 2, 'ozt'],
      ['5 ozt', 5, 'ozt'],
      ['10 ozt', 10, 'ozt'],
      ['100 g', 100, 'g'],
      ['250 g', 250, 'g'],
      ['500 g', 500, 'g'],
      ['1 kg', 1000, 'g']
    ]
  };
  let entries = [];
  let batches = [];
  let pendingBasket = [];
  let importedBackup = null;
  let ratioBasis = 'melt';
  let valuationRows = new Map();
  let collectionFilter = null;
  let categoryExpanded = false;
  let worker = null;
  let detailTransition = null;
  let thumbnailObserver = null;
  let thumbnailGeneration = 0;
  let historySession = null;
  let historyView = null;
  let ignoreHistoryPop = false;
  let navigationGeneration = 0;
  let requestId = 0;
  let lockEnabled = false;
  let lockStateError = null;
  let unlockedUntil = 0;
  let lockTimer = null;
  let savedView = null;
  let deferredView = null;
  let pendingOpen = null;
  let authenticating = false;
  try {
    lockEnabled = !!lock.saved();
  } catch (error) {
    lockStateError = error;
  }
  const pendingRequests = new Map();
  const BACKUP_REMINDER_KEY = 'bb_vault_photo_backup_reminder';
  const BACKUP_REMINDER_INTERVAL = 7 * 24 * 60 * 60 * 1000;
  const MAX_BACKUP_SIZE = 250 * 1024 * 1024;
  let backupReminder;
  let backupReminderError = false;

  function getBackupReminder() {
    try {
      const saved = root.localStorage.getItem(BACKUP_REMINDER_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed && (typeof parsed !== 'object' || Array.isArray(parsed))) throw new Error('Invalid reminder settings.');
      backupReminder = parsed || { enabled: false, dirty: false, lastExportStarted: 0, snoozedUntil: 0, change: 0 };
    } catch (error) {
      console.error('Could not read Vault backup reminder:', error);
      backupReminderError = true;
      backupReminder = backupReminder || { enabled: false, dirty: false, lastExportStarted: 0, snoozedUntil: 0, change: 0 };
    }
    return backupReminder;
  }

  function saveBackupReminder() {
    try { root.localStorage.setItem(BACKUP_REMINDER_KEY, JSON.stringify(backupReminder)); }
    catch (error) {
      console.error('Could not save Vault backup reminder:', error);
      backupReminderError = true;
    }
  }

  function noteVaultChange(hasPhotos) {
    const state = getBackupReminder();
    if (hasPhotos && !state.enabled) {
      state.enabled = true;
      state.lastExportStarted = 0;
      state.snoozedUntil = 0;
    }
    if (state.enabled) {
      state.dirty = true;
      state.change = (Number.isSafeInteger(state.change) ? state.change : 0) + 1;
    }
    saveBackupReminder();
  }

  function noteExportStarted(changeAtStart) {
    const state = getBackupReminder();
    if (state.change === changeAtStart) {
      state.dirty = false;
      state.lastExportStarted = Date.now();
      state.snoozedUntil = 0;
    }
    saveBackupReminder();
  }

  function backupReminderMarkup() {
    const state = getBackupReminder();
    if (backupReminderError) return '<div class="pc-note" role="status">Backup reminders are unavailable. Export your Vault regularly.</div>';
    if (!state.enabled || !state.dirty || Date.now() < state.snoozedUntil ||
        (state.lastExportStarted && Date.now() - state.lastExportStarted < BACKUP_REMINDER_INTERVAL)) return '';
    return `<div class="pc-backup-reminder"><p>Protect your Vault and photos: export a backup and confirm it is saved somewhere safe.</p>
      <div class="pc-actions"><button type="button" data-pc-action="export">Export backup</button><button type="button" data-pc-action="snooze-export">Remind me later</button></div></div>`;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
  }

  function currency(value) {
    return core.formatCurrency(value);
  }

  function detailWeight(ozt, preferredUnit) {
    const gramsValue = ozt / core.weightToOzt(1, 'g');
    const grams = gramsValue > 0 && gramsValue < 0.00005 ? '<0.0001' : gramsValue.toLocaleString('en-US', { maximumFractionDigits: 4 });
    const ounces = ozt > 0 && ozt < 0.00005 ? '<0.0001' : ozt.toFixed(4);
    const gramsFirst = preferredUnit ? preferredUnit === 'g' : ozt < 1;
    return gramsFirst ? `${grams} g · ${ounces} ozt` : `${ounces} ozt · ${grams} g`;
  }

  function editableNumber(value) {
    return value !== 0 && Math.abs(value) < 0.00005 ? value.toExponential(3) : String(Number(value.toFixed(4)));
  }

  function numericField(name, label, value, min, placeholder = '') {
    const display = value === '' ? '' : editableNumber(value);
    const saved = value === '' ? '' : ` data-pc-raw-number="${escapeHtml(value)}" data-pc-display-number="${escapeHtml(display)}"`;
    return `<label class="pc-field">${escapeHtml(label)}<input name="${name}" type="number" min="${min}" step="any" inputmode="decimal" value="${escapeHtml(display)}"${placeholder ? ` placeholder="${escapeHtml(placeholder)}"` : ''}${saved}></label>`;
  }

  function detailPercent(value) {
    if (value !== 0 && Math.abs(value) < 0.00005) return value < 0 ? '> -0.0001%' : '< 0.0001%';
    return `${editableNumber(value)}%`;
  }

  function preferredWeightUnit(entry) {
    const hint = [entry.name, entry.type, entry.variant].filter(Boolean).join(' ')
      .match(/\d\s*(?:kg|kilograms?|g(?:rams?)?)\b|\b(?:kilograms?|grams?|ozt?|troy ounces?|ounces?)\b/i);
    if (hint) return /^(?:\d\s*)?(?:kg|kilograms?|g(?:rams?)?)$/i.test(hint[0]) ? 'g' : 'ozt';
    return /\b(?:gram|metric|kilogram)/i.test(entry.category) ? 'g' : 'ozt';
  }

  function retailText(low, high, manual = false) {
    if (low == null || high == null) return 'Not recorded';
    const format = manual ? currency : core.formatRetailEstimate;
    const first = format(low);
    const last = format(high);
    return first === last ? first : `${first} – ${last}`;
  }

  function profitClass(retail, cost, complete) {
    if (!complete || retail == null) return 'is-neutral';
    return retail > cost ? 'is-ahead' : retail < cost ? 'is-behind' : 'is-neutral';
  }

  function categoryValues(node) {
    const complete = node.retailEntries === node.entries && node.entries > 0;
    const amount = node.automaticRetailEntries ? core.formatRetailEstimate(node.retailValue) : currency(node.retailValue);
    const retail = node.retailEntries ? `${complete ? '' : 'Partial '}${amount}` : '—';
    const retailLabel = !node.retailEntries ? 'estimated retail unavailable' : `${complete ? '' : 'partial '}estimated retail ${amount}`;
    return `<span class="pc-category-value" aria-label="Melt ${currency(node.melt)}, paid ${currency(node.cost)}, ${retailLabel}">
      <span class="pc-category-melt">${currency(node.melt)}</span>
      <span class="pc-category-paid">${currency(node.cost)}</span>
      <span class="pc-entry-retail ${profitClass(node.retailValue, node.cost, complete)}">${retail}</span>
    </span>`;
  }

  function moneyInputValue(value) {
    return value == null || value === '' ? '' : currency(Number(value));
  }

  function parsedMoneyInput(raw) {
    const text = String(raw || '').trim();
    if (!/^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?$|^\$?\.\d+$/.test(text)) return null;
    const value = Number(text.replace(/[$,]/g, ''));
    return Number.isFinite(value) && value >= 0 ? value : null;
  }

  function moneyField(name, label, value, labelAttribute) {
    const rawValue = value == null || value === '' ? '' : String(value);
    const labelMarkup = labelAttribute ? `<span ${labelAttribute}>${escapeHtml(label)}</span>` : escapeHtml(label);
    return `<label class="pc-field">${labelMarkup}<input name="${name}" type="text" inputmode="decimal" value="${escapeHtml(moneyInputValue(value))}" data-pc-money${rawValue ? ` data-pc-raw-value="${escapeHtml(rawValue)}"` : ''}></label>`;
  }

  function finenessLabel(value) {
    const preset = core.FINENESS_PRESETS.find((item) => item[1] === value);
    return value == null ? '' : preset ? preset[0] : String(value).replace(/^0\./, '.');
  }

  function makeId(prefix) {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return `${prefix}-${root.crypto.randomUUID()}`;
    if (root.crypto && typeof root.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      root.crypto.getRandomValues(bytes);
      return `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
    }
    throw new Error('Secure ID generation is unavailable in this browser.');
  }

  function ensureWorker() {
    if (!root.Worker) throw new Error('Web Workers are unavailable; Vault valuation cannot run.');
    if (worker) return worker;
    worker = new root.Worker('./collection-worker.js');
    worker.addEventListener('message', (event) => {
      const request = pendingRequests.get(event.data && event.data.requestId);
      if (!request) return;
      pendingRequests.delete(event.data.requestId);
      if (event.data.error) request.reject(new Error(event.data.error));
      else request.resolve(event.data.result);
    });
    worker.addEventListener('error', (event) => {
      const error = new Error(event.message || 'The Vault valuation worker could not start. Check that the app is available and retry; your saved Vault has not been changed.');
      pendingRequests.forEach((request) => request.reject(error));
      pendingRequests.clear();
      worker.terminate();
      worker = null;
    });
    return worker;
  }

  function calculateInWorker() {
    const activeWorker = ensureWorker();
    const id = ++requestId;
    return new Promise((resolve, reject) => {
      pendingRequests.set(id, { resolve, reject });
      activeWorker.postMessage({
        requestId: id,
        entries,
        spots: root.getCollectionSpotSnapshot()
      });
    });
  }

  function show(title, badge, html) {
    if (lockEnabled && Date.now() >= unlockedUntil) {
      deferredView = { title, badge, html };
      lockCollection();
      return;
    }
    if (detailTransition) {
      detailTransition.cancel();
      detailTransition = null;
    }
    const modal = document.getElementById('lpm');
    const collectionTitle = title === 'Vault';
    const shapeIcons = collectionTitle && badge !== 'Loading' && badge !== 'Storage error'
      ? ['silver', 'gold'].map((metal) => {
        const shapes = ['round', 'bar'].filter((shape) => entries.some((entry) =>
          entry.metal === metal && root.getCollectionItemShapes(entry).includes(shape)));
        return shapes.length ? `<span class="pc-item-icons ${metal === 'gold' ? 'is-au' : 'is-ag'}">${root.renderCollectionShapes(shapes)}</span>` : '';
      }).join('') : '';
    const heading = collectionTitle
      ? `<span class="pc-item-heading"><span class="pc-item-icons pc-collection-icons" aria-hidden="true"><svg class="pc-person-icon" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="4.5" r="3"></circle><path d="M2 14c0-3.1 2.7-5 6-5s6 1.9 6 5v1H2z"></path></svg>${shapeIcons}</span><span>Vault</span></span>`
      : title;
    const changingView = !modal.classList.contains('op') || !modal.classList.contains('pc-chrome')
      || document.getElementById('mtt').innerHTML !== heading;
    const leavingDetail = !!modalContent.querySelector('[data-pc-detail]');
    root.shwM(heading, badge, html);
    modal.classList.add('pc-chrome');
    document.documentElement.classList.add('pc-open');
    const modalCard = document.querySelector('#lpm .mcrd');
    if (changingView) modalCard.scrollTop = 0;
    modalCard.classList.toggle('pc-modal', collectionTitle);
    startEntryThumbnails();
    if ((changingView || leavingDetail) && modalContent.animate && !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      detailTransition = modalContent.animate(
        [{ opacity: 0.9, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 180, easing: 'ease-out' }
      );
    }
  }

  function errorHtml(error) {
    return `<div class="pc-error" role="alert">${escapeHtml(error && error.message ? error.message : error)}</div>`;
  }

  function lockScreen(message) {
    root.shwM('Vault', 'Locked', `<div class="pc-lock"><p class="pc-note">Unlock with your device passkey to view your Vault.</p>
      ${message ? errorHtml(message) : ''}
      <div class="pc-actions"><button type="button" data-pc-action="unlock">Unlock Vault</button></div></div>`);
    document.getElementById('lpm').classList.add('pc-chrome');
    document.documentElement.classList.add('pc-open');
  }

  function lockCollection() {
    clearTimeout(lockTimer);
    lockTimer = null;
    unlockedUntil = 0;
    stopEntryThumbnails();
    const modal = document.getElementById('lpm');
    if (modal.classList.contains('op') && modal.classList.contains('pc-chrome') && !modalContent.querySelector('.pc-lock')) {
      const content = document.createDocumentFragment();
      while (modalContent.firstChild) content.appendChild(modalContent.firstChild);
      savedView = {
        content,
        title: document.getElementById('mtt').innerHTML,
        badge: document.getElementById('mbdg').innerText,
        actions: document.getElementById('mhactions').innerHTML,
        scrollTop: modal.querySelector('.mcrd').scrollTop,
        collection: modal.querySelector('.mcrd').classList.contains('pc-modal')
      };
      lockScreen();
    }
  }

  function startLockSession() {
    clearTimeout(lockTimer);
    unlockedUntil = Date.now() + LOCK_DURATION;
    lockTimer = setTimeout(lockCollection, LOCK_DURATION);
  }

  function requireCollectionUnlock(action) {
    if (lockStateError) {
      root.shwM('Vault', 'Passkey error', `${errorHtml(lockStateError)}<p class="pc-note">The Vault has not been changed.</p>`);
      return true;
    }
    if (!lockEnabled || Date.now() < unlockedUntil) return false;
    pendingOpen = action;
    lockScreen();
    unlockCollection().catch((error) => lockScreen(error));
    return true;
  }

  async function unlockCollection() {
    if (authenticating) return;
    authenticating = true;
    try {
      await lock.verify();
    } catch (error) {
      lockScreen(error);
      return;
    } finally {
      authenticating = false;
    }
    startLockSession();
    if (deferredView) {
      const view = deferredView;
      deferredView = null;
      savedView = null;
      show(view.title, view.badge, view.html);
      syncCategoryOrder();
    } else if (savedView) {
      const view = savedView;
      savedView = null;
      root.shwM(view.title, view.badge, '');
      modalContent.appendChild(view.content);
      document.getElementById('mhactions').innerHTML = view.actions;
      const modal = document.getElementById('lpm');
      modal.classList.add('pc-chrome');
      document.documentElement.classList.add('pc-open');
      modal.querySelector('.mcrd').classList.toggle('pc-modal', view.collection);
      modal.querySelector('.mcrd').scrollTop = view.scrollTop;
      startEntryThumbnails();
    } else if (pendingOpen === 'record') {
      pendingOpen = null;
      await root.openPurchaseRecording();
    } else {
      pendingOpen = null;
      await openPersonalCollection();
    }
  }

  async function loadCollection() {
    const result = await store.getAll();
    entries = result.entries.map((entry) => core.validateEntry(entry));
    batches = result.batches;
  }

  function formName(form) {
    return formLabels[form] || 'Other';
  }

  function formCountSummary(formCounts) {
    return formCountOrder
      .filter((form) => formCounts[form] > 0)
      .map((form) => {
        const count = formCounts[form];
        const names = formCountNames[form];
        return `${count.toLocaleString('en-US')} ${count === 1 ? names[0] : names[1]}`;
      })
      .join(' - ');
  }

  function formQuantity(entry) {
    const count = entry.quantity.toLocaleString('en-US');
    if (entry.form === 'loose') return `${count} loose ${entry.quantity === 1 ? 'piece' : 'pieces'}`;
    const names = formCountNames[entry.form];
    const form = entry.quantity === 1 ? names[0] : names[1];
    if (entry.unitsPerPackage === 1) return `${count} ${form}`;
    const pieces = entry.unitsPerPackage.toLocaleString('en-US');
    return `${count} ${form} of ${pieces} pieces${entry.quantity === 1 ? '' : ' each'}`;
  }

  function entryCard(entry) {
    const row = valuationRows.get(entry.id);
    const cost = row ? row.cost : entry.purchaseCostPerUnit * entry.quantity;
    const retailValue = row ? row.retailValue : (entry.collectorValuePerUnit == null ? null : entry.collectorValuePerUnit * entry.quantity);
    const retail = row ? retailText(row.retailLow, row.retailHigh, row.retailSource === 'manual') : retailText(retailValue, retailValue, true);
    const retailStatus = profitClass(retailValue, cost, !!row);
    const quantity = entry.quantity === 1 ? '' : `${entry.quantity} × `;
    const packageLabel = entry.form === 'loose' ? 'loose' : entry.form === 'assay-card' ? formName(entry.form) : formName(entry.form).toLowerCase();
    const packageCount = entry.unitsPerPackage > 1 ? ` · ${entry.unitsPerPackage} pieces each` : '';
    const individual = [entry.issuer, entry.serial ? `Serial: ${entry.serial}` : '', entry.toning].filter(Boolean).join(' · ');
    const metalClass = core.matchesCollectionFilter(entry, { metal: 'other' }) ? 'is-other' : entry.metal === 'gold' ? 'is-au' : 'is-ag';
    return `<button type="button" class="pc-entry ${metalClass}" data-pc-action="entry" data-id="${escapeHtml(entry.id)}">
      <img class="pc-entry-thumbnail" data-pc-thumbnail alt="" hidden>
      <span class="pc-entry-main">
        <span class="pc-entry-head"><span class="pc-item-icons ${metalClass}" data-pc-entry-icons aria-hidden="true">${root.renderCollectionShapes(root.getCollectionItemShapes(entry))}</span><b>${escapeHtml(entry.name)}</b></span>
        <span class="pc-entry-meta">${escapeHtml(`${quantity}${packageLabel}${packageCount}${individual ? ` · ${individual}` : ''}`)}</span>
      </span>
      <span class="pc-entry-values" aria-label="Melt ${row ? currency(row.melt) : 'unavailable'}, cost ${currency(cost)}, estimated retail ${retail}">
        <span class="pc-entry-melt">${row ? currency(row.melt) : ''}</span>
        <span class="pc-entry-cost">${currency(cost)}</span>
        <span class="pc-entry-retail ${retailStatus}">${retailValue == null ? '—' : retail}</span>
      </span>
    </button>`;
  }

  function summaryMarkup(result) {
    const totals = result.totals;
    const itemCount = result.combined.entries;
    const valuedCount = result.combined.retailEntries;
    return `<div class="pc-summary">
      <div class="pc-summary-item is-ag"><span>Silver melt</span><b>${currency(totals.silver.melt)}</b><small>${totals.silver.fineOzt.toFixed(4)} ozt</small></div>
      <div class="pc-summary-item is-au"><span>Gold melt</span><b>${currency(totals.gold.melt)}</b><small>${totals.gold.fineOzt.toFixed(4)} ozt</small></div>
      <div class="pc-summary-item"><span>Total cost</span><b>${currency(result.combined.cost)}</b><small>${itemCount.toLocaleString('en-US')} ${itemCount === 1 ? 'Item' : 'Items'} Total</small></div>
      <div class="pc-summary-item${valuedCount ? '' : ' is-unvalued'}"><span>Est. Retail</span><b>${valuedCount ? retailText(result.combined.retailLow, result.combined.retailHigh, !result.combined.automaticRetailEntries) : '—'}</b><small>${valuedCount.toLocaleString('en-US')} With Values</small></div>
    </div>`;
  }

  function filterAttributes(filter, level) {
    return `data-pc-filter-level="${level}" data-pc-filter-metal="${escapeHtml(filter.metal)}"${filter.category == null ? '' : ` data-pc-filter-category="${escapeHtml(filter.category)}"`}${filter.type == null ? '' : ` data-pc-filter-type="${escapeHtml(filter.type)}"`}${filter.hasVariant ? ` data-pc-filter-has-variant="true" data-pc-filter-variant="${escapeHtml(filter.variant)}"` : ''}`;
  }

  function filterMatches(left, right) {
    return !!left && !!right &&
      left.metal === right.metal &&
      (left.category || null) === (right.category || null) &&
      (left.type || null) === (right.type || null) &&
      !!left.hasVariant === !!right.hasVariant &&
      (!left.hasVariant || (left.variant || '') === (right.variant || ''));
  }

  function shapeFilterKey(filter) {
    return JSON.stringify([filter.metal, filter.category || null, filter.type || null, filter.hasVariant ? filter.variant || '' : null]);
  }

  function categoryShapeIndex() {
    const index = new Map();
    entries.forEach((entry) => {
      const metal = core.matchesCollectionFilter(entry, { metal: 'other' }) ? 'other' : entry.metal;
      const category = core.canonicalCategory(entry.category.trim(), entry.metal) || 'Uncategorized';
      const type = entry.type.trim() || entry.name.trim() || 'Unnamed holding';
      const variant = entry.variant.trim();
      const shapes = root.getCollectionItemShapes(entry);
      [
        { metal }, { metal, category }, { metal, category, type },
        { metal, category, type, hasVariant: true, variant }
      ].forEach((filter) => {
        const key = shapeFilterKey(filter);
        if (!index.has(key)) index.set(key, new Set());
        shapes.forEach((shape) => index.get(key).add(shape));
      });
    });
    return index;
  }

  function categoryShapeIcons(index, filter) {
    const available = index.get(shapeFilterKey(filter));
    if (!available) return '';
    const shapes = ['round', 'bar'].filter((shape) => available.has(shape));
    const metalClass = filter.metal === 'gold' ? 'is-au' : filter.metal === 'other' ? 'is-other' : 'is-ag';
    return `<span class="pc-item-icons pc-category-icons ${metalClass}" aria-hidden="true">${root.renderCollectionShapes(shapes)}</span>`;
  }

  function breakdownNodeMarkup(node, level, metal, category, type, shapeIndex) {
    const counts = formCountSummary(node.formCounts);
    const weight = node.fineOzt > 0 && node.fineOzt < 0.00005 ? '<0.0001' : node.fineOzt.toFixed(4);
    const value = categoryValues(node);
    const label = escapeHtml(level === 0 ? core.displayCategory(node.label, metal) : node.label);
    const filter = {
      metal,
      category: level === 0 ? node.label : category,
      type: level === 1 ? node.label : type,
      hasVariant: level === 2,
      variant: level === 2 && !node.unclassified ? node.label : ''
    };
    const name = `<span class="pc-category-name">${categoryShapeIcons(shapeIndex, filter)}<span class="pc-category-text"><span class="pc-category-label">${label}</span><small>${escapeHtml(`${counts} · ${weight} ozt fine`)}</small></span></span>`;
    const filterLevel = level === 0 ? 'category' : level === 1 ? 'type' : 'variant';
    const selected = filterMatches(collectionFilter, filter);
    const filterAttrs = filterAttributes(filter, filterLevel);
    const selectionClass = selected ? ' is-selected' : '';
    if (!node.children.length) {
      return `<button type="button" class="pc-category-row pc-category-select is-leaf is-level-${level}${selectionClass}" ${filterAttrs} aria-pressed="${selected}">${name}${value}</button>`;
    }
    const panelId = `pc-breakdown-${++breakdownPanelId}`;
    return `<div class="pc-breakdown-node is-level-${level}">
      <div class="pc-category-line">
        <button type="button" class="pc-category-row pc-category-select${selectionClass}" ${filterAttrs} aria-pressed="${selected}">
          ${name}${value}
        </button>
        <button type="button" class="pc-category-toggle" data-pc-breakdown-toggle data-pc-breakdown-label="${label}" aria-expanded="false" aria-controls="${panelId}" aria-label="Expand ${label}">
          <span class="pc-category-caret" aria-hidden="true">›</span>
        </button>
      </div>
      <div class="pc-category-children" id="${panelId}" hidden>${node.children.map((child) => breakdownNodeMarkup(child, level + 1, metal, filter.category, filter.type, shapeIndex)).join('')}</div>
    </div>`;
  }

  let breakdownPanelId = 0;
  let ratioHoldTimer = null;
  let ratioHoldStart = null;
  let ratioHoldFired = false;

  function ratioValue(result, metal) {
    if (ratioBasis === 'fineOzt') return result.totals[metal].fineOzt;
    if (ratioBasis === 'retail') return result.totals[metal].retailValue;
    if (ratioBasis === 'pieces') return result.totals[metal].pieces;
    return result.totals[metal].melt;
  }

  function ratioMarkup(result) {
    const silver = ratioValue(result, 'silver');
    const gold = ratioValue(result, 'gold');
    const total = silver + gold;
    const silverPercent = total > 0 ? silver / total * 100 : 0;
    const goldPercent = total > 0 ? 100 - silverPercent : 0;
    const ratioLabel = ratioBasis === 'fineOzt' ? 'Fine metal weight' :
      ratioBasis === 'retail' ? 'Retail midpoint' :
        ratioBasis === 'pieces' ? 'Owned piece count' : 'Current melt value';
    const ratioOptions = [
      ['melt', 'Current melt value'],
      ['fineOzt', 'Fine metal weight'],
      ['retail', 'Retail midpoint'],
      ['pieces', 'Owned piece count']
    ];
    return `<div class="pc-ratio">
      <button type="button" class="pc-ratio-trigger" data-pc-ratio-trigger aria-expanded="false" aria-controls="pc-ratio-options" aria-label="Change Vault ratio, currently ${escapeHtml(ratioLabel)}">
        <span class="pc-ratio-heading"><span>${escapeHtml(ratioLabel)}</span><span class="pc-ratio-caret" aria-hidden="true">⌄</span></span>
        <span class="pc-ratio-labels"><span>Silver ${silverPercent.toFixed(1)}%</span><span>Gold ${goldPercent.toFixed(1)}%</span></span>
        <span class="pc-ratio-bar" aria-hidden="true">
        <span class="pc-ratio-silver" style="width:${silverPercent.toFixed(2)}%"></span><span class="pc-ratio-gold" style="width:${goldPercent.toFixed(2)}%"></span>
        </span>
      </button>
      <div class="pc-ratio-options" id="pc-ratio-options" role="group" aria-label="Vault ratio options" hidden>
        ${ratioOptions.map(([value, label]) => `<button type="button" class="pc-ratio-option" data-pc-ratio-option="${value}" aria-pressed="${value === ratioBasis}">${escapeHtml(label)}</button>`).join('')}
      </div>
    </div>`;
  }

  function categoryMarkup(result) {
    const breakdown = result.breakdown;
    const shapeIndex = categoryShapeIndex();
    const marketStatus = profitClass(result.combined.retailValue, result.combined.cost,
      result.combined.entries > 0 && result.combined.retailEntries === result.combined.entries);
    const categoryColumn = (metal, label) => {
      const rows = breakdown[metal];
      const selected = collectionFilter && collectionFilter.metal === metal;
      const metalFilter = { metal, category: null, type: null, hasVariant: false, variant: '' };
      return `<section class="pc-category-column is-${metal}${selected ? ' is-active' : ''}${collectionFilter && !selected ? ' is-inactive' : ''}">
        <button type="button" class="pc-category-metal${filterMatches(collectionFilter, metalFilter) ? ' is-selected' : ''}" ${filterAttributes(metalFilter, 'metal')} aria-pressed="${filterMatches(collectionFilter, metalFilter)}">
          <span class="pc-category-metal-name">${categoryShapeIcons(shapeIndex, metalFilter)}<span>${label}</span></span>${categoryValues(result.totals[metal])}
        </button>
        <div class="pc-category-items">${rows.length
          ? rows.map((row) => breakdownNodeMarkup(row, 0, metal, null, null, shapeIndex)).join('')
          : '<div class="pc-category-empty">No holdings</div>'}</div>
      </section>`;
    };
    const expanded = categoryExpanded;
    return `<section class="pc-category-list${collectionFilter ? ' has-selection' : ''}">
      <button type="button" class="pc-category-heading" data-pc-category-toggle aria-expanded="${expanded}" aria-controls="pc-category-panel">
        <span>Category totals</span><span class="pc-category-legend"><span>Melt</span> / <span>Cost</span> / <span class="pc-entry-retail ${marketStatus}">Mkt</span></span><span class="pc-category-heading-caret" aria-hidden="true">⌄</span>
      </button>
      <div class="pc-category-panel" id="pc-category-panel"${expanded ? '' : ' hidden'}>
        <div class="pc-category-columns">${categoryColumn('silver', 'Silver')}${categoryColumn('gold', 'Gold')}${result.totals.other.entries ? categoryColumn('other', 'Other') : ''}</div>
      </div>
    </section>`;
  }

  async function renderOverview(fromHistory = false, generation = null) {
    if (!fromHistory) generation = ++navigationGeneration;
    await loadCollection();
    if (generation !== null && generation !== navigationGeneration) return;
    let result;
    try {
      result = await calculateInWorker();
    } catch (error) {
      if (generation !== null && generation !== navigationGeneration) return;
      valuationRows = new Map();
      show('Vault', 'Valuation unavailable', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="retry">Retry valuation</button></div>${entryResultsMarkup()}`);
      if (!fromHistory) leaveItemHistory();
      return;
    }
    if (generation !== null && generation !== navigationGeneration) return;
    valuationRows = new Map(result.rows.map((row) => [row.id, row]));
    breakdownPanelId = 0;
    show('Vault', `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}`, `${summaryMarkup(result)}${backupReminderMarkup()}
      ${ratioMarkup(result)}${categoryMarkup(result)}${entryResultsMarkup()}
      <div class="pc-actions"><button type="button" data-pc-action="add-custom">Add custom item</button></div>
      <input class="pc-file" type="file" accept="application/json,.json" data-pc-import>
      <p class="pc-note">Retail prices can vary widely. Market estimates use spot-based multipliers informed by observed premiums. They are not appraisals or resale guarantees; some are below melt. Choose the correct category, type, variant, weight and condition; gold assay bars require Original packaging. Manual values override estimates; totals exclude unvalued items. Ratios exclude Other; retail uses range midpoints. Melt is precious-metal value at the last available spot. Checked basket lines are removed after they are saved.</p>
      <div class="pc-backup-actions"><button type="button" data-pc-action="select-import">Import</button><button type="button" data-pc-action="export">Export</button></div>
      <div class="pc-actions"><button type="button" data-pc-action="${lockEnabled ? 'disable-lock' : 'enable-lock'}">${lockEnabled ? 'Disable device lock' : 'Enable device lock'}</button></div>
      <p class="pc-note">Device lock uses a passkey and does not encrypt the Vault. Export a backup before enabling it.</p><div data-pc-lock-status role="status"></div>`);
    syncCategoryOrder();
    if (!fromHistory) leaveItemHistory();
  }

  function entryListMarkup() {
    if (!collectionFilter) return '';
    const filteredEntries = entries.filter((entry) => entryMatchesFilter(entry, collectionFilter));
    const orderedEntries = filteredEntries.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totals = orderedEntries.reduce((sum, entry) => {
      const row = valuationRows.get(entry.id);
      sum.cost += row ? row.cost : entry.purchaseCostPerUnit * entry.quantity;
      if (row) {
        sum.melt += row.melt;
        sum.valuedEntries += 1;
      }
      if (row && row.retailValue != null) {
        sum.retailEntries += 1;
        sum.retailValue += row.retailValue;
      }
      return sum;
    }, { melt: 0, cost: 0, retailValue: 0, valuedEntries: 0, retailEntries: 0 });
    const retailStatus = profitClass(totals.retailValue, totals.cost, totals.retailEntries === orderedEntries.length && orderedEntries.length > 0);
    const labelParts = [
      collectionFilter.metal === 'gold' ? 'Gold' : collectionFilter.metal === 'other' ? 'Other' : 'Silver',
      core.displayCategory(collectionFilter.category, collectionFilter.metal),
      collectionFilter.type,
      collectionFilter.hasVariant ? (collectionFilter.variant || 'Unspecified variant') : null
    ].filter(Boolean);
    return `<section class="pc-entry-list ${collectionFilter.metal === 'other' ? 'is-other' : collectionFilter.metal === 'gold' ? 'is-au' : 'is-ag'}">
      <div class="pc-entry-list-heading">
        <h3>Owned items</h3>
        <div class="pc-entry-grid-header" aria-hidden="true"><span class="pc-entry-melt">MELT</span><span>/</span><span class="pc-entry-cost">COST</span><span>/</span><span class="pc-entry-retail ${retailStatus}">RETAIL</span></div>
      </div>
      <div class="pc-entry-filter-info"><span>${escapeHtml(labelParts.join(' › '))} · ${filteredEntries.length} ${filteredEntries.length === 1 ? 'holding' : 'holdings'}</span><button type="button" data-pc-action="clear-filter">Clear filter</button></div>
      <p class="pc-error" data-pc-thumbnail-error role="status" hidden></p>
      ${orderedEntries.length ? orderedEntries.map(entryCard).join('') : '<div class="pc-empty">No holdings match this selection.</div>'}
    </section>`;
  }

  function entryResultsMarkup() {
    return `<div data-pc-entry-results>${entryListMarkup()}</div>`;
  }

  function stopEntryThumbnails() {
    thumbnailGeneration++;
    if (thumbnailObserver) thumbnailObserver.disconnect();
    thumbnailObserver = null;
  }

  function reportThumbnailError(card, generation, error) {
    if (generation !== thumbnailGeneration || !card.isConnected) return;
    console.error('Could not load Vault thumbnail:', error);
    const message = card.closest('[data-pc-entry-results]').querySelector('[data-pc-thumbnail-error]');
    message.textContent = `Some photos could not be loaded: ${error.message || error}`;
    message.hidden = false;
  }

  async function loadEntryThumbnail(card, generation) {
    const image = card.querySelector('[data-pc-thumbnail]');
    if (!image || image.hasAttribute('src')) return;
    try {
      const photos = await store.getPhotos(card.dataset.id);
      if (generation !== thumbnailGeneration || !card.isConnected) return;
      if (lockEnabled && Date.now() >= unlockedUntil) {
        lockCollection();
        return;
      }
      const photo = photos.find((item) => item.side === 'front') || photos.find((item) => item.side === 'back');
      if (photo) {
        const icons = card.querySelector('[data-pc-entry-icons]');
        image.onerror = () => {
          image.hidden = true;
          if (icons) icons.hidden = false;
          reportThumbnailError(card, generation, new Error('The saved photo could not be displayed.'));
        };
        image.src = photo.data;
        image.hidden = false;
        if (icons) icons.hidden = true;
      }
    } catch (error) {
      reportThumbnailError(card, generation, error);
    }
  }

  function startEntryThumbnails() {
    stopEntryThumbnails();
    const results = modalContent.querySelector('[data-pc-entry-results]');
    if (!results) return;
    const cards = results.querySelectorAll('.pc-entry');
    const generation = thumbnailGeneration;
    if (root.IntersectionObserver) {
      const observer = new root.IntersectionObserver((changes) => {
        changes.forEach((change) => {
          if (!change.isIntersecting) return;
          observer.unobserve(change.target);
          loadEntryThumbnail(change.target, generation);
        });
      }, { root: document.querySelector('#lpm .mcrd'), rootMargin: '100px' });
      thumbnailObserver = observer;
      cards.forEach((card) => observer.observe(card));
    } else {
      (async () => {
        for (const card of cards) {
          if (generation !== thumbnailGeneration) break;
          await loadEntryThumbnail(card, generation);
        }
      })();
    }
  }

  function entryMatchesFilter(entry, filter) {
    return core.matchesCollectionFilter(entry, filter);
  }

  function selectedFilterFromButton(button) {
    const hasCategory = button.hasAttribute('data-pc-filter-category');
    const hasType = button.hasAttribute('data-pc-filter-type');
    const hasVariant = button.dataset.pcFilterHasVariant === 'true';
    return {
      metal: button.dataset.pcFilterMetal,
      category: hasCategory ? button.dataset.pcFilterCategory : null,
      type: hasType ? button.dataset.pcFilterType : null,
      hasVariant,
      variant: hasVariant ? button.dataset.pcFilterVariant || '' : ''
    };
  }

  function syncCategoryOrder() {
    const columns = document.querySelector('.pc-category-columns');
    if (!columns) return;
    const silver = columns.querySelector('.pc-category-column.is-silver');
    const gold = columns.querySelector('.pc-category-column.is-gold');
    if (!silver || !gold) return;
    const goldFirst = collectionFilter && collectionFilter.metal === 'silver';
    const first = goldFirst ? gold : silver;
    if (columns.firstElementChild === first) return;
    const focused = document.activeElement;
    const restoreFocus = first.contains(focused);
    columns.insertBefore(first, columns.firstElementChild);
    if (restoreFocus) focused.focus({ preventScroll: true });
  }

  function updateCollectionFilterView() {
    document.querySelectorAll('[data-pc-filter-level]').forEach((button) => {
      const selected = filterMatches(collectionFilter, selectedFilterFromButton(button));
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('.pc-category-column').forEach((column) => {
      const selected = !!collectionFilter && column.classList.contains(`is-${collectionFilter.metal}`);
      column.classList.toggle('is-active', selected);
      column.classList.toggle('is-inactive', !!collectionFilter && !selected);
    });
    const categoryList = document.querySelector('.pc-category-list');
    if (categoryList) categoryList.classList.toggle('has-selection', !!collectionFilter);
    syncCategoryOrder();
    const results = document.querySelector('[data-pc-entry-results]');
    if (results) {
      results.innerHTML = entryListMarkup();
      startEntryThumbnails();
    }
  }

  async function openPersonalCollection() {
    if (requireCollectionUnlock('collection')) return;
    collectionFilter = null;
    categoryExpanded = false;
    ratioBasis = 'melt';
    show('Vault', 'Loading', '<div class="pc-loading">Loading your local Vault…</div>');
    try {
      await renderOverview();
    } catch (error) {
      show('Vault', 'Storage error', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="retry">Try again</button></div>`);
    }
  }

  function selectedOption(value, current) {
    return value === current ? ' selected' : '';
  }

  function field(name, label, value, type, options) {
    if (options) {
      return `<label class="pc-field">${escapeHtml(label)}<select name="${name}">${options.map((option) => `<option value="${escapeHtml(option.value)}"${selectedOption(option.value, value)}>${escapeHtml(option.label)}</option>`).join('')}</select></label>`;
    }
    return `<label class="pc-field">${escapeHtml(label)}<input name="${name}" type="${type || 'text'}" value="${escapeHtml(value)}" ${type === 'number' ? 'min="0" step="any"' : ''}></label>`;
  }

  function notesField(name, value) {
    return `<label class="pc-field">Description / notes<textarea name="${name}" rows="2" maxlength="2000">${escapeHtml(value)}</textarea></label>`;
  }

  function formOptions(current) {
    return core.FORMS.map((value) => ({ value, label: formName(value) }));
  }

  function classificationValues(fieldName, metal, category, type, item, customForm) {
    category = core.canonicalCategory(category, metal);
    const related = entries.filter((entry) => entry.metal === metal && entry.category === category);
    const categories = customForm && !category ? familyOptions(metal) : [category];
    const catalogs = categories.map((family) => core.catalogClassifications(root.BB.ch2.cat, metal, family, type));
    const values = (fieldName === 'type'
      ? related.map((entry) => entry.type || entry.name)
      : related.filter((entry) => type && (entry.type || entry.name) === type).map((entry) => entry.variant))
      .concat(catalogs.flatMap((catalog) => fieldName === 'type' ? catalog.types : catalog.variants));
    if (customForm && fieldName === 'type') {
      values.push('Round', 'Bullion - Poured', 'Bullion - Stamped / Struck', 'Poured Bar', 'Struck Bar', 'CombiBar');
    }
    if (metal === 'gold' && fieldName === 'type') values.push('Raw');
    if (customForm && fieldName === 'variant' && ['Bullion - Poured', 'Bullion - Stamped / Struck'].includes(type)) {
      const barType = type === 'Bullion - Poured' ? 'Poured Bar' : 'Struck Bar';
      values.push(...familyOptions(metal).flatMap((family) => core.catalogClassifications(root.BB.ch2.cat, metal, family, barType).variants));
    }
    const itemValue = item && item[fieldName];
    if (itemValue && (fieldName === 'type' || !item.type || item.type === type)) values.push(itemValue);
    return Array.from(new Set(values.map((value) => String(value || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
  }

  function classificationField(name, label, value, index, options, replaceCustom) {
    const custom = !!value && !options.includes(value);
    const selected = custom ? CUSTOM_CLASSIFICATION : value;
    return `<label class="pc-field pc-classification-field"><span>${escapeHtml(label)}</span>
      <select data-pc-classification-select="${name}" data-pc-index="${index}" data-pc-current="${escapeHtml(selected)}"${replaceCustom && custom ? ' hidden' : ''}>
        <option value="">Choose ${escapeHtml(label.toLowerCase())}</option>
        ${options.map((option) => `<option value="${escapeHtml(option)}"${selectedOption(option, selected)}>${escapeHtml(option)}</option>`).join('')}
        <option value="${CUSTOM_CLASSIFICATION}"${selectedOption(CUSTOM_CLASSIFICATION, selected)}>Custom…</option>
      </select>
      <input name="${name}-${index}" type="text" data-pc-classification-custom="${name}" placeholder="Enter custom ${escapeHtml(label.toLowerCase())}" value="${escapeHtml(value)}"${custom ? '' : ' hidden'}>
      ${replaceCustom ? `<button type="button" class="pc-classification-reset" data-pc-action="classification-list"${custom ? '' : ' hidden'}>Choose from list</button>` : ''}
    </label>`;
  }

  function finenessField(value, index, replaceCustom) {
    const preset = value != null && core.FINENESS_PRESETS.some((option) => option[1] === value);
    const selected = value == null ? '' : preset ? String(value) : CUSTOM_CLASSIFICATION;
    return `<label class="pc-field"><span>Fineness</span>
      <select data-pc-fineness${replaceCustom && selected === CUSTOM_CLASSIFICATION ? ' hidden' : ''}>
        <option value="">Not recorded</option>
        ${core.FINENESS_PRESETS.map(([label, amount]) => `<option value="${amount}"${selectedOption(String(amount), selected)}>${escapeHtml(label)}</option>`).join('')}
        <option value="${CUSTOM_CLASSIFICATION}"${selectedOption(CUSTOM_CLASSIFICATION, selected)}>Custom fineness…</option>
      </select>
      <input name="fineness-${index}" type="number" min="0" max="1" step="any" placeholder="Decimal, e.g. .999" value="${value == null ? '' : escapeHtml(value)}"${selected === CUSTOM_CLASSIFICATION ? '' : ' hidden'}>
      ${replaceCustom ? `<button type="button" class="pc-classification-reset" data-pc-action="fineness-list"${selected === CUSTOM_CLASSIFICATION ? '' : ' hidden'}>Choose from list</button>` : ''}
    </label>`;
  }

  function retailOverrideFields(index, existing) {
    const value = (key) => existing && existing[key] != null ? existing[key] : '';
    const legacy = existing && (existing.retailLowPct != null || existing.retailHighPct != null);
    return `${moneyField(`retailFloorPerPiece-${index}`, 'Retail floor override per piece ($)', value('retailFloorPerPiece'))}
      ${legacy ? `
      ${numericField(`retailLowPct-${index}`, 'Custom low premium (%)', value('retailLowPct'), -100)}
      ${numericField(`retailHighPct-${index}`, 'Custom high premium (%)', value('retailHighPct'), -100)}` : ''}`;
  }

  function premiumField(index, existing) {
    const value = existing && existing.retailPremiumPct != null ? existing.retailPremiumPct : '';
    return numericField(`retailPremiumPct-${index}`, 'Custom premium adjustment (%)', value, -100, '0');
  }

  function retailPreview(index) {
    return `<p class="pc-weight-help pc-retail-preview" data-pc-retail-preview="${index}" aria-live="polite">Automatic estimate: awaiting item details.</p>`;
  }

  function familyOptions(metal) {
    return Array.from(new Set((root.BB.ch2.cat[metal] || []).flat().map((group) => group.g)));
  }

  function customItemForm(item, index) {
    const name = (fieldName) => `${fieldName}-${index}`;
    const presets = WEIGHT_PRESETS[item.metal] || [];
    return `<section class="pc-record-item pc-custom-item is-ag">
      <input type="hidden" name="${name('catalogItemId')}" value="">
      ${field(name('name'), 'Item name', item.name)}
      <div class="pc-custom-grid">
        <label class="pc-field"><span>Metal</span><select name="${name('metal')}" data-pc-metal>
          <option value="silver">Silver</option><option value="gold">Gold</option>
        </select></label>
        ${classificationField('type', 'Type', '', index, classificationValues('type', item.metal, '', '', item, true), true)}
        <label class="pc-field"><span>Category</span><input name="${name('category')}" list="pc-families-${index}" placeholder="Choose or enter category" data-pc-family><datalist id="pc-families-${index}">${familyOptions(item.metal).map((value) => `<option value="${escapeHtml(core.displayCategory(value, item.metal))}"></option>`).join('')}</datalist></label>
        ${classificationField('variant', 'Variant / series', '', index, [], true)}
        ${field(name('form'), 'Form', item.form, 'text', formOptions(item.form))}
        <label class="pc-field"><span data-pc-quantity-label="${index}">Loose pieces</span><input name="${name('quantity')}" type="number" min="0" step="1" value="${item.quantity}"></label>
        <label class="pc-field" data-pc-units-field hidden><span data-pc-units-label="${index}">Pieces in each package</span><input name="${name('unitsPerPackage')}" type="number" min="1" step="1" value="1" disabled data-pc-units="${index}"></label>
        <label class="pc-field" data-pc-package="${index}" hidden><span>Package / holder condition</span><select name="${name('packageCondition')}">${core.PACKAGE_CONDITIONS.map((value) => `<option value="${value}"${selectedOption(value, 'unknown')}>${value === 'intact' ? 'Original' : value[0].toUpperCase() + value.slice(1)}</option>`).join('')}</select></label>
        <label class="pc-field"><span data-pc-weight-label="${index}">Fine weight per item</span><input name="${name('weightPerPiece')}" type="number" min="0" step="any" value="${item.fineOztPerPiece}" data-pc-weight-input></label>
        ${field(name('weightUnit'), 'Weight unit', 'ozt', 'text', [{ value: 'ozt', label: 'Troy ounces (ozt)' }, { value: 'g', label: 'Grams (g)' }])}
        ${field(name('weightBasis'), 'Weight basis', 'fine', 'text', [{ value: 'fine', label: 'Fine metal content' }, { value: 'gross', label: 'Gross item weight' }])}
        ${finenessField(null, index, true)}
        <label class="pc-field pc-custom-wide"><span>Common fine-weight shortcuts</span><select data-pc-weight-preset="${index}"><option value="">Custom weight</option>${presets.map((preset, presetIndex) => `<option value="${presetIndex}">${escapeHtml(preset[0])}</option>`).join('')}</select></label>
        <small class="pc-weight-help pc-custom-wide" data-pc-weight-help="${index}">Fine weight is the pure metal content. Gross weight requires fineness and accepts up to five decimal places.</small>
        ${moneyField(name('purchaseCostPerUnit'), 'Cost per piece ($)', '', `data-pc-cost-label="${index}"`)}
        ${field(name('purchaseDate'), 'Purchase date', new Date().toISOString().slice(0, 10), 'date')}
        ${field(name('year'), 'Issue year / mintmark (optional)', '')}
        ${field(name('condition'), 'Item condition', 'Unknown', 'text', core.ITEM_CONDITIONS.map((value) => ({ value, label: value })))}
      </div>
      <details class="pc-expand" data-pc-extra="assay" data-pc-index="${index}" hidden><summary>Assay / Card details</summary><div class="pc-form-grid">
        ${field(name('assayIssuer'), 'Assay issuer', '')}${field(name('assaySerial'), 'Assay serial / number', '')}
      </div></details>
      <details class="pc-expand" data-pc-extra="grading" data-pc-index="${index}" hidden><summary>Slab details</summary><div class="pc-form-grid">
        ${field(name('gradingService'), 'Grading service', '')}${field(name('gradingGrade'), 'Grade', '')}${field(name('gradingLabelId'), 'Certification / label ID', '')}
      </div></details>
      <details class="pc-expand"><summary>Retail estimate</summary><div class="pc-form-grid">
        ${moneyField(name('collectorValuePerUnit'), 'Retail value per piece ($)', '', `data-pc-retail-label="${index}"`)}
        ${premiumField(index, null)}
        ${retailOverrideFields(index, null)}
        ${field(name('collectorValueSource'), 'Estimate source', '')}${field(name('collectorValueAsOf'), 'Estimate date', '', 'date')}
      </div>${retailPreview(index)}<p class="pc-weight-help">Automatic values follow spot; entering a retail value or floor overrides them. The signed adjustment changes the profile range. The 1 g floor is $3 per piece, even in intact sheets. Enter the issue year when known; an unknown year may receive a common-date estimate.</p></details>
      <details class="pc-expand" data-pc-individual="${index}"><summary>Issuer / serial</summary><div class="pc-form-grid">
        ${field(name('issuer'), 'Issuer', '')}${field(name('serial'), 'Serial number (one piece)', '')}
      </div><p class="pc-weight-help" data-pc-loose-help>For multiple loose pieces with different serial numbers, leave the serial field above blank and add one row per piece. Each will be saved as a separate entry with the shared details and cost per piece.</p>
        <div data-pc-individual-rows></div><div class="pc-actions"><button type="button" data-pc-action="add-individual">Add individual piece</button></div>
      </details>
      <details class="pc-expand"><summary>Notes</summary>${notesField(name('description'), '')}</details>
    </section>`;
  }

  function ownedItemForm(item, index, existing, mode) {
    if (mode === 'custom' && !existing) return customItemForm(item, index);
    const form = existing ? existing.form : item.form;
    const units = existing ? existing.unitsPerPackage : item.unitsPerPackage;
    const quantity = existing ? existing.quantity : item.quantity;
    const condition = existing ? existing.condition : 'Unknown';
    const packageCondition = existing ? existing.packageCondition : 'unknown';
    const assay = existing ? existing.assay : { issuer: '', serial: '' };
    const grading = existing ? existing.grading : { service: '', grade: '', labelId: '' };
    const fineness = existing && existing.fineness != null ? existing.fineness : item.fineness;
    const grossOztPerPiece = existing ? existing.grossOztPerPiece : item.grossOztPerPiece;
    const weightBasis = grossOztPerPiece != null && fineness != null ? 'gross' : 'fine';
    const weightPerPiece = weightBasis === 'gross' ? grossOztPerPiece : existing ? existing.fineOztPerPiece : item.fineOztPerPiece;
    const displayWeight = editableNumber(weightPerPiece);
    const family = existing ? existing.category : item.category || '';
    const type = existing ? existing.type || '' : item.type || '';
    const variant = existing ? existing.variant || '' : item.variant || '';
    const inputName = (name) => `${name}-${index}`;
    const isLoose = form === 'loose';
    const customDetails = mode === 'custom' || (!!existing && !existing.catalogItemId);
    const conditionOptions = core.ITEM_CONDITIONS.map((value) => ({ value, label: value }));
    if (condition && !core.ITEM_CONDITIONS.includes(condition)) conditionOptions.push({ value: condition, label: condition });
    const weightPresets = WEIGHT_PRESETS[item.metal] || [];
    const typeOptions = classificationValues('type', item.metal, family, '', item);
    const variantOptions = classificationValues('variant', item.metal, family, type, item);
    const familyField = `<label class="pc-field"><span>Family / category</span><input name="${inputName('category')}" value="${escapeHtml(core.displayCategory(family, item.metal))}" list="pc-families-${index}" data-pc-family><datalist id="pc-families-${index}">${familyOptions(item.metal).map((value) => `<option value="${escapeHtml(core.displayCategory(value, item.metal))}"></option>`).join('')}</datalist></label>`;
    const nameField = customDetails
      ? `<label class="pc-field"><span>Item name</span><input name="${inputName('name')}" type="text" value="${escapeHtml(item.name)}" required maxlength="200"></label>`
      : `<input type="hidden" name="${inputName('name')}" value="${escapeHtml(item.name)}">`;
    const metalField = customDetails
      ? `<label class="pc-field"><span>Metal</span><select name="${inputName('metal')}" data-pc-metal>
        <option value="silver"${selectedOption('silver', item.metal)}>Silver</option>
        <option value="gold"${selectedOption('gold', item.metal)}>Gold</option>
      </select></label>`
      : `<input type="hidden" name="${inputName('metal')}" value="${escapeHtml(item.metal)}">`;
    const other = core.matchesCollectionFilter(existing || item, { metal: 'other' });
    return `<section class="pc-record-item ${other ? 'is-other' : item.metal === 'gold' ? 'is-au' : 'is-ag'}">
      <div class="pc-record-heading">${!existing && mode === 'record' ? `<label class="pc-include"><input type="checkbox" name="include-${index}" value="true" checked data-pc-include="${index}" aria-label="Record ${escapeHtml(item.name)} as owned"> Record as owned</label>` : ''}<h3>${escapeHtml(item.name || 'Custom item')}</h3></div><div class="pc-item-sub">${family ? `${escapeHtml(core.displayCategory(family, item.metal))} · ` : ''}${other ? 'Other' : item.metal === 'gold' ? 'Gold' : 'Silver'} · ${escapeHtml(formName(form))}</div>
      <input type="hidden" name="${inputName('catalogItemId')}" value="${escapeHtml(existing ? existing.catalogItemId || '' : item.catalogItemId || '')}">
      ${nameField}${metalField}
      <div class="pc-detail-section-title">Item details</div>
      <div class="pc-form-grid pc-classification">
        ${familyField}
        ${classificationField('type', 'Type', type, index, typeOptions)}
        ${classificationField('variant', 'Variant / series', variant, index, variantOptions)}
      </div>
      <div class="pc-form-grid">
        ${field(inputName('form'), 'Form', form, 'text', formOptions(form))}
        <label class="pc-field"><span data-pc-quantity-label="${index}">${form === 'loose' ? 'Loose pieces' : 'Number of packages'}</span><input name="${inputName('quantity')}" type="number" min="0" step="1" value="${quantity}"></label>
        <label class="pc-field"><span data-pc-units-label="${index}">${isLoose ? 'Pieces per package (loose)' : 'Pieces in each package'}</span><input name="${inputName('unitsPerPackage')}" type="number" min="1" step="1" value="${units}" ${isLoose ? 'disabled' : ''} data-pc-units="${index}"></label>
        ${field(inputName('condition'), 'Item condition', condition, 'text', conditionOptions)}
        ${field(inputName('year'), 'Issue year / mintmark (optional)', existing && existing.year != null ? existing.year : '')}
        <label class="pc-field" data-pc-package="${index}"${isLoose ? ' hidden' : ''}>Package / holder condition<select name="${inputName('packageCondition')}">${core.PACKAGE_CONDITIONS.map((value) => `<option value="${value}"${selectedOption(value, packageCondition)}>${value === 'intact' ? 'Original' : value[0].toUpperCase() + value.slice(1)}</option>`).join('')}</select></label>
        ${finenessField(fineness, index)}
      </div>
      <div class="pc-weight-fields"${customDetails ? '' : ' hidden'}>
        <div class="pc-detail-section-title">Weight</div>
        <div class="pc-weight-grid">
          ${field(inputName('weightBasis'), 'Weight basis', weightBasis, 'text', [
            { value: 'fine', label: 'Fine metal content' },
            { value: 'gross', label: 'Gross item weight' }
          ])}
          <label class="pc-field"><span data-pc-weight-label="${index}">${weightBasis === 'gross' ? 'Gross weight per item' : 'Fine weight per item'}</span><input name="${inputName('weightPerPiece')}" type="number" min="0" step="any" value="${escapeHtml(displayWeight)}" data-pc-weight-input data-pc-raw-weight="${escapeHtml(weightPerPiece)}" data-pc-display-weight="${escapeHtml(displayWeight)}" data-pc-weight-basis="${weightBasis}"></label>
          ${field(inputName('weightUnit'), 'Weight unit', 'ozt', 'text', [
            { value: 'ozt', label: 'Troy ounces (ozt)' },
            { value: 'g', label: 'Grams (g)' }
          ])}
          <label class="pc-field"><span>Common fine-weight shortcuts</span><select data-pc-weight-preset="${index}"><option value="">Custom weight</option>${weightPresets.map((preset, presetIndex) => `<option value="${presetIndex}">${escapeHtml(preset[0])}</option>`).join('')}</select></label>
        </div>
        <small class="pc-weight-help" data-pc-weight-help="${index}">Gross weight accepts up to five decimal places. Fineness is applied when gross weight is selected.</small>
        ${Number(displayWeight) !== weightPerPiece ? '<small class="pc-weight-help">Weight shown rounded; the original is kept unless you change it.</small>' : ''}
      </div>
      ${existing && !customDetails ? `<div class="pc-detail-section-title">Weight</div><div class="pc-detail-grid">
        ${existing.grossOztPerPiece == null ? '' : `<div class="pc-detail-row"><span>Gross weight per piece</span><b>${escapeHtml(detailWeight(existing.grossOztPerPiece))}</b></div>`}
        <div class="pc-detail-row"><span>Recorded fine weight per piece</span><b>${escapeHtml(detailWeight(existing.fineOztPerPiece))}</b></div>
      </div>` : ''}
      <div class="pc-detail-section-title">Purchase &amp; retail</div>
      <div class="pc-form-grid">
        ${moneyField(inputName('purchaseCostPerUnit'), form === 'loose' ? 'Cost per piece ($)' : 'Cost per package ($)', existing ? existing.purchaseCostPerUnit : '')}
        ${field(inputName('purchaseDate'), 'Purchase date', existing ? existing.purchaseDate : new Date().toISOString().slice(0, 10), 'date')}
        ${moneyField(inputName('collectorValuePerUnit'), form === 'loose' ? 'Retail value per piece ($)' : 'Retail value per package ($)', existing ? existing.collectorValuePerUnit : '', `data-pc-retail-label="${index}"`)}
        ${premiumField(index, existing)}
        ${retailOverrideFields(index, existing)}
        ${field(inputName('collectorValueSource'), 'Estimate source', existing ? existing.collectorValueSource || '' : '')}
        ${field(inputName('collectorValueAsOf'), 'Estimate date', existing ? existing.collectorValueAsOf || '' : '', 'date')}
      </div>
      ${retailPreview(index)}
      <p class="pc-weight-help">Automatic values follow spot; entering a retail value or floor overrides them. The signed adjustment changes the profile range. The 1 g floor is $3 per piece, even in intact sheets. Enter the issue year when known; an unknown year may receive a common-date estimate.</p>
      <details class="pc-expand" data-pc-extra="assay" data-pc-index="${index}"${form === 'assay-card' ? ' open' : ''}${form === 'assay-card' ? '' : ' hidden'}>
        <summary>Assay / Card details</summary><div class="pc-form-grid">
          ${field(inputName('assayIssuer'), 'Assay issuer', assay.issuer)}
          ${field(inputName('assaySerial'), 'Assay serial / number', assay.serial)}
        </div>
      </details>
      <details class="pc-expand" data-pc-extra="grading" data-pc-index="${index}"${form === 'graded-holder' ? ' open' : ''}${form === 'graded-holder' ? '' : ' hidden'}>
        <summary>Slab details</summary><div class="pc-form-grid">
          ${field(inputName('gradingService'), 'Grading service', grading.service)}
          ${field(inputName('gradingGrade'), 'Grade', grading.grade)}
          ${field(inputName('gradingLabelId'), 'Certification / label ID', grading.labelId)}
        </div>
      </details>
      <details class="pc-expand" data-pc-individual="${index}"${mode === 'duplicate' && existing.serial ? ' open' : ''}>
        <summary>Issuer / serial</summary>
        <div class="pc-form-grid">
          ${field(inputName('issuer'), 'Issuer', existing ? existing.issuer || '' : '')}
          ${field(inputName('serial'), 'Serial number (one piece)', existing ? existing.serial || '' : '')}
        </div>
        ${existing ? '' : `<p class="pc-weight-help" data-pc-loose-help${isLoose ? '' : ' hidden'}>For multiple loose pieces with different serial numbers, leave the serial field above blank and add one row per piece. Each will be saved as a separate entry with the shared details and cost per piece.</p>
        <div data-pc-individual-rows${isLoose ? '' : ' hidden'}></div>
        <div class="pc-actions"><button type="button" data-pc-action="add-individual"${isLoose ? '' : ' hidden'}>Add individual piece</button></div>`}
      </details>
      ${notesField(inputName('description'), existing ? existing.description : '')}
      ${existing && existing.toning ? field(inputName('toning'), 'Previously recorded toning', existing.toning) : ''}
    </section>`;
  }

  async function showRecordForm(items, existing, mode) {
    const generation = navigationGeneration;
    const source = existing ? [existing] : items;
    if (!source.length) {
      show('Record as Owned', 'Basket empty', '<div class="pc-empty">Add catalog items to the basket before recording a purchase.</div><div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>');
      return;
    }
    const customWeight = mode === 'custom' || (!!existing && !existing.catalogItemId);
    const itemMarkup = source.map((item, index) => ownedItemForm(item, index, existing, mode)).join('');
    const formMode = mode === 'duplicate' ? 'duplicate' : existing ? 'edit' : mode === 'custom' ? 'custom' : 'record';
    const photos = formMode === 'edit' ? await store.getPhotos(existing.id) : [];
    if (generation !== navigationGeneration) return;
    if (lockEnabled && Date.now() >= unlockedUntil) {
      lockCollection();
      return;
    }
    const title = mode === 'duplicate' ? 'Duplicate Vault Entry' : existing ? 'Edit Vault Entry' : mode === 'custom' ? 'Add Custom Item' : 'Record Basket as Owned';
    const note = mode === 'duplicate' ? 'Edit the copied details before adding the item.' : existing ? 'Edit the owned item record.' : mode === 'custom'
      ? 'Enter the item details and purchase cost.'
      : 'Confirm actual quantities and per-unit costs. Checked lines are removed from the basket only after the Vault save succeeds.';
    if (existing && currentItemHistory()) writeItemHistory({ view: 'form', id: existing.id }, true);
    show(title, `${source.length} item${source.length === 1 ? '' : 's'}`, `<form class="pc-record-form${formMode === 'custom' ? ' pc-custom-form' : ''}" data-pc-form="${formMode}" data-pc-custom-weight="${customWeight}" data-entry-id="${escapeHtml(existing ? existing.id : '')}">
      ${formMode === 'custom' ? '' : `<div class="pc-actions"><button type="button" data-pc-action="${existing ? 'entry' : 'back'}"${existing ? ` data-id="${escapeHtml(existing.id)}"` : ''}>← Back</button></div>`}
      <div class="pc-note">${note}</div>
      ${itemMarkup}${formMode === 'record' ? '' : root.CollectionPhoto.markup()}<div class="pc-error" data-pc-error hidden></div>
      <div class="pc-actions"><button type="submit">${formMode === 'duplicate' ? 'Add to Vault' : existing ? 'Save changes' : mode === 'custom' ? 'Add to Vault' : 'Save to Vault'}</button><button type="button" data-pc-action="${existing ? 'entry' : 'back'}"${existing ? ` data-id="${escapeHtml(existing.id)}"` : ''}>Cancel</button></div>
    </form>`);
    if (formMode === 'custom') document.querySelector('#lpm .mcls').hidden = true;
    if (formMode !== 'record') root.CollectionPhoto.mount(document.querySelector('[data-pc-form]'), photos, existing ? existing.form : 'loose');
    if (formMode === 'duplicate') {
      ['serial', 'assaySerial', 'gradingLabelId'].forEach((name) => {
        const input = document.querySelector(`[name="${name}-0"]`);
        if (input && input.value.trim()) input.classList.add('pc-copied-identifier');
      });
    }
    document.querySelectorAll('[data-pc-form] .pc-record-item').forEach(updateRetailPreview);
  }

  function showCustomItemForm() {
    const item = {
      catalogItemId: null,
      name: '',
      metal: 'silver',
      category: '',
      type: '',
      variant: '',
      form: 'loose',
      quantity: 1,
      unitsPerPackage: 1,
      fineOztPerPiece: 0,
      fineness: null,
      grossOztPerPiece: null,
      collectionUnitLabel: 'Loose'
    };
    return showRecordForm([item], null, 'custom');
  }

  function inputValue(form, name) {
    const input = form.elements.namedItem(name);
    if (input && input.dataset.pcRawNumber != null && input.value === input.dataset.pcDisplayNumber) return input.dataset.pcRawNumber;
    return input ? input.value.trim() : '';
  }

  function inputNumber(form, name, label, integer) {
    const raw = inputValue(form, name);
    const value = Number(raw);
    if (!raw || !Number.isFinite(value) || value < 0 || (integer && !Number.isSafeInteger(value))) {
      throw new TypeError(`${label} must be ${integer ? 'a positive whole number' : 'a non-negative number'}.`);
    }
    return value;
  }

  function inputMoney(form, name, label, optional) {
    const input = form.elements.namedItem(name);
    const raw = input && input.dataset.pcRawValue != null ? input.dataset.pcRawValue : inputValue(form, name);
    if (optional && !raw) return null;
    const value = parsedMoneyInput(raw);
    if (value === null) throw new TypeError(`${label} must be ${optional ? 'blank or ' : ''}a non-negative dollar amount.`);
    return value;
  }

  function readEntryFromForm(form, index, existing, batchId, now, preview) {
    const nameFor = (name) => `${name}-${index}`;
    const formType = inputValue(form, nameFor('form'));
    const quantity = inputNumber(form, nameFor('quantity'), 'Quantity', true);
    const unitsPerPackage = formType === 'loose' ? 1 : inputNumber(form, nameFor('unitsPerPackage'), 'Units per package', true);
    const collectorValue = inputMoney(form, nameFor('collectorValuePerUnit'), 'Retail value', true);
    const premiumRaw = inputValue(form, nameFor('retailPremiumPct'));
    const retailPremiumPct = premiumRaw === '' ? null : Number(premiumRaw);
    const retailFloorPerPiece = inputMoney(form, nameFor('retailFloorPerPiece'), 'Retail floor per piece', true);
    const lowRaw = inputValue(form, nameFor('retailLowPct'));
    const highRaw = inputValue(form, nameFor('retailHighPct'));
    const retailLowPct = lowRaw === '' ? null : Number(lowRaw);
    const retailHighPct = highRaw === '' ? null : Number(highRaw);
    const packageCondition = formType === 'loose' ? 'unknown' : inputValue(form, nameFor('packageCondition'));
    const sealed = formType !== 'loose' && packageCondition === 'intact';
    const weightBasis = inputValue(form, nameFor('weightBasis'));
    if (weightBasis !== 'fine' && weightBasis !== 'gross') throw new TypeError('Choose fine-metal content or gross item weight.');
    const weightUnit = inputValue(form, nameFor('weightUnit'));
    const weightInput = form.elements.namedItem(nameFor('weightPerPiece'));
    const unchangedWeight = weightInput && weightInput.dataset.pcRawWeight != null && weightUnit === 'ozt' &&
      weightBasis === weightInput.dataset.pcWeightBasis && weightInput.value === weightInput.dataset.pcDisplayWeight;
    const weightPerPiece = unchangedWeight ? Number(weightInput.dataset.pcRawWeight) :
      form.dataset.pcCustomWeight === 'true' && weightBasis === 'gross'
      ? core.parseGrossWeight(inputValue(form, nameFor('weightPerPiece')))
      : inputNumber(form, nameFor('weightPerPiece'), 'Weight per item', false);
    const weightOzt = core.weightToOzt(weightPerPiece, weightUnit);
    const finenessRaw = inputValue(form, nameFor('fineness'));
    const fineness = finenessRaw === '' ? null : Number(finenessRaw);
    if (fineness !== null && (!Number.isFinite(fineness) || fineness <= 0 || fineness > 1)) {
      throw new TypeError('Fineness must be blank or a decimal greater than 0 and no greater than 1.');
    }
    if (weightBasis === 'gross' && fineness === null) {
      throw new TypeError('Fineness is required when gross item weight is selected.');
    }
    const serial = inputValue(form, nameFor('serial'));
    const issuer = inputValue(form, nameFor('issuer'));
    const year = inputValue(form, nameFor('year'));
    if (year && !/^\d{4}(?:-[a-z])?$/i.test(year)) throw new TypeError('Issue year must be four digits, optionally followed by a mintmark (for example 1970-D).');
    if (/^1942-d$/i.test(year) && inputValue(form, nameFor('type')) === 'U.S. War Nickel') {
      throw new TypeError('A 1942-D nickel is not a silver war nickel. Choose a different item.');
    }
    if (serial && (quantity !== 1 || unitsPerPackage !== 1)) {
      throw new TypeError('A single-item serial number requires one piece.');
    }
    const metal = inputValue(form, nameFor('metal'));
    const entry = {
      id: existing ? existing.id : preview ? 'preview' : makeId('entry'),
      batchId: existing ? existing.batchId : batchId,
      catalogItemId: inputValue(form, nameFor('catalogItemId')) || null,
      name: inputValue(form, nameFor('name')) || (preview ? 'Preview' : ''),
      metal,
      category: core.canonicalCategory(inputValue(form, nameFor('category')), metal),
      type: inputValue(form, nameFor('type')),
      variant: inputValue(form, nameFor('variant')),
      year,
      form: formType,
      quantity,
      unitsPerPackage,
      fineOztPerPiece: weightBasis === 'fine' ? weightOzt : weightOzt * fineness,
      grossOztPerPiece: weightBasis === 'gross' ? weightOzt : null,
      fineness,
      purchaseCostPerUnit: preview && !inputValue(form, nameFor('purchaseCostPerUnit')) ? 0 : inputMoney(form, nameFor('purchaseCostPerUnit'), 'Purchase cost', false),
      purchaseDate: inputValue(form, nameFor('purchaseDate')),
      condition: inputValue(form, nameFor('condition')),
      sealed,
      packageCondition,
      collectorValuePerUnit: collectorValue,
      retailPremiumPct,
      retailFloorPerPiece,
      retailLowPct,
      retailHighPct,
      collectorValueSource: inputValue(form, nameFor('collectorValueSource')) || null,
      collectorValueAsOf: inputValue(form, nameFor('collectorValueAsOf')) || null,
      description: inputValue(form, nameFor('description')),
      issuer,
      serial,
      toning: existing ? inputValue(form, nameFor('toning')) : '',
      assay: formType === 'assay-card'
        ? { issuer: inputValue(form, nameFor('assayIssuer')), serial: inputValue(form, nameFor('assaySerial')) }
        : { issuer: '', serial: '' },
      grading: formType === 'graded-holder'
        ? {
          service: inputValue(form, nameFor('gradingService')),
          grade: inputValue(form, nameFor('gradingGrade')),
          labelId: inputValue(form, nameFor('gradingLabelId'))
        }
        : { service: '', grade: '', labelId: '' },
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };
    return core.validateEntry(entry);
  }

  function updateRetailPreview(section) {
    const output = section.querySelector('[data-pc-retail-preview]');
    if (!output) return;
    const form = section.closest('form');
    const index = Number(output.dataset.pcRetailPreview);
    const floorInput = form.elements.namedItem(`retailFloorPerPiece-${index}`);
    const valueInput = form.elements.namedItem(`collectorValuePerUnit-${index}`);
    floorInput.placeholder = '';
    valueInput.placeholder = '';
    try {
      const existing = ['edit', 'duplicate'].includes(form.dataset.pcForm) ? entries.find((entry) => entry.id === form.dataset.entryId) : null;
      const item = readEntryFromForm(form, index, existing, null, new Date().toISOString(), true);
      item.collectorValuePerUnit = null;
      const row = core.calculateHoldings([item], root.getCollectionSpotSnapshot()).rows[0];
      if (row.retailValue == null) {
        output.textContent = 'Automatic estimate unavailable for these details.';
        return;
      }
      const unit = item.form === 'loose' ? 'piece' : 'package';
      const floor = row.retailFloorPerPiece;
      if (floor != null) floorInput.placeholder = floor.toFixed(2);
      valueInput.placeholder = String(core.roundRetailEstimate(row.retailValue / item.quantity));
      output.textContent = `Automatic retail per ${unit}: ${retailText(row.retailLow / item.quantity, row.retailHigh / item.quantity)}. Floor per piece: ${floor == null ? 'none' : currency(floor)}.`;
    } catch (error) {
      if (!(error instanceof TypeError) && !(error instanceof RangeError)) throw error;
      output.textContent = `Preview unavailable: ${error.message}`;
    }
  }

  function showFormError(form, error) {
    const message = form.querySelector('[data-pc-error]');
    if (message) {
      message.textContent = error.message || String(error);
      message.hidden = false;
    } else {
      show('Vault error', 'Could not save', errorHtml(error));
    }
  }

  function readIndividualEntries(form, index, entry) {
    const section = form.querySelectorAll('.pc-record-item')[index];
    const details = Array.from(section.querySelectorAll('[data-pc-individual-row]')).map((row) => ({
      serial: row.querySelector('[data-pc-serial]').value.trim(),
      toning: ''
    }));
    if (entry.form !== 'loose' && details.length) throw new TypeError('Switch back to Loose and remove individual piece rows before changing form.');
    return core.splitLooseEntry(entry, details, () => makeId('entry'));
  }

  async function saveRecord(form) {
    if (form.dataset.pcSaving === 'true') return;
    form.dataset.pcSaving = 'true';
    try {
      const now = new Date().toISOString();
      let basketRemovalNotice = '';
      if (form.dataset.pcForm === 'edit') {
        const existing = entries.find((entry) => entry.id === form.dataset.entryId);
        if (!existing) throw new Error('This Vault entry no longer exists.');
        const updated = readEntryFromForm(form, 0, existing, existing.batchId, now);
        const photos = root.CollectionPhoto.getPhotos(form, updated.id);
        await store.saveEntry(updated, photos);
        noteVaultChange(photos && photos.length > 0);
      } else if (form.dataset.pcForm === 'duplicate') {
        const existing = entries.find((entry) => entry.id === form.dataset.entryId);
        if (!existing) throw new Error('The original Vault entry no longer exists.');
        const batchId = makeId('batch');
        const copied = readEntryFromForm(form, 0, existing, existing.batchId, now);
        const created = core.validateEntry({ ...copied, id: makeId('entry'), batchId, createdAt: now, updatedAt: now });
        const photos = root.CollectionPhoto.getPhotos(form, created.id);
        await store.saveBatch([created], { id: batchId, createdAt: now, entryIds: [created.id] }, photos);
        noteVaultChange(photos && photos.length > 0);
      } else if (form.dataset.pcForm === 'custom') {
        const batchId = makeId('batch');
        const created = readEntryFromForm(form, 0, null, batchId, now);
        const createdEntries = readIndividualEntries(form, 0, created);
        const photos = root.CollectionPhoto.getPhotos(form, createdEntries[0].id);
        if (photos && photos.length && createdEntries.length !== 1) throw new Error('Photos can be added after saving individual pieces separately.');
        await store.saveBatch(createdEntries, { id: batchId, createdAt: now, entryIds: createdEntries.map((entry) => entry.id) }, photos);
        noteVaultChange(photos && photos.length > 0);
      } else {
        const batchId = makeId('batch');
        const selectedItems = pendingBasket.map((item, index) => ({ index, item }))
          .filter(({ index }) => form.elements.namedItem(`include-${index}`).checked);
        if (selectedItems.some(({ item }) => typeof item.basketKey !== 'string')) {
          throw new Error('A selected basket line could not be identified. Reopen the basket and try again.');
        }
        const createdEntries = selectedItems.flatMap(({ index }) => readIndividualEntries(form, index, readEntryFromForm(form, index, null, batchId, now)));
        if (!createdEntries.length) throw new Error('Select at least one basket line to record.');
        await store.saveBatch(createdEntries, { id: batchId, createdAt: now, entryIds: createdEntries.map((entry) => entry.id) });
        noteVaultChange(false);
        try {
          if (!root.removeBasketCollectionItems(selectedItems.map(({ item }) => item.basketKey))) {
            basketRemovalNotice = 'The Vault was saved, but the selected basket lines could not be persisted as removed. They remain in the basket.';
          }
        } catch (error) {
          basketRemovalNotice = `The Vault was saved, but the basket lines could not be removed: ${error.message || error}`;
        }
      }
      pendingBasket = [];
      await renderOverview();
      if (basketRemovalNotice) {
        show('Vault saved', 'Basket not cleared', `<p class="pc-note" role="status">${escapeHtml(basketRemovalNotice)}</p><div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
      }
    } catch (error) {
      showFormError(form, error);
    } finally {
      delete form.dataset.pcSaving;
    }
  }

  function detailsMarkup(entry, resultRow, photos = []) {
    const siblings = entry.batchId ? entries.filter((item) => item.batchId === entry.batchId && item.id !== entry.id) : [];
    const batchButton = siblings.length ? `<button type="button" data-pc-action="batch" data-id="${escapeHtml(entry.batchId)}">View ${siblings.length} other entr${siblings.length === 1 ? 'y' : 'ies'} added at the same time</button>` : '';
    const packageText = entry.form === 'loose' ? 'Not applicable' : entry.packageCondition === 'intact' ? 'Original' : `${entry.packageCondition[0].toUpperCase()}${entry.packageCondition.slice(1)}`;
    const displayValue = (value) => escapeHtml(value || 'Undefined');
    const detailRow = (label, value, wide = false, valueClass = '') => `<div class="pc-detail-row${wide ? ' is-wide' : ''}"><span>${label}</span><b${valueClass ? ` class="${valueClass}"` : ''}>${displayValue(value)}</b></div>`;
    const ordered = entries.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const index = ordered.findIndex((item) => item.id === entry.id);
    const previous = ordered[index - 1];
    const next = ordered[index + 1];
    const metalClass = core.matchesCollectionFilter(entry, { metal: 'other' }) ? 'is-other' : entry.metal === 'gold' ? 'is-au' : 'is-ag';
    const grossWeight = entry.grossOztPerPiece == null ? null : entry.grossOztPerPiece * entry.quantity * entry.unitsPerPackage;
    const pieceWeight = entry.grossOztPerPiece == null ? entry.fineOztPerPiece : entry.grossOztPerPiece;
    const weightParts = detailWeight(pieceWeight, preferredWeightUnit(entry)).split(' · ');
    const unitLabel = entry.form === 'loose' ? 'piece' : 'package';
    const cost = resultRow ? resultRow.cost : entry.purchaseCostPerUnit * entry.quantity;
    const retail = resultRow ? resultRow.retailValue : entry.collectorValuePerUnit == null ? null : entry.collectorValuePerUnit * entry.quantity;
    const retailClass = `pc-entry-retail ${profitClass(retail, cost, retail != null)}`;
    return `<div class="pc-detail ${metalClass}" data-pc-detail="${escapeHtml(entry.id)}">
      <div class="pc-detail-values">
        <div><span>${grossWeight == null ? 'Fine' : 'Gross'} / piece</span><b>${escapeHtml(weightParts[0])}</b><small>${escapeHtml(weightParts[1])}</small></div>
        <div><span>Current melt</span><b>${resultRow ? currency(resultRow.melt) : 'Unavailable'}</b></div>
        <div><span>Purchase cost</span><b class="pc-entry-cost">${currency(cost)}</b></div>
        <div><span>Estimated retail${resultRow && resultRow.retailSource === 'manual' ? ' (manual)' : ''}</span><b class="${retailClass}">${resultRow ? retailText(resultRow.retailLow, resultRow.retailHigh, resultRow.retailSource === 'manual') : entry.collectorValuePerUnit == null ? 'Unavailable' : currency(entry.collectorValuePerUnit * entry.quantity)}</b></div>
      </div>
      <div class="pc-detail-section-title">Item details</div>
      <div class="pc-detail-grid">
        ${detailRow('Category', core.displayCategory(entry.category, entry.metal), true)}
        ${detailRow('Type', entry.type)}
        ${detailRow('Variant / series', entry.variant)}
        ${detailRow('Form / quantity', formQuantity(entry), true)}
        ${detailRow('Condition', entry.condition)}
        ${detailRow('Issue year / mintmark', entry.year)}
        ${detailRow('Packaging', packageText)}
        ${detailRow('Fineness', entry.fineness == null ? '' : finenessLabel(entry.fineness))}
      </div>
      <div class="pc-detail-section-title">Weight</div>
      <div class="pc-detail-grid">
        ${entry.grossOztPerPiece == null ? '' : detailRow('Gross weight per piece', detailWeight(entry.grossOztPerPiece))}
        ${detailRow('Recorded fine weight per piece', detailWeight(entry.fineOztPerPiece))}
        ${grossWeight == null ? '' : detailRow('Total gross weight', detailWeight(grossWeight))}
        ${detailRow('Total fine weight', resultRow ? detailWeight(resultRow.fineOzt) : 'Unavailable')}
      </div>
      ${entry.form === 'assay-card' || entry.assay.issuer || entry.assay.serial ? `<div class="pc-detail-section-title">Assay / card</div><div class="pc-detail-grid">${detailRow('Assay issuer', entry.assay.issuer)}${detailRow('Assay serial / number', entry.assay.serial)}</div>` : ''}
      ${entry.form === 'graded-holder' || entry.grading.service || entry.grading.grade || entry.grading.labelId ? `<div class="pc-detail-section-title">Grading</div><div class="pc-detail-grid">${detailRow('Grading service', entry.grading.service)}${detailRow('Grade', entry.grading.grade)}${detailRow('Certification / label ID', entry.grading.labelId, true)}</div>` : ''}
      <div class="pc-detail-section-title">Issuer / serial</div><div class="pc-detail-grid">${detailRow('Issuer', entry.issuer)}${detailRow('Serial number', entry.serial)}</div>
      <div class="pc-description"><b>Notes</b><span>${displayValue([entry.description, entry.toning ? `Toning: ${entry.toning}` : ''].filter(Boolean).join(' · '))}</span></div>
      <div class="pc-detail-section-title">Purchase &amp; retail</div>
      <div class="pc-detail-grid">
        ${detailRow(`Cost per ${unitLabel}`, currency(entry.purchaseCostPerUnit), false, 'pc-entry-cost')}
        ${detailRow('Purchase date', entry.purchaseDate)}
        ${entry.collectorValuePerUnit == null ? '' : detailRow(`Retail value per ${unitLabel}`, currency(entry.collectorValuePerUnit), false, retailClass)}
        ${entry.retailPremiumPct != null ? detailRow('Premium adjustment', detailPercent(entry.retailPremiumPct)) : ''}
        ${entry.retailFloorPerPiece != null ? detailRow('Retail floor override per piece', currency(entry.retailFloorPerPiece)) : ''}
        ${entry.retailLowPct != null ? detailRow('Custom premium range', `${detailPercent(entry.retailLowPct)} – ${detailPercent(entry.retailHighPct)}`) : ''}
        ${entry.collectorValueSource ? detailRow('Estimate source', entry.collectorValueSource) : ''}
        ${entry.collectorValueAsOf ? detailRow('Estimate date', entry.collectorValueAsOf) : ''}
      </div>
      ${resultRow && resultRow.retailSource === 'profile' ? '<p class="pc-note">Based on a common-issue profile; collectible and graded values may differ.</p>' : ''}
      ${photos.length ? `<div class="pc-detail-section-title">Photos</div><div class="pc-photo-slots">${photos.map(photo => `<button type="button" class="pc-photo-view" data-pc-action="view-photo" data-id="${escapeHtml(entry.id)}" data-side="${escapeHtml(photo.side)}"><img src="${escapeHtml(photo.data)}" alt="${escapeHtml(photo.side)} photo"><span>${photo.side === 'front' ? 'Front' : 'Back'}</span></button>`).join('')}</div>` : ''}
      <div class="pc-actions">${batchButton}<button type="button" data-pc-action="edit" data-id="${escapeHtml(entry.id)}">Edit</button><button type="button" data-pc-action="duplicate" data-id="${escapeHtml(entry.id)}">Duplicate</button><button type="button" class="pc-danger" data-pc-action="delete" data-id="${escapeHtml(entry.id)}">Delete</button></div>
      <div class="pc-detail-pagination"><button type="button" data-pc-action="entry" data-id="${escapeHtml(previous ? previous.id : '')}"${previous ? '' : ' disabled'}>← Previous</button><span>Swipe to browse<br>${index + 1} of ${ordered.length}</span><button type="button" data-pc-action="entry" data-id="${escapeHtml(next ? next.id : '')}"${next ? '' : ' disabled'}>Next →</button></div>
    </div>`;
  }

  const ITEM_HISTORY_KEY = 'bbVaultNavigation';

  function currentItemHistory(state = root.history.state) {
    const marker = state && typeof state === 'object' && state[ITEM_HISTORY_KEY];
    return marker && marker.session === historySession && historySession ? marker : null;
  }

  function writeItemHistory(view, replace = false) {
    if (!historySession) historySession = makeId('vault-navigation');
    const current = root.history.state;
    const state = current && typeof current === 'object' && !Array.isArray(current) ? { ...current } : {};
    const marker = { ...view, session: historySession };
    state[ITEM_HISTORY_KEY] = marker;
    root.history[replace ? 'replaceState' : 'pushState'](state, '');
    historyView = marker;
  }

  function leaveItemHistory() {
    const marker = currentItemHistory();
    if (marker) {
      const state = { ...root.history.state };
      delete state[ITEM_HISTORY_KEY];
      root.history.replaceState(state, '');
    }
    historyView = null;
  }

  async function returnToOwnedItem(id, generation) {
    const entry = entries.find((item) => item.id === id);
    if (entry && (!collectionFilter || !entryMatchesFilter(entry, collectionFilter))) {
      const metal = core.matchesCollectionFilter(entry, { metal: 'other' }) ? 'other' : entry.metal;
      collectionFilter = { metal, category: null, type: null, hasVariant: false, variant: '' };
    }
    await renderOverview(true, generation);
    if (generation !== navigationGeneration || (lockEnabled && Date.now() >= unlockedUntil)) return;
    const card = Array.from(modalContent.querySelectorAll('[data-pc-entry-results] .pc-entry'))
      .find((item) => item.dataset.id === id);
    if (card) {
      card.scrollIntoView({ block: 'nearest' });
      card.focus({ preventScroll: true });
    }
  }

  async function openEntry(id, generation = navigationGeneration) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) {
      show('Vault entry', 'Not found', '<div class="pc-error" role="alert">This entry is no longer available.</div><div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>');
      return;
    }
    const photos = await store.getPhotos(id);
    if (generation !== navigationGeneration) return;
    if (lockEnabled && Date.now() >= unlockedUntil) {
      lockCollection();
      return;
    }
    if (!modal.classList.contains('op') || !modal.classList.contains('pc-chrome')) return;
    const metalClass = core.matchesCollectionFilter(entry, { metal: 'other' }) ? 'is-other' : entry.metal === 'gold' ? 'is-au' : 'is-ag';
    const title = `<span class="pc-item-heading ${metalClass}"><span class="pc-item-icons ${metalClass}" aria-hidden="true">${root.getCollectionItemIcons(entry)}</span><span>${escapeHtml(entry.name)}</span></span>`;
    const badge = `${entry.metal} · ${formName(entry.form)}`;
    show(title, badge, detailsMarkup(entry, valuationRows.get(id) || null, photos));
    document.querySelector('#lpm .mcls').setAttribute('aria-label', 'Back to Vault');
    document.querySelector('#lpm .mcrd').scrollTop = 0;
    const detail = modalContent.querySelector('[data-pc-detail]');
    if (!detail) return;
    try {
      const result = await calculateInWorker();
      if (!detail.isConnected || !document.getElementById('lpm').classList.contains('op')) return;
      const resultRow = result.rows.find((row) => row.id === id) || null;
      valuationRows = new Map(result.rows.map((row) => [row.id, row]));
      detail.outerHTML = detailsMarkup(entry, resultRow, photos);
    } catch (error) {
      if (detail.isConnected && document.getElementById('lpm').classList.contains('op')) {
        detail.insertAdjacentHTML('afterbegin', errorHtml(error));
      }
    }
  }

  async function navigateToEntry(id) {
    const marker = currentItemHistory();
    if (marker && marker.view === 'photo' && marker.id === id) {
      root.history.back();
      return;
    }
    writeItemHistory({ view: 'detail', id }, !!marker);
    const generation = ++navigationGeneration;
    await openEntry(id, generation);
  }

  async function openPhoto(id, side, fromHistory = false, generation = ++navigationGeneration) {
    const photos = await store.getPhotos(id);
    if (generation !== navigationGeneration) return;
    if (lockEnabled && Date.now() >= unlockedUntil) {
      lockCollection();
      return;
    }
    if (!modal.classList.contains('op') || !modal.classList.contains('pc-chrome')) return;
    const photo = photos.find((item) => item.side === side);
    if (!photo) throw new Error('This photo is no longer available.');
    if (!fromHistory) {
      const marker = currentItemHistory();
      if (!marker || marker.view !== 'detail' || marker.id !== id) {
        writeItemHistory({ view: 'detail', id }, !!marker);
      }
      writeItemHistory({ view: 'photo', id, side });
    }
    show(`${photo.side === 'front' ? 'Front' : 'Back'} photo`, 'Vault', `<img class="pc-photo-large" src="${escapeHtml(photo.data)}" alt="${escapeHtml(photo.side)} photo"><div class="pc-actions"><button type="button" data-pc-action="entry" data-id="${escapeHtml(id)}">Back to item</button></div>`);
    document.querySelector('#lpm .mcls').setAttribute('aria-label', 'Back to item');
  }

  function showBatch(batchId) {
    const batch = batches.find((item) => item.id === batchId);
    const members = batch ? batch.entryIds.map((id) => entries.find((entry) => entry.id === id)).filter(Boolean) : [];
    show('Entries added at the same time', `${members.length} entries`, `${members.length ? members.map(entryCard).join('') : '<div class="pc-empty">No entries remain in this batch.</div>'}<div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
  }

  async function exportBackup() {
    const changeAtStart = getBackupReminder().change;
    const data = await store.getBackupData();
    const validated = core.validateBackup({
      format: core.FORMAT,
      version: core.VERSION,
      exportedAt: new Date().toISOString(),
      entries: data.entries,
      batches: data.batches,
      photos: data.photos
    });
    const blob = new Blob([JSON.stringify({ ...validated, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
    if (blob.size > MAX_BACKUP_SIZE) throw new RangeError('This Vault backup exceeds the 250 MiB import limit. Reduce the amount of saved photo data before exporting.');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vault-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    noteExportStarted(changeAtStart);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    show('Vault backup', 'Export started', `<div class="pc-empty">Export started for ${data.entries.length} ${data.entries.length === 1 ? 'entry' : 'entries'}. Confirm that the backup was saved somewhere safe.</div><div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
  }

  function showImportOptions(backup) {
    importedBackup = backup;
    show('Import Vault backup', `${backup.entries.length} entries`, `<div class="pc-note">Choose how to apply the validated backup. Merge adds only entries with new IDs; existing IDs are kept. Replace removes the current Vault and restores this backup.</div>
      <div class="pc-actions"><button type="button" data-pc-action="merge">Merge new entries</button><button type="button" class="pc-danger" data-pc-action="replace">Replace Vault</button><button type="button" data-pc-action="back">Cancel</button></div>`);
  }

  async function importFromFile(input) {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_SIZE) throw new RangeError('Backup file is larger than the 250 MiB limit.');
      const parsed = JSON.parse(await file.text());
      const backup = core.validateBackup(parsed);
      showImportOptions(backup);
    } catch (error) {
      show('Import Vault backup', 'Import failed', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
    }
  }

  async function applyImport(mode) {
    if (!importedBackup) throw new Error('Choose a valid backup file first.');
    if (mode === 'replace' && !root.confirm('Replace the entire local Vault with this backup? This cannot be undone.')) return;
    try {
      const result = await store.importBackup(importedBackup, mode);
      noteVaultChange(importedBackup.photos && importedBackup.photos.length > 0);
      importedBackup = null;
      await loadCollection();
      const addedLabel = `${result.added} ${result.added === 1 ? 'entry' : 'entries'} added`;
      const skippedLabel = result.skipped ? `; ${result.skipped} duplicate ID${result.skipped === 1 ? '' : 's'} kept from this device` : '';
      const totalLabel = `${result.total} entr${result.total === 1 ? 'y' : 'ies'}`;
      show('Import complete', mode === 'replace' ? 'Vault replaced' : 'Merged', `<div class="pc-empty">${addedLabel}${skippedLabel}. Vault now contains ${totalLabel}.</div><div class="pc-actions"><button type="button" data-pc-action="back">View Vault</button></div>`);
    } catch (error) {
      show('Import Vault backup', 'Import failed', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
    }
  }

  async function deleteEntry(id) {
    if (!root.confirm('Delete this Vault entry?')) return;
    try {
      await store.deleteEntry(id);
      noteVaultChange(false);
      await renderOverview();
    } catch (error) {
      show('Delete Vault entry', 'Delete failed', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
    }
  }

  function populateClassificationSelect(select, options, value) {
    const customForm = !!select.closest('.pc-custom-form');
    if (customForm && value && select.dataset.pcCurrent !== CUSTOM_CLASSIFICATION && !options.includes(value)) {
      options = options.concat(value);
    }
    const selected = value && options.includes(value) ? value : value ? CUSTOM_CLASSIFICATION : '';
    while (select.firstChild) select.removeChild(select.firstChild);
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = `Choose ${select.dataset.pcClassificationSelect === 'type' ? 'type' : 'variant / series'}`;
    select.appendChild(placeholder);
    options.forEach((valueOption) => {
      const option = document.createElement('option');
      option.value = valueOption;
      option.textContent = valueOption;
      select.appendChild(option);
    });
    const customOption = document.createElement('option');
    customOption.value = CUSTOM_CLASSIFICATION;
    customOption.textContent = 'Custom…';
    select.appendChild(customOption);
    select.value = selected;
    select.dataset.pcCurrent = selected;
    const customInput = select.closest('.pc-classification-field').querySelector(`[data-pc-classification-custom="${select.dataset.pcClassificationSelect}"]`);
    customInput.value = value || '';
    customInput.hidden = selected !== CUSTOM_CLASSIFICATION;
    if (customForm) {
      select.hidden = selected === CUSTOM_CLASSIFICATION;
      select.closest('.pc-classification-field').querySelector('[data-pc-action="classification-list"]').hidden = selected !== CUSTOM_CLASSIFICATION;
    }
  }

  function refreshClassificationSection(section) {
    const metalInput = section.querySelector('[data-pc-metal]') || section.querySelector('input[name^="metal-"]');
    const familyInput = section.querySelector('[data-pc-family]');
    const typeInput = section.querySelector('[data-pc-classification-custom="type"]');
    const typeSelect = section.querySelector('[data-pc-classification-select="type"]');
    const metal = metalInput ? metalInput.value : '';
    const family = familyInput ? familyInput.value.trim() : '';
    const type = typeInput ? typeInput.value.trim() : '';
    const customForm = !!section.closest('.pc-custom-form');
    populateClassificationSelect(typeSelect, classificationValues('type', metal, family, '', null, customForm), type);
    refreshVariantOptions(section);
  }

  function refreshVariantOptions(section) {
    const metalInput = section.querySelector('[data-pc-metal]') || section.querySelector('input[name^="metal-"]');
    const familyInput = section.querySelector('[data-pc-family]');
    const typeInput = section.querySelector('[data-pc-classification-custom="type"]');
    const variantInput = section.querySelector('[data-pc-classification-custom="variant"]');
    const variantSelect = section.querySelector('[data-pc-classification-select="variant"]');
    const metal = metalInput ? metalInput.value : '';
    const family = familyInput ? familyInput.value.trim() : '';
    const type = typeInput ? typeInput.value.trim() : '';
    const customForm = !!section.closest('.pc-custom-form');
    populateClassificationSelect(variantSelect, classificationValues('variant', metal, family, type, null, customForm), variantInput ? variantInput.value.trim() : '');
  }

  function updateWeightPresets(section, metal) {
    const select = section.querySelector('[data-pc-weight-preset]');
    if (!select) return;
    while (select.firstChild) select.removeChild(select.firstChild);
    const custom = document.createElement('option');
    custom.value = '';
    custom.textContent = 'Custom weight';
    select.appendChild(custom);
    (WEIGHT_PRESETS[metal] || []).forEach((preset, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = preset[0];
      select.appendChild(option);
    });
  }

  async function onClick(event) {
    const lockAction = event.target.closest('[data-pc-action]');
    const actionName = lockAction && lockAction.dataset.pcAction;
    if (actionName === 'unlock') return unlockCollection();
    if (lockEnabled && Date.now() >= unlockedUntil) {
      lockCollection();
      return;
    }
    if (actionName === 'enable-lock' || actionName === 'disable-lock') {
      if (authenticating) return;
      const status = document.querySelector('[data-pc-lock-status]');
      authenticating = true;
      try {
        if (actionName === 'enable-lock') {
          await lock.register();
          lockEnabled = true;
          startLockSession();
        } else {
          await lock.verify();
          lock.disable();
          lockEnabled = false;
          clearTimeout(lockTimer);
          unlockedUntil = 0;
        }
      } catch (error) {
        if (lockEnabled && Date.now() >= unlockedUntil) lockScreen(error);
        else status.innerHTML = errorHtml(error);
        return;
      } finally {
        authenticating = false;
      }
      await renderOverview();
      return;
    }
    const ratioTrigger = event.target.closest('[data-pc-ratio-trigger]');
    if (ratioTrigger) {
      if (ratioHoldFired) {
        ratioHoldFired = false;
        return;
      }
      const options = document.getElementById(ratioTrigger.getAttribute('aria-controls'));
      if (!options) throw new Error('The Vault ratio options are unavailable.');
      const expanded = ratioTrigger.getAttribute('aria-expanded') === 'true';
      ratioTrigger.setAttribute('aria-expanded', String(!expanded));
      options.hidden = expanded;
      return;
    }
    const ratioOption = event.target.closest('[data-pc-ratio-option]');
    if (ratioOption) {
      const nextBasis = ratioOption.dataset.pcRatioOption;
      if (!['melt', 'fineOzt', 'retail', 'pieces'].includes(nextBasis)) throw new Error('The selected Vault ratio is invalid.');
      ratioBasis = nextBasis;
      return renderOverview().catch((error) => show('Vault', 'Valuation failed', errorHtml(error)));
    }
    const categoryToggle = event.target.closest('[data-pc-category-toggle]');
    if (categoryToggle) {
      const panel = document.getElementById(categoryToggle.getAttribute('aria-controls'));
      if (!panel) throw new Error('The category totals panel is unavailable.');
      categoryExpanded = categoryToggle.getAttribute('aria-expanded') !== 'true';
      categoryToggle.setAttribute('aria-expanded', String(categoryExpanded));
      panel.hidden = !categoryExpanded;
      return;
    }
    const filterButton = event.target.closest('[data-pc-filter-level]');
    if (filterButton) {
      const nextFilter = selectedFilterFromButton(filterButton);
      collectionFilter = filterMatches(collectionFilter, nextFilter) ? null : nextFilter;
      updateCollectionFilterView();
      return;
    }
    const breakdownToggle = event.target.closest('[data-pc-breakdown-toggle]');
    if (breakdownToggle) {
      const panel = document.getElementById(breakdownToggle.getAttribute('aria-controls'));
      if (!panel) throw new Error('The category breakdown panel is unavailable.');
      const expanded = breakdownToggle.getAttribute('aria-expanded') === 'true';
      const nextExpanded = !expanded;
      breakdownToggle.setAttribute('aria-expanded', String(nextExpanded));
      breakdownToggle.setAttribute('aria-label', `${nextExpanded ? 'Collapse' : 'Expand'} ${breakdownToggle.dataset.pcBreakdownLabel}`);
      panel.hidden = !nextExpanded;
      return;
    }
    const button = event.target.closest('[data-pc-action]');
    if (!button) return;
    const action = button.dataset.pcAction;
    if (action === 'classification-list' || action === 'fineness-list') {
      const field = button.closest('.pc-field');
      const select = field.querySelector('select');
      const input = field.querySelector('input');
      select.hidden = false;
      select.value = '';
      if (action === 'classification-list') select.dataset.pcCurrent = '';
      input.hidden = true;
      input.value = '';
      button.hidden = true;
      if (action === 'classification-list' && select.dataset.pcClassificationSelect === 'type') refreshVariantOptions(button.closest('.pc-record-item'));
      select.focus();
      return;
    }
    if (action === 'add-individual') {
      const rows = button.closest('[data-pc-individual]').querySelector('[data-pc-individual-rows]');
      rows.insertAdjacentHTML('beforeend', `<div class="pc-individual-row" data-pc-individual-row><div class="pc-form-grid"><label class="pc-field">Serial number<input type="text" maxlength="160" data-pc-serial></label></div><button type="button" data-pc-action="remove-individual">Remove piece</button></div>`);
      return;
    }
    if (action === 'remove-individual') {
      button.closest('[data-pc-individual-row]').remove();
      return;
    }
    if (action === 'add-custom') return showCustomItemForm();
    if (action === 'entry') return navigateToEntry(button.dataset.id);
    if (action === 'view-photo') return openPhoto(button.dataset.id, button.dataset.side);
    if (action === 'clear-filter') {
      collectionFilter = null;
      updateCollectionFilterView();
      return;
    }
    if (action === 'back') return renderOverview().catch((error) => show('Vault', 'Storage error', errorHtml(error)));
    if (action === 'retry') return openPersonalCollection();
    if (action === 'export') {
      try { await exportBackup(); } catch (error) { show('Vault backup', 'Export failed', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`); }
      return;
    }
    if (action === 'snooze-export') {
      const state = getBackupReminder();
      state.snoozedUntil = Date.now() + BACKUP_REMINDER_INTERVAL;
      saveBackupReminder();
      return renderOverview();
    }
    if (action === 'select-import') {
      const input = document.querySelector('[data-pc-import]');
      if (input) input.click();
      return;
    }
    if (action === 'merge' || action === 'replace') return applyImport(action);
    if (action === 'batch') return showBatch(button.dataset.id);
    if (action === 'edit' || action === 'duplicate') {
      const entry = entries.find((item) => item.id === button.dataset.id);
      if (entry) return showRecordForm([entry], entry, action);
      else throw new Error('This Vault entry no longer exists.');
      return;
    }
    if (action === 'delete') return deleteEntry(button.dataset.id);
  }

  function onChange(event) {
    if (event.target.matches('[data-pc-import]')) {
      importFromFile(event.target);
      return;
    }
    const finenessSelect = event.target.closest('[data-pc-fineness]');
    if (finenessSelect) {
      const input = finenessSelect.parentElement.querySelector('input');
      input.hidden = finenessSelect.value !== CUSTOM_CLASSIFICATION;
      input.value = finenessSelect.value === CUSTOM_CLASSIFICATION ? '' : finenessSelect.value;
      const reset = finenessSelect.parentElement.querySelector('[data-pc-action="fineness-list"]');
      if (reset) {
        finenessSelect.hidden = !input.hidden;
        reset.hidden = input.hidden;
        if (!input.hidden) input.focus();
      }
      return;
    }
    const classificationSelect = event.target.closest('[data-pc-classification-select]');
    if (classificationSelect) {
      const fieldName = classificationSelect.dataset.pcClassificationSelect;
      const customInput = classificationSelect.closest('.pc-classification-field').querySelector(`[data-pc-classification-custom="${fieldName}"]`);
      if (classificationSelect.value === CUSTOM_CLASSIFICATION) {
        if (classificationSelect.dataset.pcCurrent !== CUSTOM_CLASSIFICATION) customInput.value = '';
        customInput.hidden = false;
      } else {
        customInput.value = classificationSelect.value;
        customInput.hidden = true;
      }
      const reset = classificationSelect.closest('.pc-field').querySelector('[data-pc-action="classification-list"]');
      if (reset) {
        classificationSelect.hidden = !customInput.hidden;
        reset.hidden = customInput.hidden;
        if (!customInput.hidden) customInput.focus();
      }
      classificationSelect.dataset.pcCurrent = classificationSelect.value;
      if (fieldName === 'type') refreshVariantOptions(classificationSelect.closest('.pc-record-item'));
      return;
    }
    const family = event.target.closest('[data-pc-family]');
    if (family) {
      refreshClassificationSection(family.closest('.pc-record-item'));
      return;
    }
    const customClassification = event.target.closest('[data-pc-classification-custom]');
    if (customClassification) {
      if (customClassification.dataset.pcClassificationCustom === 'type') {
        refreshClassificationSection(customClassification.closest('.pc-record-item'));
      }
      return;
    }
    const metal = event.target.closest('[data-pc-metal]');
    if (metal) {
      const section = metal.closest('.pc-record-item');
      section.classList.toggle('is-ag', metal.value === 'silver');
      section.classList.toggle('is-au', metal.value === 'gold');
      const familyList = section.querySelector('datalist');
      familyList.replaceChildren(...familyOptions(metal.value).map((value) => {
        const option = document.createElement('option');
        option.value = core.displayCategory(value, metal.value);
        return option;
      }));
      updateWeightPresets(section, metal.value);
      refreshClassificationSection(section);
      return;
    }
    const weightBasis = event.target.closest('[data-pc-form] select[name^="weightBasis-"]');
    if (weightBasis) {
      const index = weightBasis.name.slice('weightBasis-'.length);
      const gross = weightBasis.value === 'gross';
      const label = weightBasis.closest('.pc-record-item').querySelector(`[data-pc-weight-label="${index}"]`);
      const help = weightBasis.closest('.pc-record-item').querySelector(`[data-pc-weight-help="${index}"]`);
      const weightInput = weightBasis.closest('.pc-record-item').querySelector('[data-pc-weight-input]');
      const preset = weightBasis.closest('.pc-record-item').querySelector('[data-pc-weight-preset]');
      if (preset && weightBasis.closest('.pc-custom-form')) preset.value = '';
      label.textContent = gross ? 'Gross weight per item' : 'Fine weight per item';
      if (weightInput) weightInput.step = 'any';
      help.textContent = gross
        ? 'Fineness is required and will be applied to this gross weight. Enter no more than five decimal places.'
        : 'This is the fine-metal content per item; fineness is retained as descriptive data only.';
      return;
    }
    const weightUnit = event.target.closest('.pc-custom-form select[name^="weightUnit-"]');
    if (weightUnit) {
      weightUnit.closest('.pc-record-item').querySelector('[data-pc-weight-preset]').value = '';
      return;
    }
    const weightPreset = event.target.closest('[data-pc-weight-preset]');
    if (weightPreset && weightPreset.value !== '') {
      const index = weightPreset.dataset.pcWeightPreset;
      const form = weightPreset.closest('form');
      const section = weightPreset.closest('.pc-record-item');
      const metal = inputValue(form, `metal-${index}`);
      const preset = WEIGHT_PRESETS[metal] && WEIGHT_PRESETS[metal][Number(weightPreset.value)];
      if (!preset) throw new Error('The selected weight shortcut is unavailable.');
      form.elements.namedItem(`weightBasis-${index}`).value = 'fine';
      const presetWeight = form.elements.namedItem(`weightPerPiece-${index}`);
      presetWeight.value = String(preset[1]);
      delete presetWeight.dataset.pcRawWeight;
      form.elements.namedItem(`weightUnit-${index}`).value = preset[2];
      section.querySelector(`[data-pc-weight-label="${index}"]`).textContent = 'Fine weight per item';
      section.querySelector(`[data-pc-weight-help="${index}"]`).textContent = 'This is the fine-metal content per item; fineness is retained as descriptive data only.';
      if (!weightPreset.closest('.pc-custom-form')) weightPreset.value = '';
      return;
    }
    const include = event.target.closest('[data-pc-include]');
    if (include) {
      const section = include.form.querySelectorAll('.pc-record-item')[Number(include.dataset.pcInclude)];
      section.classList.toggle('pc-skipped', !include.checked);
      section.querySelectorAll('input, select, textarea').forEach((input) => {
        if (input === include) return;
        if (!include.checked) {
          input.dataset.pcWasDisabled = String(input.disabled);
          input.disabled = true;
        } else {
          input.disabled = input.dataset.pcWasDisabled === 'true';
          delete input.dataset.pcWasDisabled;
        }
      });
      return;
    }
    const select = event.target.closest('[data-pc-form] select[name^="form-"]');
    if (!select) return;
    const index = select.name.slice('form-'.length);
    const form = select.closest('form');
    const loose = select.value === 'loose';
    const units = form.elements.namedItem(`unitsPerPackage-${index}`);
    const packageCondition = form.querySelector(`[data-pc-package="${index}"]`);
    const assay = form.querySelector(`[data-pc-extra="assay"][data-pc-index="${index}"]`);
    const grading = form.querySelector(`[data-pc-extra="grading"][data-pc-index="${index}"]`);
    const individual = form.querySelector(`[data-pc-individual="${index}"]`);
    const quantityLabel = form.querySelector(`[data-pc-quantity-label="${index}"]`);
    const costLabel = form.querySelector(`[data-pc-cost-label="${index}"]`);
    const retailLabel = form.querySelector(`[data-pc-retail-label="${index}"]`);
    const unitsLabel = form.querySelector(`[data-pc-units-label="${index}"]`);
    if (units) {
      units.disabled = loose;
      if (loose) units.value = '1';
      const unitsField = units.closest('[data-pc-units-field]');
      if (unitsField) unitsField.hidden = loose;
    }
    if (packageCondition) packageCondition.hidden = loose;
    if (individual) {
      const individualRows = individual.querySelector('[data-pc-individual-rows]');
      if (individualRows) {
        individualRows.hidden = !loose;
        individual.querySelector('[data-pc-action="add-individual"]').hidden = !loose;
        individual.querySelector('[data-pc-loose-help]').hidden = !loose;
      }
    }
    if (loose && packageCondition) packageCondition.querySelector('select').value = 'unknown';
    if (quantityLabel) quantityLabel.textContent = loose ? 'Loose pieces' : 'Number of packages';
    if (costLabel) costLabel.textContent = loose ? 'Cost per piece ($)' : 'Cost per package ($)';
    if (retailLabel) retailLabel.textContent = loose ? 'Retail value per piece ($)' : 'Retail value per package ($)';
    if (unitsLabel) unitsLabel.textContent = loose ? 'Pieces per package (loose)' : 'Pieces in each package';
    if (assay) {
      assay.hidden = select.value !== 'assay-card';
      assay.open = select.value === 'assay-card';
    }
    if (grading) {
      grading.hidden = select.value !== 'graded-holder';
      grading.open = select.value === 'graded-holder';
    }
  }

  function onSubmit(event) {
    const form = event.target.closest('[data-pc-form]');
    if (!form) return;
    event.preventDefault();
    if (lockEnabled && Date.now() >= unlockedUntil) {
      lockCollection();
      return;
    }
    saveRecord(form);
  }

  const modalContent = document.getElementById('mlst');
  function resumeLockSession() {
    if (document.hidden || !lockEnabled || !unlockedUntil) return;
    if (Date.now() >= unlockedUntil) lockCollection();
  }
  document.addEventListener('visibilitychange', resumeLockSession);
  root.addEventListener('focus', resumeLockSession);
  const modal = document.getElementById('lpm');
  function noteVaultActivity(event) {
    if (!event.isTrusted || document.hidden || !lockEnabled || !unlockedUntil ||
        !modal.classList.contains('op') || !modal.classList.contains('pc-chrome')) return;
    if (Date.now() >= unlockedUntil) lockCollection();
    else startLockSession();
  }
  ['pointerdown', 'keydown', 'input', 'scroll', 'touchstart'].forEach((type) =>
    modal.addEventListener(type, noteVaultActivity, true));
  document.querySelector('#lpm .mcls').addEventListener('click', (event) => {
    if (!document.getElementById('lpm').classList.contains('pc-chrome')) return;
    const marker = currentItemHistory();
    const detail = modalContent.querySelector('[data-pc-detail]');
    if (!detail && !(marker && marker.view === 'photo')) return;
    event.stopImmediatePropagation();
    if (marker) root.history.back();
    else {
      const generation = ++navigationGeneration;
      returnToOwnedItem(detail.dataset.pcDetail, generation).catch((error) => show('Vault', 'Storage error', errorHtml(error)));
    }
  }, true);
  root.addEventListener('popstate', (event) => {
    if (ignoreHistoryPop) {
      ignoreHistoryPop = false;
      return;
    }
    const previous = historyView;
    const target = currentItemHistory(event.state);
    if (!previous && !target) return;
    if (!modal.classList.contains('op') || !modal.classList.contains('pc-chrome')) {
      historyView = null;
      return;
    }
    const previousDepth = previous ? previous.view === 'photo' ? 2 : 1 : 0;
    const targetDepth = target ? target.view === 'photo' ? 2 : 1 : 0;
    const restorePrevious = () => {
      const delta = previousDepth - targetDepth;
      if (delta) {
        ignoreHistoryPop = true;
        root.history.go(delta);
      }
    };
    if (lockEnabled && Date.now() >= unlockedUntil) {
      restorePrevious();
      lockCollection();
      return;
    }
    if (modalContent.querySelector('[data-pc-form]') && !root.confirm('Leave this form? Unsaved changes will be lost.')) {
      restorePrevious();
      return;
    }
    historyView = target;
    const generation = ++navigationGeneration;
    let task;
    if (target && target.view === 'photo') task = openPhoto(target.id, target.side, true, generation);
    else if (target) {
      if (target.view === 'form') writeItemHistory({ view: 'detail', id: target.id }, true);
      task = openEntry(target.id, generation);
    } else if (previous) task = returnToOwnedItem(previous.id, generation);
    if (task) task.catch((error) => {
      if (generation === navigationGeneration && modal.classList.contains('op') && modal.classList.contains('pc-chrome')) {
        show('Vault', 'Navigation failed', errorHtml(error));
      }
    });
  });
  modalContent.addEventListener('click', (event) => { onClick(event).catch((error) => show('Vault', 'Action failed', errorHtml(error))); });
  let detailSwipe = null;
  modalContent.addEventListener('touchstart', (event) => {
    const detail = event.target.closest('[data-pc-detail]');
    if (!detail || event.touches.length !== 1 || event.target.closest('button, input, select, textarea, a')) {
      detailSwipe = null;
      return;
    }
    detailSwipe = { detail, x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  modalContent.addEventListener('touchend', (event) => {
    if (!detailSwipe || event.changedTouches.length !== 1 || !detailSwipe.detail.isConnected) {
      detailSwipe = null;
      return;
    }
    const dx = event.changedTouches[0].clientX - detailSwipe.x;
    const dy = event.changedTouches[0].clientY - detailSwipe.y;
    const detail = detailSwipe.detail;
    detailSwipe = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const buttons = detail.querySelectorAll('.pc-detail-pagination button');
    const button = dx > 0 ? buttons[0] : buttons[1];
    if (button && !button.disabled) button.click();
  }, { passive: true });
  modalContent.addEventListener('touchcancel', () => { detailSwipe = null; });
  modalContent.addEventListener('pointerdown', (event) => {
    const trigger = event.target.closest('[data-pc-ratio-trigger]');
    if (!trigger || (event.button !== 0 && event.pointerType === 'mouse')) return;
    ratioHoldStart = { x: event.clientX, y: event.clientY };
    ratioHoldTimer = setTimeout(() => {
      ratioHoldTimer = null;
      ratioHoldFired = true;
      const options = document.getElementById(trigger.getAttribute('aria-controls'));
      if (options) {
        trigger.setAttribute('aria-expanded', 'true');
        options.hidden = false;
      }
    }, 650);
  });
  modalContent.addEventListener('pointermove', (event) => {
    if (!ratioHoldTimer || !ratioHoldStart) return;
    if (Math.abs(event.clientX - ratioHoldStart.x) > 10 || Math.abs(event.clientY - ratioHoldStart.y) > 10) {
      clearTimeout(ratioHoldTimer);
      ratioHoldTimer = null;
      ratioHoldStart = null;
    }
  });
  modalContent.addEventListener('pointerup', () => {
    if (ratioHoldTimer) clearTimeout(ratioHoldTimer);
    ratioHoldTimer = null;
    ratioHoldStart = null;
    if (ratioHoldFired) setTimeout(() => { ratioHoldFired = false; }, 0);
  });
  modalContent.addEventListener('pointercancel', () => {
    if (ratioHoldTimer) clearTimeout(ratioHoldTimer);
    ratioHoldTimer = null;
    ratioHoldStart = null;
    ratioHoldFired = false;
  });
  modalContent.addEventListener('change', (event) => {
    onChange(event);
    const section = event.target.closest('.pc-record-item');
    if (section) updateRetailPreview(section);
  });
  root.addEventListener('collection-spot-updated', () => {
    modalContent.querySelectorAll('[data-pc-form] .pc-record-item').forEach(updateRetailPreview);
  });
  modalContent.addEventListener('submit', onSubmit);
  modalContent.addEventListener('focusin', (event) => {
    const input = event.target.closest('[data-pc-money]');
    if (!input) return;
    if (input.dataset.pcRawValue != null) {
      input.value = input.dataset.pcRawValue;
      delete input.dataset.pcRawValue;
      return;
    }
    if (!input.value.trim()) return;
    const value = parsedMoneyInput(input.value);
    if (value !== null) input.value = String(value);
  });
  modalContent.addEventListener('focusout', (event) => {
    const input = event.target.closest('[data-pc-money]');
    if (!input || !input.value.trim()) return;
    const value = parsedMoneyInput(input.value);
    if (value !== null) {
      input.dataset.pcRawValue = String(value);
      input.value = currency(value);
    }
  });
  modalContent.addEventListener('input', (event) => {
    event.target.classList.remove('pc-copied-identifier');
    const editedNumber = event.target.closest('[data-pc-raw-number]');
    if (editedNumber) delete editedNumber.dataset.pcRawNumber;
    const input = event.target.closest('[data-pc-money]');
    if (input) {
      delete input.dataset.pcRawValue;
      const section = input.closest('.pc-record-item');
      if (section) updateRetailPreview(section);
      return;
    }
    const classification = event.target.closest('[data-pc-classification-custom="type"]');
    if (classification) refreshVariantOptions(classification.closest('.pc-record-item'));
    const weight = event.target.closest('.pc-custom-form [data-pc-weight-input]');
    if (weight) weight.closest('.pc-record-item').querySelector('[data-pc-weight-preset]').value = '';
    const editedWeight = event.target.closest('[data-pc-weight-input]');
    if (editedWeight) delete editedWeight.dataset.pcRawWeight;
    const section = event.target.closest('.pc-record-item');
    if (section) updateRetailPreview(section);
  });
  document.getElementById('mhactions').addEventListener('click', (event) => {
    if (!event.target.closest('[data-pc-action]')) return;
    onClick(event).catch((error) => show('Vault', 'Action failed', errorHtml(error)));
  });

  document.getElementById('vault').addEventListener('click', openPersonalCollection);

  root.openPersonalCollection = openPersonalCollection;
  root.openPurchaseRecording = async function () {
    if (requireCollectionUnlock('record')) return;
    try {
      await loadCollection();
      pendingBasket = root.getBasketCollectionItems();
      await showRecordForm(pendingBasket, null, 'record');
    } catch (error) {
      show('Record Basket as Owned', 'Could not load', `${errorHtml(error)}<div class="pc-actions"><button type="button" data-pc-action="back">Back to Vault</button></div>`);
    }
  };
})(window);
