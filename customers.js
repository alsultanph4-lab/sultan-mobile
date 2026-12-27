'use strict';
/* ================= صفحة العملاء: بحث بالكود/الاسم ← كشف حساب كامل مسلسل بالتواريخ + فلاتر ================= */
(() => {
  if (typeof NAV !== 'undefined' && !NAV.some(n => n[0] === 'customers')) NAV.push(['customers', 'العملاء']);
  if (typeof NAV0 !== 'undefined' && !NAV0.some(n => n[0] === 'customers')) NAV0.push(['customers', 'العملاء', '👤']);
  if (typeof SOLO_I !== 'undefined') SOLO_I.customers = '👤';
  if (typeof PAGE_DESC !== 'undefined') PAGE_DESC.customers = 'كشف حساب كامل لأي عميل بالكود أو الاسم مع فلاتر';
  if (typeof GROUPS !== 'undefined') { const g = GROUPS.find(x => x[0] === 'sales'); if (g && !g[2].includes('customers')) g[2].push('customers'); }
  try { ['pharm', 'acct'].forEach(r => { if (ROLE_DEF[r] && ROLE_DEF[r].pages && !ROLE_DEF[r].pages.includes('customers')) ROLE_DEF[r].pages.push('customers'); }); } catch { /* */ }

  const CU = () => (S.sub.cu ||= { sel: null, q: '', type: 'all', mode: 'all', from: '', to: '', dir: -1, view: 'search', allq: '' });
  const nn = s => (typeof normName === 'function' ? normName(s) : String(s || '').toLowerCase());
  const MONEY = v => fin(v) ? fm(v, 2) : '';
  const paid = h => (typeof crPaid === 'function' ? crPaid(h) : (h.inc == null ? h.tot : Math.min(Math.max(h.inc, 0), h.tot)));
  const cashId = () => { try { return typeof crCashId === 'function' ? crCashId() : 130; } catch { return 130; } };
  const hhmm = m => (m >= 0 ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : '');
  async function cuWa(raw) {
    const phone = (typeof normPhone === 'function' ? normPhone(raw) : String(raw || '').replace(/\D/g, ''));
    if (!phone || phone.length < 9) return toast('لا يوجد رقم واتساب صحيح لهذا العميل');
    let ok = false;
    if (S.set.waMode !== 'web') ok = await window.api.openExternal(`whatsapp://send?phone=${phone}`);
    if (!ok) ok = await window.api.openExternal(`https://wa.me/${phone}`);
    if (!ok) return toast('تعذّر فتح واتساب');
    toast('جارٍ فتح واتساب…');
  }
  const waSpan = (ph, cls) => ph ? `<span class="${cls} cu-wa" dir="ltr" data-cuwa="${esc(ph)}" title="فتح محادثة واتساب">📞 ${esc(ph)}</span>` : (cls ? `<span class="${cls}"></span>` : '');

  /* ---------- قائمة العملاء (حسابات لها حركة، عدا النقدي والموردين) ---------- */
  function custList() {
    const acc = S.raw.accounts || {}, cash = cashId(), sups = S.raw.sups || {}, ids = new Set();
    for (const h of S.D.SH) if (h.aid && h.aid !== cash) ids.add(h.aid);
    for (const h of S.D.RH) if (h.aid && h.aid !== cash) ids.add(h.aid);
    for (const r of (S.raw.rc || [])) if (r[1] && r[1] !== cash) ids.add(r[1]);
    return [...ids].filter(id => !sups[id]).map(id => ({ id, name: acc[id] || ('حساب ' + id), info: (S.raw.accInfo || {})[id] || null }));
  }
  function byId(id) { const acc = S.raw.accounts || {}; return { id, name: acc[id] || ('حساب ' + id), info: (S.raw.accInfo || {})[id] || null }; }
  function searchCust(q) {
    const list = custList(), s = String(q || '').trim(); if (!s) return [];
    if (list.some(c => String(c.id) === s)) return list.filter(c => String(c.id) === s);
    const toks = nn(q).split(' ').filter(w => w.length >= 2); if (!toks.length) return [];
    return list.filter(c => { const name = nn(c.name), code = String(c.id); return toks.every(t => name.includes(t) || code.includes(t)); })
      .sort((a, b) => nn(a.name) < nn(b.name) ? -1 : 1).slice(0, 80);
  }
  function doSearch(raw) {
    const q = CU(), res = searchCust(raw);
    if (res.length === 1) { q.sel = res[0].id; q.q = ''; const i = $('#cuIn'); if (i) i.value = ''; }
    else { q.q = raw; q.sel = null; }
    cuRender();
  }

  /* ---------- كشف حساب العميل (مسلسل بالتواريخ) ---------- */
  function tx(id) {
    const t = [];
    for (const h of S.D.SH) if (h.aid === id) { const added = h.tot - paid(h); t.push({ d: h.d, m: h.m, k: 'inv', w: !!h.w, ty: h.w ? 'فاتورة وصفتي' : 'فاتورة بيع', inv: h.id, debit: added, credit: 0, full: h.tot, pd: paid(h), who: h.u || '—', note: h.note || '' }); }
    for (const h of S.D.RH) if (h.aid === id) t.push({ d: h.d, m: h.m ?? -1, k: 'ret', w: !!h.w, ty: 'مرتجع بيع', inv: h.id, debit: 0, credit: h.tot, who: h.u || '—', note: '' });
    for (const r of (S.raw.rc || [])) if (r[1] === id) t.push({ d: r[0], m: -1, k: 'pay', ty: 'تحصيل / سند قبض', inv: r[3] || '', debit: 0, credit: +r[2] || 0, who: r[4] || '—', note: r[5] || '' });
    // الرصيد الجاري: ترتيب تصاعدي ثم تراكم
    t.sort((a, b) => { const x = a.d + String(a.m >= 0 ? a.m : 0).padStart(5, '0'), y = b.d + String(b.m >= 0 ? b.m : 0).padStart(5, '0'); return x < y ? -1 : x > y ? 1 : a.k === 'inv' ? -1 : 1; });
    let bal = 0; for (const r of t) { bal += (r.debit || 0) - (r.credit || 0); r.bal = bal; }
    return t;
  }
  function filtered(all) {
    const q = CU();
    return all.filter(r => {
      if (q.type !== 'all' && r.k !== q.type) return false;
      if (q.mode !== 'all' && r.k === 'inv') { if (q.mode === 'real' && r.w) return false; if (q.mode === 'was' && !r.w) return false; }
      if (q.from && r.d < q.from) return false; if (q.to && r.d > q.to) return false;
      return true;
    });
  }

  function card2(c) {
    const all = tx(c.id), f = filtered(all), inv = all.filter(r => r.k === 'inv'), info = c.info || [];
    const S_ = k => sum(all.filter(r => r.k === k), x => x.credit), dsum = sum(inv, x => x.debit);
    const bal = all.length ? all[all.length - 1].bal : 0;
    const row = (l, v) => `<div class="iq-d"><span>${l}</span><b>${v}</b></div>`;
    const kpis = `<div class="kpis">
      ${kpi('الرصيد الحالي (آجل)', MONEY(bal) + ' ر.س', bal > 0.01 ? 'bad' : (bal < -0.01 ? 'warn' : 'hl'), bal > 0.01 ? 'مستحق على العميل' : bal < -0.01 ? 'رصيد له' : 'مسدَّد')}
      ${kpi('إجمالي الفواتير', fm(inv.length), '', MONEY(sum(inv, x => x.full)) + ' ر.س')}
      ${kpi('الآجل المضاف', MONEY(dsum) + ' ر.س')}
      ${kpi('إجمالي التحصيل', MONEY(S_('pay')) + ' ر.س')}
      ${kpi('المرتجعات', MONEY(S_('ret')) + ' ر.س')}
      ${kpi('آخر حركة', all.length ? all[all.length - 1].d : '—')}</div>`;
    const details = card('بيانات العميل', `<div class="iq-grid">
      ${row('الاسم', esc(c.name))}
      ${row('الكود', `<span dir="ltr">${c.id}</span>`)}
      ${info[0] ? row('الهاتف', `<a class="cu-wa cu-walink" dir="ltr" data-cuwa="${esc(info[0])}" title="فتح محادثة واتساب">💬 ${esc(info[0])}</a>`) : ''}
      ${info[1] ? row('هاتف آخر', `<span dir="ltr">${esc(info[1])}</span>`) : ''}
      ${info[2] ? row('العنوان', esc(info[2])) : ''}
      ${info && fin(info[4]) && info[4] > 0 && info[4] < 1e7 ? row('حد الائتمان', MONEY(info[4]) + ' ر.س') : ''}
      ${info && fin(info[5]) && info[5] > 0 && info[5] < 3650 ? row('أيام السماح', fm(info[5]) + ' يوم') : ''}
      ${row('عدد الفواتير', fm(inv.length))}
      ${info && fin(info[3]) ? row('الرصيد الدفتري بأوريجا', MONEY(info[3]) + ' ر.س') : ''}
      ${row('الرصيد المحسوب من الحركات', MONEY(bal) + ' ر.س')}
    </div>`);
    const q = CU();
    const tfb = (k, n) => `<button data-cut="${k}" class="${q.type === k ? 'on' : ''}">${n}</button>`;
    const mfb = (k, n) => `<button data-cum="${k}" class="${q.mode === k ? 'on' : ''}">${n}</button>`;
    const bar = `<div class="iq-bar">
      <div class="tgl-grp">${tfb('all', 'كل الحركات')}${tfb('inv', 'الفواتير')}${tfb('pay', 'التحصيل')}${tfb('ret', 'المرتجعات')}</div>
      <div class="tgl-grp">${mfb('all', 'الكل')}${mfb('real', 'حقيقي')}${mfb('was', 'وصفتي')}</div>
      <label class="iq-dt">من <input type="date" id="cuFrom" value="${q.from}"></label>
      <label class="iq-dt">إلى <input type="date" id="cuTo" value="${q.to}"></label>
      <button class="sm" id="cuDir">${q.dir < 0 ? '↓ الأحدث أولاً' : '↑ الأقدم أولاً'}</button>
      <button class="sm" id="cuReset">مسح الفلاتر</button></div>`;
    const spec = {
      title: 'كشف حساب — ' + c.name, sheet: 'كشف الحساب', rows: f, sort: { k: 'التاريخ', dir: q.dir },
      cols: [
        { h: 'التاريخ', k: r => r.d + (r.m >= 0 ? ' ' + hhmm(r.m) : '') },
        { h: 'الحركة', k: 'ty', html: r => `<span class="tag ${r.k === 'inv' ? 't-info' : r.k === 'pay' ? 't-ok' : 't-warn'}">${r.ty}</span>` },
        { h: 'المرجع', k: r => r.inv, html: r => (r.inv && (r.k === 'inv' || r.k === 'ret')) ? `<a class="iq-lnk" data-cuinv="${r.k}:${r.inv}" title="عرض تفاصيل الفاتورة">${r.inv}</a>` : (r.inv || '') },
        { h: 'مدين', k: 'debit', t: 'money' },
        { h: 'دائن', k: 'credit', t: 'money' },
        { h: 'الرصيد', k: 'bal', t: 'money' },
        { h: 'البيان', k: r => r.k === 'inv' && r.pd > 0.005 ? `إجمالي ${fm(r.full, 2)} مدفوع ${fm(r.pd, 2)}` : (r.note || r.who || ''), wrap: 1 }
      ]
    };
    const head = `<div class="iq-head"><div class="iq-hname"><b>${esc(c.name)}</b> <span class="mut" dir="ltr">${c.id}</span>${info[0] ? ` <a class="mut cu-wa" dir="ltr" data-cuwa="${esc(info[0])}" title="فتح محادثة واتساب">📞 ${esc(info[0])}</a>` : ''}</div><div class="iq-acts"><button class="sm pri" id="cuPrev">👁 معاينة وطباعة</button><button class="sm" id="cuPdf">PDF</button><button class="sm gold" id="cuXls">Excel</button><button class="sm" id="cuCard" title="بطاقة عميل مع QR">🪪 بطاقة العميل</button></div></div>`;
    return `${head}${kpis}<div class="iq-cards">${details}</div>${card('كشف الحساب مسلسلاً بالتاريخ', bar + table('tCu', spec))}`;
  }

  function results(list) {
    if (!list.length) return `<div class="empty">لا يوجد عميل مطابق لـ «${esc(CU().q)}».</div>`;
    return card(`نتائج البحث (${fm(list.length)}) — اضغط العميل لعرض كشف حسابه`, `<div class="iq-res">${list.map(c => `<button class="iq-rrow" data-cup="${c.id}"><span class="iq-rn">${esc(c.name)}</span><span class="iq-rc" dir="ltr">${c.id}</span>${waSpan(c.info && c.info[0] ? c.info[0] : '', 'iq-rs')}</button>`).join('')}</div>`);
  }

  /* ---------- كل العملاء: أرصدة بمرور واحد + قائمة قابلة للضغط ---------- */
  function allBalances() {
    const cash = cashId(), bal = {}, add = (id, v) => { if (!id || id === cash) return; bal[id] = (bal[id] || 0) + v; };
    for (const h of S.D.SH) add(h.aid, h.tot - paid(h));
    for (const h of S.D.RH) add(h.aid, -h.tot);
    for (const r of (S.raw.rc || [])) add(r[1], -(+r[2] || 0));
    return bal;
  }
  function allList() {
    const q = CU(), bal = allBalances(), sups = S.raw.sups || {}; let list = custList();
    const s0 = String(q.allq || '').trim();
    if (s0) { if (list.some(c => String(c.id) === s0)) list = list.filter(c => String(c.id) === s0); else { const toks = nn(s0).split(' ').filter(w => w.length >= 1); list = list.filter(c => { const name = nn(c.name), code = String(c.id); return toks.every(t => name.includes(t) || code.includes(t)); }); } }
    list.sort((a, b) => nn(a.name) < nn(b.name) ? -1 : 1);
    const due = list.reduce((a, c) => a + Math.max(0, bal[c.id] || 0), 0);
    const rows = list.map(c => { const b = bal[c.id] || 0; const bl = b > 0.005 ? `<span class="cu-ab due">آجل ${fm(b, 2)}</span>` : (b < -0.005 ? `<span class="cu-ab cr">له ${fm(-b, 2)}</span>` : '<span class="cu-ab">—</span>'); return `<button class="iq-rrow cu-arow" data-cup="${c.id}"><span class="iq-rn">${esc(c.name)}</span><span class="iq-rc" dir="ltr">${c.id}</span>${waSpan(c.info && c.info[0] ? c.info[0] : '', 'iq-rs')}${bl}</button>`; }).join('');
    return card(`كل العملاء (${fm(list.length)}) — إجمالي الآجل ${fm(due, 2)}`, `<div class="cu-allbar"><input id="cuAllq" type="text" placeholder="تصفية بالاسم أو الكود…" autocomplete="off" value="${esc(q.allq || '')}"><span class="mut">اضغط أي عميل لعرض كشف حسابه الكامل</span></div><div class="iq-res cu-allres">${rows || '<div class="empty">لا عملاء مسجّلون.</div>'}</div>`);
  }

  /* ---------- طباعة/تصدير كشف الحساب ---------- */
  function pairs(c) {
    const all = tx(c.id), inv = all.filter(r => r.k === 'inv'), info = c.info || [], S_ = k => sum(all.filter(r => r.k === k), x => x.credit);
    const bal = all.length ? all[all.length - 1].bal : 0;
    const pr = [['الاسم', c.name], ['الكود', c.id]];
    if (info[0]) pr.push(['الهاتف', info[0]]); if (info[2]) pr.push(['العنوان', info[2]]);
    if (fin(info[4]) && info[4] > 0 && info[4] < 1e7) pr.push(['حد الائتمان', MONEY(info[4])]); if (fin(info[5]) && info[5] > 0 && info[5] < 3650) pr.push(['أيام السماح', info[5]]);
    pr.push(['عدد الفواتير', inv.length], ['إجمالي الفواتير', MONEY(sum(inv, x => x.full))], ['الآجل المضاف', MONEY(sum(inv, x => x.debit))], ['إجمالي التحصيل', MONEY(S_('pay'))], ['المرتجعات', MONEY(S_('ret'))], ['الرصيد الحالي (آجل)', MONEY(bal)]);
    if (fin(info[3])) pr.push(['الرصيد الدفتري بأوريجا', MONEY(info[3])]);
    return pr;
  }
  function sorted(c) { const q = CU(), f = filtered(tx(c.id)); f.sort((a, b) => { const x = a.d + String(a.m >= 0 ? a.m : 0).padStart(5, '0'), y = b.d + String(b.m >= 0 ? b.m : 0).padStart(5, '0'); return x < y ? -q.dir : x > y ? q.dir : 0; }); return f; }
  const fname = c => ('كشف حساب - ' + (c.name || '')).replace(/[\\/:*?"<>|]/g, '-');
  const cardFname = c => ('بطاقة العميل - ' + (c.name || '')).replace(/[\\/:*?"<>|]/g, '-');
  const custExp = c => (S.set.custExp || {})[c.id] || '';
  const expFmt = v => { if (!v) return ''; const d = String(v).split('-'); return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : String(v); };
  function cuExcel(c) {
    const det = { name: 'بيانات العميل', title: 'بيانات العميل — ' + c.name, columns: [{ h: 'البيان' }, { h: 'القيمة' }], rows: pairs(c).map(x => [x[0], x[1]]) };
    const f = sorted(c);
    const mvs = { name: 'كشف الحساب', title: 'كشف حساب — ' + c.name, columns: [{ h: 'التاريخ' }, { h: 'الوقت' }, { h: 'الحركة' }, { h: 'المرجع' }, { h: 'مدين', t: 'money' }, { h: 'دائن', t: 'money' }, { h: 'الرصيد', t: 'money' }, { h: 'البيان' }], rows: f.map(r => [r.d, hhmm(r.m), r.ty, r.inv || '', r.debit, r.credit, r.bal, r.k === 'inv' && r.pd > 0.005 ? `إجمالي ${fm(r.full, 2)} مدفوع ${fm(r.pd, 2)}` : (r.note || r.who || '')]) };
    exportSheets(fname(c) + '.xlsx', [det, mvs]);
  }
  const CU_MG = { t: { s: 8, v: 8 }, n: { s: 12, v: 12 }, w: { s: 20, v: 18 } };
  const cuPO = () => { const o = S.set.cuPO ||= {}; o.paper ||= 'A4'; o.land ??= false; o.mg ||= 'n'; o.mgC ||= { s: 12, v: 12 }; o.fs ||= 100; o.copies ||= 1; o.bw ??= false; o.printer ??= ''; return o; };
  const cuMg = o => o.mg === 'c' ? { s: Math.max(0, Math.min(40, +o.mgC.s || 0)), v: Math.max(0, Math.min(40, +o.mgC.v || 0)) } : (CU_MG[o.mg] || CU_MG.n);
  function cuDoc(c, o = cuPO()) {
    const f = sorted(c), pr = pairs(c);
    const css = '<style>*{font-family:Cairo,Tahoma,Arial,sans-serif}body{direction:rtl;color:#1a2440;margin:0;padding:16px;font-size:12px}h1{font-size:17px;margin:0 0 2px}h2{font-size:13px;margin:14px 0 6px;color:#12477a;border-bottom:2px solid #2f6fd6;padding-bottom:3px}.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2f6fd6;padding-bottom:8px;margin-bottom:10px}.mut{color:#667}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #cdd6e6;padding:4px 6px;text-align:right}th{background:#eef3fb}.g{display:grid;grid-template-columns:1fr 1fr;gap:2px 18px}.kv{display:flex;justify-content:space-between;border-bottom:1px dashed #d7deea;padding:3px 2px}.kv b{color:#12477a}.n{text-align:center}</style>';
    const xtra = `<style>body{font-size:${(12 * (o.fs || 100) / 100).toFixed(1)}px}${o.bw ? '*{color:#000!important}h2{color:#000!important;border-color:#000!important}.hd{border-color:#000!important}th{background:#eee!important}.kv b{color:#000!important}' : ''}</style>`;
    const kv = pr.map(x => `<div class="kv"><span>${esc(x[0])}</span><b>${esc(String(x[1] ?? ''))}</b></div>`).join('');
    const rows = f.map(r => `<tr><td class="n">${r.d}${r.m >= 0 ? ' ' + hhmm(r.m) : ''}</td><td>${esc(r.ty)}</td><td class="n">${esc(String(r.inv || ''))}</td><td class="n">${MONEY(r.debit)}</td><td class="n">${MONEY(r.credit)}</td><td class="n">${MONEY(r.bal)}</td><td>${esc(r.k === 'inv' && r.pd > 0.005 ? `إجمالي ${fm(r.full, 2)} مدفوع ${fm(r.pd, 2)}` : (r.note || r.who || ''))}</td></tr>`).join('');
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}${xtra}</head><body><div class="hd"><div><h1>${esc(S.set.pharmacy || 'صيدلية السلطان')}</h1><div class="mut">كشف حساب عميل — ${new Date().toLocaleString('en-CA', { hour12: false }).slice(0, 16).replace(',', '')}</div></div></div><h1>${esc(c.name)}</h1><h2>البيانات</h2><div class="g">${kv}</div><h2>كشف الحساب (${fm(f.length)})</h2><table><thead><tr><th>التاريخ</th><th>الحركة</th><th>المرجع</th><th>مدين</th><th>دائن</th><th>الرصيد</th><th>البيان</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="n">لا حركات</td></tr>'}</tbody></table></body></html>`;
  }
  let _cuPrinters = null;
  async function cuPdf(c, o = cuPO()) { if (!window.api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل حفظ PDF'); const file = await window.api.pdfPaper(fname(c) + '.pdf', cuDoc(c, o), { paper: o.paper, landscape: !!o.land, margins: cuMg(o) }); if (file) { toast('حُفظ الملف'); window.api.showFile && window.api.showFile(file); } }
  async function cuDoPrint(c, o) { if (!window.api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة'); const b = $('#pvGo'); if (b) { b.disabled = true; b.textContent = 'جارٍ…'; } const r = await window.api.printHtml(cuDoc(c, o), { paper: o.paper, printer: o.printer, copies: +o.copies || 1, landscape: !!o.land, color: !o.bw, margins: cuMg(o) }); if (b) { b.disabled = false; b.textContent = '🖨 طباعة'; } if (r === true) { toast('أُرسل للطابعة' + (o.copies > 1 ? ` (${o.copies} نسخ)` : '')); const bx = $('#mbox'); if (bx) bx.classList.remove('pv-box'); closeModal(); } else if (r) toast('تعذّرت الطباعة: ' + r, 5000); }
  async function cuPrev(c) {
    const o = cuPO();
    if (!_cuPrinters && window.api.printers) _cuPrinters = await window.api.printers().catch(() => []);
    const P = _cuPrinters || [], sw = (k, v) => `<button data-pv="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">`;
    modal(`<div class="pv">
      <div class="pv-side">
        <div class="pv-h"><b>👁 معاينة كشف الحساب</b><button class="ico-btn" id="pvX" title="إغلاق">✕</button></div>
        <div class="pv-g"><label>الطابعة</label><select id="pvPr"><option value="">اختيار من نافذة ويندوز</option>${P.map(x => `<option value="${esc(x.name)}" ${o.printer === x.name ? 'selected' : ''}>${esc(x.displayName || x.name)}${x.isDefault ? ' (الافتراضية)' : ''}</option>`).join('')}</select>
          <small class="mut">${P.length ? 'عند اختيار طابعة تُطبع مباشرة بدون نافذة ويندوز' : 'لم يتم العثور على طابعات — ستظهر نافذة ويندوز'}</small></div>
        <div class="pv-g"><label>مقاس الورق</label><div class="tgl-grp">${sw('paper', 'A4')}A4</button>${sw('paper', 'A5')}A5</button></div></div>
        <div class="pv-g"><label>الاتجاه</label><div class="tgl-grp">${sw('land', false)}طولي</button>${sw('land', true)}عرضي</button></div></div>
        <div class="pv-g"><label>الهوامش</label><div class="tgl-grp pv-4">${[['t', 'ضيقة'], ['n', 'عادية'], ['w', 'واسعة'], ['c', 'مخصصة']].map(([k, n]) => `${sw('mg', k)}${n}</button>`).join('')}</div>
          <div class="pv-mgc" ${o.mg === 'c' ? '' : 'hidden'}><label>يمين ويسار <input type="number" id="pvMgS" min="0" max="40" value="${o.mgC.s}"> مم</label><label>أعلى وأسفل <input type="number" id="pvMgV" min="0" max="40" value="${o.mgC.v}"> مم</label></div>
          <small class="mut" id="pvMgT"></small></div>
        <div class="pv-g"><label>حجم الخط <b id="pvFsL">${o.fs}%</b></label><input type="range" id="pvFs" min="70" max="140" step="5" value="${o.fs}"></div>
        <div class="pv-g pv-row"><label>عدد النسخ</label><div class="pv-num"><button id="pvC-">−</button><input id="pvC" type="number" min="1" max="20" value="${o.copies}"><button id="pvC+">+</button></div></div>
        <div class="pv-g"><label>الألوان</label><div class="tgl-grp">${sw('bw', false)}ملوّن</button>${sw('bw', true)}أبيض وأسود</button></div></div>
        <div class="pv-act"><button class="pri" id="pvGo">🖨 طباعة</button><button id="pvPdf">PDF</button><button id="pvXls">Excel</button><button id="pvCancel">إلغاء</button></div>
      </div>
      <div class="pv-stage"><div class="pv-info" id="pvInfo"></div><div class="pv-paper" id="pvPaper"><iframe id="pvFrame" title="معاينة"></iframe></div></div>
    </div>`);
    const box = $('#mbox'); box.classList.add('pv-box');
    const draw = () => {
      const f = $('#pvFrame'), M = cuMg(o), k = o.paper === 'A5' ? .707 : 1, pw = (o.land ? 297 : 210) * k, ph = (o.land ? 210 : 297) * k;
      const wpx = Math.round(pw * 3.78), ipx = Math.round((pw - 2 * M.s) * 3.78), pad = Math.round(M.s * 3.78), padV = Math.round(M.v * 3.78);
      const mt = $('#pvMgT'); if (mt) mt.textContent = `يمين ويسار ${M.s} مم — أعلى وأسفل ${M.v} مم`;
      f.style.width = ipx + 'px'; const pp = $('#pvPaper'), stage = $('.pv-stage'), sc = Math.min(1, (stage.clientWidth - 60) / wpx);
      pp.style.cssText = `transform:scale(${sc});width:${wpx}px;padding:${padV}px ${pad}px;box-sizing:border-box`;
      f.onload = () => { try { const h = f.contentDocument.documentElement.scrollHeight; f.style.height = h + 'px'; const tot = h + 2 * padV; pp.style.height = tot + 'px'; pp.style.marginBottom = (tot * sc - tot) + 'px'; const pages = Math.max(1, Math.ceil(h / ((ph - 2 * M.v) * 3.78))); const inf = $('#pvInfo'); if (inf) inf.innerHTML = `${o.paper} ${o.land ? 'عرضي' : 'طولي'} — تقريباً <b>${pages}</b> ${pages > 1 ? 'صفحات' : 'صفحة'}`; } catch { /* */ } };
      f.style.height = '40px'; pp.style.height = '';
      f.srcdoc = cuDoc(c, o);
    };
    const save = () => { S.set.cuPO = o; window.api.setSettings && window.api.setSettings(S.set); };
    const close = () => { closeModal(); box.classList.remove('pv-box'); box.onclick = box.onchange = box.oninput = null; };
    box.onclick = e => {
      const b = e.target.closest('[data-pv]');
      if (b) { const k = b.dataset.pv; o[k] = k === 'paper' || k === 'mg' ? b.dataset.v : b.dataset.v === 'true'; box.querySelector('.pv-mgc').hidden = o.mg !== 'c'; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); save(); draw(); return; }
      const id = e.target.id;
      if (id === 'pvX' || id === 'pvCancel') return close();
      if (id === 'pvC-' || id === 'pvC+') { o.copies = Math.max(1, Math.min(20, (+o.copies || 1) + (id === 'pvC+' ? 1 : -1))); $('#pvC').value = o.copies; save(); return; }
      if (id === 'pvGo') return cuDoPrint(c, o);
      if (id === 'pvPdf') return cuPdf(c, o);
      if (id === 'pvXls') return cuExcel(c);
    };
    box.onchange = e => {
      const t = e.target;
      if (t.id === 'pvPr') { o.printer = t.value; save(); }
      else if (t.id === 'pvC') { o.copies = Math.max(1, Math.min(20, +t.value || 1)); t.value = o.copies; save(); }
      else if (t.id === 'pvMgS' || t.id === 'pvMgV') { o.mgC[t.id === 'pvMgS' ? 's' : 'v'] = Math.max(0, Math.min(40, +t.value || 0)); save(); draw(); }
    };
    box.oninput = e => { if (e.target.id === 'pvFs') { o.fs = +e.target.value; $('#pvFsL').textContent = o.fs + '%'; clearTimeout(box._t); box._t = setTimeout(() => { save(); draw(); }, 120); } };
    draw();
  }
  /* ---------- بطاقة العميل (QR + طباعة ملوّنة/أبيض وأسود) ---------- */
  const CARD_C = { bg: '#0e2a56', bg2: '#1d4e9a', gold: '#c9a227', ink: '#0e2a56' };
  function cuQR(text, px) {
    try {
      if (typeof qrcode === 'undefined') return '';
      qrcode.stringToBytes = s => { const u = unescape(encodeURIComponent(s)); const b = []; for (let i = 0; i < u.length; i++) b.push(u.charCodeAt(i)); return b; };
      const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
      const n = qr.getModuleCount(), margin = 4, cell = Math.max(3, Math.floor((px || 320) / (n + margin * 2))), size = (n + margin * 2) * cell;
      const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
      return cv.toDataURL('image/png');
    } catch (e) { return ''; }
  }
  function cuVcard(c) {
    const info = c.info || [], phone = info[0] ? (typeof normPhone === 'function' ? normPhone(info[0]) : info[0]) : '';
    const ph = S.set.pharmacy || 'صيدلية السلطان';
    let v = 'BEGIN:VCARD\nVERSION:3.0\n';
    v += 'N:' + c.name + '\nFN:' + c.name + '\n';
    v += 'ORG:' + ph + '\n';
    if (phone) v += 'TEL;TYPE=CELL:' + phone + '\n';
    if (info[2]) v += 'ADR;TYPE=HOME:;;' + String(info[2]).replace(/[\n,;]/g, ' ') + ';;;\n';
    v += 'NOTE:كود العميل ' + c.id + ' — ' + ph + '\n';
    v += 'END:VCARD';
    return v;
  }
  const cuCardPO = () => { const o = S.set.cuCardPO ||= {}; o.bw ??= false; o.size ||= 'label'; o.printer ??= ''; o.copies ||= 1; return o; };
  function cuCardDoc(c, o = cuCardPO(), forImg = 0) {
    const info = c.info || [], ph = S.set.pharmacy || 'صيدلية السلطان', phone = info[0] ? esc(info[0]) : '', addr = info[2] ? esc(info[2]) : '';
    const disc = +((S.set.custDisc || {})[c.id]) || 0, pharmPhone = esc(S.set.phone || ''), exp = expFmt(custExp(c));
    const qrText = info[0] ? String(info[0]).trim() : String(c.id);
    const thermal = o.size === 'thermal', bw = !!o.bw || thermal;
    const qp = cuQR(qrText, thermal ? 440 : 360);
    const exact = '-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important';

    if (thermal) {
      const nl = (c.name || '').length, nfs = nl <= 18 ? 5 : nl <= 30 ? 4.2 : nl <= 44 ? 3.6 : 3.1;
      const card = `<div class="td">
        <div class="td-ph">${esc(ph)}</div>
        <div class="td-tag">بطاقة عميل</div>
        <div class="td-hr"></div>
        <div class="td-name" style="font-size:${nfs}mm">${esc(c.name)}</div>
        ${disc > 0 ? `<div class="td-disc">خصم ${fm(disc)}٪</div>` : ''}
        <div class="td-rows">
          <div class="td-r"><span>كود العميل</span><b dir="ltr">${c.id}</b></div>
          ${phone ? `<div class="td-r"><span>الجوال</span><b dir="ltr">${phone}</b></div>` : ''}
          ${addr ? `<div class="td-r"><span>العنوان</span><b>${addr}</b></div>` : ''}
        </div>
        <div class="td-qrw"><img src="${qp}" alt="QR"><div class="td-qc">امسح لحفظ البيانات</div></div>
        ${exp ? `<div class="td-exp">صالحة حتى ${exp}</div>` : ''}
        ${pharmPhone ? `<div class="td-foot">📞 ${pharmPhone}</div>` : ''}
      </div>`;
      const css = `<style>*{margin:0;padding:0;box-sizing:border-box;font-family:Cairo,Tahoma,Arial,sans-serif;${exact}}
        body{direction:rtl;background:#fff;color:#000;width:72mm;margin:0 auto;padding:2mm 2mm 3mm}
        .td{width:100%;text-align:center;color:#000}
        .td-ph{font-size:5.2mm;font-weight:800;line-height:1.2}
        .td-tag{display:inline-block;border:1.2px solid #000;border-radius:6mm;font-size:3mm;font-weight:700;padding:.6mm 3.4mm;margin-top:1.2mm}
        .td-hr{border-top:1.5px dashed #000;margin:2.2mm 0}
        .td-name{font-weight:800;line-height:1.2;word-break:break-word}
        .td-disc{display:inline-block;border:2px solid #000;border-radius:2mm;font-weight:800;font-size:4.2mm;padding:1mm 4.5mm;margin:1.6mm 0}
        .td-rows{display:flex;flex-direction:column;gap:1.1mm;margin:1.6mm 0;font-size:3.5mm}
        .td-r{display:flex;justify-content:space-between;gap:3mm} .td-r span{font-weight:600} .td-r b{font-weight:800}
        .td-qrw{margin-top:1.6mm} .td-qrw img{width:46mm;height:46mm;display:block;margin:0 auto}
        .td-qc{font-size:2.9mm;font-weight:600;margin-top:1mm}
        .td-exp{font-size:3.2mm;font-weight:700;margin-top:1.8mm}
        .td-foot{font-size:3.3mm;font-weight:800;direction:ltr;margin-top:1.6mm;border-top:1px solid #000;padding-top:1.6mm}
      </style>`;
      const bodyTag = forImg ? `<body style="zoom:${forImg}">` : '<body>';
      return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}</head>${bodyTag}${card}</body></html>`;
    }

    const C = bw ? { bg: '#ffffff', head: '#000', ink: '#000', sub: '#333', gold: '#000' } : { bg: '#0e2a56', bg2: '#1d4e9a', head: '#fff', ink: '#0e2a56', sub: '#3a4766', gold: '#c9a227' };
    const nl = (c.name || '').length, nameFs = nl <= 16 ? 4.2 : nl <= 24 ? 3.6 : nl <= 34 ? 3.1 : nl <= 46 ? 2.7 : 2.4;
    const card = `<div class="cd" style="width:85.6mm;height:54mm">
      <div class="cd-head" style="background:${bw ? '#fff' : `linear-gradient(135deg,${C.bg},${C.bg2})`};color:${C.head};border-bottom:2px solid ${C.gold};${bw ? 'border:2px solid #000' : ''}">
        <div class="cd-ph">${esc(ph)}</div><div class="cd-badge" style="background:${C.gold};color:${bw ? '#fff' : '#0e2a56'}">بطاقة عميل</div>
      </div>
      <div class="cd-body">
        <div class="cd-info">
          <div class="cd-name" style="color:${C.ink};font-size:${nameFs}mm">${esc(c.name)}</div>
          ${disc > 0 ? `<div class="cd-disc" style="background:${bw ? '#000' : 'linear-gradient(135deg,#c9a227,#e6c44f)'};color:${bw ? '#fff' : '#0e2a56'}">🏷️ خصم ${fm(disc)}٪</div>` : ''}
          <div class="cd-rows">
            <div class="cd-r"><span class="cd-k" style="color:${C.sub}">كود العميل</span><span class="cd-v" style="color:${C.ink}" dir="ltr">${c.id}</span></div>
            ${phone ? `<div class="cd-r"><span class="cd-k" style="color:${C.sub}">الجوال</span><span class="cd-v" style="color:${C.ink}" dir="ltr">${phone}</span></div>` : ''}
            ${addr ? `<div class="cd-r"><span class="cd-k" style="color:${C.sub}">العنوان</span><span class="cd-v" style="color:${C.ink}">${addr}</span></div>` : ''}
          </div>
          <div class="cd-foot" style="color:${C.sub}">${exp ? `<span>صالحة حتى ${exp}</span>` : ''}${pharmPhone ? `<span dir="ltr">📞 ${pharmPhone}</span>` : ''}</div>
        </div>
        <div class="cd-qr"><img src="${qp}" alt="QR"><div class="cd-qc" style="color:${C.sub}">امسح لحفظ البيانات</div></div>
      </div>
    </div>`;
    const css = `<style>*{margin:0;padding:0;box-sizing:border-box;font-family:Cairo,Tahoma,Arial,sans-serif;${exact}}
      body{direction:rtl;background:#fff}
      .cd{border:1.5px solid ${bw ? '#000' : '#d8e0ee'};border-radius:4mm;overflow:hidden;box-shadow:${bw ? 'none' : '0 2mm 5mm rgba(14,42,86,.18)'};background:#fff;display:flex;flex-direction:column}
      .cd-head{display:flex;align-items:center;justify-content:space-between;padding:2.6mm 3.4mm}
      .cd-ph{font-size:4mm;font-weight:800}
      .cd-badge{font-size:2.5mm;font-weight:700;padding:.8mm 2.4mm;border-radius:6mm}
      .cd-body{flex:1;display:flex;gap:3mm;padding:3mm 3.4mm;align-items:center}
      .cd-info{flex:1;display:flex;flex-direction:column;gap:1.6mm;min-width:0}
      .cd-name{font-weight:800;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
      .cd-disc{align-self:flex-start;display:inline-flex;align-items:center;gap:1mm;font-size:3.1mm;font-weight:800;padding:1mm 3.2mm;border-radius:6mm;margin-top:.6mm;letter-spacing:.2px;box-shadow:${bw ? 'none' : '0 .5mm 1.6mm rgba(201,162,39,.45)'}}
      .cd-rows{display:flex;flex-direction:column;gap:1mm;margin-top:.6mm}
      .cd-r{display:flex;justify-content:space-between;gap:3mm;font-size:2.9mm}
      .cd-k{font-weight:600} .cd-v{font-weight:700}
      .cd-foot{margin-top:auto;display:flex;flex-direction:column;align-items:flex-end;gap:.4mm;font-size:2.6mm;font-weight:700;text-align:right}
      .cd-qr{display:flex;flex-direction:column;align-items:center;gap:1mm}
      .cd-qr img{width:26mm;height:26mm;display:block;${bw ? '' : 'border:.6mm solid #eef2f8;border-radius:1.5mm;padding:1mm'}}
      .cd-qc{font-size:2.3mm;font-weight:600}
      ${o.size === 'label' ? '' : '@media print{.cd{margin:8mm auto}}'}
    </style>`;
    const bodyStyle = forImg ? `margin:0;padding:3mm;background:#fff;display:flex;align-items:flex-start;justify-content:flex-start;zoom:${forImg}`
      : o.size === 'label' ? 'margin:0;padding:0;background:#fff'
      : 'margin:0;background:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:6mm';
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}</head><body style="${bodyStyle}">${card}</body></html>`;
  }
  const CARD_PAPER = { label: 'label', a5: 'A5', a4: 'A4', thermal: '80' };
  const CARD_SIZE_LBL = { label: 'ملصق 85.6×54مم', a5: 'A5', a4: 'A4', thermal: 'حراري 80مم' };
  let _cuCardPrinters = null;
  async function cuCardPdf(c, o = cuCardPO()) { if (!window.api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل حفظ PDF'); const paper = CARD_PAPER[o.size] || 'label', mg = (paper === 'A4' || paper === 'A5') ? { s: 6, v: 6 } : { s: 0, v: 0 }; const f = await window.api.pdfPaper(cardFname(c) + '.pdf', cuCardDoc(c, o), { paper, margins: mg }); if (f) { toast('حُفظت البطاقة'); window.api.showFile && window.api.showFile(f); } }
  async function cuCardPrint(c, o) { if (!window.api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة'); const paper = CARD_PAPER[o.size] || 'label', thermal = o.size === 'thermal', mg = (paper === 'A4' || paper === 'A5') ? { s: 6, v: 6 } : { s: 0, v: 0 }; const b = $('#cdGo'); if (b) { b.disabled = true; b.textContent = 'جارٍ…'; } const r = await window.api.printHtml(cuCardDoc(c, o), { paper, printer: o.printer, copies: +o.copies || 1, color: !o.bw && !thermal, margins: mg }); if (b) { b.disabled = false; b.textContent = '🖨 طباعة'; } if (r === true) { toast('أُرسلت البطاقة للطابعة'); closeModal(); const bx = $('#mbox'); if (bx) bx.classList.remove('pv-box'); } else if (r) toast('تعذّرت الطباعة: ' + r, 5000); }
  const _loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  function _wrap2(g, text, maxW, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; if (lines.length >= maxLines - 1) break; } }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines.length ? lines.slice(0, maxLines) : [''];
  }
  async function cuCardCanvas(c, o) {
    const info = c.info || [], ph = S.set.pharmacy || 'صيدلية السلطان', phone = info[0] ? String(info[0]) : '', addr = info[2] ? String(info[2]) : '';
    const disc = +((S.set.custDisc || {})[c.id]) || 0, pharmPhone = S.set.phone || '', bw = !!o.bw, exp = expFmt(custExp(c));
    const qrText = info[0] ? String(info[0]).trim() : String(c.id);
    const SC = 15, W = Math.round(85.6 * SC), H = Math.round(54 * SC), mm = v => v * SC;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const navy = '#0e2a56', navy2 = '#1d4e9a', gold = '#c9a227', ink = bw ? '#000' : '#0e2a56', sub = bw ? '#333' : '#3a4766';
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    // card border + rounded clip
    const pad = mm(0.8), rad = mm(4);
    g.save(); rr(pad, pad, W - pad * 2, H - pad * 2, rad); g.clip();
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    // header band
    const hH = mm(15.5);
    if (bw) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, hH); }
    else { const grd = g.createLinearGradient(0, 0, W, hH); grd.addColorStop(0, navy); grd.addColorStop(1, navy2); g.fillStyle = grd; g.fillRect(0, 0, W, hH); }
    g.fillStyle = bw ? '#000' : gold; g.fillRect(0, hH - mm(0.8), W, mm(0.8));
    g.restore();
    // card outline
    rr(pad, pad, W - pad * 2, H - pad * 2, rad); g.lineWidth = bw ? mm(0.5) : mm(0.4); g.strokeStyle = bw ? '#000' : '#d8e0ee'; g.stroke();
    if (bw) { rr(pad, pad, W - pad * 2, hH - pad, rad); g.lineWidth = mm(0.5); g.strokeStyle = '#000'; g.save(); g.beginPath(); g.rect(0, 0, W, hH); g.clip(); rr(pad, pad, W - pad * 2, H - pad * 2, rad); g.stroke(); g.restore(); }
    g.textBaseline = 'middle';
    // pharmacy name (right)
    g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = bw ? '#000' : '#fff';
    g.font = `800 ${mm(4.6)}px Cairo,Tahoma,Arial`; g.fillText(ph, W - mm(4), hH / 2);
    // badge (left)
    const bt = 'بطاقة عميل'; g.font = `700 ${mm(2.9)}px Cairo,Tahoma,Arial`;
    const btw = g.measureText(bt).width, bpx = mm(3.2), bh = mm(6.8), bwid = btw + bpx * 2, bx = mm(4), by = (hH - bh) / 2;
    g.fillStyle = bw ? '#000' : gold; rr(bx, by, bwid, bh, bh / 2); g.fill();
    g.fillStyle = bw ? '#fff' : navy; g.textAlign = 'center'; g.fillText(bt, bx + bwid / 2, by + bh / 2);
    // ---- body ----
    const bodyTop = hH + mm(3.2);
    // QR (left)
    let qimg = null; try { qimg = await _loadImg(cuQR(qrText, 440)); } catch (e) { /* */ }
    const qs = mm(26), qx = mm(4.5), qy = bodyTop;
    if (qimg) {
      if (!bw) { g.fillStyle = '#fff'; rr(qx - mm(1), qy - mm(1), qs + mm(2), qs + mm(2), mm(1.5)); g.fill(); g.lineWidth = mm(0.5); g.strokeStyle = '#eef2f8'; g.stroke(); }
      g.drawImage(qimg, qx, qy, qs, qs);
      g.fillStyle = sub; g.font = `600 ${mm(2.4)}px Cairo,Tahoma,Arial`; g.textAlign = 'center'; g.direction = 'rtl';
      g.fillText('امسح لحفظ البيانات', qx + qs / 2, qy + qs + mm(2.8));
    }
    // info (right column)
    const rightX = W - mm(4), leftInfo = qx + qs + mm(3.5), availW = rightX - leftInfo;
    g.direction = 'rtl'; g.textAlign = 'right';
    let ty = bodyTop + mm(1);
    // name (<=2 lines, dynamic size)
    const nm = c.name || ''; let nfs = nm.length <= 14 ? 4.6 : nm.length <= 22 ? 4 : nm.length <= 32 ? 3.4 : 3;
    g.font = `800 ${mm(nfs)}px Cairo,Tahoma,Arial`;
    let nlines = _wrap2(g, nm, availW, 2);
    g.fillStyle = ink; g.textBaseline = 'top';
    for (const ln of nlines) { g.fillText(ln, rightX, ty); ty += mm(nfs * 1.25); }
    ty += mm(1);
    // discount pill
    if (disc > 0) {
      const dt = 'خصم ' + fm(disc) + '٪'; g.font = `800 ${mm(3.2)}px Cairo,Tahoma,Arial`;
      const dtw = g.measureText(dt).width, dpx = mm(3), dh = mm(6.2), dwid = dtw + dpx * 2, dx = rightX - dwid, dy = ty;
      if (bw) { g.fillStyle = '#000'; } else { const dg = g.createLinearGradient(dx, 0, dx + dwid, 0); dg.addColorStop(0, gold); dg.addColorStop(1, '#e6c44f'); g.fillStyle = dg; }
      rr(dx, dy, dwid, dh, dh / 2); g.fill();
      g.fillStyle = bw ? '#fff' : navy; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dt, dx + dwid / 2, dy + dh / 2);
      g.textAlign = 'right'; g.textBaseline = 'top'; ty += dh + mm(1.4);
    }
    // rows: label (right, sub) + value (left, ink)
    const row = (label, value) => {
      g.textBaseline = 'alphabetic'; const ry = ty + mm(3);
      g.font = `600 ${mm(3)}px Cairo,Tahoma,Arial`; g.fillStyle = sub; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText(label, rightX, ry);
      g.font = `700 ${mm(3.1)}px Cairo,Tahoma,Arial`; g.fillStyle = ink; g.textAlign = 'left'; g.direction = 'ltr'; g.fillText(value, leftInfo, ry);
      ty += mm(4.6);
    };
    row('كود العميل', String(c.id));
    if (phone) row('الجوال', phone);
    if (addr && ty < H - mm(10)) { g.font = `600 ${mm(2.7)}px Cairo,Tahoma,Arial`; g.fillStyle = sub; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText('العنوان: ' + addr, rightX, ty + mm(3)); ty += mm(4.6); }
    // footer phone (bottom-right)
    g.textBaseline = 'alphabetic'; g.direction = 'rtl'; g.textAlign = 'right';
    if (exp) { g.font = `700 ${mm(2.6)}px Cairo,Tahoma,Arial`; g.fillStyle = sub; g.fillText('صالحة حتى ' + exp, rightX, H - (pharmPhone ? mm(8.4) : mm(4))); }
    if (pharmPhone) { g.font = `700 ${mm(2.8)}px Cairo,Tahoma,Arial`; g.fillStyle = sub; g.direction = 'ltr'; g.fillText('📞 ' + pharmPhone, rightX, H - mm(4)); }
    return cv.toDataURL('image/png');
  }
  async function cuCardImg(c, o = cuCardPO()) {
    if (!window.api.saveImageData) return toast('أعد تشغيل البرنامج لتفعيل تحميل الصورة');
    if (typeof qrcode === 'undefined') return toast('مكوّن QR غير محمّل — أعد تشغيل البرنامج');
    const b = $('#cdImg'); if (b) { b.disabled = true; b.textContent = 'جارٍ…'; }
    try {
      const data = await cuCardCanvas(c, { bw: o.bw });
      const f = await window.api.saveImageData(cardFname(c) + '.png', data);
      if (f) { toast('حُفظت صورة البطاقة'); window.api.showFile && window.api.showFile(f); }
    } catch (e) { toast('تعذّر إنشاء الصورة'); } finally { if (b) { b.disabled = false; b.textContent = '⬇ تحميل كصورة'; } }
  }
  async function cuCard(c) {
    const o = cuCardPO();
    if (typeof qrcode === 'undefined') return toast('مكوّن QR غير محمّل — أعد تشغيل البرنامج');
    if (!_cuCardPrinters && window.api.printers) _cuCardPrinters = await window.api.printers().catch(() => []);
    const P = _cuCardPrinters || [], sw = (k, v) => `<button data-cd="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">`;
    modal(`<div class="pv">
      <div class="pv-side">
        <div class="pv-h"><b>🪪 بطاقة العميل</b><button class="ico-btn" id="cdX" title="إغلاق">✕</button></div>
        <div class="pv-g"><label>الطابعة</label><select id="cdPr"><option value="">اختيار من نافذة ويندوز</option>${P.map(x => `<option value="${esc(x.name)}" ${o.printer === x.name ? 'selected' : ''}>${esc(x.displayName || x.name)}${x.isDefault ? ' (الافتراضية)' : ''}</option>`).join('')}</select></div>
        <div class="pv-g"><label>الألوان</label><div class="tgl-grp">${sw('bw', false)}ملوّنة</button>${sw('bw', true)}أبيض وأسود</button></div></div>
        <div class="pv-g"><label>المقاس / الورق</label><div class="tgl-grp pv-4">${sw('size', 'label')}ملصق</button>${sw('size', 'a5')}A5</button>${sw('size', 'a4')}A4</button>${sw('size', 'thermal')}حراري 80مم</button></div><small class="mut">الحراري يُطبع أبيض وأسود عمودياً. الملصق بمقاس البطاقة تماماً.</small></div>
        <div class="pv-g"><label>نسبة الخصم للعميل</label><div class="pv-num"><button id="cdD-">−</button><input id="cdDisc" type="number" min="0" max="100" step="1" value="${+((S.set.custDisc || {})[c.id]) || 0}"><button id="cdD+">+</button><span class="mut">٪</span></div><small class="mut">تظهر كشارة ذهبية مميزة على البطاقة. اجعلها 0 لإخفائها.</small></div>
        <div class="pv-g"><label>صلاحية البطاقة (اختياري)</label><input type="date" id="cdExp" value="${esc(custExp(c))}"><small class="mut">تظهر على البطاقة «صالحة حتى …». اتركها فارغة لإخفائها.</small></div>
        <div class="pv-g"><label>QR يحتوي</label><small class="mut">رقم جوال العميل فقط.</small></div>
        <div class="pv-g pv-row"><label>عدد النسخ</label><div class="pv-num"><button id="cdC-">−</button><input id="cdC" type="number" min="1" max="50" value="${o.copies}"><button id="cdC+">+</button></div></div>
        <div class="pv-act"><button class="pri" id="cdGo">🖨 طباعة</button><button id="cdImg">⬇ تحميل كصورة</button><button id="cdPdf">PDF</button><button id="cdCancel">إلغاء</button></div>
      </div>
      <div class="pv-stage"><div class="pv-info" id="cdInfo">معاينة البطاقة</div><div class="pv-paper" id="cdPaper" style="background:#eef2f8"><iframe id="cdFrame" title="بطاقة العميل" style="border:0;background:#fff"></iframe></div></div>
    </div>`);
    const box = $('#mbox'); box.classList.add('pv-box');
    const draw = () => {
      const thermal = o.size === 'thermal', f = $('#cdFrame'), w = thermal ? 300 : 360, h = thermal ? 540 : 230;
      f.style.width = w + 'px'; f.style.height = h + 'px';
      const pp = $('#cdPaper'), stage = $('.pv-stage'), sc = Math.min(2.2, (stage.clientWidth - 80) / w, (stage.clientHeight - 70) / h);
      pp.style.cssText = `transform:scale(${sc});width:${w}px;height:${h}px;transform-origin:top center;background:#fff;display:flex;align-items:center;justify-content:center;margin:0 auto`;
      const inf = $('#cdInfo'); if (inf) inf.textContent = (CARD_SIZE_LBL[o.size] || '') + (thermal || o.bw ? ' — أبيض وأسود' : ' — ملوّن');
      f.srcdoc = cuCardDoc(c, { bw: o.bw, size: thermal ? 'thermal' : 'label' });
    };
    const save = () => { S.set.cuCardPO = o; window.api.setSettings && window.api.setSettings(S.set); };
    const close = () => { closeModal(); box.classList.remove('pv-box'); box.onclick = box.onchange = null; };
    box.onclick = e => {
      const b = e.target.closest('[data-cd]');
      if (b) { const k = b.dataset.cd; o[k] = k === 'size' ? b.dataset.v : b.dataset.v === 'true'; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); save(); draw(); return; }
      const id = e.target.id;
      if (id === 'cdX' || id === 'cdCancel') return close();
      if (id === 'cdC-' || id === 'cdC+') { o.copies = Math.max(1, Math.min(50, (+o.copies || 1) + (id === 'cdC+' ? 1 : -1))); $('#cdC').value = o.copies; save(); return; }
      if (id === 'cdD-' || id === 'cdD+') { const cur = +($('#cdDisc').value) || 0, nv = Math.max(0, Math.min(100, cur + (id === 'cdD+' ? 1 : -1))); $('#cdDisc').value = nv; (S.set.custDisc ||= {})[c.id] = nv; save(); draw(); return; }
      if (id === 'cdImg') return cuCardImg(c, o);
      if (id === 'cdGo') return cuCardPrint(c, o);
      if (id === 'cdPdf') return cuCardPdf(c, o);
    };
    box.onchange = e => { const t = e.target; if (t.id === 'cdPr') { o.printer = t.value; save(); } else if (t.id === 'cdC') { o.copies = Math.max(1, Math.min(50, +t.value || 1)); t.value = o.copies; save(); } else if (t.id === 'cdDisc') { const nv = Math.max(0, Math.min(100, +t.value || 0)); t.value = nv; (S.set.custDisc ||= {})[c.id] = nv; save(); draw(); } else if (t.id === 'cdExp') { (S.set.custExp ||= {})[c.id] = t.value; save(); draw(); } };
    draw();
  }

  function cuInvoice(k, id) {
    const src = k === 'ret' ? S.D.RH : S.D.SH, h = src.find(x => x.id === id);
    if (!h) { toast('تعذّر العثور على الفاتورة'); return; }
    const isRet = k === 'ret', pv = isRet ? 0 : paid(h);
    const lines = (h.lines || []).map((l, i) => { const p = S.D.P[l.p] || {}, unit = l.q ? l.tot / l.q : l.tot; return `<tr><td class="n">${i + 1}</td><td class="c">${esc(p.code || '')}</td><td>${esc(p.name || ('صنف #' + l.p))}</td><td class="n">${f2(l.q)}</td><td class="n">${fm(unit, 2)}</td><td class="n">${fm(l.tot, 2)}</td></tr>`; }).join('');
    const kp = (lbl, v) => `<div class="ci-k"><span>${lbl}</span><b>${v}</b></div>`;
    modal(`<style>
      .ci{min-width:min(760px,90vw);max-width:94vw}
      .ci-h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}
      .ci-h h3{margin:0;font-size:18px;color:var(--ink,#1a2440)} .ci-h .sub{color:var(--mut,#667);font-size:12px;margin-top:3px}
      .ci-tag{display:inline-block;font-size:11px;padding:2px 8px;border-radius:20px;margin-inline-start:6px;background:${isRet ? '#fde7e7' : '#e6f0fc'};color:${isRet ? '#b42318' : '#12477a'}}
      .ci-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:12px}
      .ci-k{background:var(--card2,#f4f7fc);border:1px solid var(--bd,#e2e8f3);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
      .ci-k span{font-size:11px;color:var(--mut,#667)} .ci-k b{font-size:15px;color:var(--ink,#12477a)}
      .ci-tw{max-height:46vh;overflow:auto;border:1px solid var(--bd,#e2e8f3);border-radius:10px}
      .ci-t{width:100%;border-collapse:collapse;font-size:13px}
      .ci-t th,.ci-t td{border-bottom:1px solid var(--bd,#eef2f8);padding:6px 9px;text-align:right}
      .ci-t th{background:var(--card2,#eef3fb);position:sticky;top:0;color:#12477a;font-size:12px}
      .ci-t td.n,.ci-t th.n{text-align:center} .ci-t td.c{text-align:center;direction:ltr;font-size:11px;color:#667}
      .ci-act{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
    </style>
    <div class="ci">
      <div class="ci-h"><div><h3>${isRet ? 'مرتجع بيع' : 'فاتورة بيع'} <span class="mut" dir="ltr">#${h.id}</span>${h.w ? '<span class="ci-tag">وصفتي</span>' : ''}</h3>
        <div class="sub">${h.d}${h.m >= 0 ? ' — ' + hhmm(h.m) : ''} · ${esc(byId(h.aid).name)} · ${esc(h.u || '—')}</div></div>
        <button class="ico-btn" id="ciX" title="إغلاق">✕</button></div>
      <div class="ci-kp">${kp('الإجمالي', fm(h.tot, 2))}${kp('الضريبة', fm(h.tax || 0, 2))}${kp('التكلفة', fm(h.cost || 0, 2))}${kp('عدد الأصناف', fm((h.lines || []).length))}${isRet ? '' : kp('المدفوع', fm(pv, 2))}${isRet ? '' : kp('الآجل', fm(h.tot - pv, 2))}</div>
      <div class="ci-tw"><table class="ci-t"><thead><tr><th class="n">#</th><th class="c">الباركود</th><th>الصنف</th><th class="n">الكمية</th><th class="n">سعر الوحدة</th><th class="n">الإجمالي</th></tr></thead>
        <tbody>${lines || '<tr><td colspan="6" class="n">لا أصناف في هذه الفاتورة</td></tr>'}</tbody></table></div>
      <div class="ci-act"><button class="sm pri" id="ciPrint">🖨 طباعة الفاتورة</button><button class="sm" id="ciPdf">PDF</button><button class="sm" id="ciClose">إغلاق</button></div>
    </div>`);
    const box = $('#mbox');
    box.onclick = e => { const i2 = e.target.id; if (i2 === 'ciX' || i2 === 'ciClose') return closeModal(); if (i2 === 'ciPrint') return cuInvPrint(k, h); if (i2 === 'ciPdf') return cuInvPdf(k, h); };
  }
  function cuInvDoc(k, h) {
    const isRet = k === 'ret', pv = isRet ? 0 : paid(h);
    const css = '<style>*{font-family:Cairo,Tahoma,Arial,sans-serif}body{direction:rtl;color:#1a2440;margin:0;padding:16px;font-size:12px}h1{font-size:17px;margin:0 0 2px}.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2f6fd6;padding-bottom:8px;margin-bottom:10px}.mut{color:#667}table{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}th,td{border:1px solid #cdd6e6;padding:4px 6px;text-align:right}th{background:#eef3fb}.n{text-align:center}.tot{display:flex;justify-content:flex-end;gap:22px;margin-top:10px;font-size:13px}.tot b{color:#12477a}</style>';
    const rows = (h.lines || []).map((l, i) => { const p = S.D.P[l.p] || {}, u = l.q ? l.tot / l.q : l.tot; return `<tr><td class="n">${i + 1}</td><td class="n" dir="ltr">${esc(p.code || '')}</td><td>${esc(p.name || ('صنف #' + l.p))}</td><td class="n">${f2(l.q)}</td><td class="n">${fm(u, 2)}</td><td class="n">${fm(l.tot, 2)}</td></tr>`; }).join('');
    const tot = `<div class="tot"><span>الإجمالي <b>${fm(h.tot, 2)}</b></span><span>الضريبة <b>${fm(h.tax || 0, 2)}</b></span>${isRet ? '' : `<span>المدفوع <b>${fm(pv, 2)}</b></span><span>الآجل <b>${fm(h.tot - pv, 2)}</b></span>`}</div>`;
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}</head><body><div class="hd"><div><h1>${esc(S.set.pharmacy || 'صيدلية السلطان')}</h1><div class="mut">${isRet ? 'مرتجع بيع' : 'فاتورة بيع'} رقم ${h.id} — ${h.d}${h.m >= 0 ? ' ' + hhmm(h.m) : ''}</div></div><div class="mut">${esc(byId(h.aid).name)}</div></div><table><thead><tr><th class="n">#</th><th class="n">الباركود</th><th>الصنف</th><th class="n">الكمية</th><th class="n">سعر الوحدة</th><th class="n">الإجمالي</th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="n">لا أصناف</td></tr>'}</tbody></table>${tot}</body></html>`;
  }
  async function cuInvPrint(k, h) { if (!window.api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة'); const r = await window.api.printHtml(cuInvDoc(k, h), { paper: 'A4', margins: { s: 12, v: 12 } }); if (r === true) toast('أُرسل للطابعة'); else if (r) toast('تعذّرت الطباعة: ' + r, 5000); }
  async function cuInvPdf(k, h) { if (!window.api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل حفظ PDF'); const fn = (k === 'ret' ? 'مرتجع بيع ' : 'فاتورة ') + h.id; const f = await window.api.pdfPaper(fn + '.pdf', cuInvDoc(k, h), { paper: 'A4', margins: { s: 12, v: 12 } }); if (f) { toast('حُفظ الملف'); window.api.showFile && window.api.showFile(f); } }

  function cuRender() {
    const el = $('#cuBody'); if (!el) return; const q = CU();
    if (q.sel != null && custList().some(c => c.id === q.sel)) { el.innerHTML = card2(byId(q.sel)); drawTable('tCu'); return; }
    if (q.view === 'all') { el.innerHTML = allList(); return; }
    if (q.q && q.q.trim().length >= 2) { el.innerHTML = results(searchCust(q.q)); return; }
    el.innerHTML = `<div class="iq-empty"><div class="iq-bigic">👤</div><h3>كشف حساب أي عميل</h3><p>اكتب كود العميل أو اسمه (أو جزءاً منه) ثم اختر من النتائج — أو افتح تبويب «كل العملاء».</p><p class="mut">${S.D ? fm(custList().length) + ' عميل له حركة' : ''}</p></div>`;
  }

  PAGES.customers = {
    html() {
      if (!S.D) return '<div class="empty">لا توجد بيانات بعد — اضغط «تحديث البيانات».</div>';
      const q = CU();
      return `<div class="iq-top">
        <div class="cu-tabs" id="cuTabs"><button class="cu-tab ${q.view === 'all' ? '' : 'on'}" data-cuv="search">🔎 بحث</button><button class="cu-tab ${q.view === 'all' ? 'on' : ''}" data-cuv="all">📋 كل العملاء</button></div>
        <div class="iq-scan" id="cuScan" ${q.view === 'all' ? 'hidden' : ''}><span class="iq-ic">👤</span><input id="cuIn" type="text" placeholder="ابحث عن عميل بالكود أو الاسم أو جزء منه…" autocomplete="off" value="${esc(q.sel ? '' : (q.q || ''))}"><button id="cuClr" class="sm" title="مسح">✕</button></div>
        <div class="iq-hint" id="cuHint" ${q.view === 'all' ? 'hidden' : ''}>💡 اكتب كود العميل أو اسمه، ثم اختر من النتائج لعرض كشف حساب كامل مسلسل بالتاريخ.</div></div><div id="cuBody"></div>`;
    },
    after() {
      const inp = $('#cuIn'), body = $('#cuBody'); if (!body) return;
      const tabs = $('#cuTabs'); if (tabs) tabs.onclick = e => { const b = e.target.closest('[data-cuv]'); if (!b) return; const q = CU(); if (q.view === b.dataset.cuv && q.sel == null) return; q.view = b.dataset.cuv; q.sel = null; if (q.view === 'search') q.allq = ''; render(); };
      if (inp && CU().view !== 'all') inp.focus(); let t = null;
      if (inp) { inp.oninput = () => { const q = CU(); clearTimeout(t); t = setTimeout(() => { q.q = inp.value; q.sel = null; cuRender(); }, 200); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); doSearch(inp.value); } };
      const clr = $('#cuClr'); if (clr) clr.onclick = () => { const q = CU(); inp.value = ''; q.q = ''; q.sel = null; cuRender(); inp.focus(); }; }
      body.onclick = e => {
        const wa = e.target.closest('[data-cuwa]'); if (wa) { e.stopPropagation(); cuWa(wa.dataset.cuwa); return; }
        const pr = e.target.closest('[data-cup]'); if (pr) { const q = CU(); q.sel = +pr.dataset.cup; q.q = ''; if (inp) inp.value = ''; cuRender(); return; }
        const tb = e.target.closest('[data-cut]'); if (tb) { CU().type = tb.dataset.cut; cuRender(); return; }
        const mb = e.target.closest('[data-cum]'); if (mb) { CU().mode = mb.dataset.cum; cuRender(); return; }
        if (e.target.id === 'cuDir') { const q = CU(); q.dir = -q.dir; cuRender(); return; }
        if (e.target.id === 'cuReset') { const q = CU(); q.type = 'all'; q.mode = 'all'; q.from = ''; q.to = ''; q.dir = -1; cuRender(); return; }
        const iv = e.target.closest('[data-cuinv]'); if (iv) { const [k, id] = iv.dataset.cuinv.split(':'); cuInvoice(k, +id); return; }
        const q = CU(); if (q.sel != null) { const c = byId(q.sel); if (e.target.id === 'cuPrev') { cuPrev(c); return; } if (e.target.id === 'cuPdf') { cuPdf(c); return; } if (e.target.id === 'cuXls') { cuExcel(c); return; } if (e.target.id === 'cuCard') { cuCard(c); return; } }
      };
      body.onchange = e => { const q = CU(); if (e.target.id === 'cuFrom') { q.from = e.target.value; cuRender(); } else if (e.target.id === 'cuTo') { q.to = e.target.value; cuRender(); } };
      body.oninput = e => { if (e.target.id === 'cuAllq') { const q = CU(); q.allq = e.target.value; clearTimeout(t); t = setTimeout(() => { const el = $('#cuBody'); if (!el) return; el.innerHTML = allList(); const ai = $('#cuAllq'); if (ai) { const v = ai.value; ai.focus(); ai.value = ''; ai.value = v; } }, 220); } };
      cuRender();
    }
  };
})();
