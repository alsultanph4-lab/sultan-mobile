'use strict';
/* PharmaDash — اليومية: المبيعات الحقيقية (مبيعات/مردود/صافي/نقدية/أقسام) + مبيعات وصفتي، طباعة 80مم أو A4 */

(function () {
  const i = NAV.findIndex(n => n[0] === 'grp' && n[1] === 'المبيعات');
  NAV.splice(i + 1, 0, ['daily', 'اليومية'], ['closings', 'سجل تقفيلات الأيام']);
  TIER_PAGES.basic.push('daily', 'closings');
})();

let DY = null; // { [date]: { card } } مبالغ الشبكة اليدوية من جهاز مدى
store.get('daily', {}).then(v => { DY = v || {}; if (S.page === 'daily' && S.D) render(); });

const DY_CATS = [
  ['med', 'الأدوية', /دواء|أدوي|ادوي|مكمل/],
  ['cos', 'التجميل والإكسسوار', /تجميل|إكسسوار|اكسسوار|عناية/],
  ['dia', 'الحفايض والورقيات', /حفا[يئ][ضظ]|ورقي|مناديل/],
  ['milk', 'الحليب والسيريلاك', /حليب|سيريلاك|سريلاك|أغذية أطفال/],
  ['sup', 'المستلزمات الطبية', /مستلزم|أجهزة طبي|اجهزة طبي/],
  ['oth', 'غير مصنف', null]
];
const dyCat = g => (DY_CATS.find(c => c[2] && c[2].test(g || '')) || DY_CATS[DY_CATS.length - 1])[0];
const hhmm = m => m >= 0 ? String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : '';
const r2 = v => Math.round((v || 0) * 100) / 100;
// يقبل رقماً أو جمعاً مثل 15560+871.81 (وأرقاماً عربية)
const dyNum = t => { t = String(t || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g, '.').replace(/\s/g, ''); if (!t) return null; if (!/^[-+]?\d*\.?\d+([+-]\d*\.?\d+)*$/.test(t)) return NaN; return (t.match(/[-+]?\d*\.?\d+/g) || []).reduce((a, b) => a + +b, 0); };
const DY_CARDS = [['mada', 'مدى', '#0a7d4f'], ['visa', 'فيزا', '#1a1f71'], ['master', 'ماستر كارد', '#eb001b']];
const DY_ACT = [['cash', 'الكاش الفعلي', '#12805a', '💵'], ['bank', 'التحويل البنكي', '#0e7490', '🏦'], ...DY_CARDS.map(([k, n, c]) => [k, n, c, '💳'])];
const DY_TOL = 1; // فرق مسموح (ريال) يُعتبر مطابقاً
// المبالغ الفعلية المسجّلة لليوم (null إذا لم يُسجَّل شيء)
function dyAct(ent) {
  if (!ent) return null; const has = DY_ACT.some(([k]) => ent[k] != null) || ent.card != null; if (!has) return null;
  const v = k => +ent[k] || 0, mada = ent.mada != null ? v('mada') : (ent.visa == null && ent.master == null ? v('card') : 0);
  return { cash: v('cash'), bank: v('bank'), mada, visa: v('visa'), master: v('master'), card: mada + v('visa') + v('master') };
}
const dyBankFee = a => a ? a.mada * 0.0065 * 1.15 + (a.visa + a.master) * 0.022 * 1.15 : 0;
const dyStTxt = P => P.st === 'ok' ? 'مطابق' : P.st === 'short' ? 'عجز' : P.st === 'over' ? 'زيادة' : P.st === 'part' ? 'غير مكتمل' : '';
const dyCardsTxt = P => P.act ? DY_CARDS.filter(([k]) => P.act[k]).map(([k, n]) => `${n} ${fm(P.act[k], 2)}`).join(' + ') : '';

function dyRange() {
  const D = S.D, mode = S.sub.dyM || 'day';
  if (mode === 'range') return { from: S.from, to: S.to, day: false };
  let d = S.sub.dyD; if (!d) d = TODAY <= D.maxD ? TODAY : D.maxD; S.sub.dyD = d;
  return { from: d, to: d, day: true };
}
function dyAgg(rows, isRet) {
  const o = { n: 0, gross: 0, dis: 0, net: 0, tax: 0, cost: 0 };
  for (const h of rows) { if (!h.gr && !h.tot && !h.lines.length) continue; o.n++; o.gross += h.gr; o.net += h.tot; o.tax += h.tax; o.cost += h.cost; }
  o.dis = o.gross - o.net; o.ex = o.net - o.tax; o.profit = o.ex - o.cost; o.pct = o.ex ? o.profit / o.ex : NaN;
  if (isRet) o.ret = 1;
  return o;
}
function dyCalc(R0, u0) {
  const D = S.D, R = R0 || dyRange(), u = u0 ?? (S.sub.dyU || '');
  const inR = h => h.d >= R.from && h.d <= R.to && (!u || h.u === u);
  const sh = D.SH.filter(h => !h.w && inR(h)), rh = D.RH.filter(h => !h.w && inR(h));
  const ws = D.SH.filter(h => h.w && inR(h)), wr = D.RH.filter(h => h.w && inR(h));
  const S1 = dyAgg(sh), R1 = dyAgg(rh, 1), N = {};
  for (const k of ['n', 'gross', 'dis', 'net', 'tax', 'cost', 'ex', 'profit']) N[k] = S1[k] - R1[k];
  N.n = S1.n; N.pct = N.ex ? N.profit / N.ex : NaN;
  // النقدية
  let paid = 0, credit = 0, cardO = 0, rCash = 0, rCredit = 0;
  for (const h of sh) { const p = h.inc == null ? h.tot : Math.min(Math.max(h.inc, 0), h.tot); paid += p; credit += Math.max(0, h.tot - p); cardO += Math.min(h.card || 0, p); }
  for (const h of rh) { const p = h.inc == null ? h.tot : Math.min(Math.max(h.inc, 0), h.tot); rCash += p; rCredit += h.tot - p; }
  const ent = R.day && DY && DY[R.from] ? DY[R.from] : null;
  const act = dyAct(ent);
  const collected = paid - rCash, cred = credit - rCredit;
  const brk = typeof crDayBreak === 'function' ? crDayBreak(sh) : { credit: [], bnpl: [], bnplTot: 0 };
  const pay = { expected: collected, bnpl: brk.bnplTot, credit: cred - brk.bnplTot, total: collected + cred, act, ent, cardO, rCash, crBy: brk.credit, bnBy: brk.bnpl };
  if (act) { pay.actTot = act.cash + act.bank + act.card; pay.diff = pay.actTot - collected; pay.st = ent.cash == null && ent.bank == null && !ent.closed ? 'part' : Math.abs(pay.diff) <= DY_TOL ? 'ok' : pay.diff < 0 ? 'short' : 'over'; }
  // الأقسام (صافي = أصناف المبيعات − أصناف المردود)
  const cat = {}; for (const [k, n] of DY_CATS) cat[k] = { k, n, net: 0, tax: 0, cost: 0, gs: new Set() };
  const addL = (l, sg) => { const p = D.P[l.p], c = cat[dyCat(p && p.gname)]; c.net += sg * l.tot; c.tax += sg * l.tax; c.cost += sg * l.cost; if (p && p.gname && p.gname !== 'غير مصنف') c.gs.add(p.gname); };
  for (const h of sh) for (const l of h.lines) addL(l, 1);
  for (const h of rh) for (const l of h.lines) addL(l, -1);
  const cats = DY_CATS.map(([k]) => cat[k]); const exT = sum(cats, c => c.net - c.tax);
  for (const c of cats) { c.ex = c.net - c.tax; c.profit = c.ex - c.cost; c.mg = c.ex ? c.profit / c.ex : NaN; c.share = exT ? c.ex / exT : NaN; c.gl = [...c.gs].join('، '); }
  const W = dyAgg(ws), WR = dyAgg(wr);
  W.zero = ws.filter(h => !h.tot).length;
  return { R, u, sh, rh, ws, wr, S: S1, Rt: R1, N, pay, cats, W, WR };
}

/* ---------- الصفحة ---------- */
const DY_ROWS = [
  ['n', 'عدد الفواتير', 'int'], ['gross', 'الإجمالي قبل الخصم', 'm'], ['dis', 'إجمالي الخصومات', 'm'], ['net', 'الإجمالي بعد الخصومات', 'm', 1],
  ['tax', 'إجمالي الضريبة', 'm'], ['cost', 'إجمالي التكلفة', 'm'], ['profit', 'إجمالي الربح', 'm', 1], ['pct', 'نسبة الربح', 'p']
];
const dyV = (v, t) => t === 'int' ? fm(v) : t === 'p' ? (fin(v) ? pc(v) : '—') : fm(v, 2);

