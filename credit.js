'use strict';
/* PharmaDash — الآجل والتحصيل الشهري (تمارا/تابي، الموظفين، الجهات، العملاء) */

(function () {
  const i = NAV.findIndex(n => n[0] === 'wasar');
  NAV.splice(i >= 0 ? i + 1 : NAV.length, 0, ['credit', 'الآجل والتحصيل الشهري']);
  TIER_PAGES.basic.push('credit');
})();

let CR = null; // { cfg: { [key]: { type, day, fee } }, col: [ { id, d, key, m, amt, fee, note } ] }
store.get('credit', null).then(v => { CR = v || { cfg: {}, col: [] }; CR.cfg ||= {}; CR.col ||= []; if (S.D && ['credit', 'daily'].includes(S.page)) render(); });
const crSave = () => store.set('credit', CR);

const CR_TYPES = [['bnpl', 'تابي / تمارا', '#7c5cc4'], ['staff', 'موظف', '#0b7a75'], ['org', 'جهة / شركة', '#1f4f8f'], ['cust', 'عميل', '#b7791f'], ['cash', 'عميل نقدي (فروقات)', '#8a94a6']];
const crTypeName = t => (CR_TYPES.find(x => x[0] === t) || CR_TYPES[3])[1];
const crKey = n => normName(String(n || '').replace(/[()]/g, ' ')).trim() || '—';
const crPaid = h => h.inc == null ? h.tot : Math.min(Math.max(h.inc, 0), h.tot);
// فواتير التقسيط: حساب باسم تمارا/تابي أو كلمة «تمارا/تابي» في ملاحظات الفاتورة
const BNPL_RE = /تمار|تابي|تابى|tamara|tabby/i;
const crHM = m => m >= 0 ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : '';
const crTypeInfo = t => CR_TYPES.find(x => x[0] === t) || ['', '', '#8a94a6'];
const crBnpl = h => BNPL_RE.test((h.note || '') + ' ' + (h.acc || ''));
const crProv = h => /تابي|تابى|tabby/i.test((h.note || '') + ' ' + (h.acc || '')) ? 'تابي' : 'تمارا';

function crCashId() {
  if (S.D._crCash != null) return S.D._crCash;
  const c = {}; for (const h of S.D.SH) if (!h.w && h.ty === 73 && h.aid) c[h.aid] = (c[h.aid] || 0) + 1;
  return S.D._crCash = +(Object.entries(c).sort((a, b) => b[1] - a[1])[0] || [0])[0];
}
function crCfg(key, name, isCash) {
  const c = CR && CR.cfg[key] || {};
  const auto = isCash ? 'cash' : /تمار|تابي|tamara|tabby|تقسيط|مدفوع لاحق/i.test(name) ? 'bnpl' : /^(د|أ|ا|م)\s*\.|مدير|موظف|صيدل|استقبال|طبيب|محاسب|فني/.test(name) ? 'staff' : /مجمع|شركة|مؤسسة|مستشفى|مستوصف|عيادة|جمعية/.test(name) ? 'org' : 'cust';
  const type = c.type || auto;
  return { type, day: +c.day || (type === 'bnpl' ? 10 : type === 'staff' ? 27 : 15), fee: c.fee != null && c.fee !== '' ? +c.fee : (type === 'bnpl' ? 10 : 0) };
}
const crDue = (d, cfg) => { const nm = addD(mEnd(d.slice(0, 7)), 1).slice(0, 7); const dim = +mEnd(nm).slice(8); return `${nm}-${String(Math.min(cfg.day, dim)).padStart(2, '0')}`; };

