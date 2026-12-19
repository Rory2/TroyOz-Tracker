 /*==DATA & STATE==*/
    const $ = id => document.getElementById(id),
        { FL } = BB.ch1,
        { cat } = BB.ch2,
        catalogIndex = CatalogState.indexCatalog(cat),
        sectionIds = Object.fromEntries(Object.entries(cat).map(([metal, sections]) => [metal, sections.map(section => section.flatMap(group => group.i.map(item => item.catalogId)))])),
        { notes } = BB.ch3,
        SK = 'bb_v43_state',
        TARGET_OFFSETS = [-10, -7, -5, -3, -2, 0, 2, 5, 8, 10, 15, 20],
        GLB = '<svg class="glb" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35"><circle cx="8" cy="8" r="6.2"/><ellipse cx="8" cy="8" rx="2.9" ry="6.2"/><path d="M2 8h12M3.2 4.8h9.6M3.2 11.2h9.6"/></svg>',
        ICR = '<i class="ic r"></i>',
        ICB = '<i class="ic b"></i>';
    let curM = 'silver',
        curS = 0,
        selI = 0,
        spl = 0,
        cmb = 0,
        openA = {},
        openWorldCountries = new Set(),
        lotM = {},
        qtyM = {},
        bsk = {},
        spot = { silver: 41.54, gold: 3580.76 },
        pSpot = { silver: 41.54, gold: 3580.76 },
        pGsr = 3580.76 / 41.54,
        tgt = { silver: 41.54, gold: 3580.76 },
        custT = { silver: 0, gold: 0 },
        targetOffsets = { silver: null, gold: null },
        activeCalc = null,
        lpT = null,
        lpF = 0,
        stateBlocked = false;
    const f2 = window.CollectionCore.formatCurrency;
    /*==STORE==*/
    function rSt() { let raw = null; try { raw = localStorage.getItem(SK) } catch (e) {} if (!raw) try { raw = sessionStorage.getItem(SK) } catch (e) {}
        if (!raw && window.name && window.name.startsWith(SK + ':')) raw = window.name.slice(SK.length + 1); return raw }

    function wSt(s) { let stored = false; try { localStorage.setItem(SK, s); stored = true } catch (e) {} try { sessionStorage.setItem(SK, s); stored = true } catch (e) {} try { window.name = SK + ':' + s; stored = true } catch (e) {} return stored }

    function svSt() { if (stateBlocked) return false;
        return wSt(JSON.stringify({ stateVersion: CatalogState.VERSION, curM, curS, selectedId: lKey(selI), spl, cmb, lotM, qtyM, bsk, tgt, custT, targetOffsets, spot, shp: $('shp').value })) }

    function ldSt() { let r = rSt(); if (!r) return; try {
            const migrated = CatalogState.migrate(JSON.parse(r), BB.ch2.legacyIds, catalogIndex);
            const d = migrated.state;
            if ((d.shp != null && d.shp !== '' && (!Number.isFinite(Number(d.shp)) || Number(d.shp) < 0)) ||
                (d.tgt && ['silver', 'gold'].some(m => !Number.isFinite(d.tgt[m]) || d.tgt[m] < 0)) ||
                (d.targetOffsets != null && (typeof d.targetOffsets !== 'object' || Array.isArray(d.targetOffsets) ||
                    ['silver', 'gold'].some(m => d.targetOffsets[m] !== null && !TARGET_OFFSETS.includes(d.targetOffsets[m]))))) {
                throw new Error('Saved budget settings contain an invalid target, spot offset, or shipping amount.');
            }
            stateBlocked = false;
            if (d.spot) { spot = d.spot;
                pSpot = { ...spot };
                pGsr = spot.gold / spot.silver } if (d.tgt) tgt = d.tgt; if (d.custT) custT = d.custT; targetOffsets = d.targetOffsets || { silver: null, gold: null }; lotM = d.lotM; qtyM = d.qtyM; bsk = d.bsk; if (typeof d.spl === 'number') spl = d.spl; if (typeof d.cmb === 'number') cmb = d.cmb; curM = d.curM; curS = d.curS; selI = catalogIndex.get(d.selectedId).i; if (d.shp != null) $('shp').value = d.shp;
            if (migrated.migrated && !svSt()) throw new Error('Could not save the migrated app state.');
        } catch (e) {
            stateBlocked = true;
            console.error('Could not load or migrate saved app state:', e);
            alert('Your saved app settings or basket could not be loaded or migrated. They have not been overwritten; app changes will not be saved. See the console for details.');
        } }
    /*==HELPERS==*/
    const rIcon = (cc, nm) => (cc ? `<span class="flg${cc==='SF'?' dbl':''}">${FL[cc]}</span>` : GLB) + (/Bar \/ Round/.test(nm) ? `${ICB}${ICR}` : (/Bar/.test(nm) ? ICB : ICR)),
        lKey = (i, m = curM, s = curS) => sectionIds[m][s][i],
        getLot = (i, k = lKey(i)) => lotM[k] || 1,
        getQty = (i, k = lKey(i)) => qtyM[k] || 1,
        effShp = () => parseFloat($('shp').value) || 0,
        fExact = value => {
            if (!Number.isFinite(value) || value < 0) throw new TypeError('Budget amount must be a non-negative finite number.');
            return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        },
        bidText = value => value == null ? 'No bid' : fExact(value),
        fUsd = f2;

    function findItem(k) { return catalogIndex.get(k) || null }

    function isWorldCountryGroup(metal, group) {
        return (metal === 'silver' && group === 'World Sovereign') ||
            (metal === 'gold' && ['World Bullion Coins', 'World Fractional & Historical Gold'].includes(group));
    }

    window.getCollectionItemShapes = function (entry) {
        const found = entry.catalogItemId ? findItem(entry.catalogItemId) : null;
        return CatalogState.collectionItemShapes(entry, found && found.it[0]);
    };

    window.renderCollectionShapes = shapes => shapes.map(shape => shape === 'bar' ? ICB : ICR).join('');
    window.getCollectionItemIcons = function (entry) {
        const found = entry.catalogItemId ? findItem(entry.catalogItemId) : null,
            cc = found && found.it[7];
        return (cc ? `<span class="flg${cc==='SF'?' dbl':''}">${FL[cc]}</span>` : GLB) +
            window.renderCollectionShapes(window.getCollectionItemShapes(entry));
    };

    function flsEl(el) { el.classList.add('fls');
        setTimeout(() => el.classList.remove('fls'), 360) }
    /*==CHROME & CONTROLS==*/
    function syncChrome() { let g = curM === 'gold';
        document.body.classList.toggle('gm', g);
        $('mth').content = g ? '#080603' : '#04070d';
        $('tsil').className = g ? '' : 'as';
        $('tgld').className = g ? 'ag' : '';
        $('sub0').innerText = g ? 'Currencies & Coins' : 'U.S. & World Coins';
        $('sub1').innerText = g ? 'Fractional Grams & Bars' : 'Fractional & Bars';
        $('sub0').className = curS === 0 ? 'on' : '';
        $('sub1').className = curS === 1 ? 'on' : '';
        $('tw').classList.toggle('on', !!spl);
        $('shplbl').classList.toggle('cmb', !!cmb);
        $('shptxt').innerText = cmb ? 'Shipping · Combined' : 'Shipping';
        $('shp').classList.remove('dim');
        $('qty').value = getQty(selI);
        $('sag').innerText = f2(spot.silver);
        $('sau').innerText = f2(spot.gold);
        $('gsr').innerText = (spot.gold / spot.silver).toFixed(1);
        $('pnote').innerHTML = notes[curM][curS];
        updBsk() }

    function fmtTop(sp, p) { if (typeof sp === 'number') return `${f2(sp * p)} Face`; if (typeof sp === 'string') { if (sp.startsWith('o:')) { let v = +(parseFloat(sp.slice(2)) * p).toFixed(4); return Number.isInteger(v) ? `${v} Troy Ounce${v>1?'s':''}` : `${v} ozt` } if (sp.startsWith('g:')) { let v = parseFloat(sp.slice(2)) * p,
                    d = v < 1 ? 1 : (Number.isInteger(v) ? 0 : 2); return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: 2 }) + 'g' } } return p > 1 ? `${p} × ${sp}` : sp }
    const togSplit = () => { spl = spl ? 0 : 1;
            $('tw').classList.toggle('on', !!spl); if (!spl) clsM();
            svSt() },
        togCmb = () => { cmb = cmb ? 0 : 1;
            syncChrome();
            render();
            svSt() };

    function setM(m) { curM = m;
        curS = 0;
        selI = 0;
        openA = {};
        $('tgt').value = tgt[m].toFixed(2);
        syncChrome();
        render();
        svSt() }

    function setS(s) { curS = s;
        selI = 0;
        openA = {};
        syncChrome();
        render();
        svSt() }

    function selRow(e, i) { if (lpF || swF) { lpF = 0;
            swF = 0; return } if (selI === i) { if (spl) { if (e && e.clientX < window.innerWidth / 2) stpQty(-1);
                else stpQty(1) } } else { selI = i;
            $('qty').value = getQty(i);
            render();
            svSt() } }

    function togAcc(e, i) { e.stopPropagation();
        openA[i] = !openA[i];
        render() }

    function togWorldCountry(key) {
        if (openWorldCountries.has(key)) openWorldCountries.delete(key);
        else openWorldCountries.add(key);
        render();
        $(`world-country-${key}`).focus({ preventScroll: true });
    }

    function setMult(e, i, q) { e.stopPropagation(); let k = lKey(i);
        lotM[k] = q;
        selI = i;
        $('qty').value = getQty(i, k);
        syncChrome();
        render();
        svSt() }

    function saveT() { let v = parseFloat($('tgt').value);
        tgt[curM] = isNaN(v) ? 0 : v;
        custT[curM] = 1;
        targetOffsets[curM] = null;
        svSt() }

    function updateBudgetInput(input) {
        if (input.value !== '' && (!Number.isFinite(input.valueAsNumber) || input.valueAsNumber < 0)) {
            alert('Enter a non-negative amount for target and shipping.');
            input.value = '0.00';
        }
        if (input.id === 'tgt') saveT();
        syncChrome();
        render();
        svSt();
    }

    function useSpot() { tgt[curM] = spot[curM];
        custT[curM] = 0;
        targetOffsets[curM] = null;
        $('tgt').value = spot[curM].toFixed(2);
        syncChrome();
        render();
        svSt() }

    function nrmUsd(e) { let v = parseFloat(e.value);
        e.value = (isNaN(v) ? 0 : v).toFixed(2);
        syncChrome();
        render();
        svSt() }

    function setQty(v) { let p = parseInt(v, 10);
        qtyM[lKey(selI)] = (isNaN(p) || p < 1) ? 1 : p;
        syncChrome();
        render();
        svSt() }

    function nrmQty() { let e = $('qty'),
            p = parseInt(e.value, 10); if (isNaN(p) || p < 1) { e.value = 1;
            qtyM[lKey(selI)] = 1;
            syncChrome();
            render() } svSt() }

    function stpQty(d) { let e = $('qty'),
            n = Math.max(1, (parseInt(e.value, 10) || 1) + d);
        e.value = n;
        qtyM[lKey(selI)] = n;
        syncChrome();
        render();
        svSt() }

    function rstAll() { tgt = { silver: spot.silver, gold: spot.gold };
        custT = { silver: 0, gold: 0 };
        targetOffsets = { silver: null, gold: null };
        $('tgt').value = spot[curM].toFixed(2);
        $('shp').value = '0.00';
        cmb = 0;
        spl = 0;
        openA = {};
        lotM = {};
        qtyM = {};
        bsk = {};
        $('qty').value = 1;
        clsM();
        syncChrome();
        render();
        svSt() }
    /*==BASKET==*/