PAGES.daily = {
  html() {
    const c = dyCalc(); S._dy = c;
    const users = [...new Set(S.D.SH.filter(h => h.d >= c.R.from && h.d <= c.R.to).map(h => h.u))].sort();
    const paper = dyPO().paper, d = c.R.from;
    const tb = `<div class="card dy-bar">
      <div class="tgl-grp"><button data-sub="dyM" data-v="day" class="${c.R.day ? 'on' : ''}">يوم واحد</button><button data-sub="dyM" data-v="range" class="${c.R.day ? '' : 'on'}">الفترة المحددة</button></div>
      ${c.R.day ? `<button class="ico-btn" id="dyPrev" title="اليوم السابق">❯</button><input type="date" id="dyDate" value="${d}" max="${S.D.maxD}"><button class="ico-btn" id="dyNext" title="اليوم التالي">❮</button><button class="sm" id="dyToday">اليوم</button>` : `<span class="mut">من ${S.from} إلى ${S.to} — غيّر الفترة من أعلى الصفحة</span>`}
      <label class="mut">الموظف <select id="dyU"><option value="">الكل</option>${users.map(x => `<option ${x === c.u ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <span class="sp"></span>
      <div class="tgl-grp" title="مقاس الورق">${DY_PAPERS.map(([k, n]) => `<button data-dyp="${k}" class="${paper === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <button class="pri" id="dyPrint">🖨 طباعة</button><button id="dyPdf">PDF</button><button id="dyXls">Excel</button>
    </div>`;
    const title = c.R.day ? `يومية ${d} — ${['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][pd(d).getDay()]}` : `يومية الفترة ${c.R.from} إلى ${c.R.to}`;
    const tr = (r) => `<tr class="${r[3] ? 'strong' : ''}"><td class="w">${r[1]}</td><td class="n">${dyV(c.S[r[0]], r[2])}</td><td class="n neg">${dyV(c.Rt[r[0]], r[2])}</td><td class="n net">${dyV(c.N[r[0]], r[2])}</td></tr>`;
    const P = c.pay, pmax = Math.max(1, Math.abs(P.expected) + Math.abs(P.bnpl) + Math.abs(P.credit));
    const pr = (l, v, col, ico) => `<div class="dy-pay"><div class="dy-pi" style="background:${col}">${ico}</div><div class="dy-pl"><span>${l}</span><b>${fm(v, 2)}</b><div class="pbar"><i style="width:${(Math.abs(v) / pmax * 100).toFixed(1)}%;background:${col}"></i></div></div></div>`;
    const cats = c.cats.map(x => `<tr><td class="w"><b>${x.n}</b>${x.k === 'oth' && x.gl ? `<div class="mut small">يشمل: ${esc(x.gl)}</div>` : ''}<div class="pbar dy-sb"><i style="width:${fin(x.share) ? Math.max(0, x.share * 100).toFixed(1) : 0}%"></i></div></td><td class="n">${fm(x.net, 2)}</td><td class="n">${fm(x.ex, 2)}</td><td class="n">${fm(x.cost, 2)}</td><td class="n ${x.profit < 0 ? 'neg' : ''}">${fm(x.profit, 2)}</td><td class="n">${fin(x.mg) ? pc(x.mg) : '—'}</td><td class="n"><b>${fin(x.share) ? pc(x.share) : '—'}</b></td></tr>`).join('');
    const W = c.W;
    const wk = (l, v, x = '') => `<div class="kpi"><span>${l}</span><b>${v}</b>${x ? `<i>${x}</i>` : ''}</div>`;
    return `${tb}
    <h2 class="dy-title">${title}${c.u ? ` — <span class="mut">${esc(c.u)}</span>` : ''}</h2>
    <div class="dy-grid">
      <section class="card dy-real">
        <div class="dy-h"><span class="dy-dot" style="background:var(--navy)"></span><h3>المبيعات الحقيقية</h3><span class="mut small">بدون وصفتي — الربح محسوب بعد استبعاد الضريبة</span></div>
        <div class="kpis dy-k">${wk('صافي المبيعات بعد الخصم', fm(c.N.net, 2), fm(c.N.n) + ' فاتورة')}${wk('صافي الربح', fm(c.N.profit, 2), fin(c.N.pct) ? 'هامش ' + pc(c.N.pct) : '')}${wk('الخصومات', fm(c.N.dis, 2))}${wk('المردود', fm(c.Rt.net, 2), fm(c.Rt.n) + ' فاتورة')}</div>
        <h4>أ. المبيعات — ب. مردود المبيعات — ج. الصافي</h4>
        <div class="tw"><table class="dy-t"><thead><tr><th></th><th>المبيعات</th><th>مردود المبيعات</th><th>الصافي</th></tr></thead><tbody>${DY_ROWS.map(tr).join('')}</tbody></table></div>
        <h4>د. النقدية حسب السيستم</h4>
        <div class="dy-pays dy-p3">${pr('المحصّل المتوقع <small class="mut">(كاش + تحويل + شبكة)</small>', P.expected, NAVY, '🧮')}${pr('تابي / تمارا' + (P.bnBy.length > 1 ? ` <small class="mut">(${P.bnBy.map(([n, v]) => n + ' ' + fm(v, 2)).join(' + ')})</small>` : ''), P.bnpl, '#7c5cc4', '🛍')}${pr('آجل', P.credit, GOLD, '🧾')}</div>
        ${P.crBy.length ? `<div class="dy-crby"><span class="mut small">تفصيل الآجل:</span>${P.crBy.map(([n, v]) => `<span class="dy-chip">${esc(n)} <b>${fm(v, 2)}</b></span>`).join('')}<a href="#" data-page="credit" class="small">متابعة التحصيل ←</a></div>` : ''}
        <div class="dy-tot">صافي المبيعات بعد الخصم <b>${fm(P.total, 2)}</b> = المحصّل المتوقع ${fm(P.expected, 2)} + تابي/تمارا ${fm(P.bnpl, 2)} + آجل ${fm(P.credit, 2)}</div>
        <h4>هـ. تقفيل اليوم — المبالغ الفعلية</h4>
        ${c.R.day ? dyCloseHtml(c) : '<div class="note">لتسجيل التقفيل اختر «يوم واحد». ولمراجعة كل الأيام افتح تبويب <a href="#" data-page="closings">سجل التقفيلات</a>.</div>'}
        <h4>تفصيل صافي المبيعات حسب القسم</h4>
        <div class="tw"><table class="dy-t"><thead><tr><th>القسم</th><th>المبيعات</th><th>بدون ضريبة</th><th>التكلفة</th><th>هامش الربح</th><th>نسبة الهامش</th><th>من الإيراد</th></tr></thead><tbody>${cats}</tbody>
        <tfoot><tr><td>الإجمالي</td><td class="n">${fm(sum(c.cats, x => x.net), 2)}</td><td class="n">${fm(sum(c.cats, x => x.ex), 2)}</td><td class="n">${fm(sum(c.cats, x => x.cost), 2)}</td><td class="n">${fm(sum(c.cats, x => x.profit), 2)}</td><td class="n">${fin(c.N.pct) ? pc(c.N.pct) : '—'}</td><td class="n">100%</td></tr></tfoot></table></div>
      </section>
      <section class="card dy-was">
        <div class="dy-h"><span class="dy-dot" style="background:#7c5cc4"></span><h3>مبيعات وصفتي</h3></div>
        <div class="dy-wk">${wk('عدد الفواتير', fm(W.n), W.zero ? `+ ${fm(W.zero)} فاتورة بقيمة صفر` : '')}${wk('إجمالي المبيعات', fm(W.net, 2))}${wk('الضريبة', fm(W.tax, 2))}${wk('إجمالي التكلفة', fm(W.cost, 2))}${wk('الربح بدون ضريبة', fm(W.profit, 2), fin(W.pct) ? 'هامش ' + pc(W.pct) : '')}${c.WR.n ? wk('مردود وصفتي', fm(c.WR.net, 2), fm(c.WR.n) + ' فاتورة') : ''}</div>
        <h4>تصدير فواتير وصفتي</h4>
        <div class="dy-exp">
          <div><b>إجماليات كل فاتورة</b><button class="pri" data-dyw="tot-pv">👁 معاينة</button><button data-dyw="tot-pdf">PDF</button><button data-dyw="tot-xls">Excel</button></div>
          <div><b>أصناف كل فاتورة</b><button class="pri" data-dyw="itm-pv">👁 معاينة</button><button data-dyw="itm-pdf">PDF</button><button data-dyw="itm-xls">Excel</button></div>
        </div>
        <div class="tw" style="max-height:420px"><table class="dy-t"><thead><tr><th>الفاتورة</th><th>الوقت</th><th>أصناف</th><th>الإجمالي</th><th>الضريبة</th><th>التكلفة</th></tr></thead><tbody>${c.ws.filter(h => h.tot).sort((a, b) => a.d === b.d ? b.id - a.id : a.d < b.d ? 1 : -1).slice(0, 300).map(h => `<tr><td class="n">${h.id}</td><td class="n">${c.R.day ? hhmm(h.m) : h.d}</td><td class="n">${h.lines.length}</td><td class="n">${fm(h.tot, 2)}</td><td class="n">${fm(h.tax, 2)}</td><td class="n">${fm(h.cost, 2)}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">لا توجد فواتير وصفتي</td></tr>'}</tbody></table></div>
      </section>
    </div>`;
  },
  after() {
    const D = S.D;
    const setD = d => { S.sub.dyD = d < D.minD ? D.minD : d > D.maxD ? D.maxD : d; render(); };
    const e = id => document.getElementById(id);
    if (e('dyDate')) e('dyDate').onchange = ev => ev.target.value && setD(ev.target.value);
    if (e('dyPrev')) e('dyPrev').onclick = () => setD(addD(S.sub.dyD, -1));
    if (e('dyNext')) e('dyNext').onclick = () => setD(addD(S.sub.dyD, 1));
    if (e('dyToday')) e('dyToday').onclick = () => setD(TODAY);
    e('dyU').onchange = ev => { S.sub.dyU = ev.target.value; render(); };
    document.querySelectorAll('[data-dyp]').forEach(b => b.onclick = () => { dyPO().paper = b.dataset.dyp; window.api.setSettings(S.set); render(); });
    e('dyPrint').onclick = () => dyPrint();
    e('dyPdf').onclick = () => dyPdf();
    e('dyXls').onclick = () => dyExcel();
    document.querySelectorAll('[data-dyc]').forEach(inp => inp.onchange = () => {
      const v = dyNum(inp.value); if (Number.isNaN(v)) { inp.classList.add('bad'); return toast('اكتب رقماً أو جمعاً مثل 15560+871.81'); }
      DY ||= {}; const d = S.sub.dyD, o = { ...(DY[d] || {}) }; if (o.card != null && o.mada == null) { o.mada = o.card; } delete o.card;
      if (v == null) delete o[inp.dataset.dyc]; else o[inp.dataset.dyc] = r2(v);
      if (DY_ACT.some(([k]) => o[k] != null) || o.note) DY[d] = { ...o, at: new Date().toISOString() }; else delete DY[d];
      if (DY[d] && DY[d].closed) DY[d].snap = dySnap(dyCalc({ from: d, to: d, day: true }, ''));
      store.set('daily', DY); const k = inp.dataset.dyc; render();
      setTimeout(() => { const n = document.querySelector(`[data-dyc="${k}"]`); n && n.closest('.dy-cin').classList.add('saved'); }, 30);
    });
    if (e('dyNote')) e('dyNote').onchange = ev => { DY ||= {}; const d = S.sub.dyD; DY[d] = { ...(DY[d] || {}), note: ev.target.value.trim() }; store.set('daily', DY); toast('حُفظت الملاحظة'); };
    if (e('dyClose')) e('dyClose').onclick = () => { const d = S.sub.dyD, c2 = dyCalc({ from: d, to: d, day: true }, ''); if (!c2.pay.act) return toast('أدخل المبالغ الفعلية أولاً'); DY[d] = { ...DY[d], closed: new Date().toISOString(), snap: dySnap(c2) }; store.set('daily', DY); toast(`تم اعتماد تقفيل ${d} — ${dyStTxt(c2.pay)}${c2.pay.st !== 'ok' ? ' ' + fm(Math.abs(c2.pay.diff), 2) : ''}`); render(); };
    if (e('dyOpen')) e('dyOpen').onclick = () => { const d = S.sub.dyD; if (!confirm('إلغاء اعتماد تقفيل هذا اليوم؟')) return; delete DY[d].closed; delete DY[d].snap; store.set('daily', DY); render(); };
    if (e('dyCardX')) e('dyCardX').onclick = () => { if (!confirm('مسح كل المبالغ الفعلية المسجلة لهذا اليوم؟')) return; delete DY[S.sub.dyD]; store.set('daily', DY); render(); };
    document.querySelectorAll('[data-dyw]').forEach(b => b.onclick = () => { const [k, f] = b.dataset.dyw.split('-'); f === 'xls' ? dyWasXls(k) : f === 'pv' ? dyWasPrev(k) : dyWasPdf(k); });
  }
};

/* ---------- تقفيل اليوم ---------- */
const dySnap = c => ({ net: r2(c.N.net), exp: r2(c.pay.expected), bnpl: r2(c.pay.bnpl), credit: r2(c.pay.credit), act: c.pay.actTot != null ? r2(c.pay.actTot) : null, diff: c.pay.diff != null ? r2(c.pay.diff) : null });
function dyCloseHtml(c) {
  const P = c.pay, A = P.act || {}, ent = P.ent || {}, cl = !!ent.closed;
  const st = P.act ? P.st : '', col = st === 'ok' ? '#12805a' : st === 'short' ? '#c0392b' : st === 'over' ? '#b7791f' : '#8a94a6';
  const lbl = st === 'short' ? 'عجز' : st === 'over' ? 'زيادة' : st === 'ok' ? 'مطابق ✔' : st === 'part' ? 'غير مكتمل' : 'الفرق';
  return `<div class="dy-man dy-close ${cl ? 'is-closed' : ''}"><div class="dy-mh"><b>سجّل المبالغ الموجودة فعلاً في الدرج والبنك وأجهزة الدفع</b><span>${cl ? `<span class="tag t-ok">✔ مُعتمد ${new Date(ent.closed).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span> <button class="sm link" id="dyOpen">إلغاء الاعتماد</button>` : ''}${P.act ? ' <button class="sm" id="dyCardX">مسح</button>' : ''}</span></div>
    <div class="dy-cards dy-c5">${DY_ACT.map(([k, n, col2, ic]) => `<label class="dy-cin" style="--c:${col2}"><span>${ic} ${n}</span><input type="text" inputmode="decimal" data-dyc="${k}" placeholder="0.00" value="${ent[k] != null ? r2(ent[k]) : (k === 'mada' && ent.card != null && ent.mada == null ? r2(ent.card) : '')}" title="يمكنك كتابة جمع مثل 15560+871.81"></label>`).join('')}</div>
    <div class="dy-cmp"><div><span>المتوقع من السيستم</span><b>${fm(P.expected, 2)}</b><i>صافي ${fm(P.total, 2)} − تابي/تمارا ${fm(P.bnpl, 2)} − آجل ${fm(P.credit, 2)}</i></div>
      <div><span>إجمالي الفعلي</span><b>${P.act ? fm(P.actTot, 2) : '—'}</b><i>${P.act ? `كاش ${fm(A.cash, 2)} + تحويل ${fm(A.bank, 2)} + شبكة ${fm(A.card, 2)}` : 'لم تُسجَّل مبالغ بعد'}</i></div>
      <div class="dy-diff" style="--c:${col}"><span>${lbl}</span><b>${P.act ? fm(Math.abs(P.diff), 2) : '—'}</b><i>${st === 'part' ? 'سجّل الكاش الفعلي والتحويل لإكمال التقفيل' : st === 'ok' ? `فرق أقل من ${DY_TOL} ريال` : P.act ? (P.diff < 0 ? 'الفعلي أقل من السيستم' : 'الفعلي أكثر من السيستم') : 'أدخل المبالغ الفعلية'}</i></div></div>
    <div class="dy-cfoot"><label>ملاحظة التقفيل<input type="text" id="dyNote" value="${esc(ent.note || '')}" placeholder="مثال: فاتورة لم تُسجَّل، صرف من الدرج…"></label>${P.act && A.card ? `<span class="mut small">عمولة البنك التقديرية: ${fm(dyBankFee(A), 2)} ر.س</span>` : ''}${cl ? '' : `<button class="pri" id="dyClose" ${P.act ? '' : 'disabled'}>✔ اعتماد تقفيل اليوم</button>`}</div>
  </div>`;
}

/* ---------- سجل تقفيلات الأيام ---------- */
const DY_WD = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
function dyClosings() {
  const D = S.D, days = new Set();
  for (const h of D.SH) if (!h.w && h.d >= S.from && h.d <= S.to) days.add(h.d);
  for (const d of Object.keys(DY || {})) if (d >= S.from && d <= S.to) days.add(d);
  return [...days].sort().reverse().map(d => {
    const c = dyCalc({ from: d, to: d, day: true }, ''), P = c.pay, A = P.act, ent = P.ent || {};
    return { d, wd: DY_WD[pd(d).getDay()], net: c.N.net, n: c.N.n, bnpl: P.bnpl, credit: P.credit, exp: P.expected, cash: A ? A.cash : null, bank: A ? A.bank : null, mada: A ? A.mada : null, visa: A ? A.visa : null, master: A ? A.master : null, card: A ? A.card : null, act: A ? P.actTot : null, diff: A ? P.diff : null, st: A ? P.st : 'none', closed: !!ent.closed, note: ent.note || '', fee: dyBankFee(A) };
  });
}
PAGES.closings = {
  html() {
    if (!DY) return '<div class="card mut">جارٍ التحميل…</div>';
    const L = dyClosings(); S._cl = L;
    const E = L.filter(r => r.st !== 'none' && r.st !== 'part'), part = L.filter(r => r.st === 'part'), short = E.filter(r => r.st === 'short'), over = E.filter(r => r.st === 'over'), ok = E.filter(r => r.st === 'ok');
    const f = S.sub.clF || 'all', V = f === 'all' ? L : L.filter(r => r.st === f);
    const tab = (k, n, cnt) => `<button data-sub="clF" data-v="${k}" class="${f === k ? 'on' : ''}">${n} <em>${cnt}</em></button>`;
    return `<div class="kpis">${kpi('أيام مُقفلة', fm(E.length) + ' / ' + fm(L.length), E.length < L.length ? 'warn' : 'ok', L.length - E.length ? (L.length - E.length) + ' يوم بدون تقفيل كامل' : 'كل الأيام مسجّلة')}${kpi('إجمالي العجز', fm(-sum(short, r => r.diff), 2), short.length ? 'bad' : '', short.length + ' يوم')}${kpi('إجمالي الزيادة', fm(sum(over, r => r.diff), 2), over.length ? 'warn' : '', over.length + ' يوم')}${kpi('صافي الفرق', fm(sum(E, r => r.diff), 2), Math.abs(sum(E, r => r.diff)) > DY_TOL ? (sum(E, r => r.diff) < 0 ? 'bad' : 'warn') : 'ok')}${kpi('أيام مطابقة', E.length ? pc(ok.length / E.length) : '—', '', ok.length + ' يوم')}${kpi('عمولات البنك التقديرية', fm(sum(E, r => r.fee), 2), '', 'مدى 0.65% وفيزا/ماستر 2.2% + الضريبة')}</div>
      <div class="al-tabs">${tab('all', 'كل الأيام', L.length)}${tab('short', '🔴 عجز', short.length)}${tab('over', '🟠 زيادة', over.length)}${tab('ok', '🟢 مطابق', ok.length)}${part.length ? tab('part', '🟡 غير مكتمل', part.length) : ''}${tab('none', '⚪ بدون تقفيل', L.filter(r => r.st === 'none').length)}</div>
      <div class="grid g2">${card('العجز والزيادة يومياً', cv('clD', 'tall'))}${card('توزيع التحصيل الفعلي', cv('clM', 'tall'))}</div>
      ${card('قائمة الأيام', table('tCl', { title: 'سجل تقفيلات الأيام', sheet: 'التقفيلات', rows: V, sort: { k: 'التاريخ', dir: -1 }, cols: [
        { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'اليوم', k: 'wd' }, { h: 'صافي المبيعات', k: 'net', t: 'money', sum: 1 }, { h: 'تابي/تمارا', k: 'bnpl', t: 'money', sum: 1 }, { h: 'آجل', k: 'credit', t: 'money', sum: 1 }, { h: 'المتوقع', k: 'exp', t: 'money', sum: 1 },
        { h: 'كاش', k: 'cash', t: 'money', sum: 1 }, { h: 'تحويل بنكي', k: 'bank', t: 'money', sum: 1 }, { h: 'مدى', k: 'mada', t: 'money', sum: 1 }, { h: 'فيزا', k: 'visa', t: 'money', sum: 1 }, { h: 'ماستر كارد', k: 'master', t: 'money', sum: 1 }, { h: 'إجمالي الفعلي', k: 'act', t: 'money', sum: 1 },
        { h: 'الفرق', k: r => r.st === 'part' ? null : r.diff, t: 'money', sum: 1, html: r => r.diff == null || r.st === 'part' ? '—' : `<b style="color:${r.st === 'short' ? '#c0392b' : r.st === 'over' ? '#b7791f' : '#12805a'}">${fm(r.diff, 2)}</b>` },
        { h: 'الحالة', k: r => r.st === 'none' ? 'بدون تقفيل' : r.st === 'part' ? 'غير مكتمل' : (r.st === 'ok' ? 'مطابق' : r.st === 'short' ? 'عجز' : 'زيادة') + (r.closed ? ' — معتمد' : ''), html: r => r.st === 'none' ? '<span class="tag">بدون تقفيل</span>' : r.st === 'part' ? '<span class="tag t-warn">غير مكتمل</span>' : `<span class="tag ${r.st === 'short' ? 't-bad' : r.st === 'over' ? 't-warn' : 't-ok'}">${r.st === 'ok' ? 'مطابق' : r.st === 'short' ? 'عجز' : 'زيادة'}</span>${r.closed ? ' <span class="tag t-info">معتمد</span>' : ''}` },
        { h: 'ملاحظة', k: 'note', wrap: 1 }, { h: '', k: () => '', html: r => `<button class="sm" data-cld="${r.d}">${r.st === 'none' ? 'تسجيل' : 'فتح'}</button>` }] }))}`;
  },
  after() {
    if (!DY) return; const L = (S._cl || []).slice().reverse(), E = L.filter(r => r.st !== 'none');
    chart('clD', 'bar', { labels: L.map(r => r.d.slice(5)), datasets: [{ label: 'الفرق (عجز/زيادة)', data: L.map(r => r.diff == null || r.st === 'part' ? null : r2(r.diff)), backgroundColor: L.map(r => r.st === 'short' ? '#c0392b' : r.st === 'over' ? '#d68b00' : '#12805a'), borderRadius: 5 }] }, { plugins: { legend: { display: false } } });
    chart('clM', 'doughnut', { labels: DY_ACT.map(x => x[1]), datasets: [{ data: DY_ACT.map(([k]) => r2(sum(E, r => r[k] || 0))), backgroundColor: DY_ACT.map(x => x[2]), borderWidth: 2 }] }, { cutout: '62%' });
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-cld]'); if (!b) return; S.sub.dyD = b.dataset.cld; S.sub.dyM = 'day'; go('daily'); setTimeout(() => { const x = document.querySelector('.dy-close'); x && x.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 200); });

/* ---------- مستند الطباعة ---------- */
const DY_SEC = [['logo', 'الشعار'], ['stamp', 'تاريخ ووقت الطباعة'], ['sales', 'أ. المبيعات'], ['ret', 'ب. مردود المبيعات'], ['net', 'ج. الصافي'], ['cash', 'د. النقدية'], ['cats', 'تفصيل الأقسام'], ['was', 'مبيعات وصفتي'], ['sig', 'خانات التوقيع']];
const DY_PAPERS = [['80', 'حراري 80مم'], ['58', 'حراري 58مم'], ['A4', 'A4'], ['A5', 'A5']];
function dyPO() {
  const o = S.set.dyPrint ||= {};
  o.paper ||= S.set.dyPaper || '80'; o.sec ||= {}; for (const [k] of DY_SEC) if (o.sec[k] == null) o.sec[k] = true;
  o.fs ??= 100; o.copies ||= 1; o.mg ??= 'n'; o.mgC ||= { s: 6, v: 6 }; o.land ??= false; o.bw ??= false; o.printer ??= ''; o.note ??= '';
  return o;
}
const DY_MG = { th: { t: { s: 3, v: 3 }, n: { s: 5, v: 5 }, w: { s: 8, v: 8 } }, pg: { t: { s: 8, v: 8 }, n: { s: 15, v: 15 }, w: { s: 25, v: 22 } } };
const dyMargins = (o, th) => o.mg === 'c' ? { s: Math.max(0, Math.min(40, +o.mgC.s || 0)), v: Math.max(0, Math.min(40, +o.mgC.v || 0)) } : DY_MG[th ? 'th' : 'pg'][o.mg] || DY_MG[th ? 'th' : 'pg'].n;
function dyDoc(paper, o = dyPO(), pv = false) {
  const c = S._dy || dyCalc(), s = S.set, th = paper === '80' || paper === '58', W = c.W, P = c.pay, X = o.sec;
  const M = dyMargins(o, th), wmm = paper === '58' ? 58 : 80, z = Math.max(.6, Math.min(1.6, (o.fs || 100) / 100)) * (paper === '58' ? .82 : 1);
  const per = c.R.day ? `<span dir="ltr">${c.R.from}</span> (${['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][pd(c.R.from).getDay()]})` : `<span dir="ltr">${c.R.from}</span> إلى <span dir="ltr">${c.R.to}</span>`;
  const kv = (l, v, st) => `<tr${st ? ' class="st"' : ''}><td>${l}</td><td class="n">${v}</td></tr>`;
  const block = (t, ob) => `<h3>${t}</h3><table class="kv">${DY_ROWS.map(r => kv(r[1], dyV(ob[r[0]], r[2]), r[3])).join('')}</table>`;
  const pri = o.bw ? '#000' : (s.primary || NAVY), wcol = o.bw ? '#000' : '#7c5cc4';
  const css = `<base href="%BASE%"><style>
  @font-face{font-family:Cairo;font-weight:400;src:url(vendor/fonts/cairo-arabic-400-normal.woff2)}@font-face{font-family:Cairo;font-weight:700;src:url(vendor/fonts/cairo-arabic-700-normal.woff2)}@font-face{font-family:Cairo;font-weight:900;src:url(vendor/fonts/cairo-arabic-900-normal.woff2)}
  @font-face{font-family:CairoL;font-weight:400;src:url(vendor/fonts/cairo-latin-400-normal.woff2)}@font-face{font-family:CairoL;font-weight:700;src:url(vendor/fonts/cairo-latin-700-normal.woff2)}
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{background:#fff}body{margin:0;font-family:CairoL,Cairo,Tahoma,sans-serif;color:#000;direction:rtl}
  .n{text-align:left;direction:ltr;font-variant-numeric:tabular-nums;white-space:nowrap}.note{margin:6px 0;padding:4px 6px;border:1px dashed #000;font-size:.92em}
  ${th ? `@page{size:${wmm}mm auto;margin:0}body{width:${wmm}mm}.z{zoom:${z};width:calc(${Math.max(30, wmm - 2 * M.s)}mm / ${z});margin:calc(${M.v}mm / ${z}) calc(${M.s}mm / ${z}) calc(${M.v + 8}mm / ${z});font-size:11.5px;line-height:1.45}
  .hd{text-align:center;border-bottom:1.5px dashed #000;padding-bottom:5px;margin-bottom:4px}.hd img{max-width:34mm;max-height:16mm}.hd h1{font-size:16px;margin:2px 0;font-weight:900}.hd div{font-size:11px}
  h2{font-size:14px;text-align:center;margin:7px 0 2px;padding:3px;background:#000;color:#fff;border-radius:3px}h3{font-size:12.5px;margin:7px 0 2px;border-bottom:1px solid #000;font-weight:900}
  table{width:100%;border-collapse:collapse}td,th{padding:1px 0;vertical-align:top}.kv td:first-child{width:58%}tr.st td{font-weight:900;border-top:1px dotted #000}
  .ct td{font-size:10.5px}.ct td.nm{font-weight:700;padding-top:3px}
  .ft{text-align:center;border-top:1.5px dashed #000;margin-top:8px;padding-top:4px;font-size:10px}.sig{display:flex;justify-content:space-between;margin-top:14px;font-size:10.5px}.sig span{border-top:1px solid #000;padding-top:2px;width:44%;text-align:center}` :
  `@page{size:${paper}${o.land ? ' landscape' : ''};margin:0}${pv ? `body{padding:${M.v}mm ${M.s}mm}` : ''}.z{zoom:${z};font-size:12px;line-height:1.5}.hd{display:flex;align-items:center;gap:14px;border-bottom:3px solid ${pri};padding-bottom:8px;margin-bottom:10px}.hd img{max-height:60px;max-width:120px}.hd h1{margin:0;font-size:21px;color:${pri}}.hd div{color:#444}
  h2{font-size:16px;margin:12px 0 6px;padding:6px 10px;border-radius:8px;color:#fff;background:${pri}}h2.w{background:${wcol}}h3{font-size:13.5px;margin:10px 0 4px;color:${pri}}
  table{width:100%;border-collapse:collapse}th{background:${o.bw ? '#eee' : '#eef3fa'};font-size:11.5px;padding:5px 6px;border:1px solid #d5deea}td{padding:4px 6px;border:1px solid #e3e9f2}tr.st td{font-weight:800;background:#f6f8fc}td.neg{color:${o.bw ? '#000' : '#b42318'}}td.net{font-weight:700}
  .row{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.box{border:1px solid #d5deea;border-radius:8px;padding:6px 10px;page-break-inside:avoid}.box span{display:block;color:#555;font-size:11px}.box b{font-size:16px}table,tr{page-break-inside:avoid}
  .ft{margin-top:14px;color:#666;font-size:10.5px;text-align:center}.sig{display:flex;justify-content:space-around;margin-top:30px}.sig span{border-top:1px solid #000;padding-top:4px;width:30%;text-align:center}`}
  </style>`;
  const hd = `<div class="hd">${X.logo && s.logo ? `<img src="${esc(s.logo)}">` : ''}<div><h1>${esc(s.pharmacy || 'الصيدلية')}</h1><div>اليومية — ${per}${c.u ? ' — ' + esc(c.u) : ''}</div>${X.stamp ? `<div>طُبعت <span dir="ltr">${new Date().toLocaleString('en-GB', { hour12: false }).slice(0, 17)}</span></div>` : ''}</div></div>${o.note ? `<div class="note">${esc(o.note)}</div>` : ''}`;
  const catRows = th
    ? c.cats.map(x => `<tr><td class="nm" colspan="2">${x.n} <span style="font-weight:400">(${fin(x.share) ? pc(x.share) : '—'} من الإيراد)</span></td></tr><tr><td>مبيعات ${fm(x.net, 2)}</td><td class="n">تكلفة ${fm(x.cost, 2)}</td></tr><tr><td>هامش ${fm(x.profit, 2)}</td><td class="n">${fin(x.mg) ? pc(x.mg) : '—'}</td></tr>`).join('')
    : c.cats.map(x => `<tr><td><b>${x.n}</b>${x.k === 'oth' && x.gl ? `<div style="font-size:10px;color:#666">يشمل: ${esc(x.gl)}</div>` : ''}</td><td class="n">${fm(x.net, 2)}</td><td class="n">${fm(x.ex, 2)}</td><td class="n">${fm(x.cost, 2)}</td><td class="n">${fm(x.profit, 2)}</td><td class="n">${fin(x.mg) ? pc(x.mg) : '—'}</td><td class="n">${fin(x.share) ? pc(x.share) : '—'}</td></tr>`).join('');
  const A = P.act;
  const payT = `<table class="kv">${kv('المحصّل المتوقع', fm(P.expected, 2))}${kv('تابي / تمارا', fm(P.bnpl, 2))}${P.bnBy.length > 1 ? P.bnBy.map(([n, v]) => kv('&nbsp;&nbsp;— ' + n, fm(v, 2))).join('') : ''}${kv('آجل', fm(P.credit, 2))}${P.crBy.map(([n, v]) => kv('&nbsp;&nbsp;— ' + esc(n), fm(v, 2))).join('')}${kv('صافي المبيعات', fm(P.total, 2), 1)}</table>
    ${A ? `<h3>هـ. التقفيل الفعلي</h3><table class="kv">${DY_ACT.map(([k, n]) => kv(n, fm(A[k], 2))).join('')}${kv('إجمالي الفعلي', fm(P.actTot, 2), 1)}${kv('المتوقع من السيستم', fm(P.expected, 2))}${kv(P.st === 'ok' ? 'الفرق (مطابق)' : P.st === 'short' ? 'العجز' : 'الزيادة', fm(Math.abs(P.diff), 2), 1)}</table>` : ''}`;
  const wasT = `<table class="kv">${kv('عدد الفواتير', fm(W.n))}${kv('إجمالي المبيعات', fm(W.net, 2), 1)}${kv('الضريبة', fm(W.tax, 2))}${kv('إجمالي التكلفة', fm(W.cost, 2))}${kv('الربح بدون ضريبة', fm(W.profit, 2))}${c.WR.n ? kv('مردود وصفتي', fm(c.WR.net, 2)) : ''}</table>`;
  const anyReal = X.sales || X.ret || X.net || X.cash || X.cats;
  let body;
  if (th) {
    body = `${hd}${anyReal ? '<h2>المبيعات الحقيقية</h2>' : ''}${X.sales ? block('أ. المبيعات', c.S) : ''}${X.ret ? block('ب. مردود المبيعات', c.Rt) : ''}${X.net ? block('ج. الصافي', c.N) : ''}
      ${X.cash ? `<h3>د. النقدية</h3>${payT}` : ''}${X.cats ? `<h3>تفصيل صافي المبيعات</h3><table class="ct">${catRows}</table>` : ''}
      ${X.was ? `<h2>مبيعات وصفتي</h2>${wasT}` : ''}
      ${X.sig ? '<div class="sig"><span>الصيدلي</span><span>المدير</span></div>' : ''}<div class="ft">${esc(s.pharmacy || '')} — PharmaDash</div>`;
  } else {
    const cols = [[X.sales, 'المبيعات', c.S, ''], [X.ret, 'مردود المبيعات', c.Rt, 'neg'], [X.net, 'الصافي', c.N, 'net']].filter(x => x[0]);
    const tr = r => `<tr${r[3] ? ' class="st"' : ''}><td>${r[1]}</td>${cols.map(k => `<td class="n ${k[3]}">${dyV(k[2][r[0]], r[2])}</td>`).join('')}</tr>`;
    const lbl = cols.map(k => ({ 'المبيعات': 'أ. المبيعات', 'مردود المبيعات': 'ب. مردود المبيعات', 'الصافي': 'ج. الصافي' })[k[1]]).join(' — ');
    body = `${hd}${anyReal ? '<h2>المبيعات الحقيقية</h2>' : ''}
      ${cols.length ? `<h3>${lbl}</h3><table><thead><tr><th></th>${cols.map(k => `<th>${k[1]}</th>`).join('')}</tr></thead><tbody>${DY_ROWS.map(tr).join('')}</tbody></table>` : ''}
      ${X.cash ? `<h3>د. النقدية حسب السيستم</h3><div class="row"><div class="box"><span>المحصّل المتوقع</span><b>${fm(P.expected, 2)}</b></div><div class="box"><span>تابي / تمارا</span><b>${fm(P.bnpl, 2)}</b></div><div class="box"><span>آجل</span><b>${fm(P.credit, 2)}</b>${P.crBy.length ? `<div style="font-size:10.5px;color:#555">${P.crBy.map(([n, v]) => esc(n) + ' ' + fm(v, 2)).join(' — ')}</div>` : ''}</div></div>
      ${A ? `<h3>هـ. التقفيل الفعلي</h3><table><thead><tr>${DY_ACT.map(([, n]) => `<th>${n}</th>`).join('')}<th>إجمالي الفعلي</th><th>المتوقع</th><th>${P.st === 'ok' ? 'مطابق' : P.st === 'short' ? 'العجز' : 'الزيادة'}</th></tr></thead><tbody><tr>${DY_ACT.map(([k]) => `<td class="n">${fm(A[k], 2)}</td>`).join('')}<td class="n"><b>${fm(P.actTot, 2)}</b></td><td class="n">${fm(P.expected, 2)}</td><td class="n" style="font-weight:800;color:${o.bw ? '#000' : P.st === 'short' ? '#b42318' : P.st === 'over' ? '#b7791f' : '#12805a'}">${fm(Math.abs(P.diff), 2)}</td></tr></tbody></table>${P.ent && P.ent.note ? `<div style="font-size:11px;margin-top:4px">ملاحظة: ${esc(P.ent.note)}</div>` : ''}` : ''}` : ''}
      ${X.cats ? `<h3>تفصيل صافي المبيعات حسب القسم</h3><table><thead><tr><th>القسم</th><th>المبيعات</th><th>بدون ضريبة</th><th>التكلفة</th><th>هامش الربح</th><th>نسبة الهامش</th><th>من الإيراد</th></tr></thead><tbody>${catRows}</tbody></table>` : ''}
      ${X.was ? `<h2 class="w">مبيعات وصفتي</h2><div class="row"><div class="box"><span>عدد الفواتير</span><b>${fm(W.n)}</b></div><div class="box"><span>إجمالي المبيعات</span><b>${fm(W.net, 2)}</b></div><div class="box"><span>الضريبة</span><b>${fm(W.tax, 2)}</b></div><div class="box"><span>إجمالي التكلفة</span><b>${fm(W.cost, 2)}</b></div><div class="box"><span>الربح بدون ضريبة</span><b>${fm(W.profit, 2)}</b></div>${c.WR.n ? `<div class="box"><span>مردود وصفتي</span><b>${fm(c.WR.net, 2)}</b></div>` : ''}</div>` : ''}
      ${X.sig ? '<div class="sig"><span>الصيدلي المناوب</span><span>المحاسب</span><span>المدير</span></div>' : ''}<div class="ft">الأرباح محسوبة بعد استبعاد ضريبة القيمة المضافة — ${esc(s.pharmacy || '')} — PharmaDash</div>`;
  }
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}</head><body><div class="z">${body}</div></body></html>`;
}
const dyName = ext => `اليومية ${S._dy.R.day ? S._dy.R.from : S._dy.R.from + ' إلى ' + S._dy.R.to}${S._dy.u ? ' ' + S._dy.u : ''}.${ext}`;
const dyBase = () => location.href.replace(/[^/]*$/, '');

/* ---------- نافذة معاينة الطباعة وخياراتها ---------- */
let _dyPrinters = null;
async function dyPrint() {
  const o = dyPO();
  if (!_dyPrinters && window.api.printers) _dyPrinters = await window.api.printers().catch(() => []);
  const P = _dyPrinters || [];
  const sw = (k, v) => `<button data-pv="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">`;
  modal(`<div class="pv">
    <div class="pv-side">
      <div class="pv-h"><b>🖨 طباعة اليومية</b><button class="ico-btn" id="pvX" title="إغلاق">✕</button></div>
      <div class="pv-g"><label>الطابعة</label><select id="pvPr"><option value="">اختيار من نافذة ويندوز</option>${P.map(p => `<option value="${esc(p.name)}" ${o.printer === p.name ? 'selected' : ''}>${esc(p.displayName || p.name)}${p.isDefault ? ' (الافتراضية)' : ''}</option>`).join('')}</select>
        <small class="mut">${P.length ? 'عند اختيار طابعة تُطبع مباشرة بدون نافذة ويندوز' : 'لم يتم العثور على طابعات — ستظهر نافذة ويندوز'}</small></div>
      <div class="pv-g"><label>مقاس الورق</label><div class="tgl-grp pv-4">${DY_PAPERS.map(([k, n]) => `${sw('paper', k)}${n}</button>`).join('')}</div></div>
      <div class="pv-g pv-a4" ${['A4', 'A5'].includes(o.paper) ? '' : 'hidden'}><label>الاتجاه</label><div class="tgl-grp">${sw('land', false)}طولي</button>${sw('land', true)}عرضي</button></div></div>
      <div class="pv-g"><label>الهوامش</label><div class="tgl-grp pv-4">${[['t', 'ضيقة'], ['n', 'عادية'], ['w', 'واسعة'], ['c', 'مخصصة']].map(([k, n]) => `${sw('mg', k)}${n}</button>`).join('')}</div>
        <div class="pv-mgc" ${o.mg === 'c' ? '' : 'hidden'}><label>يمين ويسار <input type="number" id="pvMgS" min="0" max="40" value="${o.mgC.s}"> مم</label><label>أعلى وأسفل <input type="number" id="pvMgV" min="0" max="40" value="${o.mgC.v}"> مم</label></div>
        <small class="mut" id="pvMgT"></small></div>
      <div class="pv-g"><label>حجم الخط <b id="pvFsL">${o.fs}%</b></label><input type="range" id="pvFs" min="70" max="140" step="5" value="${o.fs}"></div>
      <div class="pv-g pv-row"><label>عدد النسخ</label><div class="pv-num"><button id="pvC-">−</button><input id="pvC" type="number" min="1" max="20" value="${o.copies}"><button id="pvC+">+</button></div></div>
      <div class="pv-g"><label>الألوان</label><div class="tgl-grp">${sw('bw', false)}ملوّن</button>${sw('bw', true)}أبيض وأسود</button></div></div>
      <div class="pv-g"><label>الأجزاء المطبوعة</label><div class="pv-secs">${DY_SEC.map(([k, n]) => `<label class="pv-chk"><input type="checkbox" data-sec="${k}" ${o.sec[k] ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
        <div class="pv-mini"><a href="#" id="pvAll">تحديد الكل</a> · <a href="#" id="pvCash">ملخص الدرج فقط</a></div></div>
      <div class="pv-g"><label>ملاحظة تُطبع أعلى اليومية</label><input type="text" id="pvNote" value="${esc(o.note)}" placeholder="مثال: وردية مسائية — عجز 5 ريال"></div>
      <div class="pv-act"><button class="pri" id="pvGo">🖨 طباعة</button><button id="pvPdf">حفظ PDF</button><button id="pvXls">Excel</button><button id="pvCancel">إلغاء</button></div>
    </div>
    <div class="pv-stage"><div class="pv-info" id="pvInfo"></div><div class="pv-paper" id="pvPaper"><iframe id="pvFrame" title="معاينة"></iframe></div></div>
  </div>`);
  $('#mbox').classList.add('pv-box');
  const draw = () => {
    const f = $('#pvFrame'), th = o.paper === '80' || o.paper === '58';
    const wpx = th ? (o.paper === '58' ? 219 : 302) : Math.round((o.land ? 297 : 210) * (o.paper === 'A5' ? .707 : 1) * 3.78);
    f.style.width = wpx + 'px'; const M = dyMargins(o, th); $('#pvMgT').textContent = `يمين ويسار ${M.s} مم — أعلى وأسفل ${M.v} مم${th ? ` — عرض الطباعة الفعلي ${Math.max(30, (o.paper === '58' ? 58 : 80) - 2 * M.s)} مم` : ''}`;
    const stage = $('.pv-stage'), sc = Math.min(1, (stage.clientWidth - 60) / wpx);
    $('#pvPaper').style.cssText = `transform:scale(${sc});width:${wpx}px`;
    f.onload = () => { try { const h = f.contentDocument.documentElement.scrollHeight; f.style.height = h + 'px'; $('#pvPaper').style.height = h + 'px'; $('#pvPaper').style.marginBottom = (h * sc - h) + 'px'; const pages = th ? 1 : Math.max(1, Math.ceil(h / (wpx * (o.land ? 210 / 297 : 297 / 210)))); $('#pvInfo').innerHTML = th ? `ورق حراري ${o.paper}مم — طول الإيصال تقريباً <b>${Math.round(h * 25.4 / 96 / z0())} مم</b>` : `${o.paper} ${o.land ? 'عرضي' : 'طولي'} — تقريباً <b>${pages}</b> ${pages > 1 ? 'صفحات' : 'صفحة'}`; } catch { /* */ } };
    f.style.height = '40px'; $('#pvPaper').style.height = '';
    f.srcdoc = dyDoc(o.paper, o, true).replace('%BASE%', dyBase());
  };
  const z0 = () => 1;
  const save = () => { S.set.dyPrint = o; S.set.dyPaper = ['80', 'A4'].includes(o.paper) ? o.paper : S.set.dyPaper; window.api.setSettings(S.set); };
  const box = $('#mbox');
  box.onclick = e => {
    const b = e.target.closest('[data-pv]');
    if (b) { const k = b.dataset.pv; o[k] = k === 'paper' || k === 'mg' ? b.dataset.v : b.dataset.v === 'true'; box.querySelector('.pv-mgc').hidden = o.mg !== 'c'; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); box.querySelector('.pv-a4').hidden = !['A4', 'A5'].includes(o.paper); save(); draw(); return; }
    const id = e.target.id;
    if (id === 'pvX' || id === 'pvCancel') { closeModal(); box.classList.remove('pv-box'); box.onclick = null; return; }
    if (id === 'pvC-' || id === 'pvC+') { o.copies = Math.max(1, Math.min(20, (+o.copies || 1) + (id === 'pvC+' ? 1 : -1))); $('#pvC').value = o.copies; save(); return; }
    if (id === 'pvAll' || id === 'pvCash') { e.preventDefault(); for (const [k] of DY_SEC) o.sec[k] = id === 'pvAll' ? true : ['logo', 'stamp', 'net', 'cash', 'sig'].includes(k); box.querySelectorAll('[data-sec]').forEach(x => x.checked = o.sec[x.dataset.sec]); save(); draw(); return; }
    if (id === 'pvGo') return dyDoPrint(o);
    if (id === 'pvPdf') return dyDoPdf(o);
    if (id === 'pvXls') return dyExcel(o);
  };
  box.onchange = e => {
    const t = e.target;
    if (t.dataset.sec) { o.sec[t.dataset.sec] = t.checked; save(); draw(); }
    else if (t.id === 'pvPr') { o.printer = t.value; save(); }
    else if (t.id === 'pvC') { o.copies = Math.max(1, Math.min(20, +t.value || 1)); t.value = o.copies; save(); }
    else if (t.id === 'pvMgS' || t.id === 'pvMgV') { o.mgC[t.id === 'pvMgS' ? 's' : 'v'] = Math.max(0, Math.min(40, +t.value || 0)); save(); draw(); }
    else if (t.id === 'pvNote') { o.note = t.value.trim(); save(); draw(); }
  };
  box.oninput = e => { if (e.target.id === 'pvFs') { o.fs = +e.target.value; $('#pvFsL').textContent = o.fs + '%'; clearTimeout(box._t); box._t = setTimeout(() => { save(); draw(); }, 120); } };
  draw();
}
async function dyDoPrint(o) {
  if (!window.api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة');
  const b = $('#pvGo'); b.disabled = true; b.textContent = 'جارٍ الطباعة…';
  const r = await window.api.printHtml(dyDoc(o.paper, o), { paper: o.paper, printer: o.printer, copies: +o.copies || 1, landscape: !!o.land, color: !o.bw, margins: dyMargins(o, false) });
  b.disabled = false; b.textContent = '🖨 طباعة';
  if (r === true) { toast(`أُرسلت اليومية للطابعة${o.copies > 1 ? ` (${o.copies} نسخ)` : ''}`); closeModal(); $('#mbox').classList.remove('pv-box'); }
  else if (r) toast('تعذّرت الطباعة: ' + r, 5000);
}
async function dyDoPdf(o) {
  if (!window.api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل الحفظ PDF');
  const f = await window.api.pdfPaper(dyName('pdf'), dyDoc(o.paper, o), { paper: o.paper, landscape: !!o.land, margins: dyMargins(o, false) });
  if (f) { toast('حُفظت اليومية'); window.api.showFile(f); }
}
async function dyPdf() { const o = dyPO(); return dyDoPdf(o); }
function dyExcel(o = dyPO()) {
  const c = S._dy || dyCalc(), X = o.sec, P = c.pay, A = P.act, W = c.W;
  const per = c.R.day ? `${c.R.from} (${DY_WD[pd(c.R.from).getDay()]})` : `${c.R.from} إلى ${c.R.to}`;
  const val = (ob, r) => r[2] === 'p' ? (fin(ob[r[0]]) ? ob[r[0]] : null) : r[2] === 'int' ? ob[r[0]] : r2(ob[r[0]]);
  const B = [];
  const cols = [[X.sales, 'المبيعات', c.S], [X.ret, 'مردود المبيعات', c.Rt], [X.net, 'الصافي', c.N]].filter(x => x[0]);
  if (cols.length || X.cash || X.cats) B.push({ t: 'h', text: 'المبيعات الحقيقية (بدون وصفتي)' });
  if (cols.length) B.push({ t: 'table', head: ['البند', ...cols.map(x => x[1])], fmt: ['text', ...cols.map(() => 'money')], boldFirst: 1, strong: DY_ROWS.map((r, i) => r[3] ? i : -1).filter(i => i >= 0),
    rows: DY_ROWS.map(r => [r[1], ...cols.map(x => val(x[2], r))]), fmtRows: 1 });
  if (cols.length) B[B.length - 1].rowFmt = DY_ROWS.map(r => r[2] === 'int' ? 'int' : r[2] === 'p' ? 'pct' : null);
  if (X.cash) {
    B.push({ t: 'h', text: 'د. النقدية حسب السيستم', sub: 1 });
    B.push({ t: 'kv', rows: [['المحصّل المتوقع (كاش + تحويل + شبكة)', r2(P.expected)], ['تابي / تمارا', r2(P.bnpl)], ...(P.bnBy.length > 1 ? P.bnBy.map(([n, v]) => ['   ' + n, r2(v)]) : []), ['آجل', r2(P.credit)], ...P.crBy.map(([n, v]) => ['   ' + n, r2(v)]), ['صافي المبيعات بعد الخصم', r2(P.total), 'money', 1]] });
    if (A) {
      const col = P.st === 'short' ? 'FFC0392B' : P.st === 'over' ? 'FFB7791F' : 'FF12805A';
      B.push({ t: 'h', text: 'هـ. التقفيل الفعلي', sub: 1 });
      B.push({ t: 'kv', rows: [...DY_ACT.map(([k, n]) => [n, r2(A[k])]), ['إجمالي الفعلي', r2(P.actTot), 'money', 1], ['المتوقع من السيستم', r2(P.expected)], [P.st === 'ok' ? 'الفرق (مطابق)' : P.st === 'short' ? 'العجز' : P.st === 'over' ? 'الزيادة' : 'الفرق (تقفيل غير مكتمل)', r2(Math.abs(P.diff)), 'money', 1, col], ...(A.card ? [['عمولة البنك التقديرية', r2(dyBankFee(A))]] : [])] });
      if (P.ent && P.ent.note) B.push({ t: 'note', text: 'ملاحظة التقفيل: ' + P.ent.note });
    }
  }
  if (X.cats) {
    B.push({ t: 'h', text: 'تفصيل صافي المبيعات حسب القسم', sub: 1 });
    B.push({ t: 'table', head: ['القسم', 'المبيعات', 'بدون ضريبة', 'التكلفة', 'هامش الربح', 'نسبة الهامش', 'من الإيراد'], fmt: ['text', 'money', 'money', 'money', 'money', 'pct', 'pct'], boldFirst: 1,
      rows: c.cats.map(x => [x.n, r2(x.net), r2(x.ex), r2(x.cost), r2(x.profit), fin(x.mg) ? x.mg : null, fin(x.share) ? x.share : null]),
      total: ['الإجمالي', r2(sum(c.cats, x => x.net)), r2(sum(c.cats, x => x.ex)), r2(sum(c.cats, x => x.cost)), r2(sum(c.cats, x => x.profit)), fin(c.N.pct) ? c.N.pct : null, 1] });
  }
  if (X.was) {
    B.push({ t: 'h', text: 'مبيعات وصفتي', color: '#7c5cc4' });
    B.push({ t: 'kv', rows: [['عدد الفواتير', W.n, 'int'], ['إجمالي المبيعات', r2(W.net), 'money', 1], ['الضريبة', r2(W.tax)], ['إجمالي التكلفة', r2(W.cost)], ['الربح بدون ضريبة', r2(W.profit)], ...(c.WR.n ? [['مردود وصفتي', r2(c.WR.net)]] : [])] });
  }
  if (o.note) B.unshift({ t: 'note', text: o.note });
  B.push({ t: 'note', text: 'الأرباح محسوبة بعد استبعاد ضريبة القيمة المضافة — PharmaDash' });
  const sub = `اليومية — ${per}${c.u ? ' — ' + c.u : ''} — طُبعت ${new Date().toLocaleString('en-GB', { hour12: false }).slice(0, 17)}`;
  const sheets = [{ name: 'اليومية', report: true, title: 'اليومية', subtitle: sub, width: 7, widths: [34, 15, 15, 15, 15, 13, 13], blocks: B, sign: X.sig ? ['الصيدلي المناوب', 'المحاسب', 'المدير'] : null }];
  if (X.cats) sheets.push({ name: 'الأقسام', title: 'تفصيل صافي المبيعات حسب القسم', subtitle: per, columns: [{ h: 'القسم', t: 'text', w: 24 }, { h: 'المبيعات', t: 'money', sum: 1 }, { h: 'بدون ضريبة', t: 'money', sum: 1 }, { h: 'التكلفة', t: 'money', sum: 1 }, { h: 'هامش الربح', t: 'money', sum: 1 }, { h: 'نسبة الهامش', t: 'pct' }, { h: 'من إجمالي الإيراد', t: 'pct' }],
    rows: c.cats.map(x => [x.n, r2(x.net), r2(x.ex), r2(x.cost), r2(x.profit), fin(x.mg) ? x.mg : null, fin(x.share) ? x.share : null]) });
  if (X.was && c.ws.length) sheets.push({ name: 'فواتير وصفتي', title: 'فواتير وصفتي', subtitle: per, columns: [{ h: 'رقم الفاتورة', t: 'int' }, { h: 'التاريخ', t: 'date' }, { h: 'الوقت', t: 'text' }, { h: 'الأصناف', t: 'int', sum: 1 }, { h: 'الإجمالي', t: 'money', sum: 1 }, { h: 'الضريبة', t: 'money', sum: 1 }, { h: 'التكلفة', t: 'money', sum: 1 }],
    rows: dyWasRows().map(h => [h.id, h.d, hhmm(h.m), h.lines.length, r2(h.tot), r2(h.tax), r2(h.cost)]) });
  exportSheets(dyName('xlsx'), sheets);
}
/* ---------- تصدير فواتير وصفتي ---------- */
const dyWasRows = () => S._dy.ws.filter(h => h.tot || h.lines.length).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id);
// سياق التقرير: فواتير وصفتي من اليومية افتراضياً، ويمكن تمرير أي قائمة فواتير (صفحة المبيعات)
const dyWasCtx = () => { const R = S._dy.R; return { L: dyWasRows(), title: 'فواتير وصفتي', per: R.day ? R.from : R.from + ' إلى ' + R.to, perT: R.day ? 'يوم ' + R.from : 'الفترة ' + R.from + ' إلى ' + R.to, mix: false }; };
const ivType = h => h.w ? 'وصفتي' : 'حقيقية';
function dyWasXls(kind, o, X = dyWasCtx()) {
  if (o && !o.cost) { const ex = exportSheets; exportSheets = (n, sh) => { exportSheets = ex; sh.forEach(t => { const keep = t.columns.map((c, i) => ['التكلفة', 'الربح'].includes(c.h) ? -1 : i).filter(i => i >= 0); t.columns = keep.map(i => t.columns[i]); t.rows = t.rows.map(r => keep.map(i => r[i])); }); return ex(n, sh); }; }
  const L = X.L, sub = X.perT + ` — ${L.length} فاتورة`, ty = X.mix ? [{ h: 'النوع', t: 'text' }] : [], tv = h => X.mix ? [ivType(h)] : [];
  if (kind === 'tot') exportSheets(dyWasName(kind, 'xlsx', X), [{ name: X.title.slice(0, 30), title: X.title + ' — إجمالي كل فاتورة', subtitle: sub,
    columns: [{ h: 'رقم الفاتورة', t: 'int' }, { h: 'التاريخ', t: 'date' }, { h: 'الوقت', t: 'text' }, ...ty, { h: 'الموظف', t: 'text' }, { h: 'عدد الأصناف', t: 'int', sum: 1 }, { h: 'الإجمالي', t: 'money', sum: 1 }, { h: 'الضريبة', t: 'money', sum: 1 }, { h: 'بدون ضريبة', t: 'money', sum: 1 }, { h: 'التكلفة', t: 'money', sum: 1 }, { h: 'الربح', t: 'money', sum: 1 }],
    rows: L.map(h => [h.id, h.d, hhmm(h.m), ...tv(h), h.u, h.lines.length, r2(h.tot), r2(h.tax), r2(h.tot - h.tax), r2(h.cost), r2(h.tot - h.tax - h.cost)]) }]);
  else exportSheets(dyWasName(kind, 'xlsx', X), [{ name: ('أصناف ' + X.title).slice(0, 30), title: X.title + ' — أصناف كل فاتورة', subtitle: sub,
    columns: [{ h: 'رقم الفاتورة', t: 'int' }, { h: 'التاريخ', t: 'date' }, ...ty, { h: 'الباركود', t: 'text', w: 16 }, { h: 'اسم الصنف', t: 'text', w: 42 }, { h: 'الكمية', t: 'num', sum: 1 }, { h: 'الإجمالي', t: 'money', sum: 1 }, { h: 'الضريبة', t: 'money', sum: 1 }, { h: 'التكلفة', t: 'money', sum: 1 }, { h: 'الربح', t: 'money', sum: 1 }],
    rows: L.flatMap(h => h.lines.map(l => { const p = S.D.P[l.p] || {}; return [h.id, h.d, ...tv(h), p.code || '', p.name || '', r2(l.q), r2(l.tot), r2(l.tax), r2(l.cost), r2(l.tot - l.tax - l.cost)]; })) }]);
}
const DY_WPO = () => { const o = S.set.dyWasPO ||= {}; o.paper ||= 'A4'; o.land ??= false; o.mg ||= 'n'; o.mgC ||= { s: 15, v: 15 }; o.fs ||= 100; o.copies ||= 1; o.bw ??= false; o.cost ??= true; o.printer ??= ''; return o; };
const dyWasMg = o => o.mg === 'c' ? { s: Math.max(0, Math.min(40, +o.mgC.s || 0)), v: Math.max(0, Math.min(40, +o.mgC.v || 0)) } : DY_MG.pg[o.mg] || DY_MG.pg.n;
const dyWasName = (k, ext, X = dyWasCtx()) => `${X.title} ${k === 'tot' ? 'إجماليات' : 'أصناف'} ${X.per}.${ext}`.replace(/[\\/:*?"<>|]/g, '-');
// مستند فواتير وصفتي (إجماليات أو أصناف) — يُستخدم للمعاينة والطباعة وPDF
function dyWasDoc(kind, o = DY_WPO(), X = dyWasCtx()) {
  const L = X.L, s = S.set, per = X.per, tg = h => X.mix ? ` — ${ivType(h)}` : '';
  const css = `<base href="%BASE%"><style>@font-face{font-family:Cairo;font-weight:400;src:url(vendor/fonts/cairo-arabic-400-normal.woff2)}@font-face{font-family:Cairo;font-weight:700;src:url(vendor/fonts/cairo-arabic-700-normal.woff2)}@font-face{font-family:CairoL;font-weight:400;src:url(vendor/fonts/cairo-latin-400-normal.woff2)}@font-face{font-family:CairoL;font-weight:700;src:url(vendor/fonts/cairo-latin-700-normal.woff2)}
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:CairoL,Cairo,Tahoma;direction:rtl;font-size:11px;margin:0}.hd{display:flex;gap:12px;align-items:center;border-bottom:3px solid #7c5cc4;padding-bottom:6px;margin-bottom:8px}.hd img{max-height:52px}.hd h1{margin:0;font-size:18px;color:#4b3591}
  table{width:100%;border-collapse:collapse}th{background:#efeaf9;padding:4px;border:1px solid #d9d0ef}td{padding:3px 5px;border:1px solid #e8e3f4}.n{text-align:left;direction:ltr;white-space:nowrap}tr.inv td{background:#f6f3fc;font-weight:700}tr.sub td{font-weight:700;border-bottom:2px solid #7c5cc4}tfoot td{font-weight:800;background:#efeaf9}thead{display:table-header-group}tr{page-break-inside:avoid}</style>`;
  const hd = `<div class="hd">${s.logo ? `<img src="${esc(s.logo)}">` : ''}<div><h1>${esc(s.pharmacy || '')} — ${esc(X.title)}</h1><div>${kind === 'tot' ? 'إجماليات كل فاتورة' : 'أصناف كل فاتورة'} — ${per} — ${L.length} فاتورة</div></div></div>`;
  const T = { tot: sum(L, h => h.tot), tax: sum(L, h => h.tax), cost: sum(L, h => h.cost) };
  let tb;
  if (kind === 'tot') tb = `<table><thead><tr><th>#</th><th>رقم الفاتورة</th><th>التاريخ</th><th>الوقت</th>${X.mix ? '<th>النوع</th>' : ''}<th>الأصناف</th><th>الإجمالي</th><th>الضريبة</th><th>بدون ضريبة</th><th>التكلفة</th><th>الربح</th></tr></thead><tbody>${L.map((h, i) => `<tr><td class="n">${i + 1}</td><td class="n">${h.id}</td><td class="n">${h.d}</td><td class="n">${hhmm(h.m)}</td>${X.mix ? `<td>${ivType(h)}</td>` : ''}<td class="n">${h.lines.length}</td><td class="n">${fm(h.tot, 2)}</td><td class="n">${fm(h.tax, 2)}</td><td class="n">${fm(h.tot - h.tax, 2)}</td><td class="n">${fm(h.cost, 2)}</td><td class="n">${fm(h.tot - h.tax - h.cost, 2)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="${X.mix ? 6 : 5}">الإجمالي</td><td class="n">${fm(T.tot, 2)}</td><td class="n">${fm(T.tax, 2)}</td><td class="n">${fm(T.tot - T.tax, 2)}</td><td class="n">${fm(T.cost, 2)}</td><td class="n">${fm(T.tot - T.tax - T.cost, 2)}</td></tr></tfoot></table>`;
  else tb = `<table><thead><tr><th>الباركود</th><th>اسم الصنف</th><th>الكمية</th><th>الإجمالي</th><th>الضريبة</th><th>التكلفة</th><th>الربح</th></tr></thead><tbody>${L.map(h => `<tr class="inv"><td colspan="7">فاتورة ${h.id} — ${h.d} ${hhmm(h.m)} — ${esc(h.u)}${tg(h)}</td></tr>${h.lines.map(l => { const p = S.D.P[l.p] || {}; return `<tr><td class="n">${esc(p.code || '')}</td><td>${esc(p.name || '')}</td><td class="n">${f2(l.q)}</td><td class="n">${fm(l.tot, 2)}</td><td class="n">${fm(l.tax, 2)}</td><td class="n">${fm(l.cost, 2)}</td><td class="n">${fm(l.tot - l.tax - l.cost, 2)}</td></tr>`; }).join('')}<tr class="sub"><td colspan="3">إجمالي الفاتورة ${h.id}</td><td class="n">${fm(h.tot, 2)}</td><td class="n">${fm(h.tax, 2)}</td><td class="n">${fm(h.cost, 2)}</td><td class="n">${fm(h.tot - h.tax - h.cost, 2)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">الإجمالي العام</td><td class="n">${fm(T.tot, 2)}</td><td class="n">${fm(T.tax, 2)}</td><td class="n">${fm(T.cost, 2)}</td><td class="n">${fm(T.tot - T.tax - T.cost, 2)}</td></tr></tfoot></table>`;
  const xtra = `<style>body{font-size:${(11 * (o.fs || 100) / 100).toFixed(2)}px}th{font-size:.95em}${o.cost ? '' : 'tr:not(.inv)>th:nth-last-child(-n+2),tr:not(.inv)>td:nth-last-child(-n+2){display:none}'}${o.bw ? '*{color:#000!important;background:#fff!important;border-color:#999!important}.hd{border-bottom-color:#000!important}tr.inv td,tfoot td,th{background:#eee!important}' : ''}</style>`;
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}${xtra}</head><body>${hd}${tb}</body></html>`;
}
async function dyWasPdf(kind, o = DY_WPO(), X = dyWasCtx()) {
  if (!window.api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل الحفظ PDF');
  const f = await window.api.pdfPaper(dyWasName(kind, 'pdf', X), dyWasDoc(kind, o, X), { paper: o.paper, landscape: !!o.land, margins: dyWasMg(o) });
  if (f) { toast('حُفظ الملف'); window.api.showFile(f); }
}
async function dyWasDoPrint(kind, o, X) {
  if (!window.api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة');
  const b = $('#pvGo'); b.disabled = true; b.textContent = 'جارٍ الطباعة…';
  const r = await window.api.printHtml(dyWasDoc(kind, o, X), { paper: o.paper, printer: o.printer, copies: +o.copies || 1, landscape: !!o.land, color: !o.bw, margins: dyWasMg(o) });
  b.disabled = false; b.textContent = '🖨 طباعة';
  if (r === true) { toast(`أُرسلت ${X.title} للطابعة${o.copies > 1 ? ` (${o.copies} نسخ)` : ''}`); closeModal(); $('#mbox').classList.remove('pv-box'); }
  else if (r) toast('تعذّرت الطباعة: ' + r, 5000);
}
async function dyWasPrev(kind, X = dyWasCtx()) {
  const o = DY_WPO(), L = X.L;
  if (!L.length) return toast('لا توجد فواتير في هذا الاختيار');
  if (!_dyPrinters && window.api.printers) _dyPrinters = await window.api.printers().catch(() => []);
  const P = _dyPrinters || [], sw = (k, v) => `<button data-pv="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">`;
  const nL = sum(L, h => h.lines.length);
  modal(`<div class="pv">
    <div class="pv-side">
      <div class="pv-h"><b>👁 معاينة ${esc(X.title)}</b><button class="ico-btn" id="pvX" title="إغلاق">✕</button></div>
      <div class="pv-g"><label>نوع التقرير</label><div class="tgl-grp"><button data-wk="tot" class="${kind === 'tot' ? 'on' : ''}">إجماليات كل فاتورة</button><button data-wk="itm" class="${kind === 'itm' ? 'on' : ''}">أصناف كل فاتورة</button></div>
        <small class="mut">${fm(L.length)} فاتورة — ${fm(nL)} سطر صنف</small></div>
      <div class="pv-g"><label>الطابعة</label><select id="pvPr"><option value="">اختيار من نافذة ويندوز</option>${P.map(p => `<option value="${esc(p.name)}" ${o.printer === p.name ? 'selected' : ''}>${esc(p.displayName || p.name)}${p.isDefault ? ' (الافتراضية)' : ''}</option>`).join('')}</select>
        <small class="mut">${P.length ? 'عند اختيار طابعة تُطبع مباشرة بدون نافذة ويندوز' : 'لم يتم العثور على طابعات — ستظهر نافذة ويندوز'}</small></div>
      <div class="pv-g"><label>مقاس الورق</label><div class="tgl-grp">${sw('paper', 'A4')}A4</button>${sw('paper', 'A5')}A5</button></div></div>
      <div class="pv-g"><label>الاتجاه</label><div class="tgl-grp">${sw('land', false)}طولي</button>${sw('land', true)}عرضي</button></div></div>
      <div class="pv-g"><label>الهوامش</label><div class="tgl-grp pv-4">${[['t', 'ضيقة'], ['n', 'عادية'], ['w', 'واسعة'], ['c', 'مخصصة']].map(([k, n]) => `${sw('mg', k)}${n}</button>`).join('')}</div>
        <div class="pv-mgc" ${o.mg === 'c' ? '' : 'hidden'}><label>يمين ويسار <input type="number" id="pvMgS" min="0" max="40" value="${o.mgC.s}"> مم</label><label>أعلى وأسفل <input type="number" id="pvMgV" min="0" max="40" value="${o.mgC.v}"> مم</label></div>
        <small class="mut" id="pvMgT"></small></div>
      <div class="pv-g"><label>حجم الخط <b id="pvFsL">${o.fs}%</b></label><input type="range" id="pvFs" min="70" max="140" step="5" value="${o.fs}"></div>
      <div class="pv-g pv-row"><label>عدد النسخ</label><div class="pv-num"><button id="pvC-">−</button><input id="pvC" type="number" min="1" max="20" value="${o.copies}"><button id="pvC+">+</button></div></div>
      <div class="pv-g"><label>الألوان</label><div class="tgl-grp">${sw('bw', false)}ملوّن</button>${sw('bw', true)}أبيض وأسود</button></div></div>
      <div class="pv-g"><label>الأعمدة</label><label class="pv-chk"><input type="checkbox" id="pvCost" ${o.cost ? 'checked' : ''}><span>إظهار التكلفة والربح</span></label>
        <small class="mut">أخفِها عند تسليم النسخة لجهة خارجية</small></div>
      <div class="pv-act"><button class="pri" id="pvGo">🖨 طباعة</button><button id="pvPdf">PDF</button><button id="pvXls">Excel</button><button id="pvCancel">إلغاء</button></div>
    </div>
    <div class="pv-stage"><div class="pv-info" id="pvInfo"></div><div class="pv-paper" id="pvPaper"><iframe id="pvFrame" title="معاينة"></iframe></div></div>
  </div>`);
  const box = $('#mbox'); box.classList.add('pv-box');
  const draw = () => {
    const f = $('#pvFrame'), M = dyWasMg(o), k = o.paper === 'A5' ? .707 : 1, pw = (o.land ? 297 : 210) * k, ph = (o.land ? 210 : 297) * k;
    const wpx = Math.round(pw * 3.78), ipx = Math.round((pw - 2 * M.s) * 3.78), pad = Math.round(M.s * 3.78), padV = Math.round(M.v * 3.78);
    $('#pvMgT').textContent = `يمين ويسار ${M.s} مم — أعلى وأسفل ${M.v} مم`;
    f.style.width = ipx + 'px'; const pp = $('#pvPaper'), stage = $('.pv-stage'), sc = Math.min(1, (stage.clientWidth - 60) / wpx);
    pp.style.cssText = `transform:scale(${sc});width:${wpx}px;padding:${padV}px ${pad}px;box-sizing:border-box`;
    f.onload = () => { try { const h = f.contentDocument.documentElement.scrollHeight; f.style.height = h + 'px'; const tot = h + 2 * padV; pp.style.height = tot + 'px'; pp.style.marginBottom = (tot * sc - tot) + 'px'; const pages = Math.max(1, Math.ceil(h / ((ph - 2 * M.v) * 3.78))); $('#pvInfo').innerHTML = `${o.paper} ${o.land ? 'عرضي' : 'طولي'} — تقريباً <b>${pages}</b> ${pages > 1 ? 'صفحات' : 'صفحة'}`; } catch { /* */ } };
    f.style.height = '40px'; pp.style.height = '';
    f.srcdoc = dyWasDoc(kind, o, X).replace('%BASE%', dyBase());
  };
  const save = () => { S.set.dyWasPO = o; window.api.setSettings(S.set); };
  const close = () => { closeModal(); box.classList.remove('pv-box'); box.onclick = box.onchange = box.oninput = null; };
  box.onclick = e => {
    const w = e.target.closest('[data-wk]');
    if (w) { kind = w.dataset.wk; w.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === w)); draw(); return; }
    const b = e.target.closest('[data-pv]');
    if (b) { const k = b.dataset.pv; o[k] = k === 'paper' || k === 'mg' ? b.dataset.v : b.dataset.v === 'true'; box.querySelector('.pv-mgc').hidden = o.mg !== 'c'; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); save(); draw(); return; }
    const id = e.target.id;
    if (id === 'pvX' || id === 'pvCancel') return close();
    if (id === 'pvC-' || id === 'pvC+') { o.copies = Math.max(1, Math.min(20, (+o.copies || 1) + (id === 'pvC+' ? 1 : -1))); $('#pvC').value = o.copies; save(); return; }
    if (id === 'pvGo') return dyWasDoPrint(kind, o, X);
    if (id === 'pvPdf') return dyWasPdf(kind, o, X);
    if (id === 'pvXls') return dyWasXls(kind, o, X);
  };
  box.onchange = e => {
    const t = e.target;
    if (t.id === 'pvPr') { o.printer = t.value; save(); }
    else if (t.id === 'pvC') { o.copies = Math.max(1, Math.min(20, +t.value || 1)); t.value = o.copies; save(); }
    else if (t.id === 'pvCost') { o.cost = t.checked; save(); draw(); }
    else if (t.id === 'pvMgS' || t.id === 'pvMgV') { o.mgC[t.id === 'pvMgS' ? 's' : 'v'] = Math.max(0, Math.min(40, +t.value || 0)); save(); draw(); }
  };
  box.oninput = e => { if (e.target.id === 'pvFs') { o.fs = +e.target.value; $('#pvFsL').textContent = o.fs + '%'; clearTimeout(box._t); box._t = setTimeout(() => { save(); draw(); }, 120); } };
  draw();
}

/* ---------- صفحة المبيعات: أصناف كل فاتورة (حقيقية / وصفتي / الكل) ---------- */
const IV_T = [['all', 'الكل'], ['real', 'مبيعات حقيقية'], ['was', 'وصفتي']];
function ivList() {
  const t = S.sub.ivT || (S.mode === 'all' ? 'all' : S.mode === 'was' ? 'was' : 'real'), q = normQ(S.sub.ivQ || '');
  const base = S.D.SH.filter(h => inP(h.d) && (h.tot || h.lines.length));
  const cnt = { all: base.length, real: base.filter(h => !h.w).length, was: base.filter(h => h.w).length };
  let L = t === 'all' ? base : base.filter(h => t === 'was' ? h.w : !h.w);
  if (q) L = L.filter(h => String(h.id) === q || normQ(h.u).includes(q) || h.lines.some(l => { const p = S.D.P[l.p] || {}; return String(p.code || '') === q || normQ(p.name).includes(q); }));
  return { t, q, cnt, L: [...L].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id) };
}
const normQ = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
function ivCtx() {
  const v = ivList(), per = S.from === S.to ? S.from : S.from + ' إلى ' + S.to;
  return { L: v.L, title: v.t === 'was' ? 'فواتير وصفتي' : v.t === 'real' ? 'فواتير المبيعات الحقيقية' : 'فواتير المبيعات', per, perT: (S.from === S.to ? 'يوم ' : 'الفترة ') + per + (v.q ? ` — بحث: ${S.sub.ivQ}` : ''), mix: v.t === 'all' };
}
function ivBody() {
  const v = ivList(), L = v.L, n = S.sub.ivN || 100, show = [...L].reverse().slice(0, n);
  const T = { tot: sum(L, h => h.tot), tax: sum(L, h => h.tax), cost: sum(L, h => h.cost), ln: sum(L, h => h.lines.length) };
  return `<div class="iv-sum"><span><b>${fm(L.length)}</b> فاتورة</span><span><b>${fm(T.ln)}</b> سطر صنف</span><span>الإجمالي <b>${fm(T.tot, 2)}</b></span><span>الضريبة <b>${fm(T.tax, 2)}</b></span><span>التكلفة <b>${fm(T.cost, 2)}</b></span><span>الربح بدون ضريبة <b>${fm(T.tot - T.tax - T.cost, 2)}</b></span></div>
  <div class="iv-list">${show.map(h => `<details class="iv" data-ivh="${h.id}|${h.d}"><summary><b class="n">#${h.id}</b>${h.w ? '<span class="tag t-pur">وصفتي</span>' : '<span class="tag t-ok">حقيقية</span>'}<span class="mut" dir="ltr">${h.d} ${hhmm(h.m)}</span><span class="mut">${esc(h.u)}</span><span class="iv-sp"></span><span class="mut">${h.lines.length} صنف</span><b class="n">${fm(h.tot, 2)}</b></summary><div class="iv-in"></div></details>`).join('') || '<div class="mut" style="padding:14px;text-align:center">لا توجد فواتير مطابقة</div>'}</div>
  ${L.length > n ? `<div style="text-align:center;margin-top:10px"><button id="ivMore">عرض المزيد (${fm(L.length - n)} فاتورة أخرى)</button></div>` : ''}`;
}
function ivLines(h) {
  return `<table class="dy-t"><thead><tr><th>الباركود</th><th>اسم الصنف</th><th>الكمية</th><th>الإجمالي</th><th>الضريبة</th><th>التكلفة</th><th>الربح</th></tr></thead><tbody>${h.lines.map(l => { const p = S.D.P[l.p] || {}; return `<tr><td class="n">${esc(p.code || '')}</td><td>${esc(p.name || '')}</td><td class="n">${f2(l.q)}</td><td class="n">${fm(l.tot, 2)}</td><td class="n">${fm(l.tax, 2)}</td><td class="n">${fm(l.cost, 2)}</td><td class="n">${fm(l.tot - l.tax - l.cost, 2)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="mut">لا أصناف</td></tr>'}</tbody><tfoot><tr><td colspan="3">إجمالي الفاتورة</td><td class="n">${fm(h.tot, 2)}</td><td class="n">${fm(h.tax, 2)}</td><td class="n">${fm(h.cost, 2)}</td><td class="n">${fm(h.tot - h.tax - h.cost, 2)}</td></tr></tfoot></table>`;
}
{
  const h0 = PAGES.sales.html, a0 = PAGES.sales.after;
  PAGES.sales.html = function () {
    const v = ivList();
    return h0.call(this) + card('أصناف كل فاتورة', `<div class="iv-bar"><div class="tgl-grp">${IV_T.map(([k, n]) => `<button data-ivt="${k}" class="${v.t === k ? 'on' : ''}">${n} <em>${fm(v.cnt[k])}</em></button>`).join('')}</div>
      <input type="search" id="ivQ" value="${esc(S.sub.ivQ || '')}" placeholder="🔍 رقم الفاتورة أو اسم الصنف أو الباركود أو الموظف">
      <div class="iv-btns"><button class="pri" data-iv="itm-pv">👁 معاينة وطباعة</button><button data-iv="itm-pdf">PDF</button><button data-iv="itm-xls">Excel</button></div></div>
      <div class="mut" style="font-size:12px;margin:-4px 0 8px">اضغط على أي فاتورة لعرض أصنافها. الطباعة والتصدير تشمل كل الفواتير المعروضة حسب النوع والبحث والفترة — ومن نافذة المعاينة تقدر تختار «إجماليات كل فاتورة» أو «أصناف كل فاتورة».</div>
      <div id="ivBox">${ivBody()}</div>`);
  };
  PAGES.sales.after = function () {
    a0 && a0.call(this);
    const box = $('#ivBox'); if (!box) return;
    const redraw = () => { box.innerHTML = ivBody(); };
    const find = s => { const [id, d] = s.split('|'); return S.D.SH.find(h => String(h.id) === id && h.d === d); };
    box.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.iv') && d.open) { const x = d.querySelector('.iv-in'); if (!x.innerHTML) { const h = find(d.dataset.ivh); x.innerHTML = h ? ivLines(h) : ''; } } }, true);
    box.addEventListener('click', e => { if (e.target.id === 'ivMore') { S.sub.ivN = (S.sub.ivN || 100) + 200; redraw(); } });
    document.querySelectorAll('[data-ivt]').forEach(b => b.onclick = () => { S.sub.ivT = b.dataset.ivt; S.sub.ivN = 100; document.querySelectorAll('[data-ivt]').forEach(x => x.classList.toggle('on', x === b)); redraw(); });
    const q = $('#ivQ'); q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { S.sub.ivQ = q.value.trim(); S.sub.ivN = 100; redraw(); }, 250); };
    document.querySelectorAll('[data-iv]').forEach(b => b.onclick = () => { const [k, f] = b.dataset.iv.split('-'), X = ivCtx(); if (!X.L.length) return toast('لا توجد فواتير مطابقة'); f === 'xls' ? dyWasXls(k, DY_WPO(), X) : f === 'pv' ? dyWasPrev(k, X) : dyWasPdf(k, DY_WPO(), X); });
  };
}
