'use strict';
/* =========================================================================
   صفحة وصفتي: تبويبات (المبيعات + قائمة وصفتي + ربط أوريجا)
   - رفع ملف قائمة وصفتي الشهري، حفظ القوائم السابقة والمقارنة، فلاتر وتصدير
   - ربط أصناف القائمة بأصناف أوريجا سوفت بالباركود/كود SFDA/الاسم
   ========================================================================= */
(() => {
  const api = window.api || {};
  const STATUS_AR = { 'Live': 'نشط', 'Closed': 'مغلق', 'To Be Deleted': 'سيُحذف', 'Closed - To Be Deleted': 'مغلق وسيُحذف', 'Temporary Active': 'مؤقت' };
  const sAr = s => STATUS_AR[s] || s || '—';
  const catAr = c => c === 'Main' ? 'رئيسي' : c === 'Alternative' ? 'بديل' : (c || '—');
  const nn = s => (typeof normName === 'function' ? normName(s) : String(s || '').toLowerCase().replace(/\s+/g, ' ').trim());
  const digits = s => String(s || '').replace(/\D/g, '');
  const W = () => (S.sub.was ||= { tab: 'sales', lf: { status: '', cat: '', sup: '', vat: '', price: '', del: '', q: '' } });

  /* ---------- محرّك الربط (تلقائي + يدوي) — مشترك مع صفحة سعر نوبكو ---------- */
  const WAS = window.WAS = {
    map: {}, _for: null, _byCode: null, _byName: null, _bySfda: null,
    async load() { try { this.map = (await store.get('wasMap', {})) || {}; } catch (e) { this.map = {}; } },
    save() { try { store.set('wasMap', this.map); } catch (e) { /* */ } try { if (typeof S !== 'undefined' && S.cache) S.cache = {}; } catch (e) { /* */ } },
    _build() {
      const L = S.wasList; if (this._for === L && this._bySfda) return; this._for = L;
      const bc = new Map(), bn = new Map(), bs = new Map();
      if (L) for (const w of L.items) { if (w.nhic) bc.set(digits(w.nhic), w); if (w.sfda) { bc.set(digits(w.sfda), w); bc.set(String(w.sfda), w); bs.set(String(w.sfda), w); } const n1 = nn(w.trade); if (n1 && !bn.has(n1)) bn.set(n1, w); const n2 = nn(w.matDesc); if (n2 && !bn.has(n2)) bn.set(n2, w); }
      this._byCode = bc; this._byName = bn; this._bySfda = bs;
    },
    bySfda(sfda) { this._build(); return this._bySfda.get(String(sfda)); },
    resolve(p, pid) { this._build(); if (!p) return { w: null, how: '' };
      const man = this.map[pid]; if (man) { const w = this._bySfda.get(String(man)); if (w) return { w, how: 'يدوي' }; }
      let w = this._byCode.get(digits(p.code)) || this._byCode.get(String(p.code)); if (w) return { w, how: 'باركود/كود' };
      w = this._byName.get(nn(p.name)); if (w) return { w, how: 'الاسم' };
      return { w: null, how: '' };
    },
    revMap() { const m = new Map(); for (const pid in this.map) m.set(String(this.map[pid]), pid); return m; },
    pick(prod, pid, cb) { wasLinkPick(prod, pid, cb); },
    // أفضل اقتراح (n=1) أو قائمة مرتّبة بالتشابه مع اسم/باركود الصنف
    suggest(prod, n) {
      const L = S.wasList; if (!L) return n === 1 ? null : [];
      const toks = s => { const x = nn(s); return { w: x.split(' ').filter(y => y.length >= 2 && !/^\d+$/.test(y)), num: String(s || '').match(/\d+(?:\.\d+)?/g) || [] }; };
      const pt = toks(prod && prod.name), pd = digits(prod && prod.code), pFirst = (pt.w[0] || '');
      const score = w => { const wt = toks((w.trade || '') + ' ' + (w.matDesc || '')); let s = 0; const ws = new Set(wt.w); for (const t of pt.w) if (ws.has(t)) s += 2; const ns = new Set(wt.num); for (const t of pt.num) if (ns.has(t)) s += 3; if (pFirst && wt.w[0] === pFirst) s += 4; if (pd && (digits(w.nhic) === pd || digits(w.sfda) === pd)) s += 20; return s; };
      const ranked = L.items.map(w => [w, score(w)]).filter(a => a[1] > 0).sort((a, b) => b[1] - a[1]);
      return n === 1 ? (ranked.length ? ranked[0][0] : null) : ranked.slice(0, n || 12).map(a => a[0]);
    },
    // ربط/فك موحّد: يحفظ + يربط/يفك هيئة الغذاء والدواء بنفس كود SFDA
    link(pid, sfda) { this.map[pid] = String(sfda); this.save(); try { wasSfdaLink(pid, sfda); } catch (e) { /* */ } },
    unlink(pid) { const old = this.map[pid]; delete this.map[pid]; this.save(); try { wasSfdaUnlink(pid, old); } catch (e) { /* */ } }
  };
  function wasLinkPick(prod, pid, cb) {
    const L = S.wasList; if (!L) { toast('ارفع قائمة وصفتي أولاً'); return; }
    const cur = WAS.map[pid];
    const rowHtml = (w, hint) => `<button class="wlp-row" data-sfda="${esc(w.sfda)}">${hint ? '<span class="wlp-badge">اقتراح</span>' : ''}<span class="wlp-n">${esc(w.trade)}</span><span class="wlp-g">${esc(w.gen)}</span><span class="wlp-m">SFDA ${esc(w.sfda)} · نوبكو ${fm(w.price, 2)} · ${sAr(w.status)}${WAS.map[pid] === String(w.sfda) ? ' · ✓ الحالي' : ''}</span></button>`;
    const search = term => { term = String(term || '').trim().toLowerCase(); const d = digits(term); let r = L.items; if (term) r = r.filter(w => (w.trade || '').toLowerCase().includes(term) || (w.gen || '').toLowerCase().includes(term) || (w.matDesc || '').toLowerCase().includes(term) || String(w.sfda).includes(term) || (d && (String(w.nhic).includes(d) || String(w.sfda).includes(d)))); return r.slice(0, 80); };
    const sugList = WAS.suggest(prod, 12) || [];
    const sugHtml = () => sugList.length ? `<div class="wlp-sec">أقرب التطابقات لاسم الصنف</div>${sugList.map(w => rowHtml(w, 1)).join('')}` : '<div class="mut" style="padding:10px">لا تطابق تلقائي — ابحث يدوياً بالأعلى</div>';
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div><h3 style="margin:0">🔗 ربط صنف بقائمة وصفتي</h3><div class="mut" style="font-size:12px;margin-top:3px">${esc(prod && prod.name || '')}${prod && prod.code ? ' · <span dir="ltr">' + esc(prod.code) + '</span>' : ''}</div></div><button class="ico-btn" id="wlpX">✕</button></div>
      <input id="wlpQ" type="text" placeholder="ابحث يدوياً بالاسم التجاري/العلمي أو كود SFDA أو NHIC…" style="width:100%;padding:9px 12px;border:1px solid var(--bd,#d9e1ef);border-radius:10px;font-family:inherit;font-size:13px">
      ${cur ? `<div class="note" style="margin:8px 0 0">مرتبط حالياً بـ SFDA <b dir="ltr">${esc(cur)}</b> — <button class="sm" id="wlpUnlink">فك الربط</button></div>` : ''}
      <div class="wlp-list" id="wlpList">${sugHtml()}</div>`);
    const box = $('#mbox'), inp = $('#wlpQ'); setTimeout(() => inp && inp.focus(), 50);
    inp.oninput = () => { const v = inp.value.trim(); $('#wlpList').innerHTML = v ? (search(v).map(w => rowHtml(w)).join('') || '<div class="mut" style="padding:10px">لا نتائج</div>') : sugHtml(); };
    box.onclick = e => {
      if (e.target.id === 'wlpX') return closeModal();
      if (e.target.id === 'wlpUnlink') { WAS.unlink(pid); closeModal(); toast('فُك الربط'); cb && cb(); return; }
      const r = e.target.closest('[data-sfda]'); if (r) { WAS.link(pid, r.dataset.sfda); closeModal(); toast('تم الربط ✓ — موحّد مع هيئة الغذاء والدواء'); cb && cb(); }
    };
  }

  /* ---------- تنبيهات وصفتي (تُدمج في مركز القرارات والتنبيهات) ---------- */
  const CLOSED_AR = { 'Closed': 'مغلق', 'To Be Deleted': 'سيُحذف', 'Closed - To Be Deleted': 'مغلق وسيُحذف' };
  window.wasfatyAlerts = function () {
    const L = [];
    try {
      if (typeof S === 'undefined' || !S.D || !S.wasList || !window.WAS || typeof inP !== 'function') return L;
      const P = S.D.P, WASe = window.WAS;
      const m = {};
      for (const h of S.D.SH) { if (!h.w || !inP(h.d)) continue; for (const l of h.lines) { const o = m[l.p] || (m[l.p] = { pid: l.p, qty: 0, cost: 0 }); o.qty += l.q; o.cost += l.cost; } }
      const items = Object.values(m);
      // 1) أصناف مصروفة غير مرتبطة بقائمة وصفتي (لا يُحسب سعر نوبكو لها)
      const unl = items.filter(o => { const r = WASe.resolve(P[o.pid] || {}, o.pid); return !(r.w && r.w.price != null); }).sort((a, b) => b.qty - a.qty);
      for (const o of unl.slice(0, 40)) { const p = P[o.pid] || {}; L.push({ sev: 'مهم', type: 'صنف وصفتي غير مربوط بنوبكو', item: p.name || ('صنف #' + o.pid), det: `صُرف ${f2(o.qty)} وحدة على وصفتي بلا سعر نوبكو — لا يمكن حساب التكلفة بسعر نوبكو`, act: 'اربطه من صفحة «سعر نوبكو ← غير مرتبطة» بصنف من قائمة وصفتي', who: 'الصيدلي', w: 1.4e6 + o.qty * 10 }); }
      // 2) أصناف مصروفة حالتها في القائمة مغلق/سيُحذف
      for (const o of items) { const r = WASe.resolve(P[o.pid] || {}, o.pid); if (r.w && CLOSED_AR[r.w.status]) { const p = P[o.pid] || {}, urgent = r.w.status !== 'Closed'; L.push({ sev: urgent ? 'عاجل' : 'مهم', type: `صنف وصفتي (${CLOSED_AR[r.w.status]}) لا يزال يُصرف`, item: p.name || ('صنف #' + o.pid), det: `حالته في قائمة وصفتي: ${CLOSED_AR[r.w.status]} — صُرف ${f2(o.qty)} وحدة خلال الفترة`, act: 'راجع البديل في قائمة وصفتي قبل الصرف', who: 'الصيدلي', w: (urgent ? 2.2e6 : 1.6e6) + o.qty * 10 }); } }
      // 3) سعر نوبكو أقل من تكلفة الصنف (خسارة على المصروف)
      for (const o of items) { const r = WASe.resolve(P[o.pid] || {}, o.pid); if (r.w && r.w.price != null) { const diff = o.qty * r.w.price - o.cost; if (diff < 0) { const p = P[o.pid] || {}; L.push({ sev: 'مهم', type: 'سعر نوبكو أقل من تكلفة الصنف', item: p.name || ('صنف #' + o.pid), det: `قيمة نوبكو ${fm(o.qty * r.w.price, 2)} مقابل تكلفة ${fm(o.cost, 2)} (فرق ${fm(diff, 2)})`, act: 'راجع التكلفة/المورد أو سعر نوبكو في القائمة', who: 'المالك', w: 1.5e6 + (-diff) }); } } }
    } catch (e) { /* */ }
    return L;
  };

  /* ---------- ربط تلقائي مع هيئة الغذاء والدواء بنفس كود SFDA ---------- */
  function wasSfdaLink(pid, sfda) {
    sfda = String(sfda || '').trim();
    if (!sfda || typeof sfMapSet !== 'function') return;
    const apply = () => { try { if (typeof S !== 'undefined' && S.sfda) sfMapSet(pid, sfda); } catch (e) { /* */ } };
    if (typeof S !== 'undefined' && S.sfda && S.sfda.map) apply();
    else if (typeof sfdaEnsure === 'function') { try { Promise.resolve(sfdaEnsure()).then(apply).catch(() => { }); } catch (e) { /* */ } }
  }
  function wasSfdaUnlink(pid, sfda) {
    // لا نفك ربط الهيئة إلا إذا كان بنفس الكود الذي ربطناه من وصفتي (حتى لا نكسر ربط هيئة يدوي مختلف)
    if (!sfda || typeof sfMapSet !== 'function' || typeof S === 'undefined' || !S.sfda || !S.sfda.map) return;
    if (String(S.sfda.map[pid]) === String(sfda)) { try { sfMapSet(pid, null); } catch (e) { /* */ } }
  }

  /* ---------- التخزين ---------- */
  async function wasBoot() {
    try {
      await WAS.load();
      S.wasSnaps = await store.get('wasSnaps', []) || [];
      const active = await store.get('wasActive', null);
      S.wasList = active ? await store.get('wasSnap_' + active, null) : null;
      S.wasActive = active;
      // احتفاظ آمن بآخر قائمة: إن ضاع المرجع النشط استخدم أحدث نسخة محفوظة
      if (!S.wasList && S.wasSnaps.length) { const f = S.wasSnaps[0]; S.wasList = await store.get('wasSnap_' + f.id, null); S.wasActive = f.id; if (S.wasList) await store.set('wasActive', f.id); }
      if ((S.page === 'wasfaty' || S.page === 'nupco') && typeof render === 'function') render();
    } catch (e) { /* */ }
  }
  async function wasLoadSnap(id) {
    S.wasList = await store.get('wasSnap_' + id, null); S.wasActive = id; await store.set('wasActive', id);
    render();
  }
  async function wasImport() {
    if (!api.wasfatyImport) { toast('أعد تشغيل البرنامج لتفعيل الاستيراد'); return; }
    toast('اختر ملف Wasfaty_List.xlsx…');
    let d; try { d = await api.wasfatyImport(); } catch (e) { toast('تعذّرت قراءة الملف: ' + e.message, 6000); return; }
    if (!d) return;
    const dt = new Date(d.importedAt);
    const defLabel = dt.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
    labelModal(defLabel, async label => {
      const id = 'w' + d.importedAt;
      await store.set('wasSnap_' + id, { items: d.items, changed: d.changed, meta: { file: d.file, at: d.importedAt, label } });
      const snaps = (await store.get('wasSnaps', [])) || [];
      snaps.unshift({ id, label, file: d.file, at: d.importedAt, n: d.items.length });
      await store.set('wasSnaps', snaps); await store.set('wasActive', id);
      // الحفاظ على الروابط اليدوية عند تحديث القائمة + ترحيلها عند تغيّر كود SFDA
      let migrated = 0; const chg = (d.changed && d.changed.sfda) || [];
      if (chg.length && WAS.map) { const o2n = new Map(chg.filter(c => c.old && c.nw).map(c => [String(c.old), String(c.nw)])); for (const pid in WAS.map) { const nv = o2n.get(String(WAS.map[pid])); if (nv) { WAS.map[pid] = nv; wasSfdaLink(pid, nv); migrated++; } } if (migrated) WAS.save(); }
      const linkN = WAS.map ? Object.keys(WAS.map).length : 0;
      S.wasSnaps = snaps; S.wasList = { items: d.items, changed: d.changed, meta: { file: d.file, at: d.importedAt, label } }; S.wasActive = id; WAS._for = null;
      toast(`تم استيراد قائمة «${label}» (${fm(d.items.length)} صنف)${linkN ? ` — حُفظ ${fm(linkN)} ربط يدوي${migrated ? ` (رُحّل ${migrated} بتغيّر كود SFDA)` : ''}` : ''}`, 5000);
      W().tab = 'list'; render();
    });
  }
  function labelModal(def, cb) {
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">تسمية القائمة</h3><button class="ico-btn" id="lbX">✕</button></div>
      <label class="xs-row"><span>اسم الشهر/القائمة</span><input id="lbIn" type="text" value="${esc(def)}" style="flex:1;padding:8px 10px;border:1px solid var(--bd,#d9e1ef);border-radius:8px"></label>
      <div style="display:flex;gap:8px;margin-top:14px"><button class="pri" id="lbSave">حفظ</button><button id="lbCancel">إلغاء</button></div>`);
    const box = $('#mbox'); setTimeout(() => { const i = $('#lbIn'); if (i) i.focus(); }, 50);
    box.onclick = e => { const id = e.target.id; if (id === 'lbX' || id === 'lbCancel') return closeModal(); if (id === 'lbSave') { const v = ($('#lbIn').value || def).trim(); closeModal(); cb(v); } };
  }

  /* ---------- فلترة القائمة ---------- */
  function priceBand(p) { return p < 5 ? '<5' : p < 20 ? '5-20' : p < 100 ? '20-100' : p < 500 ? '100-500' : '500+'; }
  function listFiltered() {
    const L = S.wasList; if (!L) return [];
    const f = W().lf; let r = L.items;
    if (f.status) r = r.filter(x => x.status === f.status);
    if (f.cat) r = r.filter(x => x.cat === f.cat);
    if (f.sup) r = r.filter(x => x.sup === f.sup);
    if (f.vat) r = r.filter(x => x.vat === f.vat);
    if (f.price) r = r.filter(x => priceBand(x.price) === f.price);
    if (f.del === 'has') r = r.filter(x => x.sdate); else if (f.del && f.del !== 'has') r = r.filter(x => x.sdate === f.del);
    const q = (f.q || '').trim().toLowerCase();
    if (q) { const dq = digits(q); r = r.filter(x => (x.trade || '').toLowerCase().includes(q) || (x.gen || '').toLowerCase().includes(q) || (x.matDesc || '').toLowerCase().includes(q) || String(x.sfda).includes(q) || (dq && (String(x.nhic).includes(dq) || String(x.sfda).includes(dq) || String(x.mat).includes(dq)))); }
    return r;
  }
  const listCols = () => ({
    title: 'قائمة وصفتي', sheet: 'Wasfaty List', rows: listFiltered(), sort: { k: 'الاسم التجاري', dir: 1 },
    cols: [
      { h: 'كود SFDA', k: 'sfda', wrap: 1 }, { h: 'NHIC', k: 'nhic', wrap: 1 },
      { h: 'الاسم التجاري', k: 'trade', wrap: 1 }, { h: 'الاسم العلمي', k: 'gen', wrap: 1 },
      { h: 'العبوة', k: 'pkg' }, { h: 'Material', k: 'mat' }, { h: 'الوصف', k: 'matDesc', wrap: 1 },
      { h: 'المورد', k: 'sup', wrap: 1 }, { h: 'سعر نوبكو', k: 'price', t: 'money' }, { h: 'ضريبة', k: 'vat' },
      { h: 'الفئة', k: r => catAr(r.cat) }, { h: 'الحالة', k: r => sAr(r.status), html: r => `<span class="wl-st wl-${(r.status || '').replace(/[^a-z]/gi, '')}">${sAr(r.status)}</span>` },
      { h: 'تاريخ الحذف/الانتهاء', k: 'sdate' }
    ]
  });

  function listHtml() {
    const L = S.wasList;
    const imp = `<div class="wl-bar"><button class="sm pri" id="wlImport">⬆ رفع قائمة وصفتي (xlsx)</button>${(S.wasSnaps || []).length ? `<select id="wlSnap">${(S.wasSnaps || []).map(s => `<option value="${s.id}" ${s.id === S.wasActive ? 'selected' : ''}>${esc(s.label)} — ${fm(s.n)} صنف</option>`).join('')}</select>` : ''}${L ? `<button class="sm" id="wlExport">تصدير Excel</button><button class="sm" id="wlCmp">مقارنة بالسابقة</button>` : ''}<span class="mut" style="margin-inline-start:auto">${L ? `القائمة الحالية: <b>${esc(L.meta.label)}</b> (${fm(L.items.length)} صنف)` : ''}</span></div>`;
    if (!L) return imp + `<div class="iq-empty"><div class="iq-bigic">📋</div><h3>لا توجد قائمة وصفتي بعد</h3><p>ارفع ملف <b>Wasfaty_List.xlsx</b> الشهري لعرض الأصناف والمؤشرات والفلاتر والتغييرات.</p></div>`;
    const it = L.items, by = f => { const m = {}; for (const x of it) { const k = f(x) || '(فارغ)'; m[k] = (m[k] || 0) + 1; } return m; };
    const st = by(x => x.status), live = st['Live'] || 0, closed = st['Closed'] || 0;
    const tbd = it.filter(x => /To Be Deleted/i.test(x.status)).length, temp = it.filter(x => x.status === 'Temporary Active').length;
    const main = it.filter(x => x.cat === 'Main').length, alt = it.filter(x => x.cat === 'Alternative').length;
    const vatY = it.filter(x => x.vat === 'Yes').length, sups = Object.keys(by(x => x.sup)).length;
    const kpis = `<div class="kpis">${kpi('إجمالي الأصناف', fm(it.length), 'hl')}${kpi('نشط Live', fm(live))}${kpi('مغلق', fm(closed))}${kpi('سيُحذف قريباً', fm(tbd), tbd ? 'bad' : '')}${kpi('مؤقت', fm(temp))}${kpi('رئيسي / بديل', fm(main) + ' / ' + fm(alt))}${kpi('خاضع للضريبة', fm(vatY))}${kpi('عدد الموردين', fm(sups))}</div>`;
    // فلاتر
    const f = W().lf, opt = (cur, arr) => arr.map(v => `<option value="${esc(v[0])}" ${String(cur) === String(v[0]) ? 'selected' : ''}>${esc(v[1])}</option>`).join('');
    const statusOpts = [['', 'كل الحالات'], ...Object.keys(st).map(s => [s, sAr(s) + ' (' + st[s] + ')'])];
    const supList = Object.entries(by(x => x.sup)).sort((a, b) => b[1] - a[1]).map(([s, n]) => [s, s + ' (' + n + ')']);
    const dates = [...new Set(it.filter(x => x.sdate).map(x => x.sdate))].sort();
    const filters = `<div class="wl-filters">
      <select data-wlf="status">${opt(f.status, statusOpts)}</select>
      <select data-wlf="cat">${opt(f.cat, [['', 'كل الفئات'], ['Main', 'رئيسي (' + main + ')'], ['Alternative', 'بديل (' + alt + ')']])}</select>
      <select data-wlf="vat">${opt(f.vat, [['', 'الضريبة: الكل'], ['Yes', 'خاضع (' + vatY + ')'], ['No', 'غير خاضع']])}</select>
      <select data-wlf="price">${opt(f.price, [['', 'كل الأسعار'], ['<5', 'أقل من 5'], ['5-20', '5–20'], ['20-100', '20–100'], ['100-500', '100–500'], ['500+', 'أكثر من 500']])}</select>
      <select data-wlf="del">${opt(f.del, [['', 'تاريخ الحذف: الكل'], ['has', 'له تاريخ حذف/انتهاء'], ...dates.map(d => [d, d])])}</select>
      <select data-wlf="sup">${opt(f.sup, [['', 'كل الموردين'], ...supList])}</select>
      <button class="sm" id="wlReset">مسح الفلاتر</button></div>`;
    // التغييرات الرسمية
    const ch = L.changed || { cat: [], act: [], sfda: [] };
    const chTable = (rows, oldH, newH) => rows.length ? `<div class="tw" style="max-height:260px"><table class="dy-t"><thead><tr><th>كود SFDA</th><th>الاسم التجاري</th><th>${oldH}</th><th>${newH}</th></tr></thead><tbody>${rows.map(r => `<tr><td class="n">${esc(r.sfda)}</td><td>${esc(r.trade)}</td><td>${esc(r.old)}</td><td>${esc(r.nw)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="mut" style="padding:8px">لا تغييرات</div>';
    const changes = card('التغييرات عن القائمة السابقة (من الملف)', `
      <div class="wl-chtabs"><button class="wl-cht on" data-cht="cat">تغيّر الفئة (${ch.cat.length})</button><button class="wl-cht" data-cht="sfda">تغيّر كود SFDA (${ch.sfda.length})</button><button class="wl-cht" data-cht="act">تغيّر الحالة (${ch.act.length})</button></div>
      <div id="wlChBody">${chTable(ch.cat, 'الفئة السابقة', 'الفئة الجديدة')}</div>`);
    return imp + kpis + filters + card(`الأصناف (${fm(listFiltered().length)})`, table('tWasL', listCols())) + changes;
  }

  function wireList() {
    const b = $('#wlImport'); if (b) b.onclick = wasImport;
    const snap = $('#wlSnap'); if (snap) snap.onchange = () => wasLoadSnap(snap.value);
    const ex = $('#wlExport'); if (ex) ex.onclick = wasExport;
    const cmp = $('#wlCmp'); if (cmp) cmp.onclick = wasCompare;
    const rs = $('#wlReset'); if (rs) rs.onclick = () => { W().lf = { status: '', cat: '', sup: '', vat: '', price: '', del: '', q: '' }; render(); };
    document.querySelectorAll('[data-wlf]').forEach(s => s.onchange = () => { W().lf[s.dataset.wlf] = s.value; render(); });
    // تبويبات التغييرات
    const chb = document.querySelector('.wl-chtabs');
    if (chb) chb.onclick = e => {
      const t = e.target.closest('[data-cht]'); if (!t) return;
      chb.querySelectorAll('.wl-cht').forEach(x => x.classList.toggle('on', x === t));
      const ch = S.wasList.changed, k = t.dataset.cht, body = $('#wlChBody');
      const map = { cat: [ch.cat, 'الفئة السابقة', 'الفئة الجديدة'], sfda: [ch.sfda, 'كود SFDA السابق', 'الكود الجديد'], act: [ch.act, 'الحالة السابقة', 'الحالة الجديدة'] };
      const [rows, oH, nH] = map[k];
      body.innerHTML = rows.length ? `<div class="tw" style="max-height:260px"><table class="dy-t"><thead><tr><th>كود SFDA</th><th>الاسم التجاري</th><th>${oH}</th><th>${nH}</th></tr></thead><tbody>${rows.map(r => `<tr><td class="n">${esc(r.sfda)}</td><td>${esc(r.trade)}</td><td>${esc(r.old)}</td><td>${esc(r.nw)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="mut" style="padding:8px">لا تغييرات</div>';
    };
  }

  function wasExport() {
    const rows = listFiltered();
    const cols = [{ h: 'كود SFDA', t: 'text' }, { h: 'NHIC', t: 'text' }, { h: 'Old SFDA', t: 'text' }, { h: 'الاسم التجاري', t: 'text' }, { h: 'الاسم العلمي', t: 'text' }, { h: 'العبوة', t: 'text' }, { h: 'Material Code', t: 'text' }, { h: 'الوصف', t: 'text' }, { h: 'كود المورد', t: 'text' }, { h: 'المورد', t: 'text' }, { h: 'سعر نوبكو', t: 'money' }, { h: 'الضريبة', t: 'text' }, { h: 'الفئة', t: 'text' }, { h: 'الحالة', t: 'text' }, { h: 'تاريخ الحذف/الانتهاء', t: 'text' }];
    const data = rows.map(x => [x.sfda, x.nhic, x.oldSfda, x.trade, x.gen, x.pkg, x.mat, x.matDesc, x.supCode, x.sup, x.price, x.vat, catAr(x.cat), sAr(x.status), x.sdate]);
    exportSheets(`قائمة وصفتي ${S.wasList.meta.label}.xlsx`, [{ name: 'Wasfaty List', title: 'قائمة وصفتي — ' + S.wasList.meta.label, subtitle: 'المصدر: ملف وصفتي الرسمي', columns: cols, rows: data }]);
  }

  async function wasCompare() {
    const snaps = S.wasSnaps || []; const idx = snaps.findIndex(s => s.id === S.wasActive);
    if (idx < 0 || idx + 1 >= snaps.length) { toast('لا توجد قائمة سابقة للمقارنة'); return; }
    const prev = await store.get('wasSnap_' + snaps[idx + 1].id, null); if (!prev) { toast('تعذّر تحميل القائمة السابقة'); return; }
    const cur = S.wasList, curM = new Map(cur.items.map(x => [x.sfda, x])), prevM = new Map(prev.items.map(x => [x.sfda, x]));
    const added = cur.items.filter(x => !prevM.has(x.sfda)), removed = prev.items.filter(x => !curM.has(x.sfda));
    const priceCh = [], statusCh = [], catCh = [];
    for (const x of cur.items) { const p = prevM.get(x.sfda); if (!p) continue; if (Math.abs((+x.price || 0) - (+p.price || 0)) > 0.001) priceCh.push({ ...x, old: p.price, nw: x.price }); if (x.status !== p.status) statusCh.push({ ...x, old: sAr(p.status), nw: sAr(x.status) }); if (x.cat !== p.cat) catCh.push({ ...x, old: catAr(p.cat), nw: catAr(x.cat) }); }
    const tw = (rows, extra) => rows.length ? `<div class="tw" style="max-height:200px"><table class="dy-t"><thead><tr><th>كود SFDA</th><th>الاسم التجاري</th>${extra ? `<th>${extra[0]}</th><th>${extra[1]}</th>` : ''}</tr></thead><tbody>${rows.slice(0, 500).map(r => `<tr><td class="n">${esc(r.sfda)}</td><td>${esc(r.trade)}</td>${extra ? `<td>${esc(r.old)}</td><td>${esc(r.nw)}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : '<div class="mut" style="padding:6px">لا شيء</div>';
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">مقارنة «${esc(cur.meta.label)}» ← «${esc(snaps[idx + 1].label)}»</h3><button class="ico-btn" id="cmX">✕</button></div>
      <div class="kpis" style="margin-bottom:10px">${kpi('أصناف جديدة', fm(added.length), 'hl')}${kpi('أصناف محذوفة', fm(removed.length), removed.length ? 'bad' : '')}${kpi('تغيّر السعر', fm(priceCh.length))}${kpi('تغيّر الحالة', fm(statusCh.length))}${kpi('تغيّر الفئة', fm(catCh.length))}</div>
      <div class="wl-chtabs" id="cmTabs"><button class="wl-cht on" data-cm="added">جديدة</button><button class="wl-cht" data-cm="removed">محذوفة</button><button class="wl-cht" data-cm="price">السعر</button><button class="wl-cht" data-cm="status">الحالة</button><button class="wl-cht" data-cm="cat">الفئة</button></div>
      <div id="cmBody">${tw(added)}</div>`);
    const data = { added: [added], removed: [removed], price: [priceCh, ['السعر السابق', 'الجديد']], status: [statusCh, ['الحالة السابقة', 'الجديدة']], cat: [catCh, ['الفئة السابقة', 'الجديدة']] };
    const box = $('#mbox');
    box.onclick = e => { if (e.target.id === 'cmX') return closeModal(); const t = e.target.closest('[data-cm]'); if (!t) return; box.querySelectorAll('.wl-cht').forEach(x => x.classList.toggle('on', x === t)); const d = data[t.dataset.cm]; $('#cmBody').innerHTML = tw(d[0], d[1]); };
  }

  /* ---------- ربط أوريجا ---------- */
  function buildMatch() {
    const L = S.wasList; if (!L || !S.D) return null;
    const P = S.D.P, byCode = new Map(), byName = new Map();
    for (const id in P) { const p = P[id]; if (p.code) { byCode.set(String(p.code), p); byCode.set(digits(p.code), p); } const nm = nn(p.name); if (nm && !byName.has(nm)) byName.set(nm, p); }
    const rev = WAS.revMap(); // كود SFDA -> رقم صنف أوريجا (ربط يدوي)
    const rows = L.items.map(x => {
      let p = null, how = '';
      const mp = rev.get(String(x.sfda)); if (mp && P[mp]) { p = P[mp]; how = 'يدوي'; }
      if (!p) { p = byCode.get(String(x.nhic)) || byCode.get(digits(x.nhic)) || byCode.get(String(x.sfda)) || byCode.get(digits(x.sfda)); if (p) how = 'باركود/كود'; }
      if (!p) { p = byName.get(nn(x.trade)) || byName.get(nn(x.matDesc)); if (p) how = 'الاسم'; }
      return { x, p, how };
    });
    return rows;
  }

  /* ---------- إيجاد البديل بنفس المادة الفعّالة من آخر قائمة وصفتي ---------- */
  const _nums = s => String(s || '').match(/\d+(?:\.\d+)?/g) || [];
  function altIndex() {
    const L = S.wasList, idx = new Map();
    if (L) for (const w of L.items) { if (!(w.status === 'Live' || w.status === 'Temporary Active')) continue; const g = nn(w.gen) || nn(w.matDesc); if (!g) continue; (idx.get(g) || idx.set(g, []).get(g)).push(w); }
    return idx;
  }
  function altFor(x, idx) {
    const g = nn(x.gen) || nn(x.matDesc); if (!g) return null;
    const cand = (idx.get(g) || []).filter(w => String(w.sfda) !== String(x.sfda));
    if (!cand.length) return null;
    const xnum = new Set(_nums((x.trade || '') + ' ' + (x.matDesc || '')));
    const sc = w => { let s = 0; for (const t of _nums((w.trade || '') + ' ' + (w.matDesc || ''))) if (xnum.has(t)) s += 5; if (w.cat === 'Main') s += 3; if (w.status === 'Live') s += 2; return s; };
    cand.sort((a, b) => sc(b) - sc(a) || (a.price || 1e9) - (b.price || 1e9));
    return cand[0];
  }
  const altCell = a => a ? `<div><b>${esc(a.trade)}</b>${a.gen ? ` <span class="mut" style="font-size:11px">${esc(a.gen)}</span>` : ''}<br><span class="mut" style="font-size:11px">SFDA ${esc(a.sfda)} · نوبكو ${fm(a.price, 2)} · ${catAr(a.cat)} · ${sAr(a.status)}</span></div>` : '<span class="mut">لا يوجد بديل نشط بنفس المادة</span>';

  function linkHtml() {
    if (!S.wasList) return `<div class="iq-empty"><div class="iq-bigic">🔗</div><h3>ارفع قائمة وصفتي أولاً</h3><p>من تبويب «قائمة وصفتي» ارفع الملف، ثم عُد هنا لربطها بأصناف أوريجا سوفت.</p></div>`;
    if (!S.D) return `<div class="iq-empty"><div class="iq-bigic">🔗</div><h3>لا توجد بيانات أوريجا</h3><p>حدّث بيانات البرنامج من النسخة الاحتياطية أولاً.</p></div>`;
    const m = buildMatch(); const sub = W().linkSub || 'stock';
    const matched = m.filter(r => r.p), unmatched = m.filter(r => !r.p);
    const activeUn = unmatched.filter(r => r.x.status === 'Live'); // أصناف نشطة غير موجودة عندي
    const closingMine = matched.filter(r => /Closed|To Be Deleted/i.test(r.x.status)); // عندي وستُغلق/تُحذف
    const stockVal = sum(matched, r => (r.p.stCost || 0));
    const kpis = `<div class="kpis">${kpi('أصناف القائمة', fm(m.length), 'hl')}${kpi('مطابقة عندك', fm(matched.length))}${kpi('نسبة التغطية', pc(matched.length / (m.length || 1)))}${kpi('نشطة وغير موجودة', fm(activeUn.length), activeUn.length ? 'bad' : '')}${kpi('مرتبطة وستُغلق/تُحذف', fm(closingMine.length), closingMine.length ? 'bad' : '')}${kpi('قيمة مخزون المرتبط', fm(stockVal, 2))}</div>`;
    const tabs = `<div class="wl-chtabs" id="lkTabs">
      <button class="wl-cht ${sub === 'stock' ? 'on' : ''}" data-lk="stock">المربوط ورصيده (${matched.length})</button>
      <button class="wl-cht ${sub === 'miss' ? 'on' : ''}" data-lk="miss">نشط وغير موجود عندك (${activeUn.length})</button>
      <button class="wl-cht ${sub === 'close' ? 'on' : ''}" data-lk="close">عندك وسيُغلق/يُحذف (${closingMine.length})</button></div>`;
    let body;
    if (sub === 'miss') body = card('أصناف وصفتي النشطة غير الموجودة في أوريجا — فرص للتوريد', table('tLkMiss', {
      title: 'نشط وغير موجود', sheet: 'نشط غير موجود', rows: activeUn.map(r => r.x), sort: { k: 'سعر نوبكو', dir: -1 },
      cols: [{ h: 'كود SFDA', k: 'sfda' }, { h: 'الاسم التجاري', k: 'trade', wrap: 1 }, { h: 'الاسم العلمي', k: 'gen', wrap: 1 }, { h: 'العبوة', k: 'pkg' }, { h: 'المورد', k: 'sup', wrap: 1 }, { h: 'سعر نوبكو', k: 'price', t: 'money' }, { h: 'الفئة', k: r => catAr(r.cat) }]
    }));
    else if (sub === 'close') { const aidx = altIndex(); body = card('أصناف عندك حالتها في وصفتي مغلقة أو ستُحذف — أوقف الطلب وراجع المخزون، والبديل المقترح بنفس المادة الفعّالة', table('tLkClose', {
      title: 'عندك وسيُغلق', sheet: 'سيُغلق', rows: closingMine, sort: { k: 'رصيد', dir: -1 },
      cols: [{ h: 'الباركود', k: r => r.p.code }, { h: 'الصنف عندك', k: r => r.p.name, wrap: 1 }, { h: 'الاسم التجاري (وصفتي)', k: r => r.x.trade, wrap: 1 }, { h: 'المادة الفعّالة', k: r => r.x.gen || r.x.matDesc || '', wrap: 1 }, { h: 'الحالة', k: r => sAr(r.x.status), html: r => `<span class="wl-st wl-${(r.x.status || '').replace(/[^a-z]/gi, '')}">${sAr(r.x.status)}</span>` }, { h: 'تاريخ الحذف', k: r => r.x.sdate }, { h: 'رصيد', k: r => r.p.st || 0, t: 'num' }, { h: 'قيمة الرصيد', k: r => r.p.stCost || 0, t: 'money' }, { h: 'الصنف البديل (نفس المادة الفعّالة)', k: r => { const a = altFor(r.x, aidx); return a ? a.trade : ''; }, wrap: 1, html: r => altCell(altFor(r.x, aidx)) }]
    })); }
    else body = card('الأصناف المربوطة ورصيد المخزون لكل صنف', table('tLkStock', {
      title: 'المربوط ورصيده', sheet: 'المربوط', rows: matched, sort: { k: 'قيمة الرصيد', dir: -1 },
      cols: [{ h: 'الباركود', k: r => r.p.code }, { h: 'الصنف عندك', k: r => r.p.name, wrap: 1 }, { h: 'الاسم التجاري (وصفتي)', k: r => r.x.trade, wrap: 1 }, { h: 'كود SFDA', k: r => r.x.sfda }, { h: 'طريقة الربط', k: 'how' }, { h: 'حالة وصفتي', k: r => sAr(r.x.status), html: r => `<span class="wl-st wl-${(r.x.status || '').replace(/[^a-z]/gi, '')}">${sAr(r.x.status)}</span>` }, { h: 'سعر نوبكو', k: r => r.x.price, t: 'money' }, { h: 'رصيد', k: r => r.p.st || 0, t: 'num' }, { h: 'قيمة الرصيد', k: r => r.p.stCost || 0, t: 'money' }]
    }));
    return `<div class="note" style="margin:0 0 12px">الربط يتم بالباركود أو كود SFDA أولاً، ثم بالاسم التجاري/الوصف. راجع المطابقة بالاسم للتأكد.</div>${kpis}${tabs}<div id="lkBody">${body}</div><div class="wl-bar" style="margin-top:10px"><button class="sm" id="lkExport">تصدير نتائج الربط Excel</button></div>`;
  }
  function wireLink() {
    const sub = W().linkSub || 'stock';
    drawTable(sub === 'miss' ? 'tLkMiss' : sub === 'close' ? 'tLkClose' : 'tLkStock');
    const tabs = $('#lkTabs'); if (tabs) tabs.onclick = e => { const t = e.target.closest('[data-lk]'); if (!t) return; W().linkSub = t.dataset.lk; render(); };
    const ex = $('#lkExport'); if (ex) ex.onclick = linkExport;
  }
  function linkExport() {
    const m = buildMatch(); if (!m) return;
    const matched = m.filter(r => r.p), activeUn = m.filter(r => !r.p && r.x.status === 'Live'), closing = matched.filter(r => /Closed|To Be Deleted/i.test(r.x.status));
    const s1 = { name: 'المربوط ورصيده', title: 'الأصناف المربوطة', columns: [{ h: 'الباركود', t: 'text' }, { h: 'الصنف عندك', t: 'text' }, { h: 'الاسم التجاري', t: 'text' }, { h: 'كود SFDA', t: 'text' }, { h: 'طريقة الربط', t: 'text' }, { h: 'حالة وصفتي', t: 'text' }, { h: 'سعر نوبكو', t: 'money' }, { h: 'الرصيد', t: 'num', sum: 1 }, { h: 'قيمة الرصيد', t: 'money', sum: 1 }], rows: matched.map(r => [r.p.code, r.p.name, r.x.trade, r.x.sfda, r.how, sAr(r.x.status), r.x.price, r.p.st || 0, r.p.stCost || 0]) };
    const s2 = { name: 'نشط غير موجود', title: 'أصناف نشطة غير موجودة عندك', columns: [{ h: 'كود SFDA', t: 'text' }, { h: 'الاسم التجاري', t: 'text' }, { h: 'الاسم العلمي', t: 'text' }, { h: 'العبوة', t: 'text' }, { h: 'المورد', t: 'text' }, { h: 'سعر نوبكو', t: 'money' }, { h: 'الفئة', t: 'text' }], rows: activeUn.map(r => [r.x.sfda, r.x.trade, r.x.gen, r.x.pkg, r.x.sup, r.x.price, catAr(r.x.cat)]) };
    const aidx = altIndex();
    const s3 = { name: 'سيُغلق أو يُحذف', title: 'عندك وسيُغلق/يُحذف', columns: [{ h: 'الباركود', t: 'text' }, { h: 'الصنف عندك', t: 'text' }, { h: 'كود SFDA', t: 'text' }, { h: 'المادة الفعّالة', t: 'text' }, { h: 'الحالة', t: 'text' }, { h: 'تاريخ الحذف', t: 'text' }, { h: 'الرصيد', t: 'num', sum: 1 }, { h: 'قيمة الرصيد', t: 'money', sum: 1 }, { h: 'الصنف البديل', t: 'text' }, { h: 'كود SFDA للبديل', t: 'text' }, { h: 'سعر نوبكو للبديل', t: 'money' }], rows: closing.map(r => { const a = altFor(r.x, aidx); return [r.p.code, r.p.name, r.x.sfda, r.x.gen || r.x.matDesc || '', sAr(r.x.status), r.x.sdate, r.p.st || 0, r.p.stCost || 0, a ? a.trade : '—', a ? a.sfda : '', a ? a.price : '']; }) };
    exportSheets(`ربط وصفتي بأوريجا ${S.wasList.meta.label}.xlsx`, [s1, s2, s3]);
  }

  /* ---------- دمج التبويبات في الصفحة ---------- */
  function wrap() {
    if (typeof PAGES === 'undefined' || !PAGES.wasfaty || PAGES.wasfaty._w2) return;
    const _h = PAGES.wasfaty.html, _a = PAGES.wasfaty.after;
    PAGES.wasfaty.html = function () {
      const w = W();
      const tabs = `<div class="was-tabs" id="wasTabs"><button class="was-tab ${w.tab === 'sales' ? 'on' : ''}" data-wtab="sales">💊 مبيعات وصفتي</button><button class="was-tab ${w.tab === 'list' ? 'on' : ''}" data-wtab="list">📋 قائمة وصفتي</button><button class="was-tab ${w.tab === 'link' ? 'on' : ''}" data-wtab="link">🔗 ربط أوريجا</button></div>`;
      let body;
      try { body = w.tab === 'list' ? listHtml() : w.tab === 'link' ? linkHtml() : _h.call(this); } catch (e) { body = `<div class="note">تعذّر العرض: ${esc(e.message)}</div>`; }
      return tabs + `<div id="wasBody2">${body}</div>`;
    };
    PAGES.wasfaty.after = function () {
      const w = W(), tb = $('#wasTabs');
      if (tb) tb.onclick = e => { const t = e.target.closest('[data-wtab]'); if (!t) return; if (w.tab === t.dataset.wtab) return; w.tab = t.dataset.wtab; render(); };
      try {
        if (w.tab === 'list') { drawTable('tWasL'); wireList(); }
        else if (w.tab === 'link') { wireLink(); }
        else if (_a) _a.call(this);
      } catch (e) { /* */ }
    };
    PAGES.wasfaty._w2 = 1;
  }
  wrap();
  if (typeof PAGES === 'undefined' || !PAGES.wasfaty) document.addEventListener('DOMContentLoaded', wrap);
  setTimeout(wrap, 1500);
  // تحميل القوائم المحفوظة
  if (typeof store !== 'undefined') wasBoot(); else document.addEventListener('DOMContentLoaded', () => { if (typeof store !== 'undefined') wasBoot(); });
})();