/*==BASKET==*/
    function addBsk(k) { let q = qtyM[k] || 1; if (bsk[k]) { qtyM[k] = q + 1; if (k === lKey(selI)) $('qty').value = qtyM[k] } else bsk[k] = 1;
        syncChrome();
        render();
        svSt() }

    function remBsk(k) { delete bsk[k];
        syncChrome();
        render();
        svSt() }

    function adjBsk(k, d) { let n = (qtyM[k] || 1) + d; if (n < 1) delete bsk[k];
        else { qtyM[k] = n;
            bsk[k] = 1; if (k === lKey(selI)) $('qty').value = n } syncChrome();
        render();
        svSt() }

    function clrBsk() { bsk = {};
        clsM();
        syncChrome();
        render();
        svSt() }
    window.clrBsk = clrBsk;

    function calcBsk() {
        const ks = Object.keys(bsk);
        let agOz = 0,
            auOz = 0,
            agMelt = 0,
            auMelt = 0,
            agBid = 0,
            auBid = 0,
            agRows = [],
            auRows = [];
        for (const k of ks) {
            const f = findItem(k);
            if (!f) throw new Error(`Unknown basket item: ${k}`);
            const tp = getLot(f.i, k) * getQty(f.i, k),
                oz = f.it[3] * tp,
                tv = f.m === curM ? (parseFloat($('tgt').value) || 0) : tgt[f.m],
                melt = oz * spot[f.m],
                gross = oz === 0 ? ((typeof f.it[2] === 'number' ? f.it[2] : 1) * tp) : (oz * tv),
                entry = { k, f, tp, oz, melt, gross };
            if (f.m === 'gold') {
                auOz += oz;
                auMelt += melt;
                auBid += gross;
                auRows.push(entry);
            } else {
                agOz += oz;
                agMelt += melt;
                agBid += gross;
                agRows.push(entry);
            }
        }
        const n = agRows.length + auRows.length,
            shp = BudgetCore.shippingTotal(effShp(), !!cmb, n),
            netBid = BudgetCore.maxBid(agBid + auBid, shp);
        return { n, agOz, auOz, agMelt, auMelt, agBid, auBid, agRows, auRows, shp, netBid };
    }

    window.getBasketCollectionItems = function () {
        return Object.keys(bsk).map((key) => {
            const found = findItem(key);
            if (!found) throw new Error(`Unknown basket item: ${key}`);
            const lot = getLot(found.i, key),
                quantity = getQty(found.i, key),
                option = Array.isArray(found.it[5]) ? found.it[5].find((item) => item[0] === lot) : null,
                label = option ? option[1] : '',
                form = /assay|card/i.test(found.it[0]) || /assay|card/i.test(label) ? 'assay-card' :
                    /roll/i.test(label) ? 'roll' :
                    /tube/i.test(label) ? 'tube' :
                    /sheet/i.test(label) && /combibar/i.test(found.it[0]) ? 'combi-sheet' :
                    /strip/i.test(label) && /combibar/i.test(found.it[0]) ? 'combi-strip' :
                    /sheet|strip/i.test(label) ? 'other' : 'loose',
                isPackaged = form !== 'loose';
            const fineness = /Amer\. Gold Eagle \/ Buffalo/.test(found.it[0])
                ? null : window.CollectionCore.parseFineness(found.it[1]);
            return {
                catalogItemId: found.it.catalogId || null,
                name: found.it[0],
                metal: found.m,
                category: found.group,
                type: found.it.worldType || found.it[0],
                variant: found.it.worldVariant || '',
                basketKey: key,
                fineOztPerPiece: found.it[3],
                fineness,
                grossOztPerPiece: fineness ? found.it[3] / fineness : null,
                form,
                quantity: isPackaged ? quantity : quantity * lot,
                unitsPerPackage: isPackaged ? lot : 1,
                collectionUnitLabel: isPackaged ? form : 'loose'
            };
        });
    };

    window.removeBasketCollectionItems = function (keys) {
        if (!Array.isArray(keys) || keys.some((key) => typeof key !== 'string')) {
            throw new TypeError('Basket item keys must be an array of strings.');
        }
        const removedKeys = Array.from(new Set(keys)).filter((key) => Object.prototype.hasOwnProperty.call(bsk, key));
        if (!removedKeys.length) return true;
        const removed = {};
        removedKeys.forEach((key) => {
            removed[key] = bsk[key];
            delete bsk[key];
        });
        if (!svSt()) {
            Object.assign(bsk, removed);
            return false;
        }
        syncChrome();
        render();
        return true;
    };

    window.getCollectionSpotSnapshot = function () {
        return { silver: spot.silver, gold: spot.gold };
    };

    function updBsk() {
        const b = calcBsk(),
            bar = $('bbar');
        if (!b.n) {
            bar.classList.remove('on');
            return;
        }
        bar.classList.add('on');
        $('bblt').innerText = `Basket · ${b.n} Item${b.n > 1 ? 's' : ''}`;
        const pts = [];
        if (b.agOz > 0) pts.push(`<span class="oz-ag">${b.agOz.toFixed(4)} Ag</span>`);
        if (b.auOz > 0) pts.push(`<span class="oz-au">${b.auOz.toFixed(4)} Au</span>`);
        if (!pts.length) pts.push('<span class="oz-au">0.0000 Au</span>');
        $('bbrt').innerHTML = `${pts.join(' <span class="bsep">/</span> ')} <span class="bsep">·</span> <span class="btot">${bidText(b.netBid)}</span>`;
    }

    function jumpToItem(k) {
        const f = findItem(k);
        if (!f) return;
        clsM();
        if (curM !== f.m) setM(f.m);
        if (curS !== f.s) setS(f.s);
        if (isWorldCountryGroup(f.m, f.group)) {
            const gi = cat[f.m][f.s].findIndex(group => group.g === f.group);
            openWorldCountries.add(`${f.m}-${gi}-${f.it[7]}`);
        }
        selI = f.i;
        $('qty').value = getQty(f.i, k);
        render();
        svSt();
        setTimeout(() => {
            const row = $(`catalog-${k}`);
            if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 40);
    }

    function jmpBsk(k) { jumpToItem(k) }

    async function cpyBsk(btn) {
        const b = calcBsk();
        if (!b.n) return;
        const lines = ["Troy-O'z Tracker — Basket Summary"];
        [...b.agRows, ...b.auRows].forEach(e => {
            const tag = e.f.m === 'gold' ? 'Au' : 'Ag',
                ib = BudgetCore.maxBid(e.gross, 0);
            lines.push(`• ${e.tp}x ${e.f.it[0]} (${e.oz.toFixed(4)} ozt ${tag}) — Budget before shipping ${bidText(ib)}`);
        });
        lines.push('--------------------------------');
        if (b.agOz > 0) lines.push(`Pure Silver (Ag): ${b.agOz.toFixed(4)} ozt (${f2(b.agMelt)})`);
        if (b.auOz > 0) lines.push(`Pure Gold (Au):   ${b.auOz.toFixed(4)} ozt (${f2(b.auMelt)})`);
        lines.push(`Combined Melt:    ${f2(b.agMelt + b.auMelt)}`);
        lines.push(`Shipping:        ${cmb ? 'Combined' : 'Per line'} ${fExact(b.shp)}`);
        lines.push(`Combined Budget Bid: ${bidText(b.netBid)}`);
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
            alert('Copy Summary is unavailable in this browser.');
            return;
        }
        try {
            await navigator.clipboard.writeText(lines.join('\n'));
        } catch (error) {
            console.error('Could not copy basket summary:', error);
            alert('Could not copy the basket summary. Check clipboard permissions and try again.');
            return;
        }
        if (btn) {
            const original = btn.innerText;
            btn.innerText = 'Copied ✓';
            setTimeout(() => { btn.innerText = original; }, 1400);
        }
    }

    function rBskRow(e) {
        const ib = BudgetCore.maxBid(e.gross, 0),
            mc = e.f.m === 'gold' ? 'is-au' : 'is-ag',
            ico = rIcon(e.f.it[7], e.f.it[0]);
        return `<div class="birow ${mc}" onclick="jmpBsk('${e.k}')" ontouchstart="bRowS(event)" ontouchmove="bRowM(event)" ontouchend="bRowE('${e.k}')" onpointerdown="bRowS(event)" onpointermove="bRowM(event)" onpointerup="bRowE('${e.k}')"><div class="bi-l"><div class="bi-ico">${ico}</div><div><b>${e.f.it[0]} <span class="qbdg">${e.tp}x</span></b><small>${e.oz.toFixed(4)} ozt · Melt ${f2(e.melt)}</small></div></div><div class="bval"><b>${bidText(ib)}</b><small>Before shipping<br>← rem · dup →</small></div></div>`;
    }

    function opnBsk() {
        const b = calcBsk();
        if (!b.n) {
            clsM();
            return;
        }
        const mixed = b.agRows.length > 0 && b.auRows.length > 0;
        let rowsHtml = '';
        if (mixed) {
            rowsHtml = '<div class="bgrp-hdr ag">Silver Items</div>' + b.agRows.map(rBskRow).join('') +
                '<div class="bgrp-hdr au">Gold Items</div>' + b.auRows.map(rBskRow).join('');
        } else {
            rowsHtml = (b.agRows.length ? b.agRows : b.auRows).map(rBskRow).join('');
        }
        const totMelt = b.agMelt + b.auMelt,
            agPct = totMelt > 0 ? (b.agMelt / totMelt) * 100 : 0,
            auPct = totMelt > 0 ? 100 - agPct : 0;
        let valuesHtml = '';
        if (b.agOz > 0) valuesHtml += `<div class="crow"><span>Pure Silver (Ag):</span><b class="ag-v">${b.agOz.toFixed(4)} ozt · ${f2(b.agMelt)}</b></div>`;
        if (b.auOz > 0) valuesHtml += `<div class="crow"><span>Pure Gold (Au):</span><b class="au-v">${b.auOz.toFixed(4)} ozt · ${f2(b.auMelt)}</b></div>`;
        const barHtml = totMelt > 0 ? `<div class="vbar" title="Melt Ratio: Ag ${agPct.toFixed(2)}% / Au ${auPct.toFixed(2)}%"><div class="vbar-ag" style="width:${agPct.toFixed(2)}%"></div><div class="vbar-au" style="width:${auPct.toFixed(2)}%"></div></div>` : '';
        shwM(`Basket · ${b.n} Item${b.n > 1 ? 's' : ''}`, 'Tap Jump · Swipe ±', `${rowsHtml}<div class="cboxm">${valuesHtml}${barHtml}<div class="crow"><span>Combined Melt Value:</span><b>${f2(totMelt)}</b></div><div class="crow"><span>Shipping:</span><b>${cmb ? 'Combined' : 'Per line'} ${fExact(b.shp)}</b></div><div class="crow"><span>Combined Budget Bid:</span><b class="${b.netBid == null ? 'neg' : 'pos'}">${bidText(b.netBid)}</b></div>${b.netBid == null ? '<div class="crow"><span>Shipping alone exceeds your target.</span></div>' : ''}<div class="bact"><button type="button" class="clr" onclick="clrBsk()">Clear</button><button type="button" onclick="cpyBsk(this)">Copy Summary</button><button type="button" class="record-owned" onclick="openPurchaseRecording()">Record as Owned</button><button type="button" onclick="clsM()">Done</button></div></div>`);
        $('lpm').classList.add('bsk-m');
    }

    /*==GESTURES (HOLD & SWIPE)==*/
    let lpX = 0,
        lpY = 0,
        swF = 0,
        swE = null,
        swDx = 0;

    function bindHold(el, fn, ms = 460, when = null) { let t = null,
            sx = 0,
            sy = 0; const clr = () => { if (t) { clearTimeout(t);
                t = null } el.classList.remove('hld') };
        el.addEventListener('pointerdown', e => { if ((e.button && e.button !== 0) || (when && !when())) return;
            lpF = 0;
            sx = e.clientX;
            sy = e.clientY;
            el.classList.add('hld');
            const delay = typeof ms === 'function' ? ms() : ms;
            t = setTimeout(() => { lpF = 1;
                clr(); if (navigator.vibrate) try { navigator.vibrate(delay >= 900 ? [18, 45, 18] : 16) } catch (x) {} fn() }, delay) });
        el.addEventListener('pointermove', e => { if (t && (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9)) clr() });
        el.addEventListener('pointerup', clr);
        el.addEventListener('pointercancel', clr) }

    function rowS(e, gi, ii) { if (e.target.closest('td.rail')) return;
        lpC();
        lpF = 0;
        swF = 0;
        swDx = 0; let p = e.touches ? e.touches[0] : e;
        lpX = p.clientX;
        lpY = p.clientY;
        swE = e.currentTarget;
        swE.classList.add('hld');
        lpT = setTimeout(() => { lpF = 1; if (swE) { swE.classList.remove('hld');
                swE.style.transform = '' } if (navigator.vibrate) try { navigator.vibrate(18) } catch (x) {}
            if (spl) opnPcgs(gi, ii);
            else opnCalc(gi, ii) }, 460) }

    function rowM(e) { if (!swE) return; let p = e.touches ? e.touches[0] : e,
            dx = p.clientX - lpX,
            dy = p.clientY - lpY; if (Math.abs(dx) > 10 || Math.abs(dy) > 10) { if (lpT) { clearTimeout(lpT);
                lpT = null } swE.classList.remove('hld') } if (spl && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) { swDx = dx;
            swE.style.transform = `translateX(${Math.max(-52,Math.min(52,dx*.45))}px)` } }

    function rowE(k) { if (lpT) { clearTimeout(lpT);
            lpT = null } if (swE) { swE.classList.remove('hld');
            swE.style.transform = '' } if (Math.abs(swDx) > 40) { swF = 1; if (navigator.vibrate) try { navigator.vibrate(14) } catch (x) {}
            if (swDx > 0) addBsk(k);
            else remBsk(k) } swDx = 0;
        swE = null }

    function lpC() { if (lpT) { clearTimeout(lpT);
            lpT = null } if (swE) { swE.classList.remove('hld');
            swE.style.transform = '';
            swE = null } swDx = 0 }
    let bSx = 0,
        bSy = 0,
        bDx = 0,
        bEl = null;

    function bRowS(e) { let p = e.touches ? e.touches[0] : e;
        bSx = p.clientX;
        bSy = p.clientY;
        bDx = 0;
        bEl = e.currentTarget }

    function bRowM(e) { if (!bEl) return; let p = e.touches ? e.touches[0] : e,
            dx = p.clientX - bSx,
            dy = p.clientY - bSy; if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { bDx = dx;
            bEl.style.transform = `translateX(${Math.max(-52,Math.min(52,dx*.45))}px)` } }

    function bRowE(k) { if (bEl) bEl.style.transform = ''; if (Math.abs(bDx) > 36) { if (navigator.vibrate) try { navigator.vibrate(14) } catch (x) {} adjBsk(k, bDx > 0 ? 1 : -1);
            opnBsk() } bDx = 0;
        bEl = null }
    /*==MODALS==*/
    function shwM(ttl, bdg, html) { $('lpm').classList.remove('bsk-m', 'pc-chrome');
        activeCalc = null;
        document.documentElement.classList.remove('pc-open');
        window.getSelection()?.removeAllRanges();
        $('mtt').innerHTML = ttl;
        $('mbdg').innerText = bdg;
        $('mhactions').innerHTML = '';
        $('lpm').querySelector('.mcls').hidden = false;
        $('lpm').querySelector('.mcls').setAttribute('aria-label', 'Close dialog');
        $('lpm').querySelector('.mcrd').classList.remove('pc-modal');
        $('mlst').innerHTML = html;
        $('lpm').classList.add('op') }

    function clsM(e) { if (e && e.target !== $('lpm')) return;
        activeCalc = null;
        $('lpm').classList.remove('op', 'bsk-m', 'pc-chrome');
        document.documentElement.classList.remove('pc-open') }

    function openIphoneInstall() {
        shwM('Install on iPhone', 'Simple steps', `<div class="install-help">
            <ol>
                <li>If this page opened inside Messages, tap <b>Copy link</b> below.</li>
                <li>If you copied the link, open <b>Safari</b>, paste it in the address bar, and go to it. Otherwise, stay in Safari.</li>
                <li>In Safari, tap <b>Share</b> (the square with an arrow). You may need to tap <b>…</b> first.</li>
                <li>Scroll down and tap <b>Add to Home Screen</b>. If shown, turn on <b>Open as Web App</b>, then tap <b>Add</b>.</li>
            </ol>
            <label for="install-link">App link</label>
            <input id="install-link" type="text" readonly>
            <button type="button" onclick="copyInstallLink()">Copy link</button>
            <p id="install-copy-status" role="status" aria-live="polite"></p>
            <p>Already using the Vault in your browser? Export a backup first; the installed app may have separate Vault data.</p>
        </div>`);
        $('install-link').value = new URL('./', window.location.href).href;
    }

    async function copyInstallLink() {
        const status = $('install-copy-status');
        if (!navigator.clipboard || !navigator.clipboard.writeText) {
            status.textContent = 'Copy is unavailable. Touch and hold the app link above, then choose Copy.';
            return;
        }
        try {
            await navigator.clipboard.writeText($('install-link').value);
            status.textContent = 'Link copied. Open Safari and paste it into the address bar.';
        } catch (error) {
            console.error('Could not copy the app link:', error);
            status.textContent = 'Could not copy the link. Touch and hold the app link above, then choose Copy.';
        }
    }

    function opnSearch() {
        shwM('Search catalog', 'Silver & Gold', '<label class="catalog-search-label" for="catalog-search">Find a coin or bar</label><input id="catalog-search" class="catalog-search-input" type="search" autocomplete="off" placeholder="Name, country, or metal"><div id="catalog-search-results" class="catalog-search-results" aria-live="polite"></div>');
        const input = $('catalog-search'),
            results = $('catalog-search-results');
        function update() {
            results.replaceChildren();
            if (!input.value.trim()) {
                results.textContent = 'Search all silver and gold catalog items.';
                return;
            }
            const matches = CatalogState.searchCatalog(catalogIndex, input.value);
            if (!matches.length) {
                results.textContent = 'No matching catalog items.';
                return;
            }
            matches.forEach(({ id, it, m, group }) => {
                const button = document.createElement('button'),
                    title = document.createElement('strong'),
                    detail = document.createElement('small');
                button.type = 'button';
                title.textContent = it[0];
                detail.textContent = `${m === 'gold' ? 'Gold' : 'Silver'} · ${CollectionCore.displayCategory(group, m)}`;
                button.append(title, detail);
                button.addEventListener('click', () => jumpToItem(id));
                results.append(button);
            });
        }
        input.addEventListener('input', update);
        update();
        input.focus();
    }

    function opnChart(metal) {
        const isAu = metal === 'gold',
            sym = isAu ? 'TVC:GOLD' : 'TVC:SILVER',
            label = isAu ? 'Gold (XAU) · 12-Month Chart' : 'Silver (XAG) · 12-Month Chart',
            url = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(sym)}`,
            config = encodeURIComponent(JSON.stringify({
                symbol: sym,
                width: '100%',
                height: '100%',
                locale: 'en',
                dateRange: '12M',
                colorTheme: 'dark',
                isTransparent: true,
                autosize: true,
                largeChartUrl: url
            })),
            src = `https://s.tradingview.com/embed-widget/mini-symbol-overview/?locale=en#${config}`;
        shwM(label, 'TradingView 12M', `<div class="tv-wrap"><iframe src="${src}" style="width:100%;height:100%;border:0" allowtransparency="true" scrolling="no"></iframe></div><a href="${url}" target="_blank" rel="noopener noreferrer" onclick="clsM()"><div>Open Full Interactive Chart</div><span>TradingView →</span></a>`);
    }

    function opnPcgs(gi, ii) { let it = cat[curM][curS][gi].i[ii],
            lk = it[6]; if (!lk || !lk.length) return;
        shwM((it[7] ? FL[it[7]] + ' ' : '') + it[0], 'PCGS Guide', lk.map(l => `<a href="${l[1]}" target="_blank" rel="noopener noreferrer" onclick="clsM()"><div>${l[0]}</div><span>View →</span></a>`).join('')) }

    function opnCalc(gi, ii) { let fi = 0; for (let g = 0; g < gi; g++) fi += cat[curM][curS][g].i.length;
        fi += ii; let it = cat[curM][curS][gi].i[ii],
            k = lKey(fi),
            tp = getLot(fi, k) * getQty(fi, k),
            oz = it[3] * tp;
        shwM(`${it[0]} <span class="qbdg">${tp}x</span>`, 'Auction Calc', `<div class="cboxm"><div class="crow"><span>Pure ${curM==='gold'?'Gold':'Silver'} (${tp} pc):</span><b>${oz.toFixed(4)} ozt</b></div><div class="crow"><span>Live Melt / Your Budget:</span><b id="calc-melt-budget"></b></div><div class="crow"><span>Active Shipping:</span><b id="calc-shipping"></b></div><input type="number" id="aprc" placeholder="Enter Listing / Bid Price ($)" step="any" oninput="refreshOpenCalc()"><div id="cres"></div></div>`);
        activeCalc = { it, tp, metal: curM };
        refreshOpenCalc();
        setTimeout(() => { let el = $('aprc'); if (activeCalc && el) el.focus() }, 40) }

    function refreshOpenCalc() {
        if (!activeCalc) return;
        const { it, tp, metal } = activeCalc,
            oz = it[3] * tp,
            sp = spot[metal],
            tv = metal === curM ? (parseFloat($('tgt').value) || 0) : tgt[metal],
            shp = effShp(),
            grossBid = oz === 0 ? (typeof it[2] === 'number' ? it[2] : 1) * tp : oz * tv,
            mb = BudgetCore.maxBid(grossBid, shp);
        $('calc-melt-budget').textContent = `${fUsd(oz * sp)} / ${bidText(mb)}`;
        $('calc-shipping').textContent = `${cmb ? 'Combined' : 'Per line'} ${fExact(shp)}`;
        updCalc(oz, sp, mb, shp);
    }

    function updCalc(oz, sp, mb, shp) {
        const el = $('cres');
        if (!el) return;
        const raw = parseFloat($('aprc')?.value);
        if (isNaN(raw) || raw <= 0) {
            el.innerHTML = '<div class="crow"><span>Enter a listing price above to evaluate net $/ozt.</span></div>';
            return;
        }
        const net = BudgetCore.effectiveCost(raw, shp),
            spr = mb == null ? null : mb - raw,
            budgetResult = spr == null ? 'Shipping exceeds target' : spr >= 0 ? 'Under by ' + fExact(spr) : 'Over by ' + fExact(-spr);
        if (oz === 0) {
            const sCls = spr != null && spr >= 0 ? 'pos' : 'neg';
            el.innerHTML = `<div class="crow"><span>Effective Net Cost:</span><b>${fExact(net)}</b></div><div class="crow"><span>vs. Your Budget (${bidText(mb)}):</span><b class="${sCls}">${budgetResult}</b></div>`;
            return;
        }
        const po = net / oz,
            df = po - sp,
            pct = (df / sp) * 100,
            spCls = pct <= -10 ? 'x-pos' : (df <= 0 ? 'pos' : (pct >= 15 ? 'x-neg' : 'neg')),
            mbPct = mb > 0 ? ((raw - mb) / mb) * 100 : 0,
            mbCls = spr == null ? 'neg' : mbPct <= -10 ? 'x-pos' : (spr >= 0 ? 'pos' : (mbPct >= 15 ? 'x-neg' : 'neg'));
        el.innerHTML = `<div class="crow"><span>Effective Net Cost / ozt:</span><b>${fExact(po)} / ozt</b></div><div class="crow"><span>vs. Live Spot (${f2(sp)}):</span><b class="${spCls}">${df >= 0 ? '+' : '−'}${fExact(Math.abs(df))} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)</b></div><div class="crow"><span>vs. Your Budget (${bidText(mb)}):</span><b class="${mbCls}">${budgetResult}</b></div>`;
    }

    function opnOff() { let sp = spot[curM];
        shwM(`Target Offset (${curM==='gold'?'Au':'Ag'} ${f2(sp)})`, 'Target vs. Spot', `<div class="mgrid">${TARGET_OFFSETS.map(p=>{let v=sp*(1+p/100),cls=p<0?'neg':(p>0?'pos':''),selected=p===targetOffsets[curM] || (p===0 && targetOffsets[curM]===null && !custT[curM]);return`<button type="button" class="mopt ${cls}${selected?' on':''}" aria-pressed="${selected}" onclick="aplOff(${p})">${p>0?'+':''}${p}%<small>${f2(v)}/ozt</small></button>`}).join('')}</div>`) }

    function aplOff(p) { let v = spot[curM] * (1 + p / 100);
        tgt[curM] = +v.toFixed(2);
        custT[curM] = p === 0 ? 0 : 1;
        targetOffsets[curM] = p === 0 ? null : p;
        $('tgt').value = tgt[curM].toFixed(2);
        clsM();
        syncChrome();
        render();
        svSt() }

    /*==RENDER==*/
    function render() {
        const tv = parseFloat($('tgt').value) || 0,
            sm = Math.abs(tv - spot[curM]) >= 0.005,
            shp = effShp();
        $('c3h').innerText = sm ? 'Melt / Budget / Mkt' : 'Budget / Mkt';
        let fi = 0;
        $('lst').innerHTML = cat[curM][curS].map((grp, gi) => {
            const groupItems = grp.i.map((it, ii) => ({ it, ii, i: fi++ }));
            const renderItem = ({ it, ii, i }) => {
                const k = lKey(i),
                    isS = i === selI,
                    inB = !!bsk[k],
                    lot = getLot(i, k),
                    q = getQty(i, k),
                    tp = lot * q,
                    hm = Array.isArray(it[5]) && it[5].length > 0,
                    isO = hm && !!openA[i],
                    [vr, fn] = it[1].split('|'),
                    vHtml = vr.replace(/\([^)]*\)/g, '<span class="nw">$&</span>'),
                    worldMint = it.worldType ? it.worldType.split(' · ').slice(1, -1).join(' · ') : '',
                    rail = `<td class="rail${hm ? ' hm' : ''}" onpointerdown="event.stopPropagation()" ontouchstart="event.stopPropagation()"${hm ? ` onclick="togAcc(event,${i})"` : ''}><div class="rbox">${rIcon(it[7], it[0])}</div></td>`,
                    bdg = (lot > 1 ? `<span class="qbdg">${lot}pc</span>` : '') + (q > 1 ? `<span class="qbdg">${q}x</span>` : ''),
                    drw = isO ? `<tr class="adraw"><td colspan="4"><div class="dbox">${it[5].map(m => `<button type="button" class="mchip ${lot === m[0] ? 'am' : ''}" onclick="setMult(event,${i},${m[0]})">${m[1]} <span class="csub">(${(it[3] * m[0]).toFixed(4)} ozt)</span></button>`).join('')}</div></td></tr>` : '',
                    oz = it[3] * tp;
                let meltStr = '',
                    bidStr = '',
                    mktStr = '';
                if (it[3] === 0) {
                    const fv = (typeof it[2] === 'number' ? it[2] : 1) * tp;
                    meltStr = f2(0);
                    bidStr = bidText(BudgetCore.maxBid(fv, shp));
                    mktStr = Array.isArray(it[4]) ? `${CollectionCore.formatRetailEstimate(it[4][0] * tp)} – ${CollectionCore.formatRetailEstimate(it[4][1] * tp)}` : 'Unavail.';
                } else {
                    meltStr = f2(oz * spot[curM]);
                    bidStr = bidText(BudgetCore.maxBid(oz * tv, shp));
                    const range = CollectionCore.catalogRetailRange(it, spot[curM], tp);
                    mktStr = CollectionCore.formatCatalogRetailRange(range);
                }
                return `<tr id="catalog-${k}" class="ritem${isS ? ' sel' : ''}${inB ? ' inb' : ''}${isO ? ' exp' : ''}" oncontextmenu="return false" ontouchstart="rowS(event,${gi},${ii})" ontouchmove="rowM(event)" ontouchend="rowE('${k}')" ontouchcancel="lpC()" onpointerdown="rowS(event,${gi},${ii})" onpointermove="rowM(event)" onpointerup="rowE('${k}')" onpointercancel="lpC()" onclick="selRow(event,${i})">${rail}<td class="cn"><b>${it.worldVariant || it[0]}${bdg}</b>${it.worldVariant ? (worldMint ? `<small>${worldMint}</small>` : '') : `<small>${vHtml}</small>`}<i>${fn}</i></td><td class="cs"><small>${fmtTop(it[2], tp)}</small><b>${oz.toFixed(4)} ozt</b></td><td class="cb">${sm ? `<i>${meltStr}</i>` : ''}<b>${bidStr}</b><small>${mktStr}</small></td></tr>${drw}`;
            };
            const rows = isWorldCountryGroup(curM, grp.g)
                ? CatalogState.groupWorldCountries(grp.i).map((country) => {
                    const key = `${curM}-${gi}-${country.code}`,
                        expanded = openWorldCountries.has(key);
                    return `<tr class="ghdr world-country"><th colspan="4"><button type="button" id="world-country-${key}" aria-expanded="${expanded}" onclick="togWorldCountry('${key}')"><span class="flg${country.code === 'SF' ? ' dbl' : ''}" aria-hidden="true">${FL[country.code]}</span><span>${country.name}</span><span class="world-caret" aria-hidden="true">${expanded ? '⌄' : '›'}</span></button></th></tr>${expanded ? country.items.map(({ index }) => renderItem(groupItems[index])).join('') : ''}`;
                }).join('')
                : groupItems.map(renderItem).join('');
            return `<tr class="ghdr"><th colspan="4"><div>${CollectionCore.displayCategory(grp.g, curM)}</div></th></tr>${rows}`;
        }).join('');
    }
    /*==SYNC & INIT==*/
    function uDot(id, nv, ov) { let d = $(id);
        d.classList.remove('off');
        d.classList.toggle('dn', nv < ov) }

    function uGsr() { if (spot.silver > 0 && spot.gold > 0) { let g = spot.gold / spot.silver,
                e = $('gsr');
            e.innerText = g.toFixed(1); if (g < pGsr - .001) { e.classList.remove('gg');
                e.classList.add('gs') } else if (g > pGsr + .001) { e.classList.remove('gs');
                e.classList.add('gg') } pGsr = g } } async function syncSpot() { let b = $('sbtn');
        b.firstElementChild.innerText = '...'; try { let [ra, rg] = await Promise.all([fetch('https://api.gold-api.com/price/XAG'), fetch('https://api.gold-api.com/price/XAU')]); if (ra.ok && rg.ok) { let da = await ra.json(),
                    dg = await rg.json(), previousSpot = { ...spot }; if (da.price) { let n = parseFloat(da.price);
                    uDot('dag', n, pSpot.silver);
                    pSpot.silver = spot.silver = n } if (dg.price) { let n = parseFloat(dg.price);
                    uDot('dau', n, pSpot.gold);
                    pSpot.gold = spot.gold = n } $('sag').innerText = f2(spot.silver);
                $('sau').innerText = f2(spot.gold);
                uGsr(); ['silver', 'gold'].forEach(m => {
                    if (targetOffsets[m] !== null) tgt[m] = +(spot[m] * (1 + targetOffsets[m] / 100)).toFixed(2);
                    else if (!custT[m]) tgt[m] = spot[m];
                });
                if (targetOffsets[curM] !== null || !custT[curM]) $('tgt').value = tgt[curM].toFixed(2);
                syncChrome();
                render();
                refreshOpenCalc();
                if ($('lpm').classList.contains('bsk-m') &&
                    (spot.silver !== previousSpot.silver || spot.gold !== previousSpot.gold)) opnBsk();
                svSt();
                window.dispatchEvent(new Event('collection-spot-updated')) } else throw 0 } catch (e) {
            ['dag', 'dau'].forEach(id => { $(id).classList.remove('dn');
                $(id).classList.add('off') }) } b.firstElementChild.innerText = 'Sync' }
    bindHold($('tw'), () => { rstAll();
        flsEl($('tw')) }, 650);
    bindHold($('usbtn'), opnOff, 460);
    bindHold($('shplbl'), () => { $('shp').value = '0.00';
        cmb = 0;
        syncChrome();
        render();
        svSt();
        flsEl($('shplbl')) }, 550);
    bindHold($('qtylbl'), () => { qtyM[lKey(selI)] = 1;
        $('qty').value = 1;
        syncChrome();
        render();
        svSt();
        flsEl($('qtylbl')) }, 550);
    bindHold($('bbar'), clrBsk, () => spl ? 550 : 900);
    bindHold(document.querySelector('.sp.ag'), () => opnChart('silver'), 460, () => !!spl);
    bindHold(document.querySelector('.sp.au'), () => opnChart('gold'), 460, () => !!spl);
    const tw = $('tw'),
        syncMode = () => document.body.classList.toggle('logo-on', tw.classList.contains('on'));
    new MutationObserver(syncMode).observe(tw, { attributes: true, attributeFilter: ['class'] });
    syncMode();
    document.title = "Troy-O'z Tracker";
    ldSt();
    $('tgt').value = tgt[curM].toFixed(2);
    syncChrome();
    syncMode();
    render();
    syncSpot();
    setInterval(() => { if (!document.hidden) syncSpot() }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncSpot() });
    window.addEventListener('pageshow', e => { if (e.persisted) { clsM();
            ldSt();
            $('tgt').value = tgt[curM].toFixed(2);
            syncChrome();
            render();
            syncSpot() } });
    if ('serviceWorker' in navigator && window.isSecureContext) {
        navigator.serviceWorker.register('./sw.js').catch(error => {
            console.error('Service worker registration failed:', error);
        });
    }