/* دفتر الآجل لكل حساب */
function crLedger() {
  const D = S.D, R = S.raw, cash = crCashId(), acc = R.accounts || {}, HM = new Map(D.SH.map(h => [h.id, h]));
  const wasIds = new Set(D.SH.filter(h => h.w && h.aid).map(h => h.aid));
  const A = {}, get = (name, aid) => { const isCash = aid === cash; const key = isCash ? '__cash' : crKey(name); return A[key] ||= { key, name: isCash ? 'عميل نقدي — فروقات تحصيل' : name, aids: new Set(), inv: [], ret: [], col: [] }; };
  const getP = prov => A[crKey(prov)] ||= { key: crKey(prov), name: prov, aids: new Set(), inv: [], ret: [], col: [] };
  for (const h of D.SH) { if (h.w) continue; const cr = h.tot - crPaid(h); if (cr <= 0.005) continue; const bn = crBnpl(h), o = bn ? getP(crProv(h)) : get(h.acc, h.aid); if (!bn) o.aids.add(h.aid); o.inv.push({ id: h.id, d: h.d, m: h.m, amt: cr, tot: h.tot, u: h.u, cust: bn && !BNPL_RE.test(h.acc || '') ? h.acc : '' }); }
  for (const h of D.RH) { if (h.w) continue; const cr = h.tot - (h.inc == null ? h.tot : Math.min(Math.max(h.inc, 0), h.tot)); if (cr <= 0.005) continue; const o = get(h.acc, h.aid); o.ret.push({ id: h.id, d: h.d, amt: cr }); }
  for (const r of R.rc || []) {
    const [d, aid, amt, hid, u, note] = r; if (!aid || aid === cash || wasIds.has(aid) || amt <= 0) continue;
    const h = hid ? HM.get(hid) : null; if (h && (h.w || h.d >= d)) continue; // دفعة وقت البيع محسوبة في الفاتورة
    if (h && crBnpl(h)) { getP(crProv(h)).col.push({ d, amt, fee: 0, src: 'o', note: note || ('سند قبض أوريجا — فاتورة ' + hid), u }); continue; }
    const name = h ? h.acc : (acc[aid] || 'حساب ' + aid); if (!h && !Object.values(A).some(o => o.aids.has(aid))) continue;
    const o = get(name, aid); o.col.push({ d, amt, fee: 0, src: 'o', note: note || ('سند قبض أوريجا' + (hid ? ' — فاتورة ' + hid : '')), u });
  }
  for (const e of (CR && CR.col) || []) { const o = A[e.key] || (A[e.key] = { key: e.key, name: e.name || e.key, aids: new Set(), inv: [], ret: [], col: [] }); o.col.push({ ...e, amt: +e.amt || 0, fee: +e.fee || 0, src: 'm' }); }
  const L = Object.values(A).map(o => {
    const cfg = crCfg(o.key, o.name, o.key === '__cash');
    o.inv.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id); o.col.sort((a, b) => a.d < b.d ? -1 : 1);
    // توزيع التحصيل والمرتجع على أقدم الفواتير (FIFO)
    let pool = sum(o.ret, x => x.amt) + sum(o.col, x => x.amt + x.fee);
    for (const iv of o.inv) { const t = Math.min(iv.amt, pool); iv.left = iv.amt - t; pool -= t; iv.due = cfg.type === 'cash' ? '' : crDue(iv.d, cfg); iv.late = cfg.type !== 'cash' && iv.left > 0.005 && iv.due < TODAY; iv.age = days(iv.d, TODAY); }
    o.cfg = cfg; o.sales = sum(o.inv, x => x.amt); o.rets = sum(o.ret, x => x.amt); o.cols = sum(o.col, x => x.amt); o.fees = sum(o.col, x => x.fee);
    o.bal = (Math.round((o.sales - o.rets - o.cols - o.fees) * 100) / 100) || 0; o.late = sum(o.inv.filter(x => x.late), x => x.left); o.extra = Math.max(0, pool);
    o.last = o.col.length ? o.col[o.col.length - 1].d : ''; o.nextDue = (o.inv.find(x => x.left > 0.005) || {}).due || '';
    return o;
  }).filter(o => o.inv.length || o.col.length);
  return L.sort((a, b) => b.bal - a.bal);
}
function crMonth(o, m) {
  const b = x => x.d.slice(0, 7) < m, i = x => x.d.slice(0, 7) === m;
  const open = sum(o.inv.filter(b), x => x.amt) - sum(o.ret.filter(b), x => x.amt) - sum(o.col.filter(b), x => x.amt + x.fee);
  const s = sum(o.inv.filter(i), x => x.amt), r = sum(o.ret.filter(i), x => x.amt), c = sum(o.col.filter(i), x => x.amt), f = sum(o.col.filter(i), x => x.fee);
  const z = v => (Math.round(v * 100) / 100) || 0;
  return { open: z(open), s, r, c, f, close: z(open + s - r - c - f), n: o.inv.filter(i).length };
}

