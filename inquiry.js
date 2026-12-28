'use strict';
/* ================= صفحة الاستعلام: مسح باركود/QR أو بحث بالاسم ← كارت الصنف + كل حركاته ================= */
(() => {
  // تسجيل الصفحة في القائمة والأدوار
  if (typeof NAV !== 'undefined' && !NAV.some(n => n[0] === 'inquiry')) NAV.push(['inquiry', 'الاستعلام']);
  if (typeof NAV0 !== 'undefined' && !NAV0.some(n => n[0] === 'inquiry')) NAV0.push(['inquiry', 'الاستعلام', '🔎']);
  if (typeof SOLO_I !== 'undefined') SOLO_I.inquiry = '🔎';
  if (typeof PAGE_DESC !== 'undefined') PAGE_DESC.inquiry = 'استعلام عن صنف بالباركود/QR أو الاسم: كارت الصنف وكل حركاته';
  if (typeof GROUPS !== 'undefined') { const g = GROUPS.find(x => x[0] === 'day'); if (g && !g[2].includes('inquiry')) g[2].splice(1, 0, 'inquiry'); }
  try { ['pharm', 'acct'].forEach(r => { if (ROLE_DEF[r] && ROLE_DEF[r].pages && !ROLE_DEF[r].pages.includes('inquiry')) ROLE_DEF[r].pages.push('inquiry'); }); } catch { /* */ }

  // تسجيل صفحة «سجل التغييرات» (سجل تعديلات كروت كل الأصناف)
  if (typeof NAV !== 'undefined' && !NAV.some(n => n[0] === 'changelog')) NAV.push(['changelog', 'سجل التغييرات']);
  if (typeof NAV0 !== 'undefined' && !NAV0.some(n => n[0] === 'changelog')) NAV0.push(['changelog', 'سجل التغييرات', '🕑']);
  if (typeof SOLO_I !== 'undefined') SOLO_I.changelog = '🕑';
  if (typeof PAGE_DESC !== 'undefined') PAGE_DESC.changelog = 'سجل التغييرات على كروت الأصناف (الاسم/الباركود/السعر/الضريبة/التصنيف) قبل وبعد مرتّبة بالتاريخ';
  if (typeof GROUPS !== 'undefined') { const g = GROUPS.find(x => x[0] === 'day'); if (g && !g[2].includes('changelog')) { const i = g[2].indexOf('inquiry'); g[2].splice(i < 0 ? g[2].length : i + 1, 0, 'changelog'); } }
  if (typeof RANGE_PAGES !== 'undefined') RANGE_PAGES.add('changelog');
  try { ['pharm', 'acct'].forEach(r => { if (ROLE_DEF[r] && ROLE_DEF[r].pages && !ROLE_DEF[r].pages.includes('changelog')) ROLE_DEF[r].pages.push('changelog'); }); } catch { /* */ }

  // تنسيق قيم السجل حسب نوع الحقل
  const fmtLogVal = (f, v) => f === 'p' ? (fin(v) ? fm(+v, 2) + ' ر.س' : '—') : f === 'tx' ? (fm(+v || 0) + '%') : (f === 'mn' || f === 'mx') ? fm(+v || 0) : esc(v == null || v === '' ? '—' : String(v));
  const fmtLogDate = t => { try { const d = new Date(t); return d.toLocaleDateString('ar-SA-u-nu-latn') + ' ' + d.toLocaleTimeString('ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit' }); } catch { return String(t || ''); } };
  const FIELD_CHIP = { n: 't-info', c: 't-info', p: 't-ok', tx: 't-warn', g: 't-pur', mn: '', mx: '' };
  // كارت سجل التغييرات لصنف واحد (داخل صفحة الاستعلام)
  function iqLogCard(p) {
    const log = (S.prodlog || []).filter(e => e.id === p.id).slice().sort((a, b) => a.t < b.t ? 1 : -1);
    const body = log.length ? table('tIqLog', {
      title: 'سجل تغييرات الصنف — ' + p.name, sheet: 'سجل التغييرات', rows: log, sort: null,
      cols: [
        { h: 'التاريخ', k: e => fmtLogDate(e.t) },
        { h: 'نوع التغيير', k: 'fn', html: e => `<span class="tag ${FIELD_CHIP[e.f] || 't-info'}">${esc(e.fn)}</span>` },
        { h: 'قبل التغيير', k: e => fmtLogVal(e.f, e.o), wrap: 1 },
        { h: 'بعد التغيير', k: e => fmtLogVal(e.f, e.n), wrap: 1 }
      ]
    }) : '<div class="mut" style="padding:10px">لا توجد تغييرات مسجّلة على هذا الصنف بعد. يبدأ التسجيل تلقائياً عند أول تحميل للبيانات بعد تفعيل الميزة، ويُضاف أي تعديل تعمله لاحقاً في أوريجا على الاسم أو الباركود أو السعر أو الضريبة أو التصنيف أو الحدود.</div>';
    return card('سجل التغييرات على كارت هذا الصنف (قبل / بعد)', body);
  }

  const IQ = () => (S.sub.iq ||= { sel: null, q: '', type: 'all', mode: 'all', from: '', to: '', dir: -1 });
  const nn = s => (typeof normName === 'function' ? normName(s) : String(s || '').toLowerCase());

  /* ---------- البحث والمسح ---------- */
  function byCode(s) {
    s = String(s || '').trim(); if (!s) return null; const P = S.D.P;
    for (const id in P) if (String(P[id].code || '').trim() === s) return P[id];
    // QR / GS1: الباركود مضمَّن داخل النص الممسوح
    let best = null; for (const id in P) { const c = String(P[id].code || '').trim(); if (c.length >= 6 && s.includes(c)) { if (!best || c.length > String(best.code).length) best = P[id]; } }
    if (best) return best;
    // أرقام فقط: باركود مخزَّن كرقم أو بأصفار بادئة
    const dn = x => { let d = String(x == null ? '' : x); if (/e/i.test(d)) { const n = Number(d); if (isFinite(n)) d = n.toLocaleString('fullwide', { useGrouping: false }); } return d.replace(/[^0-9]/g, '').replace(/^0+/, ''); };
    const sd = dn(s); if (sd.length >= 6) { for (const id in P) if (dn(P[id].code) === sd) return P[id]; }
    return null;
  }
  // جسر لتبويب الملصقات (iframe) — يجلب بيانات الصنف من أوريجا بالباركود/QR؛ السعر = سعر الجمهور (بعد الخصم)
  window.sultanProductByCode = function (scan) {
    try { if (!S.D || !S.D.P) return null; const p = byCode(String(scan == null ? '' : scan)); return p ? { id: p.id, code: p.code || '', name: p.name || '', price: +p.price || 0 } : null; } catch (e) { return null; }
  };
  function searchName(q) {
    const toks = nn(q).split(' ').filter(w => w.length >= 2); if (!toks.length) return [];
    const P = S.D.P, out = [];
    for (const id in P) { const p = P[id], name = nn(p.name), code = String(p.code || ''); if (toks.every(t => name.includes(t) || code.includes(t))) out.push(p); }
    return out.sort((a, b) => (b.vel || 0) - (a.vel || 0) || (b.st || 0) - (a.st || 0)).slice(0, 60);
  }
  function doScan(raw) {
    const q = IQ(); const p = byCode(raw);
    if (p) { q.sel = p.id; q.q = ''; const i = $('#iqIn'); if (i) i.value = ''; iqRender(); return; }
    const res = searchName(raw);
    if (res.length === 1) { q.sel = res[0].id; q.q = ''; const i = $('#iqIn'); if (i) i.value = ''; }
    else { q.q = raw; q.sel = null; }
    iqRender();
  }

  /* ---------- حركات الصنف ---------- */
  function moves(pid) {
    const D = S.D, mv = [];
    for (const h of D.SH) for (const l of h.lines) if (l.p === pid) mv.push({ d: h.d, m: h.m, k: 'sale', w: !!h.w, ty: h.w ? 'بيع وصفتي' : 'بيع', inv: h.id, q: l.q, unit: l.q ? l.tot / l.q : l.tot, val: l.tot, who: h.u || '—' });
    for (const h of D.RH) for (const l of h.lines) if (l.p === pid) mv.push({ d: h.d, m: h.m ?? -1, k: 'sret', w: !!h.w, ty: 'مرتجع بيع', inv: h.id, q: -l.q, unit: l.q ? l.tot / l.q : l.tot, val: -l.tot, who: h.u || '—' });
    for (const h of D.PH) for (const l of h.lines) if (l.p === pid) mv.push({ d: h.d, m: -1, k: 'buy', ty: 'شراء', inv: h.id, q: l.q, unit: fin(l.pr) && l.pr ? l.pr : (l.q ? l.net / l.q : l.net), val: l.tot, who: h.sup || '—', e: l.e });
    for (const h of D.PRH) for (const l of h.lines) if (l.p === pid) mv.push({ d: h.d, m: -1, k: 'pret', ty: 'مرتجع شراء', inv: h.id, q: -l.q, unit: l.q ? l.net / l.q : l.net, val: -l.tot, who: h.sup || '—' });
    const raw = S.raw || {};
    for (const r of (raw.counts || [])) if (r[2] === pid) { const dq = (+r[5] || 0) - (+r[4] || 0); if (!dq) continue; mv.push({ d: r[1], m: -1, k: 'count', ty: 'جرد/تسوية', inv: r[0] || '', q: dq, unit: +r[6] || 0, val: dq * (+r[6] || 0), who: 'جرد مخزون', note: r[7] || '' }); }
    for (const r of (raw.transfers || [])) if (r[0] === pid) { mv.push({ d: r[1], m: -1, k: 'trans', ty: 'تحويل مخازن', inv: '', q: +r[2] || 0, unit: +r[5] || 0, val: +r[6] || 0, who: ((r[9] || ('مخزن ' + r[4])) + ' → ' + (r[10] || ('مخزن ' + r[3]))), note: r[7] || '' }); }
    for (const r of (raw.opening || [])) if (r[0] === pid) { mv.push({ d: r[1], m: -1, k: 'open', ty: 'رصيد أول مدة', inv: '', q: +r[2] || 0, unit: +r[3] || 0, val: +r[4] || 0, who: r[7] || '', e: r[5], note: r[6] || '' }); }
    return mv;
  }
  const TY = { all: 'الكل', sale: 'بيع', sret: 'مرتجع بيع', buy: 'شراء', pret: 'مرتجع شراء' };
  function filtered(mv) {
    const q = IQ();
    return mv.filter(m => {
      if (q.type !== 'all') { if (q.type === 'sale') { if (!(m.k === 'sale' || m.k === 'sret')) return false; } else if (q.type === 'buy') { if (!(m.k === 'buy' || m.k === 'pret')) return false; } else if (m.k !== q.type) return false; }
      if (q.mode !== 'all' && (m.k === 'sale' || m.k === 'sret')) { if (q.mode === 'real' && m.w) return false; if (q.mode === 'was' && !m.w) return false; }
      if (q.from && m.d < q.from) return false; if (q.to && m.d > q.to) return false;
      return true;
    });
  }

  /* ---------- كارت الصنف ---------- */
  const FL = { out: '🔴 نافد', low: '🟠 قارب النفاد', dead: '🟣 راكد', over: '🔵 فائض', fast: '⚡ سريع الحركة', abovemax: '⬆ أعلى من الحد' };
  const hhmm = m => (m >= 0 ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : '');
  function card2(p) {
    const mv = moves(p.id), f = filtered(mv);
    const sold = mv.filter(m => m.k === 'sale'), soldR = sold.filter(m => !m.w), soldW = sold.filter(m => m.w);
    const tot = (a, key) => sum(a, x => x[key]);
    const retail = p.st > 0 ? p.st * p.price : 0;
    // سعر الهيئة والسوق
    let sfdaP = null, mktP = null, mktSrc = '';
    try { if (typeof sfdaMatch === 'function' && S.sfda && S.sfda.v === 2) { const m = sfdaMatch().get(p.id); if (m && +m.x[11] > 0) sfdaP = +m.x[11]; } } catch { /* */ }
    try { if (typeof mkPrice === 'function') { const mk = mkPrice(p); if (mk && fin(mk[0])) { mktP = mk[0]; mktSrc = mk[2] || ''; } } } catch { /* */ }
    const sup = (() => { const c = {}; let last = '', lastD = ''; for (const h of S.D.PH) for (const l of h.lines) if (l.p === p.id) { c[h.sup] = (c[h.sup] || 0) + 1; if (h.d > lastD) { lastD = h.d; last = h.sup; } } const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return { last, top: top ? top[0] : '' }; })();
    const bats = S.D.B.filter(b => b.p.id === p.id && b.q > 0).sort((a, b) => (a.e || '9') < (b.e || '9') ? -1 : 1);
    const margin = p.price > 0 && fin(p.margin0) ? p.margin0 : (p.price ? ((p.price / (1 + (p.taxp || 0) / 100)) - p.cost) / (p.price / (1 + (p.taxp || 0) / 100)) : NaN);
    const row = (l, v) => `<div class="iq-d"><span>${l}</span><b>${v}</b></div>`;
    const money = v => fin(v) ? fm(v, 2) + ' ر.س' : '—';

    const kpis = `<div class="kpis">
      ${kpi('الرصيد الحالي', fm(p.st) + ' وحدة', p.st <= 0 ? 'bad' : (p.flags.includes('low') ? 'warn' : 'hl'), p.cover === Infinity ? 'بلا حركة' : fin(p.cover) ? 'تغطية ' + fm(p.cover) + ' يوم' : '')}
      ${kpi('قيمة المخزون (تكلفة)', money(p.st > 0 ? p.st * p.cost : 0), '', 'بيعاً ' + money(retail))}
      ${kpi('سعر البيع', money(p.price), '', 'التكلفة ' + money(p.cost))}
      ${kpi('الهامش', pc(margin), margin < 0 ? 'bad' : '', 'الضريبة ' + (p.taxp || 0) + '%')}
      ${kpi('البيع اليومي', fm(p.vel || 0, 2) + ' وحدة', '', 'آخر ' + (S.set.velocityDays || 30) + ' يوم')}
      ${kpi('أقرب صلاحية', p.nextExp || '—', p.nextExp && days(TODAY, p.nextExp) <= 90 ? 'warn' : '')}</div>`;

    const details = card('تفاصيل الصنف', `<div class="iq-grid">
      ${row('الباركود', `<span dir="ltr">${esc(p.code || '—')}</span>`)}
      ${row('رقم الصنف', `<span dir="ltr">${p.id}</span>`)}
      ${row('القسم', esc(p.gname || '—'))}
      ${row('سعر البيع', money(p.price))}
      ${row('التكلفة', money(p.cost))}
      ${row('آخر تكلفة', money(p.lastCost))}
      ${row('الهامش', pc(margin))}
      ${row('الضريبة', (p.taxp || 0) + '%')}
      ${row('الرصيد', fm(p.st) + ' وحدة')}
      ${row('الحد الأدنى', p.min ? fm(p.min) : '—')}
      ${row('الحد الأعلى', p.max ? fm(p.max) : '—')}
      ${row('أيام التغطية', p.cover === Infinity ? 'بلا حركة' : fin(p.cover) ? fm(p.cover) + ' يوم' : '—')}
      ${row('آخر عملية بيع', p.lastSale || '—')}
      ${(() => { const o = mv.filter(m => m.k === 'open'); return o.length ? row('رصيد أول المدة', fm(sum(o, x => x.q)) + ' وحدة' + (o[0].d ? ` (${o[0].d})` : '')) : ''; })()}
      ${row('أقرب صلاحية', p.nextExp || '—')}
      ${sfdaP != null ? row('سعر الهيئة', money(sfdaP) + (p.price > sfdaP + .01 ? ' <span class="tag t-bad">سعرك أعلى</span>' : '')) : ''}
      ${mktP != null && sfdaP == null ? row('سعر السوق', money(mktP) + (mktSrc ? ` <span class="mut small">(${esc(mktSrc)})</span>` : '')) : ''}
      ${sup.top ? row('المورد الأكثر', esc(sup.top)) : ''}
      ${sup.last && sup.last !== sup.top ? row('آخر مورد', esc(sup.last)) : ''}
      ${p.flags && p.flags.length ? row('الحالة', p.flags.map(x => FL[x] || x).join(' ')) : ''}
    </div>`);

    const totals = card('إجماليات حركة الصنف (كل الفترة)', `<div class="iq-grid">
      ${row('مبيعات حقيقية', fm(tot(soldR, 'q')) + ' وحدة — ' + money(tot(soldR, 'val')))}
      ${row('مبيعات وصفتي', fm(tot(soldW, 'q')) + ' وحدة — ' + money(tot(soldW, 'val')))}
      ${row('مرتجع مبيعات', fm(-tot(mv.filter(m => m.k === 'sret'), 'q')) + ' وحدة')}
      ${row('مشتريات', fm(tot(mv.filter(m => m.k === 'buy'), 'q')) + ' وحدة — ' + money(tot(mv.filter(m => m.k === 'buy'), 'val')))}
      ${row('مرتجع مشتريات', fm(-tot(mv.filter(m => m.k === 'pret'), 'q')) + ' وحدة')}
      ${mv.some(m => m.k === 'open') ? row('رصيد أول المدة', fm(tot(mv.filter(m => m.k === 'open'), 'q')) + ' وحدة') : ''}
      ${mv.some(m => m.k === 'count') ? row('صافي تسويات الجرد', fm(tot(mv.filter(m => m.k === 'count'), 'q')) + ' وحدة') : ''}
      ${mv.some(m => m.k === 'trans') ? row('التحويلات بين المخازن', fm(mv.filter(m => m.k === 'trans').length) + ' حركة') : ''}
      ${row('عدد الحركات', fm(mv.length))}
    </div>`);

    const bat = bats.length ? card('الدفعات وتواريخ الصلاحية', `<table class="dy-t"><thead><tr><th>الكمية</th><th>تاريخ الصلاحية</th><th>المتبقي (يوم)</th><th>المصدر</th></tr></thead><tbody>${bats.map(b => `<tr><td class="n">${fm(b.q)}</td><td>${b.e || '—'}</td><td class="n">${b.dl != null ? fm(b.dl) : '—'}</td><td>${esc(b.src || '')}</td></tr>`).join('')}</tbody></table>`) : '';

    // جدول الحركات (يعيد استخدام جدول البرنامج: بحث/فرز/تصدير)
    const q = IQ();
    const has = k => mv.some(m => m.k === k);
    const tfb = (k, n) => `<button data-iqt="${k}" class="${q.type === k ? 'on' : ''}">${n}</button>`;
    const mfb = (k, n) => `<button data-iqm="${k}" class="${q.mode === k ? 'on' : ''}">${n}</button>`;
    const bar = `<div class="iq-bar">
      <div class="tgl-grp">${tfb('all', 'كل الحركات')}${tfb('sale', 'المبيعات')}${tfb('buy', 'المشتريات')}${tfb('sret', 'مرتجع بيع')}${tfb('pret', 'مرتجع شراء')}${has('count') ? tfb('count', 'جرد/تسوية') : ''}${has('trans') ? tfb('trans', 'تحويلات') : ''}${has('open') ? tfb('open', 'أول مدة') : ''}</div>
      <div class="tgl-grp">${mfb('all', 'الكل')}${mfb('real', 'حقيقي')}${mfb('was', 'وصفتي')}</div>
      <label class="iq-dt">من <input type="date" id="iqFrom" value="${q.from}"></label>
      <label class="iq-dt">إلى <input type="date" id="iqTo" value="${q.to}"></label>
      <button class="sm" id="iqDir">${q.dir < 0 ? '↓ الأحدث أولاً' : '↑ الأقدم أولاً'}</button>
      <button class="sm" id="iqReset">مسح الفلاتر</button></div>`;
    const spec = {
      title: 'حركات الصنف — ' + p.name, sheet: 'حركات الصنف',
      rows: f, sort: { k: 'التاريخ', dir: q.dir },
      cols: [
        { h: 'التاريخ', k: m => m.d + (m.m >= 0 ? ' ' + hhmm(m.m) : '') },
        { h: 'النوع', k: 'ty', html: m => `<span class="tag ${m.k === 'sale' ? 't-ok' : m.k === 'buy' ? 't-info' : m.k === 'sret' ? 't-warn' : 't-bad'}">${m.ty}</span>` },
        { h: 'المرجع', k: m => m.inv },
        { h: 'الكمية', k: 'q', t: 'num' },
        { h: 'سعر الوحدة', k: 'unit', t: 'money' },
        { h: 'الإجمالي', k: 'val', t: 'money' },
        { h: m => 'الموظف / المورد', k: 'who', wrap: 1 },
        { h: 'ملاحظة', k: m => m.w ? 'وصفتي' : (m.note || (m.e ? 'صلاحية ' + m.e : '')) }
      ]
    };
    const head = `<div class="iq-head"><div class="iq-hname"><b>${esc(p.name)}</b> <span class="mut" dir="ltr">${esc(p.code || '')}</span></div><div class="iq-acts"><button class="sm pri" id="iqPrev">👁 معاينة وطباعة</button><button class="sm" id="iqPdf">PDF</button><button class="sm gold" id="iqXls">Excel</button></div></div>`;
    return `${head}${kpis}<div class="iq-cards">${details}${totals}${bat}</div>${iqLogCard(p)}${card('كل حركات الصنف مرتّبة بالتاريخ', bar + table('tIq', spec))}`;
  }

  // ---------- صفحة «سجل التغييرات» الشاملة لكل الأصناف ----------
  PAGES.changelog = {
    html() {
      const all = S.prodlog || [];
      const sub = S.sub.cl || 'all';
      const want = { all: null, n: ['n'], c: ['c'], p: ['p'], tx: ['tx'], g: ['g'], lim: ['mn', 'mx'] }[sub];
      let rows = all.filter(e => {
        if (want && !want.includes(e.f)) return false;
        const d = String(e.t || '').slice(0, 10);
        if (S.from && d < S.from) return false; if (S.to && d > S.to) return false;
        return true;
      }).slice().sort((a, b) => a.t < b.t ? 1 : -1);
      const cnt = f => all.filter(e => e.f === f).length;
      const fb = (k, n) => `<button data-sub="cl" data-v="${k}" class="${sub === k ? 'on' : ''}">${n}</button>`;
      const bar = `<div class="iq-bar"><div class="tgl-grp">${fb('all', 'الكل')}${fb('n', 'الاسم')}${fb('c', 'الباركود')}${fb('p', 'السعر')}${fb('tx', 'الضريبة')}${fb('g', 'التصنيف')}${fb('lim', 'الحدود')}</div></div>`;
      const note = all.length ? '' : `<div class="empty">لا توجد تغييرات مسجّلة بعد. يرصد البرنامج تلقائياً أي تعديل على كروت الأصناف (الاسم/الباركود/السعر/الضريبة/التصنيف/الحدود) اعتباراً من أول تحميل للبيانات بعد تفعيل الميزة، ويعرضه هنا قبل/بعد مرتّباً بالتاريخ.</div>`;
      const kpis = `<div class="kpis">${kpi('إجمالي التغييرات', fm(all.length), 'hl')}${kpi('ضمن الفترة', fm(rows.length))}${kpi('تغييرات الأسعار', fm(cnt('p')))}${kpi('الأسماء + الباركود', fm(cnt('n') + cnt('c')))}${kpi('الضريبة + التصنيف', fm(cnt('tx') + cnt('g')))}</div>`;
      const spec = {
        title: 'سجل التغييرات على كروت الأصناف', sheet: 'سجل التغييرات', rows, sort: null,
        cols: [
          { h: 'التاريخ', k: e => fmtLogDate(e.t) },
          { h: 'الصنف', k: 'name', wrap: 1 },
          { h: 'الباركود', k: e => e.code || '' },
          { h: 'نوع التغيير', k: 'fn', html: e => `<span class="tag ${FIELD_CHIP[e.f] || 't-info'}">${esc(e.fn)}</span>` },
          { h: 'قبل التغيير', k: e => fmtLogVal(e.f, e.o), wrap: 1 },
          { h: 'بعد التغيير', k: e => fmtLogVal(e.f, e.n), wrap: 1 }
        ]
      };
      return `${kpis}${note}${card('سجل كل التغييرات على كروت الأصناف — قبل / بعد، مرتّبة بالتاريخ (أحدث أولاً)', bar + table('tCL', spec))}`;
    }
  };

  /* ---------- نتائج البحث بالاسم ---------- */
  function results(list) {
    if (!list.length) return `<div class="empty">لا توجد أصناف مطابقة لـ «${esc(IQ().q)}». جرّب كلمة أخرى أو امسح الباركود.</div>`;
    return card(`نتائج البحث (${fm(list.length)}) — اضغط الصنف لعرض حركاته`, `<div class="iq-res">${list.map(p => `<button class="iq-rrow" data-iqp="${p.id}"><span class="iq-rn">${esc(p.name)}</span><span class="iq-rc" dir="ltr">${esc(p.code || '')}</span><span class="iq-rs">رصيد ${fm(p.st)}</span><span class="iq-rp">${fin(p.price) ? fm(p.price, 2) + ' ر.س' : ''}</span></button>`).join('')}</div>`);
  }

  /* ---------- طباعة/تصدير ملخص شامل ---------- */
  const MONEY = v => fin(v) ? fm(v, 2) : '';
  const hhmm2 = m => (m >= 0 ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : '');
  function iqPairs(p) {
    const mv = moves(p.id), t = (a, k) => sum(a, x => x[k]);
    const sR = mv.filter(m => m.k === 'sale' && !m.w), sW = mv.filter(m => m.k === 'sale' && m.w);
    const pr = [['الصنف', p.name], ['الباركود', p.code || ''], ['رقم الصنف', p.id], ['القسم', p.gname || ''], ['سعر البيع', MONEY(p.price)], ['التكلفة', MONEY(p.cost)], ['آخر تكلفة', MONEY(p.lastCost)], ['الضريبة %', (p.taxp || 0)], ['الرصيد الحالي', p.st], ['قيمة المخزون (تكلفة)', MONEY(p.st > 0 ? p.st * p.cost : 0)], ['الحد الأدنى', p.min || ''], ['الحد الأعلى', p.max || ''], ['البيع اليومي', f2(p.vel || 0)], ['أيام التغطية', p.cover === Infinity ? 'بلا حركة' : (fin(p.cover) ? fm(p.cover) : '')], ['آخر عملية بيع', p.lastSale || ''], ['أقرب صلاحية', p.nextExp || ''], ['مبيعات حقيقية (كمية)', t(sR, 'q')], ['مبيعات حقيقية (قيمة)', MONEY(t(sR, 'val'))], ['مبيعات وصفتي (كمية)', t(sW, 'q')], ['مشتريات (كمية)', t(mv.filter(m => m.k === 'buy'), 'q')]];
    if (mv.some(m => m.k === 'open')) pr.push(['رصيد أول المدة', t(mv.filter(m => m.k === 'open'), 'q')]);
    if (mv.some(m => m.k === 'count')) pr.push(['صافي تسويات الجرد', t(mv.filter(m => m.k === 'count'), 'q')]);
    if (mv.some(m => m.k === 'trans')) pr.push(['عدد التحويلات', mv.filter(m => m.k === 'trans').length]);
    return pr;
  }
  function iqSorted(p) { const q = IQ(), f = filtered(moves(p.id)); f.sort((a, b) => { const x = a.d + String(a.m >= 0 ? a.m : 0).padStart(5, '0'), y = b.d + String(b.m >= 0 ? b.m : 0).padStart(5, '0'); return x < y ? -q.dir : x > y ? q.dir : 0; }); return f; }
  const fname = p => ('ملخص الصنف - ' + (p.name || '')).replace(/[\\/:*?"<>|]/g, '-');
  function iqExcel(p) {
    const det = { name: 'بيانات الصنف', title: 'بيانات الصنف — ' + p.name, columns: [{ h: 'البيان' }, { h: 'القيمة' }], rows: iqPairs(p).map(x => [x[0], x[1]]) };
    const mv = iqSorted(p);
    const mvs = { name: 'الحركات', title: 'حركات الصنف — ' + p.name, columns: [{ h: 'التاريخ' }, { h: 'الوقت' }, { h: 'النوع' }, { h: 'المرجع' }, { h: 'الكمية', t: 'num' }, { h: 'سعر الوحدة', t: 'money' }, { h: 'الإجمالي', t: 'money' }, { h: 'الطرف' }, { h: 'ملاحظة' }], rows: mv.map(m => [m.d, hhmm2(m.m), m.ty, m.inv || '', m.q, m.unit, m.val, m.who || '', m.w ? 'وصفتي' : (m.note || (m.e ? 'صلاحية ' + m.e : ''))]) };
    exportSheets(fname(p) + '.xlsx', [det, mvs]);
  }
  const IQ_MG = { t: { s: 8, v: 8 }, n: { s: 12, v: 12 }, w: { s: 20, v: 18 } };
  const iqPO = () => { const o = S.set.iqPO ||= {}; o.paper ||= 'A4'; o.land ??= false; o.mg ||= 'n'; o.mgC ||= { s: 12, v: 12 }; o.fs ||= 100; o.copies ||= 1; o.bw ??= false; o.moves ??= true; o.printer ??= ''; return o; };
  const iqMg = o => o.mg === 'c' ? { s: Math.max(0, Math.min(40, +o.mgC.s || 0)), v: Math.max(0, Math.min(40, +o.mgC.v || 0)) } : (IQ_MG[o.mg] || IQ_MG.n);
  function iqDoc(p, o = iqPO()) {
    const mv = iqSorted(p), pairs = iqPairs(p);
    const css = '<style>*{font-family:Cairo,Tahoma,Arial,sans-serif}body{direction:rtl;color:#1a2440;margin:0;padding:16px;font-size:12px}h1{font-size:17px;margin:0 0 2px}h2{font-size:13px;margin:14px 0 6px;color:#12477a;border-bottom:2px solid #2f6fd6;padding-bottom:3px}.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2f6fd6;padding-bottom:8px;margin-bottom:10px}.mut{color:#667}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #cdd6e6;padding:4px 6px;text-align:right}th{background:#eef3fb}.g{display:grid;grid-template-columns:1fr 1fr;gap:2px 18px}.kv{display:flex;justify-content:space-between;border-bottom:1px dashed #d7deea;padding:3px 2px}.kv b{color:#12477a}.n{text-align:center}</style>';
    const xtra = `<style>body{font-size:${(12 * (o.fs || 100) / 100).toFixed(1)}px}${o.bw ? '*{color:#000!important}h2{color:#000!important;border-color:#000!important}.hd{border-color:#000!important}th{background:#eee!important}.kv b{color:#000!important}' : ''}</style>`;
    const kv = pairs.map(x => `<div class="kv"><span>${esc(x[0])}</span><b>${esc(String(x[1] ?? ''))}</b></div>`).join('');
    const rows = mv.map(m => `<tr><td class="n">${m.d}${m.m >= 0 ? ' ' + hhmm2(m.m) : ''}</td><td>${esc(m.ty)}</td><td class="n">${esc(String(m.inv || ''))}</td><td class="n">${f2(m.q)}</td><td class="n">${MONEY(m.unit)}</td><td class="n">${MONEY(m.val)}</td><td>${esc(m.who || '')}</td><td>${esc(m.w ? 'وصفتي' : (m.note || (m.e ? 'صلاحية ' + m.e : '')))}</td></tr>`).join('');
    const movesBlock = o.moves === false ? '' : `<h2>الحركات (${fm(mv.length)})</h2><table><thead><tr><th>التاريخ</th><th>النوع</th><th>المرجع</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th><th>الطرف</th><th>ملاحظة</th></tr></thead><tbody>${rows || '<tr><td colspan="8" class="n">لا حركات</td></tr>'}</tbody></table>`;
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}${xtra}</head><body><div class="hd"><div><h1>${esc(S.set.pharmacy || 'صيدلية السلطان')}</h1><div class="mut">ملخص صنف شامل — ${new Date().toLocaleString('en-CA', { hour12: false }).slice(0, 16).replace(',', '')}</div></div><div class="mut" dir="ltr">${esc(p.code || '')}</div></div><h1>${esc(p.name)}</h1><h2>تفاصيل الصنف</h2><div class="g">${kv}</div>${movesBlock}</body></html>`;
  }
  let _iqPrinters = null;
  async function iqPdf(p, o = iqPO()) { if (!window.api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل حفظ PDF'); const f = await window.api.pdfPaper(fname(p) + '.pdf', iqDoc(p, o), { paper: o.paper, landscape: !!o.land, margins: iqMg(o) }); if (f) { toast('حُفظ الملف'); window.api.showFile && window.api.showFile(f); } }
  async function iqDoPrint(p, o) { if (!window.api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة'); const b = $('#pvGo'); if (b) { b.disabled = true; b.textContent = 'جارٍ…'; } const r = await window.api.printHtml(iqDoc(p, o), { paper: o.paper, printer: o.printer, copies: +o.copies || 1, landscape: !!o.land, color: !o.bw, margins: iqMg(o) }); if (b) { b.disabled = false; b.textContent = '🖨 طباعة'; } if (r === true) { toast('أُرسل للطابعة' + (o.copies > 1 ? ` (${o.copies} نسخ)` : '')); const bx = $('#mbox'); if (bx) bx.classList.remove('pv-box'); closeModal(); } else if (r) toast('تعذّرت الطباعة: ' + r, 5000); }
  async function iqPrev(p) {
    const o = iqPO();
    if (!_iqPrinters && window.api.printers) _iqPrinters = await window.api.printers().catch(() => []);
    const P = _iqPrinters || [], sw = (k, v) => `<button data-pv="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">`;
    modal(`<div class="pv">
      <div class="pv-side">
        <div class="pv-h"><b>👁 معاينة ملخص الصنف</b><button class="ico-btn" id="pvX" title="إغلاق">✕</button></div>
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
        <div class="pv-g"><label>المحتوى</label><label class="pv-chk"><input type="checkbox" id="pvMoves" ${o.moves !== false ? 'checked' : ''}><span>إظهار جدول الحركات</span></label></div>
        <div class="pv-act"><button class="pri" id="pvGo">🖨 طباعة</button><button id="pvPdf">PDF</button><button id="pvXls">Excel</button><button id="pvCancel">إلغاء</button></div>
      </div>
      <div class="pv-stage"><div class="pv-info" id="pvInfo"></div><div class="pv-paper" id="pvPaper"><iframe id="pvFrame" title="معاينة"></iframe></div></div>
    </div>`);
    const box = $('#mbox'); box.classList.add('pv-box');
    const draw = () => {
      const f = $('#pvFrame'), M = iqMg(o), k = o.paper === 'A5' ? .707 : 1, pw = (o.land ? 297 : 210) * k, ph = (o.land ? 210 : 297) * k;
      const wpx = Math.round(pw * 3.78), ipx = Math.round((pw - 2 * M.s) * 3.78), pad = Math.round(M.s * 3.78), padV = Math.round(M.v * 3.78);
      const mt = $('#pvMgT'); if (mt) mt.textContent = `يمين ويسار ${M.s} مم — أعلى وأسفل ${M.v} مم`;
      f.style.width = ipx + 'px'; const pp = $('#pvPaper'), stage = $('.pv-stage'), sc = Math.min(1, (stage.clientWidth - 60) / wpx);
      pp.style.cssText = `transform:scale(${sc});width:${wpx}px;padding:${padV}px ${pad}px;box-sizing:border-box`;
      f.onload = () => { try { const h = f.contentDocument.documentElement.scrollHeight; f.style.height = h + 'px'; const tot = h + 2 * padV; pp.style.height = tot + 'px'; pp.style.marginBottom = (tot * sc - tot) + 'px'; const pages = Math.max(1, Math.ceil(h / ((ph - 2 * M.v) * 3.78))); const inf = $('#pvInfo'); if (inf) inf.innerHTML = `${o.paper} ${o.land ? 'عرضي' : 'طولي'} — تقريباً <b>${pages}</b> ${pages > 1 ? 'صفحات' : 'صفحة'}`; } catch { /* */ } };
      f.style.height = '40px'; pp.style.height = '';
      f.srcdoc = iqDoc(p, o);
    };
    const save = () => { S.set.iqPO = o; window.api.setSettings && window.api.setSettings(S.set); };
    const close = () => { closeModal(); box.classList.remove('pv-box'); box.onclick = box.onchange = box.oninput = null; };
    box.onclick = e => {
      const b = e.target.closest('[data-pv]');
      if (b) { const k = b.dataset.pv; o[k] = k === 'paper' || k === 'mg' ? b.dataset.v : b.dataset.v === 'true'; box.querySelector('.pv-mgc').hidden = o.mg !== 'c'; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); save(); draw(); return; }
      const id = e.target.id;
      if (id === 'pvX' || id === 'pvCancel') return close();
      if (id === 'pvC-' || id === 'pvC+') { o.copies = Math.max(1, Math.min(20, (+o.copies || 1) + (id === 'pvC+' ? 1 : -1))); $('#pvC').value = o.copies; save(); return; }
      if (id === 'pvGo') return iqDoPrint(p, o);
      if (id === 'pvPdf') return iqPdf(p, o);
      if (id === 'pvXls') return iqExcel(p);
    };
    box.onchange = e => {
      const t = e.target;
      if (t.id === 'pvPr') { o.printer = t.value; save(); }
      else if (t.id === 'pvC') { o.copies = Math.max(1, Math.min(20, +t.value || 1)); t.value = o.copies; save(); }
      else if (t.id === 'pvMoves') { o.moves = t.checked; save(); draw(); }
      else if (t.id === 'pvMgS' || t.id === 'pvMgV') { o.mgC[t.id === 'pvMgS' ? 's' : 'v'] = Math.max(0, Math.min(40, +t.value || 0)); save(); draw(); }
    };
    box.oninput = e => { if (e.target.id === 'pvFs') { o.fs = +e.target.value; $('#pvFsL').textContent = o.fs + '%'; clearTimeout(box._t); box._t = setTimeout(() => { save(); draw(); }, 120); } };
    draw();
  }

  function iqRender() {
    const el = $('#iqBody'); if (!el) return; const q = IQ();
    if (q.sel && S.D.P[q.sel]) { el.innerHTML = card2(S.D.P[q.sel]); drawTable('tIq'); }
    else if (q.q && q.q.trim().length >= 2) { el.innerHTML = results(searchName(q.q)); }
    else { el.innerHTML = `<div class="iq-empty"><div class="iq-bigic">🔎</div><h3>استعلم عن أي صنف</h3><p>ضع المؤشر في الحقل بالأعلى وامسح باركود أو QR الصنف بالقارئ،<br>أو اكتب اسم الصنف أو جزءاً منه (يمكن أكثر من كلمة) ثم اختر من النتائج.</p><p class="mut">${S.D ? fm(Object.keys(S.D.P).length) + ' صنف في قاعدة البيانات' : ''}</p></div>`; }
  }

  // ============ تبويب الجرد (3 صفحات: غير مجرودة / إدخال بالمسح / مجرودة) ============
  if (!document.getElementById('jardCss')) {
    const st = document.createElement('style'); st.id = 'jardCss';
    st.textContent = `.iq-modetabs{margin-bottom:14px}
    .iq-labels-wrap{margin-top:4px}
    .iq-labels-frame{width:100%;height:calc(100vh - 230px);min-height:560px;border:1px solid #e1e8f2;border-radius:12px;background:#fff;display:block}
    .jard-scan-lbl{display:block;font-weight:700;color:#1A2D5A;margin-bottom:6px}
    .jard-scan{width:100%;min-height:52px;font-size:18px;border:2px solid #2EB6E8;border-radius:12px;padding:0 14px;font-family:inherit;outline:none}
    .jard-scan:focus{border-color:#1A2D5A;box-shadow:0 0 0 3px #2eb6e833}
    .jard-entry-box{border-right:4px solid #C9A227}
    .jard-qrow{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
    .jard-qin{display:flex;flex-direction:column;gap:4px}
    .jard-qin label{font-weight:700;color:#1A2D5A;font-size:13px}
    .jard-qin input{min-height:48px;font-size:22px;text-align:center;border:2px solid #C9A227;border-radius:12px;font-family:inherit;outline:none;width:200px;max-width:60vw}
    .jard-msg{margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff6e5;color:#8a5a00;font-weight:700;border:1px solid #f0d58a}
    .jard-ident{flex:1;min-width:230px}
    .jard-name{font-size:21px;font-weight:800;display:block;line-height:1.25}
    .jard-sub{font-size:14px;margin-top:4px}
    .jard-sysbox{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 20px;border-radius:14px;min-width:135px}
    .jard-sys-lbl{font-size:13px;font-weight:700;opacity:.9}
    .jard-sys-val{font-size:42px;font-weight:900;line-height:1.05}
    .jard-sys-unit{font-size:12px;opacity:.85}
    .sys-ok{background:#e7f8ef;color:#0b7a4b;border:2px solid #9be0bf}
    .sys-warn{background:#fff3df;color:#b26a00;border:2px solid #f3c87e}
    .sys-bad{background:#fdeaea;color:#c0392b;border:2px solid #f2b2ab}
    .jard-dupes{margin-top:12px;padding:10px 12px;border-radius:10px;background:#fff6e5;border:1px solid #f0d58a}
    .jard-dup-h{font-weight:800;color:#8a5a00;margin-bottom:6px;font-size:13px}
    .jard-dup{padding:7px 9px;border-radius:8px;background:#fff;border:1px solid #f0d58a;margin-bottom:5px}
    .jard-dup:last-child{margin-bottom:0}.jard-dup.has-mv{border-color:#9be0bf}
    .jard-dup-nm{font-weight:700;color:#1A2D5A;font-size:14px}
    .jard-dup-meta{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12.5px;color:#555;margin-top:3px}
    .jard-mv-yes{color:#0b7a4b;font-weight:700}.jard-mv-no{color:#94a3b8;font-weight:700}
    .jard-picks{display:flex;flex-direction:column;gap:6px}.jard-picks button{text-align:right;min-height:40px}
    .jard-done .ok{color:#0b7a4b;font-weight:700}.jard-done .bad{color:#c0392b;font-weight:700}
    .mini{min-height:28px;padding:0 8px;border:1px solid #e1e8f2;background:#fff;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px}`;
    document.head.appendChild(st);
  }
  const jardTodoRows = () => { const c = S.jard || {}, neg = S.sub.jardNeg; return Object.values(S.D.P).filter(p => !c[p.id] && (neg ? Math.abs(p.st || 0) > 0.0001 : (p.st || 0) > 0.0001)); };
  function jardTodo() {
    const todo = jardTodoRows();
    const kpis = `<div class="kpis">${kpi('أصناف لم تُجرد', fm(todo.length), 'hl')}${kpi('إجمالي الكميات بالنظام', fm(sum(todo, p => p.st || 0)))}</div>`;
    const negTog = `<div class="hub-tabs" style="margin-bottom:10px"><button data-sub="jardNeg" data-v="" class="${!S.sub.jardNeg ? 'on' : ''}">الأرصدة الموجبة فقط</button><button data-sub="jardNeg" data-v="1" class="${S.sub.jardNeg ? 'on' : ''}">تشمل الأرصدة السالبة</button></div>`;
    return kpis + negTog + card('الأصناف التي لها رصيد ولم تُجرد بعد — تُحذف تلقائياً فور جردها، وتتحدّث أرصدتها مع كل تحديث للبيانات',
      table('tJardTodo', { title: 'الأصناف غير المجرودة', sheet: 'غير المجرودة', rows: todo, sort: { k: 'الصنف', dir: 1 }, cols: [{ h: 'الباركود', k: 'code' }, { h: 'الصنف', k: 'name', wrap: 1 }, { h: 'التصنيف', k: 'gname' }, { h: 'رصيد النظام', k: 'st', t: 'num', sum: 1 }, { h: 'سعر البيع', k: 'price', t: 'money' }] }));
  }
  function jardDone() {
    const j = S.jard || {};
    const rows = Object.keys(j).map(id => { const d = j[id], p = S.D.P[id] || {}; const diff = r2((d.q || 0) - (d.sys || 0)); return { id: +id, code: d.code, name: d.name, sys: d.sys || 0, q: d.q || 0, t: d.t, diff, val: r2(diff * (p.cost || p.price || 0)) }; }).sort((a, b) => a.t < b.t ? 1 : -1);
    const surp = sum(rows.filter(r => r.diff > 0), r => r.diff), shortg = sum(rows.filter(r => r.diff < 0), r => -r.diff);
    const kpis = `<div class="kpis">${kpi('أصناف مجرودة', fm(rows.length), 'hl')}${kpi('زيادة (فائض)', fm(surp))}${kpi('عجز (نقص)', fm(shortg))}${kpi('صافي الفرق', fm(r2(surp - shortg)))}</div>`;
    return `<div class="jard-done">${kpis}${card('الأصناف التي تم جردها — رصيد النظام مقابل الموجود على الرف والفرق',
      table('tJardDone', { title: 'الأصناف المجرودة', sheet: 'المجرودة', rows, sort: null, cols: [{ h: 'وقت الجرد', k: r => fmtLogDate(r.t) }, { h: 'الباركود', k: 'code' }, { h: 'الصنف', k: 'name', wrap: 1 }, { h: 'رصيد النظام', k: 'sys', t: 'num', sum: 1 }, { h: 'المجرود (الرف)', k: 'q', t: 'num', sum: 1 }, { h: 'الفرق', k: 'diff', t: 'num', sum: 1, html: r => `<span class="${r.diff < 0 ? 'bad' : r.diff > 0 ? 'ok' : ''}">${fm(r.diff)}</span>` }, { h: 'قيمة الفرق', k: 'val', t: 'money', sum: 1 }, { h: '', k: () => '', html: r => `<button class="mini" data-jarddel="${r.id}">↩ إلغاء</button>` }] }))}</div>`;
  }
  function jardFind(q) {
    q = (q || '').trim(); if (!q) return { none: 1 };
    const hit = byCode(q); if (hit) return { one: hit };   // يدعم باركود/QR ثنائي الأبعاد للأدوية (GS1)
    const P = Object.values(S.D.P);
    const ql = q.toLowerCase(), m = P.filter(p => (p.name || '').toLowerCase().includes(ql) || String(p.code || '').includes(q)).slice(0, 40);
    if (m.length === 1) return { one: m[0] }; if (m.length > 1) return { many: m }; return { none: 1 };
  }
  // أصناف أخرى لها نفس الباركود + بيان حركتها
  function jardDupes(p) {
    const code = String(p.code || '').trim(); if (!code) return [];
    const dn = x => String(x == null ? '' : x).replace(/[^0-9]/g, '').replace(/^0+/, '');
    const cd = dn(code);
    const KIND = { sale: 'بيع', sret: 'مرتجع بيع', buy: 'شراء', pret: 'مرتجع شراء', count: 'تسوية/جرد', trans: 'تحويل مخازن', open: 'رصيد أول مدة' };
    const out = [];
    for (const id in S.D.P) {
      const q = S.D.P[id]; if (q.id === p.id) continue;
      const qc = String(q.code || '').trim(); if (!qc) continue;
      if (qc === code || (cd && dn(qc) === cd)) {
        const mv = moves(q.id);
        const kinds = [...new Set(mv.map(m => KIND[m.k]).filter(Boolean))];
        const lastD = mv.reduce((a, m) => (m.d && m.d > a ? m.d : a), '');
        out.push({ p: q, st: q.st || 0, n: mv.length, kinds, lastD, counted: !!(S.jard || {})[q.id] });
      }
    }
    return out.sort((a, b) => b.n - a.n);
  }
  function jardEntry() {
    const pick = S.sub.jardPick, sel = S.sub.jardSel ? S.D.P[S.sub.jardSel] : null, msg = S.sub.jardMsg || '';
    let found = '';
    if (pick && pick.length) found = `<div class="card"><h4 style="margin:0 0 8px">تطابق أكثر من صنف — اختر المطلوب:</h4><div class="jard-picks">${pick.map(x => `<button class="sm" data-jardpick="${x.id}">${esc(x.name)} — ${esc(x.code || '—')} · رصيد ${fm(x.st || 0)}</button>`).join('')}</div></div>`;
    else if (sel) {
      const prev = (S.jard || {})[sel.id];
      const stv = sel.st || 0;
      const stcls = stv <= 0.0001 ? 'sys-bad' : (sel.min && stv <= sel.min ? 'sys-warn' : 'sys-ok');
      const dupes = jardDupes(sel);
      const dupHtml = dupes.length ? `<div class="jard-dupes"><div class="jard-dup-h">⚠️ يوجد ${fm(dupes.length)} صنف آخر بنفس الباركود:</div>${dupes.map(d => `<div class="jard-dup ${d.n ? 'has-mv' : 'no-mv'}"><div class="jard-dup-nm">${esc(d.p.name)} <span class="mut" style="font-weight:600">(رقم ${d.p.id})</span></div><div class="jard-dup-meta"><span>رصيد النظام: <b>${fm(d.st)}</b></span>${d.counted ? '<span class="tag t-warn">مجرود</span>' : ''}${d.n ? `<span class="jard-mv-yes">✔ له حركة: ${d.kinds.join('، ')}${d.lastD ? ` — آخرها ${d.lastD}` : ''}</span>` : '<span class="jard-mv-no">✖ بدون أي حركة</span>'}</div></div>`).join('')}</div>` : '';
      found = `<div class="card jard-entry-box"><div class="jard-qrow">
        <div class="jard-ident"><b class="jard-name">${esc(sel.name)}</b><div class="jard-sub mut">باركود: <span dir="ltr">${esc(sel.code || '—')}</span> · رقم الصنف: ${sel.id}${prev ? ` · <span class="tag t-warn">مجرود مسبقاً: ${fm(prev.q)}</span>` : ''}</div>${dupHtml}</div>
        <div class="jard-sysbox ${stcls}"><span class="jard-sys-lbl">رصيد النظام</span><span class="jard-sys-val">${fm(stv)}</span><span class="jard-sys-unit">وحدة</span></div>
        <div class="jard-qin"><label>الكمية على الرف</label><input id="jardQty" type="number" step="any" inputmode="decimal" value="${prev ? prev.q : ''}" placeholder="الكمية ثم Enter"></div>
      </div>${msg ? `<div class="jard-msg">${msg}</div>` : ''}</div>${card2(sel)}`;
    }
    else if (msg) found = `<div class="card"><div class="jard-msg">${msg}</div></div>`;
    return `<div class="card"><label class="jard-scan-lbl">📷 مسح الباركود / QR أو البحث بالاسم</label><input id="jardScan" class="jard-scan" autocomplete="off" placeholder="امسح الباركود/QR بالقارئ، أو اكتب اسم الصنف أو جزءاً منه ثم Enter…"><div class="iq-hint" style="margin-top:6px">💡 بعد ظهور الصنف اكتب الكمية واضغط Enter لترحيله إلى «المجرودة».</div></div>${found}`;
  }
  function jardShell() {
    const t = S.sub.jardTab || 'entry', done = Object.keys(S.jard || {}).length, todo = jardTodoRows().length;
    const tb = (k, n, b) => `<button data-sub="jardTab" data-v="${k}" class="${t === k ? 'on' : ''}">${n}${b != null ? ` (${fm(b)})` : ''}</button>`;
    const subtabs = `<div class="hub-tabs" style="margin-bottom:12px">${tb('todo', 'الأصناف غير المجرودة', todo)}${tb('entry', '📥 إدخال الجرد')}${tb('done', 'الأصناف المجرودة', done)}<span style="margin-inline-start:auto"></span><button class="sm gold" id="jardFinish">✅ إنهاء الجرد وتصدير Excel</button> <button class="sm" id="jardClear">🧹 مسح بيانات الجرد الحالي</button></div>`;
    return subtabs + (t === 'todo' ? jardTodo() : t === 'done' ? jardDone() : jardEntry());
  }
  function jardExportFinish() {
    const todo = jardTodoRows(), j = S.jard || {};
    const done = Object.keys(j).map(id => { const d = j[id], p = S.D.P[id] || {}; const diff = r2((d.q || 0) - (d.sys || 0)); return [d.code || '', d.name, r2(d.sys || 0), r2(d.q || 0), diff, r2(diff * (p.cost || p.price || 0)), fmtLogDate(d.t)]; });
    if (typeof exportSheets !== 'function') return toast('التصدير غير متاح');
    exportSheets(`جرد ${TODAY}.xlsx`, [
      { name: 'الأصناف المجرودة', title: 'الأصناف المجرودة — جرد ' + TODAY, subtitle: S.set.pharmacy || '', columns: [{ h: 'الباركود', t: 'text', w: 16 }, { h: 'الصنف', t: 'text', w: 36 }, { h: 'رصيد النظام', t: 'num', sum: 1 }, { h: 'المجرود (الرف)', t: 'num', sum: 1 }, { h: 'الفرق', t: 'num', sum: 1 }, { h: 'قيمة الفرق', t: 'money', sum: 1 }, { h: 'وقت الجرد', t: 'text' }], rows: done },
      { name: 'المتبقي لم يُجرد', title: 'الأصناف المتبقية (لم تُجرد) — جرد ' + TODAY, subtitle: S.set.pharmacy || '', columns: [{ h: 'الباركود', t: 'text', w: 16 }, { h: 'الصنف', t: 'text', w: 36 }, { h: 'التصنيف', t: 'text' }, { h: 'رصيد النظام', t: 'num', sum: 1 }, { h: 'سعر البيع', t: 'money' }], rows: todo.map(p => [p.code || '', p.name, p.gname || '', r2(p.st || 0), r2(p.price || 0)]) }
    ]);
    toast('تم تصدير ملف الجرد (المجرودة + المتبقية)');
  }
  function jardBind() {
    const scan = $('#jardScan');
    if (scan) {
      scan.focus();
      scan.onkeydown = ev => {
        if (ev.key !== 'Enter') return; ev.preventDefault(); const r = jardFind(scan.value); S.sub.jardMsg = ''; S.sub.jardPick = null; S.sub.jardSel = null;
        if (r.none) S.sub.jardMsg = '⚠️ لم يُعثر على صنف بهذا الباركود أو الاسم.';
        else if (r.many) S.sub.jardPick = r.many.map(p => ({ id: p.id, name: p.name, code: p.code, st: p.st }));
        else { const p = r.one; S.sub.jardSel = p.id; const prev = (S.jard || {})[p.id]; if (prev) S.sub.jardMsg = '⚠️ تم جرد هذا الصنف مسبقاً بكمية ' + fm(prev.q) + ' — يمكنك تعديل الكمية وإعادة الترحيل.'; else if ((p.st || 0) <= 0.0001) S.sub.jardMsg = '⚠️ هذا الصنف لا رصيد له في النظام (ليس ضمن قائمة غير المجرودة). يمكنك إدخال كميته إن وُجد على الرف.'; }
        render();
      };
    }
    const qty = $('#jardQty');
    if (qty) {
      qty.focus(); try { qty.select(); } catch (_) { /* */ }
      qty.onkeydown = ev => {
        if (ev.key !== 'Enter') return; ev.preventDefault(); const p = S.D.P[S.sub.jardSel]; if (!p) return; if (qty.value === '' || !(parseFloat(qty.value) >= 0)) return toast('اكتب كمية صحيحة');
        const v = r2(parseFloat(qty.value)); S.jard = S.jard || {}; S.jard[p.id] = { q: v, sys: r2(p.st || 0), t: new Date().toISOString(), name: p.name, code: p.code || '' };
        window.api.storeSet && window.api.storeSet('jard', S.jard); S.sub.jardSel = null; S.sub.jardMsg = ''; toast('✅ تم ترحيل: ' + p.name + ' — كمية ' + fm(v)); render();
      };
    }
    document.querySelectorAll('[data-jardpick]').forEach(btn => btn.onclick = () => { const p = S.D.P[+btn.dataset.jardpick]; S.sub.jardSel = p.id; S.sub.jardPick = null; const prev = (S.jard || {})[p.id]; S.sub.jardMsg = prev ? ('⚠️ مجرود مسبقاً: ' + fm(prev.q)) : ((p.st || 0) <= 0.0001 ? '⚠️ لا رصيد له في النظام.' : ''); render(); });
    document.querySelectorAll('[data-jarddel]').forEach(btn => btn.onclick = () => { delete S.jard[btn.dataset.jarddel]; window.api.storeSet && window.api.storeSet('jard', S.jard); render(); });
    const fin = $('#jardFinish'); if (fin) fin.onclick = () => jardExportFinish();
    const clr = $('#jardClear'); if (clr) clr.onclick = () => { if (!Object.keys(S.jard || {}).length) return toast('لا توجد بيانات جرد لمسحها'); if (confirm('سيتم مسح جميع بيانات الجرد الحالي (كل الأصناف المجرودة) نهائياً. متابعة؟')) { S.jard = {}; window.api.storeSet && window.api.storeSet('jard', {}); toast('تم مسح بيانات الجرد'); render(); } };
  }

  PAGES.inquiry = {
    html() {
      if (!S.D) return '<div class="empty">لا توجد بيانات بعد — اضغط «تحديث البيانات».</div>';
      const mode = S.sub.iqMode || 'inq';
      const modeTabs = `<div class="hub-tabs iq-modetabs"><button data-sub="iqMode" data-v="inq" class="${mode === 'inq' ? 'on' : ''}">🔎 استعلام عن صنف</button><button data-sub="iqMode" data-v="jard" class="${mode === 'jard' ? 'on' : ''}">📦 الجرد</button><button data-sub="iqMode" data-v="labels" class="${mode === 'labels' ? 'on' : ''}">🏷️ الملصقات</button></div>`;
      if (mode === 'jard') return modeTabs + jardShell();
      if (mode === 'labels') return modeTabs + `<div class="iq-labels-wrap"><iframe class="iq-labels-frame" src="shelf-labels.html?v=5" title="طباعة ملصقات الرف"></iframe></div>`;
      const q = IQ();
      return modeTabs + `<div class="iq-top">
        <div class="iq-scan"><span class="iq-ic">🔎</span><input id="iqIn" type="text" placeholder="امسح باركود أو QR، أو اكتب اسم الصنف أو جزءاً منه…" autocomplete="off" value="${esc(q.sel ? '' : (q.q || ''))}"><button id="iqClr" class="sm" title="مسح">✕</button></div>
        <div class="iq-hint">💡 امسح الباركود/QR بالقارئ مباشرةً، أو ابحث بالاسم. يدعم أكثر من كلمة.</div>
      </div><div id="iqBody"></div>`;
    },
    after() {
      const _m = S.sub.iqMode || 'inq';
      if (_m === 'jard') { jardBind(); return; }
      if (_m === 'labels') return;
      const inp = $('#iqIn'), body = $('#iqBody'); if (!inp || !body) return;
      inp.focus();
      let t = null;
      inp.oninput = () => { const q = IQ(); clearTimeout(t); t = setTimeout(() => { q.q = inp.value; q.sel = null; iqRender(); }, 180); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); doScan(inp.value); } };
      $('#iqClr').onclick = () => { const q = IQ(); inp.value = ''; q.q = ''; q.sel = null; iqRender(); inp.focus(); };
      body.onclick = e => {
        const pr = e.target.closest('[data-iqp]'); if (pr) { const q = IQ(); q.sel = +pr.dataset.iqp; q.q = ''; inp.value = ''; iqRender(); return; }
        const tb = e.target.closest('[data-iqt]'); if (tb) { IQ().type = tb.dataset.iqt; iqRender(); return; }
        const mb = e.target.closest('[data-iqm]'); if (mb) { IQ().mode = mb.dataset.iqm; iqRender(); return; }
        if (e.target.id === 'iqDir') { const q = IQ(); q.dir = -q.dir; iqRender(); return; }
        if (e.target.id === 'iqReset') { const q = IQ(); q.type = 'all'; q.mode = 'all'; q.from = ''; q.to = ''; q.dir = -1; iqRender(); return; }
        const q = IQ(); if (q.sel && S.D.P[q.sel]) { const pp = S.D.P[q.sel]; if (e.target.id === 'iqPrev') { iqPrev(pp); return; } if (e.target.id === 'iqPdf') { iqPdf(pp); return; } if (e.target.id === 'iqXls') { iqExcel(pp); return; } }
      };
      body.onchange = e => { const q = IQ(); if (e.target.id === 'iqFrom') { q.from = e.target.value; iqRender(); } else if (e.target.id === 'iqTo') { q.to = e.target.value; iqRender(); } };
      iqRender();
    }
  };
})();