PAGES.credit = {
  html() {
    if (!CR) return '<div class="card mut">جارٍ التحميل…</div>';
    const L = crLedger(); S._cr = L;
    const months = [...new Set([...L.flatMap(o => [...o.inv, ...o.col].map(x => x.d.slice(0, 7))), TODAY.slice(0, 7)])].sort();
    const m = S.sub.crM && months.includes(S.sub.crM) ? S.sub.crM : TODAY.slice(0, 7); S.sub.crM = m;
    const ft = S.sub.crT || '', V = L.filter(o => !ft || o.cfg.type === ft);
    const tot = sum(L, o => Math.max(0, o.bal)), byT = t => sum(L.filter(o => o.cfg.type === t), o => Math.max(0, o.bal));
    const MM = V.map(o => ({ o, x: crMonth(o, m) })).filter(r => Math.abs(r.x.open) > .005 || r.x.s || r.x.c || r.x.r || Math.abs(r.x.close) > .005);
    const late = sum(L, o => o.late), colM = sum(L, o => crMonth(o, m).c), feeM = sum(L, o => crMonth(o, m).f);
    const tsel = (o) => `<select class="cr-ty" data-crty="${esc(o.key)}" ${o.key === '__cash' ? 'disabled' : ''}>${CR_TYPES.filter(t => o.key === '__cash' ? t[0] === 'cash' : t[0] !== 'cash').map(t => `<option value="${t[0]}" ${o.cfg.type === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select>`;
    const rows = MM.map(({ o, x }) => `<tr class="${S.sub.crA === o.key ? 'sel' : ''}"><td class="w"><a href="#" data-cra="${esc(o.key)}"><b>${esc(o.name)}</b></a></td><td>${tsel(o)}</td><td class="n">${fm(x.open, 2)}</td><td class="n">${fm(x.s, 2)}${x.n ? `<div class="mut small">${x.n} فاتورة</div>` : ''}</td><td class="n neg">${x.r ? fm(x.r, 2) : '—'}</td><td class="n ok">${x.c ? fm(x.c, 2) : '—'}</td><td class="n">${x.f ? fm(x.f, 2) : '—'}</td><td class="n"><b>${fm(x.close, 2)}</b></td><td class="n">${o.nextDue || '—'}</td><td>${o.bal <= .005 ? '<span class="tag t-ok">مسدّد</span>' : o.late > .005 ? `<span class="tag t-bad">متأخر ${fm(o.late, 2)}</span>` : '<span class="tag t-info">مستحق</span>'}</td></tr>`).join('');
    const sum1 = k => sum(MM, r => r.x[k]);
    const accOpts = L.filter(o => o.key !== '__cash').map(o => `<option value="${esc(o.key)}" ${S.sub.crA === o.key ? 'selected' : ''}>${esc(o.name)}</option>`).join('');
    const sel = L.find(o => o.key === S.sub.crA);
    // كل الفواتير الآجلة المستحقة (مسلسلة بالتاريخ/الوقت) مع تحديد للتحصيل أو الطباعة
    const ALLINV = [];
    for (const o of V) { const ti = crTypeInfo(o.cfg.type); for (const iv of o.inv) if (iv.left > 0.005 && iv.d >= S.from && iv.d <= S.to) ALLINV.push({ ...iv, acctKey: o.key, acctName: o.name, type: o.cfg.type, typeName: ti[1], typeColor: ti[2] }); }
    S._crInv = ALLINV; S.sub.crSel ||= {};
    const invTot = sum(ALLINV, iv => iv.left), lateN = ALLINV.filter(iv => iv.late).length;
    const invCard = card(`الفواتير الآجلة المستحقة ضمن الفترة (${S.from} ← ${S.to}) — ${fm(ALLINV.length)} فاتورة بإجمالي ${fm(invTot, 2)} ر.س${lateN ? ` · ${lateN} متأخرة` : ''} — حدّد فواتير للتحصيل أو الطباعة`,
      table('tCrInv', {
        title: 'الفواتير الآجلة المستحقة', sheet: 'الفواتير الآجلة', rows: ALLINV, sort: { k: 'التاريخ والوقت', dir: -1 },
        cols: [
          { h: '☑', k: () => '', html: iv => `<input type="checkbox" class="cr-ck" data-crck="${iv.id}" ${S.sub.crSel[iv.id] ? 'checked' : ''}>` },
          { h: 'التاريخ والوقت', k: iv => iv.d + (iv.m >= 0 ? ' ' + crHM(iv.m) : '') },
          { h: 'رقم الفاتورة', k: 'id', t: 'int' },
          { h: 'الحساب / العميل', k: iv => iv.acctName + (iv.cust && iv.cust !== iv.acctName ? ' — ' + iv.cust : ''), wrap: 1 },
          { h: 'النوع', k: 'typeName', html: iv => `<span class="tag" style="background:${iv.typeColor}1f;color:${iv.typeColor};border-color:${iv.typeColor}55">${esc(iv.typeName)}</span>` },
          { h: 'إجمالي الفاتورة', k: 'tot', t: 'money', sum: 1 },
          { h: 'المتبقي (آجل)', k: 'left', t: 'money', sum: 1 },
          { h: 'موعد التحصيل', k: iv => iv.due || '—' },
          { h: 'العمر (يوم)', k: 'age', t: 'int' },
          { h: 'الحالة', k: iv => iv.late ? 'متأخر' : 'مستحق', html: iv => iv.late ? '<span class="tag t-bad">متأخر</span>' : '<span class="tag t-info">مستحق</span>' }
        ]
      }),
      `<button class="sm" id="crSelAll">تحديد الكل</button><button class="sm gold" id="crColSel">💰 تحصيل المحدّد</button><button class="sm pri" id="crPrintSel">🖨 طباعة المحدّد</button><span class="mut small" id="crSelInfo" style="margin-inline-start:8px"></span>`);
    return `<div class="note" style="margin:0 0 12px">الآجل = ما لم يُدفع من فاتورة البيع (غير وصفتي) على حساب العميل في أوريجا، مثل تمارا وحسابات الموظفين والجهات. التحصيل يُقرأ تلقائياً من سندات القبض في أوريجا، ويمكنك تسجيل التحصيل الشهري (مثل تسوية تمارا) مع العمولة المخصومة. يُوزَّع التحصيل على أقدم الفواتير أولاً.</div>
    <div class="kpis">${kpi('إجمالي الآجل المستحق', fm(tot, 2) + ' ر.س', 'hl')}${kpi('تابي / تمارا', fm(byT('bnpl'), 2) + ' ر.س')}${kpi('الموظفون', fm(byT('staff'), 2) + ' ر.س')}${kpi('الجهات والعملاء', fm(byT('org') + byT('cust'), 2) + ' ر.س')}${kpi('متأخر عن موعده', fm(late, 2) + ' ر.س', late > .005 ? 'bad' : 'ok')}${kpi('المحصّل في ' + mName(m), fm(colM, 2) + ' ر.س', '', feeM ? 'عمولات ' + fm(feeM, 2) : '')}</div>
    <div class="card cr-bar"><label>الشهر <select id="crM">${months.slice().reverse().map(x => `<option value="${x}" ${x === m ? 'selected' : ''}>${mName(x)}</option>`).join('')}</select></label>
      <div class="tgl-grp"><button data-sub="crT" data-v="" class="${!ft ? 'on' : ''}">الكل</button>${CR_TYPES.map(t => `<button data-sub="crT" data-v="${t[0]}" class="${ft === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
      <span class="sp"></span><button id="crXls">Excel</button></div>
    ${invCard}
    <div class="grid g2">
      ${card('الحركة الشهرية للآجل — ' + mName(m), `<div class="tw"><table class="dy-t cr-t"><thead><tr><th>الحساب</th><th>النوع</th><th>رصيد أول الشهر</th><th>آجل الشهر</th><th>مرتجع</th><th>المحصّل</th><th>عمولة/رسوم</th><th>رصيد آخر الشهر</th><th>موعد التحصيل</th><th>الحالة</th></tr></thead><tbody>${rows || '<tr><td colspan="10" class="mut">لا توجد حركة آجل في هذا الشهر</td></tr>'}</tbody>
        <tfoot><tr><td colspan="2">الإجمالي</td><td class="n">${fm(sum1('open'), 2)}</td><td class="n">${fm(sum1('s'), 2)}</td><td class="n">${fm(sum1('r'), 2)}</td><td class="n">${fm(sum1('c'), 2)}</td><td class="n">${fm(sum1('f'), 2)}</td><td class="n">${fm(sum1('close'), 2)}</td><td colspan="2"></td></tr></tfoot></table></div>`)}
      ${card('تسجيل تحصيل', `<div class="form cr-form"><label>الحساب<select id="crAcc">${accOpts}</select></label><label>عن شهر<select id="crFor">${months.slice().reverse().map(x => `<option value="${x}" ${x === (addD(m + '-01', -1).slice(0, 7)) ? 'selected' : ''}>${mName(x)}</option>`).join('')}</select></label>
        <label>تاريخ الاستلام<input type="date" id="crD" value="${TODAY}"></label><label>المبلغ المستلم<input type="text" inputmode="decimal" id="crAmt" placeholder="0.00"></label><label>العمولة / الرسوم المخصومة<input type="text" inputmode="decimal" id="crFee" placeholder="0.00"></label><label>نسبة العمولة الافتراضية للحساب %<input type="number" step="0.01" id="crFeeP" placeholder="مثلاً 6.5"></label>
        <label style="grid-column:1/-1">ملاحظات<input type="text" id="crNote" placeholder="مثال: تسوية تمارا لشهر نوفمبر"></label>
        <button class="pri" id="crAdd" style="grid-column:1/-1">حفظ التحصيل</button><div class="mut small" id="crHint" style="grid-column:1/-1"></div></div>`)}
    </div>
    ${card('الآجل والتحصيل شهرياً', cv('crCh', 'tall'))}
    ${sel ? crStatement(sel) : '<div class="card mut">اضغط على اسم حساب لعرض كشف حسابه (الفواتير الآجلة، التحصيل، المتبقي وموعد كل فاتورة).</div>'}`;
  },
  after() {
    if (!CR) return;
    const L = S._cr, e = id => document.getElementById(id);
    e('crM').onchange = ev => { S.sub.crM = ev.target.value; render(); };
    document.querySelectorAll('[data-cra]').forEach(a => a.onclick = ev => { ev.preventDefault(); S.sub.crA = S.sub.crA === a.dataset.cra ? '' : a.dataset.cra; render(); setTimeout(() => { const s = document.getElementById('crSt'); s && s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); });
    document.querySelectorAll('[data-crty]').forEach(s => s.onchange = () => { const k = s.dataset.crty; CR.cfg[k] = { ...(CR.cfg[k] || {}), type: s.value }; crSave(); render(); });
    const acc = () => L.find(o => o.key === e('crAcc').value);
    const hint = () => { const o = acc(); if (!o) return; e('crFeeP').value = o.cfg.fee ?? ''; const fm2 = e('crFor').value, x = crMonth(o, fm2); e('crHint').innerHTML = `رصيد ${esc(o.name)} الحالي <b>${fm(o.bal, 2)}</b> — آجل ${mName(fm2)}: <b>${fm(x.s - x.r, 2)}</b>${o.cfg.type === 'bnpl' ? ' — تمارا وشركات التقسيط تحوّل المبلغ بعد خصم عمولتها: سجّل المستلم في «المبلغ» والعمولة في «العمولة».' : ''}`; };
    if (e('crAcc')) { e('crAcc').onchange = hint; e('crFor').onchange = hint; hint(); }
    e('crAmt') && (e('crAmt').oninput = () => { const p = +e('crFeeP').value; const a = dyNum(e('crAmt').value); if (p > 0 && fin(a) && !e('crFee').dataset.touched) e('crFee').value = r2(a / (1 - p / 100) - a); });
    e('crFee') && (e('crFee').oninput = () => e('crFee').dataset.touched = 1);
    e('crFeeP') && (e('crFeeP').onchange = () => { const o = acc(); if (!o) return; CR.cfg[o.key] = { ...(CR.cfg[o.key] || {}), fee: e('crFeeP').value }; crSave(); });
    e('crAdd') && (e('crAdd').onclick = () => {
      const o = acc(), amt = dyNum(e('crAmt').value), fee = dyNum(e('crFee').value) || 0;
      if (!o) return toast('اختر الحساب'); if (!fin(amt) || amt <= 0) return toast('اكتب المبلغ المستلم'); if (!fin(fee) || fee < 0) return toast('العمولة غير صحيحة');
      CR.col.push({ id: uid(), d: e('crD').value || TODAY, key: o.key, name: o.name, m: e('crFor').value, amt: r2(amt), fee: r2(fee), note: e('crNote').value.trim() }); crSave(); toast('تم حفظ التحصيل'); S.sub.crA = o.key; render();
    });
    document.querySelectorAll('[data-crdel]').forEach(b => b.onclick = () => { if (!confirm('حذف هذا التحصيل؟')) return; CR.col = CR.col.filter(x => x.id !== b.dataset.crdel); crSave(); render(); });
    document.querySelectorAll('[data-crday]').forEach(i => i.onchange = () => { const k = i.dataset.crday; CR.cfg[k] = { ...(CR.cfg[k] || {}), day: Math.max(1, Math.min(31, +i.value || 10)) }; crSave(); render(); });
    e('crXls').onclick = crExcel;
    // ---- تحديد الفواتير: تحصيل أو طباعة المحدّد ----
    S.sub.crSel ||= {};
    const selInv = () => (S._crInv || []).filter(iv => S.sub.crSel[iv.id]);
    const crSelInfo = () => { const inv = selInv(); const el = e('crSelInfo'); if (el) el.textContent = inv.length ? `محدّد: ${inv.length} فاتورة — ${fm(sum(inv, iv => iv.left), 2)} ر.س` : 'لم تُحدَّد فواتير'; };
    document.querySelectorAll('.cr-ck').forEach(cb => cb.onchange = () => { if (cb.checked) S.sub.crSel[cb.dataset.crck] = 1; else delete S.sub.crSel[cb.dataset.crck]; crSelInfo(); });
    e('crSelAll') && (e('crSelAll').onclick = () => { const inv = S._crInv || []; const allSel = inv.length && inv.every(iv => S.sub.crSel[iv.id]); S.sub.crSel = {}; if (!allSel) inv.forEach(iv => S.sub.crSel[iv.id] = 1); document.querySelectorAll('.cr-ck').forEach(cb => cb.checked = !!S.sub.crSel[cb.dataset.crck]); crSelInfo(); });
    e('crColSel') && (e('crColSel').onclick = () => {
      const inv = selInv(); if (!inv.length) return toast('حدّد فواتير أولاً');
      const byAcc = {}; for (const iv of inv) { (byAcc[iv.acctKey] ||= { name: iv.acctName, amt: 0, ids: [] }); byAcc[iv.acctKey].amt += iv.left; byAcc[iv.acctKey].ids.push(iv.id); }
      const total = sum(inv, iv => iv.left), nAcc = Object.keys(byAcc).length;
      if (!confirm(`تسجيل تحصيل ${inv.length} فاتورة بإجمالي ${fm(total, 2)} ر.س على ${nAcc} حساب بتاريخ اليوم؟\n(للتمارا/تابي: يُسجَّل المبلغ كاملاً؛ يمكنك تعديل العمولة لاحقاً من «تسجيل تحصيل».)`)) return;
      for (const key in byAcc) { const b = byAcc[key]; CR.col.push({ id: uid(), d: TODAY, key, name: b.name, m: TODAY.slice(0, 7), amt: r2(b.amt), fee: 0, note: 'تحصيل فواتير محدّدة: ' + b.ids.map(x => '#' + x).join('، ') }); }
      crSave(); S.sub.crSel = {}; toast('تم تسجيل تحصيل ' + inv.length + ' فاتورة'); render();
    });
    e('crPrintSel') && (e('crPrintSel').onclick = () => {
      const inv = selInv(); if (!inv.length) return toast('حدّد فواتير أولاً');
      const rows = inv.slice().sort((a, b) => (a.d + String(a.m).padStart(5, '0')) < (b.d + String(b.m).padStart(5, '0')) ? 1 : -1);
      S.tables['tCrSel'] = {
        title: 'فواتير آجلة محدّدة للتحصيل', sheet: 'فواتير آجلة', pg: 0, q: '', sort: null, rows, view: rows,
        cols: [
          { h: 'التاريخ والوقت', k: iv => iv.d + (iv.m >= 0 ? ' ' + crHM(iv.m) : '') },
          { h: 'رقم الفاتورة', k: 'id', t: 'int' },
          { h: 'الحساب / العميل', k: iv => iv.acctName + (iv.cust && iv.cust !== iv.acctName ? ' — ' + iv.cust : ''), wrap: 1 },
          { h: 'النوع', k: 'typeName' },
          { h: 'إجمالي الفاتورة', k: 'tot', t: 'money', sum: 1 },
          { h: 'المتبقي (آجل)', k: 'left', t: 'money', sum: 1 },
          { h: 'موعد التحصيل', k: iv => iv.due || '—' },
          { h: 'العمر (يوم)', k: 'age', t: 'int' }
        ]
      };
      if (typeof openPrint === 'function') openPrint('tCrSel'); else toast('الطباعة غير متاحة');
    });
    crSelInfo();
    // رسم شهري
    const ms = [...new Set(L.flatMap(o => [...o.inv, ...o.col].map(x => x.d.slice(0, 7))))].sort().slice(-12);
    chart('crCh', 'bar', { labels: ms.map(mName), datasets: [{ label: 'آجل جديد', data: ms.map(mm => sum(L, o => crMonth(o, mm).s - crMonth(o, mm).r)), backgroundColor: GOLD, borderRadius: 5 }, { label: 'المحصّل', data: ms.map(mm => sum(L, o => crMonth(o, mm).c)), backgroundColor: '#12805a', borderRadius: 5 }, { label: 'العمولات', data: ms.map(mm => sum(L, o => crMonth(o, mm).f)), backgroundColor: '#c0392b', borderRadius: 5 }, { type: 'line', label: 'رصيد الآجل آخر الشهر', data: ms.map(mm => sum(L, o => crMonth(o, mm).close)), borderColor: NAVY, backgroundColor: NAVY, tension: .3 }] }, {});
  }
};
function crStatement(o) {
  const t = crTypeName(o.cfg.type);
  return `<section class="card" id="crSt"><div class="dy-h"><h3 style="margin:0">كشف حساب: ${esc(o.name)}</h3><span class="tag t-info">${t}</span><span class="sp" style="flex:1"></span>${o.key !== '__cash' ? `<label class="mut small">يوم التحصيل الشهري <input type="number" min="1" max="31" style="width:64px" data-crday="${esc(o.key)}" value="${o.cfg.day}"></label>` : ''}</div>
    <div class="kpis">${kpi('إجمالي الآجل', fm(o.sales, 2))}${kpi('المرتجع', fm(o.rets, 2))}${kpi('المحصّل', fm(o.cols, 2), '', o.last ? 'آخر تحصيل ' + o.last : 'لا تحصيل بعد')}${kpi('العمولات', fm(o.fees, 2), '', o.cols ? pc(o.fees / (o.cols + o.fees)) : '')}${kpi('الرصيد المستحق', fm(o.bal, 2), o.late > .005 ? 'bad' : 'hl', o.late > .005 ? 'متأخر ' + fm(o.late, 2) : o.nextDue ? 'الموعد ' + o.nextDue : '')}</div>
    <div class="grid g2"><div><h4>الفواتير الآجلة</h4><div class="tw" style="max-height:380px"><table class="dy-t"><thead><tr><th>الفاتورة</th><th>التاريخ</th>${o.cfg.type === 'bnpl' ? '<th>العميل</th>' : ''}<th>الآجل</th><th>المتبقي</th><th>موعد التحصيل</th><th>العمر</th></tr></thead><tbody>${o.inv.slice().reverse().map(iv => `<tr><td class="n">${iv.id}</td><td class="n">${iv.d}</td>${o.cfg.type === 'bnpl' ? `<td>${esc(iv.cust || '—')}</td>` : ''}<td class="n">${fm(iv.amt, 2)}</td><td class="n ${iv.left > .005 ? '' : 'ok'}">${iv.left > .005 ? fm(iv.left, 2) : 'مسدّدة'}</td><td class="n ${iv.late ? 'neg' : ''}">${iv.due}</td><td class="n">${iv.age} يوم</td></tr>`).join('') || '<tr><td colspan="6" class="mut">—</td></tr>'}</tbody></table></div></div>
    <div><h4>التحصيل</h4><div class="tw" style="max-height:380px"><table class="dy-t"><thead><tr><th>التاريخ</th><th>عن شهر</th><th>المستلم</th><th>العمولة</th><th>المصدر</th><th></th></tr></thead><tbody>${o.col.slice().reverse().map(c => `<tr><td class="n">${c.d}</td><td>${c.m ? mName(c.m) : '—'}</td><td class="n ok">${fm(c.amt, 2)}</td><td class="n">${c.fee ? fm(c.fee, 2) : '—'}</td><td>${c.src === 'o' ? '<span class="tag t-info">أوريجا</span>' : '<span class="tag t-ok">يدوي</span>'}${c.note ? `<div class="mut small">${esc(c.note)}</div>` : ''}</td><td>${c.src === 'm' ? `<button class="sm link" data-crdel="${c.id}">حذف</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">لا يوجد تحصيل مسجّل</td></tr>'}</tbody></table></div></div></div></section>`;
}
function crExcel() {
  const L = S._cr, m = S.sub.crM;
  const periodDue = L.map(o => { const inv = o.inv.filter(iv => iv.left > 0.005 && iv.d >= S.from && iv.d <= S.to); return [o.name, crTypeName(o.cfg.type), inv.length, r2(sum(inv, iv => iv.left))]; }).filter(r => r[3] > 0.005).sort((a, b) => b[3] - a[3]);
  exportSheets(`الآجل والتحصيل ${m}.xlsx`, [
    { name: 'المستحق لكل عميل', title: `إجمالي المستحق لكل عميل — الفترة ${S.from} إلى ${S.to}`, subtitle: S.set.pharmacy || '', columns: [{ h: 'العميل / الحساب', t: 'text', w: 34 }, { h: 'النوع', t: 'text' }, { h: 'عدد الفواتير المستحقة', t: 'int', sum: 1 }, { h: 'إجمالي المستحق', t: 'money', sum: 1 }], rows: periodDue },
    { name: 'الحركة الشهرية', title: 'الآجل والتحصيل — ' + mName(m), subtitle: S.set.pharmacy || '', columns: [{ h: 'الحساب', t: 'text', w: 30 }, { h: 'النوع', t: 'text' }, { h: 'رصيد أول الشهر', t: 'money', sum: 1 }, { h: 'آجل الشهر', t: 'money', sum: 1 }, { h: 'مرتجع', t: 'money', sum: 1 }, { h: 'المحصّل', t: 'money', sum: 1 }, { h: 'عمولة/رسوم', t: 'money', sum: 1 }, { h: 'رصيد آخر الشهر', t: 'money', sum: 1 }, { h: 'موعد التحصيل', t: 'text' }],
      rows: L.map(o => { const x = crMonth(o, m); return [o.name, crTypeName(o.cfg.type), r2(x.open), r2(x.s), r2(x.r), r2(x.c), r2(x.f), r2(x.close), o.nextDue]; }).filter(r => r.slice(2, 8).some(v => Math.abs(v) > .005)) },
    { name: 'الفواتير الآجلة', title: 'الفواتير الآجلة والمتبقي', columns: [{ h: 'الحساب', t: 'text', w: 28 }, { h: 'الفاتورة', t: 'int' }, { h: 'التاريخ', t: 'date' }, { h: 'الآجل', t: 'money', sum: 1 }, { h: 'المتبقي', t: 'money', sum: 1 }, { h: 'موعد التحصيل', t: 'text' }, { h: 'العمر بالأيام', t: 'int' }],
      rows: L.flatMap(o => o.inv.map(iv => [o.name, iv.id, iv.d, r2(iv.amt), r2(iv.left), iv.due, iv.age])) },
    { name: 'التحصيل', title: 'سجل التحصيل', columns: [{ h: 'الحساب', t: 'text', w: 28 }, { h: 'التاريخ', t: 'date' }, { h: 'عن شهر', t: 'text' }, { h: 'المستلم', t: 'money', sum: 1 }, { h: 'العمولة', t: 'money', sum: 1 }, { h: 'المصدر', t: 'text' }, { h: 'ملاحظات', t: 'text', w: 36 }],
      rows: L.flatMap(o => o.col.map(c => [o.name, c.d, c.m || '', r2(c.amt), r2(c.fee), c.src === 'o' ? 'أوريجا' : 'يدوي', c.note || ''])) }
  ]);
}
/* تفصيل الآجل في اليومية */
function crDayBreak(sh) {
  const cash = crCashId(), m = {}, b = {};
  for (const h of sh) { const cr = h.tot - crPaid(h); if (cr <= 0.005) continue; if (crBnpl(h)) { const p = crProv(h); b[p] = (b[p] || 0) + cr; continue; } const n = h.aid === cash ? 'عميل نقدي (فروقات)' : h.acc; m[n] = (m[n] || 0) + cr; }
  const so = o => Object.entries(o).sort((x, y) => y[1] - x[1]);
  return { credit: so(m), bnpl: so(b), bnplTot: Object.values(b).reduce((a, v) => a + v, 0) };
}
