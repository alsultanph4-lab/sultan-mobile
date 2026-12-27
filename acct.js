'use strict';
/* PharmaDash — الحسابات والضرائب: القيمة المضافة، الزكاة، الذمم، التدفق النقدي، المسحوبات، الميزانية، العجز الجردي، دورة النقد */

/* ================= القائمة ================= */
(function () {
  const out = ['tax', 'finance', 'recon'];
  for (let i = NAV.length - 1; i >= 0; i--) if (out.includes(NAV[i][0])) NAV.splice(i, 1);
  const gi = NAV.findIndex(n => n[0] === 'grp' && n[1] === 'الرقابة والمالية'); if (gi >= 0) NAV[gi] = ['grp', 'الرقابة'];
  const ci = NAV.findIndex(n => n[0] === 'grp' && n[1] === 'العملاء والتسويق');
  NAV.splice(ci, 0, ['grp', 'الحسابات والضرائب'], ['vat', 'الإقرار الضريبي (القيمة المضافة)'], ['zakat', 'الزكاة وجرد آخر السنة'], ['payables', 'ذمم الموردين وأعمار الديون'], ['wasar', 'مستحقات وصفتي'], ['cashflow', 'التدفق النقدي'], ['draws', 'مسحوبات المالك'], ['budget', 'الميزانية مقابل الفعلي'], ['shrink', 'العجز الجردي'], ['ccc', 'دورة النقد'], ['finance', 'الأرباح والمصروفات'], ['recon', 'المطابقة مع الكاشير']);
  TIER_PAGES.basic.push('vat', 'zakat');
})();

/* ================= أدوات ================= */
const AC = { vat: { freq: 'q', adj: {} }, zk: {}, pays: [], sup: {}, war: [], draws: [], bud: {}, counts: [], cf: {}, wasComm: {} };
const AYN = s => fin(+s) ? +s : 0;
const mEnd = m => { const [y, mo] = m.split('-').map(Number); return ds(new Date(y, mo, 0)); };
const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const mName = m => MN[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
const monthsBetween = (a, b) => { const L = []; let [y, m] = a.slice(0, 7).split('-').map(Number); const [by, bm] = b.slice(0, 7).split('-').map(Number); while (y < by || (y === by && m <= bm)) { L.push(`${y}-${String(m).padStart(2, '0')}`); m++; if (m > 12) { m = 1; y++; } } return L; };
const weekStart = d => { const x = pd(d); x.setDate(x.getDate() - x.getDay()); return ds(x); };
const save = (n, v) => store.set(n, v);
const vatOk = v => /^3\d{13}3$/.test(String(v || ''));
const daysTxt = n => n < 0 ? `متأخر ${-n} يوم` : n === 0 ? 'اليوم' : `بعد ${n} يوم`;
const disclaimer = '<div class="note" style="margin:0 0 12px">هذه الأرقام <b>تقدير للتخطيط فقط</b> مبني على بيانات البرنامج وما تدخله يدوياً، وليست إقراراً رسمياً. الإقرار النهائي يُعدّ ويُراجع مع محاسبك القانوني.</div>';

/* ---------- الرصيد في تاريخ سابق ---------- */
function stockAt(X) {
  const D = S.D, st = {}; for (const id in D.P) st[id] = D.P[id].st;
  if (X >= D.maxD) return st;
  for (const h of D.PH) if (h.d > X) for (const l of h.lines) st[l.p] = (st[l.p] || 0) - l.q - (l.b || 0);
  for (const h of D.PRH) if (h.d > X) for (const l of h.lines) st[l.p] = (st[l.p] || 0) + l.q;
  for (const h of D.SH) if (h.d > X) for (const l of h.lines) st[l.p] = (st[l.p] || 0) + l.q;
  for (const h of D.RH) if (h.d > X) for (const l of h.lines) st[l.p] = (st[l.p] || 0) - l.q;
  for (const c of (S.raw.counts || [])) if (c[1] > X) st[c[2]] = (st[c[2]] || 0) - (c[5] - c[4]);
  return st;
}

/* ================= 1) ضريبة القيمة المضافة ================= */
function vatPeriods() {
  const L = [], f = AC.vat.freq || 'q', start = S.D.minD, end = TODAY;
  if (f === 'm') for (const m of monthsBetween(start, end)) L.push({ key: m, label: mName(m), from: m + '-01', to: mEnd(m) });
  else { const seen = new Set(); for (const m of monthsBetween(start, end)) { const y = m.slice(0, 4), q = Math.ceil(+m.slice(5, 7) / 3), k = `${y}-Q${q}`; if (seen.has(k)) continue; seen.add(k); const fm0 = `${y}-${String(q * 3 - 2).padStart(2, '0')}`, lm = `${y}-${String(q * 3).padStart(2, '0')}`; L.push({ key: k, label: `الربع ${['الأول', 'الثاني', 'الثالث', 'الرابع'][q - 1]} ${y} (${MN[q * 3 - 3]} – ${MN[q * 3 - 1]})`, from: fm0 + '-01', to: mEnd(lm) }); } }
  for (const p of L) { const nm = addD(p.to, 1).slice(0, 7); p.due = mEnd(nm); }
  return L.reverse();
}
function vatCalc(from, to, key) {
  const D = S.D, r = { sStdB: 0, sStdV: 0, sZero: 0, srStdB: 0, srStdV: 0, srZero: 0, pStdB: 0, pStdV: 0, pZero: 0, prStdB: 0, prStdV: 0, prZero: 0, wStdB: 0, wZero: 0, hdrSV: 0, lineSV: 0, riskV: 0, riskSup: {}, months: {} };
  const M = d => r.months[d.slice(0, 7)] ||= { m: d.slice(0, 7), out: 0, outR: 0, inp: 0, inpR: 0, sales: 0, pur: 0 };
  const sups = S.raw.sups || {};
  const EX = AC.vat.excl || {}; r.exc = { n: 0, outB: 0, outV: 0, inB: 0, inV: 0 };
  const skip = (t, h, base, v, out) => { if (!EX[t + ':' + h.id]) return false; r.exc.n++; if (out) { r.exc.outB += base; r.exc.outV += v; } else { r.exc.inB += base; r.exc.inV += v; } return true; };
  for (const h of D.SH) { if (h.d < from || h.d > to || skip('s', h, h.tot - h.tax, h.tax, 1)) continue; r.hdrSV += h.tax; for (const l of h.lines) { r.lineSV += l.tax; if (Math.abs(l.tax) > 0.0005) { r.sStdB += l.tot - l.tax; r.sStdV += l.tax; if (h.w) r.wStdB += l.tot - l.tax; } else { r.sZero += l.tot; if (h.w) r.wZero += l.tot; } } const o = M(h.d); o.out += h.tax; o.sales += h.tot - h.tax; }
  for (const h of D.RH) { if (h.d < from || h.d > to || skip('r', h, -(h.tot - h.tax), -h.tax, 1)) continue; for (const l of h.lines) { if (Math.abs(l.tax) > 0.0005) { r.srStdB += l.tot - l.tax; r.srStdV += l.tax; } else r.srZero += l.tot; } const o = M(h.d); o.outR += h.tax; o.sales -= h.tot - h.tax; }
  for (const h of D.PH) { if (h.d < from || h.d > to || skip('p', h, h.net, h.tax, 0)) continue; let hv = 0; for (const l of h.lines) { if (Math.abs(l.tax) > 0.0005) { r.pStdB += l.net; r.pStdV += l.tax; hv += l.tax; } else r.pZero += l.net; } const sv = sups[h.aid]; if (hv > 0 && !(sv && vatOk(sv[1]))) { r.riskV += hv; r.riskSup[h.sup] = (r.riskSup[h.sup] || 0) + hv; } const o = M(h.d); o.inp += h.tax; o.pur += h.net; }
  for (const h of D.PRH) { if (h.d < from || h.d > to || skip('pr', h, -h.net, -h.tax, 0)) continue; for (const l of h.lines) { if (Math.abs(l.tax) > 0.0005) { r.prStdB += l.net; r.prStdV += l.tax; } else r.prZero += l.net; } const o = M(h.d); o.inpR += h.tax; o.pur -= h.net; }
  const a = (AC.vat.adj || {})[key] || {};
  r.x = { sStdB: AYN(a.sStdB), sStdV: AYN(a.sStdV), sZero: AYN(a.sZero), pStdB: AYN(a.pStdB), pStdV: AYN(a.pStdV), pZero: AYN(a.pZero), corr: AYN(a.corr), credit: AYN(a.credit) };
  r.b1 = [r.sStdB + r.x.sStdB, -r.srStdB, r.sStdV + r.x.sStdV - r.srStdV];
  r.b3 = [r.sZero + r.x.sZero, -r.srZero, 0];
  r.b6 = [r.b1[0] + r.b3[0], r.b1[1] + r.b3[1], r.b1[2]];
  r.b7 = [r.pStdB + r.x.pStdB, -r.prStdB, r.pStdV + r.x.pStdV - r.prStdV];
  r.b10 = [r.pZero + r.x.pZero, -r.prZero, 0];
  r.b12 = [r.b7[0] + r.b10[0], r.b7[1] + r.b10[1], r.b7[2]];
  r.b13 = r.b6[2] - r.b12[2]; r.net = r.b13 + r.x.corr - r.x.credit;
  return r;
}
function vatClassify() {
  if (S.cache.vcls) return S.cache.vcls;
  const STD_G = /تجميل|اكسسوار|إكسسوار|عناي|حفا|ورق|عطور|مستحضرات/, MILK = /حليب|سيريلاك|اطفال|أطفال/;
  const STD_N = /شامبو|بلسم|لوشن|مزيل|عطر|مناديل|حفاض|فوط|صابون|معجون|فرشا|SHAMPOO|CONDITIONER|LOTION|DEODORANT|SUNSCREEN|SPF|SERUM|MAKE ?UP|LIPSTICK|PERFUME|WIPES|DIAPER|PAMPERS|KOTEX|SOAP|TOOTH ?(PASTE|BRUSH)|MOUTHWASH|BODY ?WASH|HAIR|FACE ?WASH|CLEANSER|MICELLAR/i;
  const MEDDEV = /واقي ذكري|عدس|LENS|قطن|رباط|شاش|لاصق|GLOVE|قفاز|لانست|LANCET|ابر |إبر|جهاز|PUMP|ضغط|سكر|حرارة|كمام|MASK|سرنج|SYRINGE|قسطر|عكاز|كرسي|نيبولايزر|معقم|كحول|ALCOHOL|STRIP|شرائط|علبة ادوية|DEVICE|MONITOR/i;
  const DRUG = /\b(TABS?|CAPS?|SYP|SYRUP|SUSP|INJ|AMP|VIAL|SUPP|INHAL\w*|EYE ?DROPS?|EAR ?DROPS?|DROPS|MG|MCG|IU|ML SOL|NEBUL\w*|PEN)\b/i, SUPP = /VITAMIN|VITA|MULTI|OMEGA|ZINC|COLLAGEN|BIOTIN|MAGNESIUM|CALCIUM|IRON|PROBIOTIC|GUMM|CENTRUM|REDOXON|HAIR|NAIL|SKIN|LOZENGE|GUM|فيتامين|اوميغا|أوميغا|كولاجين|مكمل|علكة|حلوى/i;
  const sales = {}; for (const h of S.D.SH) if (inP(h.d)) for (const l of h.lines) sales[l.p] = (sales[l.p] || 0) + l.tot;
  const R = [];
  for (const p of Object.values(S.D.P)) {
    if (!(p.st > 0 || p.vel > 0)) continue; const t = +p.taxp || 0, s = sales[p.id] || 0;
    if (t === 0 && MEDDEV.test(p.name)) continue;
    if (t === 0 && STD_N.test(p.name) && !DRUG.test(p.name)) R.push({ p, kind: 'std', conf: /[\u0600-\u06FF]/.test(p.name) ? 'مرتفع' : 'متوسط', why: 'منتج تجميل/عناية شخصية/ورقيات مسجّل بضريبة 0% — الأصل أنه خاضع 15%', s, imp: s * 15 / 115 });
    else if (t === 0 && STD_G.test(p.gname) && !DRUG.test(p.name)) R.push({ p, kind: 'std', conf: 'متوسط', why: 'في قسم التجميل/الإكسسوار بضريبة 0% — تحقق: إن لم يكن مستلزماً طبياً مؤهلاً فهو خاضع 15%', s, imp: s * 15 / 115 });
    else if (t === 0 && MILK.test(p.gname) && !DRUG.test(p.name)) R.push({ p, kind: 'std', conf: 'متوسط', why: 'حليب/أغذية أطفال بضريبة 0% — تحقق من تصنيفه', s, imp: s * 15 / 115 });
    else if (t === 0 && SUPP.test(p.name)) R.push({ p, kind: 'std', conf: 'متوسط', why: 'مكمل غذائي بضريبة 0% — المكملات غير المسجلة كدواء خاضعة 15%', s, imp: s * 15 / 115 });
    else if (t > 0 && DRUG.test(p.name) && !SUPP.test(p.name) && !STD_N.test(p.name) && /أدوي|ادوي|دواء/.test(p.gname)) R.push({ p, kind: 'zero', conf: 'متوسط', why: 'دواء مسجّل بضريبة 15% — الأدوية المؤهلة صفرية؛ العميل يدفع ضريبة زائدة', s, imp: s * 15 / 115 });
  }
  const mism = []; for (const h of S.D.SH) if (inP(h.d)) for (const l of h.lines) { const p = S.D.P[l.p]; if (p && l.tot > 0 && ((+p.taxp > 0) !== (Math.abs(l.tax) > 0.0005))) mism.push({ h, l, p }); }
  return (S.cache.vcls = { R, mism });
}
PAGES.vat = {
  html() {
    const PL = vatPeriods(); if (!PL.length) return '<div class="empty">لا توجد بيانات</div>';
    const key = S.sub.vatP && PL.find(p => p.key === S.sub.vatP) ? S.sub.vatP : PL[0].key, P = PL.find(p => p.key === key), r = vatCalc(P.from, P.to, key); S._vat = { P, r };
    const sub = S.sub.vatT || 'ret', due = days(TODAY, P.due), cls = vatClassify(), sups = Object.values(S.raw.sups || {});
    const badSup = sups.filter(s => !vatOk(s[1]));
    const row = (n, l, v, strong) => `<tr${strong ? ' style="background:var(--soft);font-weight:800"' : ''}><td class="n">${n}</td><td class="w">${l}</td><td class="n">${fm(v[0], 2)}</td><td class="n">${fm(v[1], 2)}</td><td class="n">${fm(v[2], 2)}</td></tr>`;
    const z = [0, 0, 0], x = r.x, a = (AC.vat.adj || {})[key] || {};
    const inp = (k, l) => `<label>${l}<input type="number" step="0.01" data-vadj="${k}" value="${a[k] ?? ''}"></label>`;
    const partial = P.from < S.D.minD;
    const tabs = [['ret', 'نموذج الإقرار'], ['exc', `استبعاد فواتير (${r.exc.n})`], ['cls', `التحقق من التصنيف الضريبي (${cls.R.length})`], ['sup', `الأرقام الضريبية للموردين (${badSup.length} تحتاج تصحيح)`], ['mon', 'التفصيل الشهري']];
    let body = '';
    if (sub === 'ret') body = card(`نموذج إقرار ضريبة القيمة المضافة — ${esc(P.label)}`, `<div class="tw"><table><thead><tr><th>#</th><th>البند</th><th>المبلغ (ر.س)</th><th>التعديلات (ر.س)</th><th>ضريبة القيمة المضافة (ر.س)</th></tr></thead><tbody>
      ${row(1, 'المبيعات الخاضعة للنسبة الأساسية (15%)', r.b1)}${row(2, 'المبيعات للمواطنين (الخدمات الصحية الخاصة / التعليم الخاص)', z)}${row(3, 'المبيعات المحلية الخاضعة للنسبة الصفرية', r.b3)}${row(4, 'الصادرات', z)}${row(5, 'المبيعات المعفاة', z)}${row(6, 'إجمالي المبيعات', r.b6, 1)}
      ${row(7, 'المشتريات الخاضعة للنسبة الأساسية (15%)', r.b7)}${row(8, 'الاستيرادات الخاضعة للضريبة بالنسبة الأساسية والتي تُدفع في الجمارك', z)}${row(9, 'الاستيرادات الخاضعة للضريبة التي تُطبق عليها آلية الاحتساب العكسي', z)}${row(10, 'المشتريات الخاضعة للنسبة الصفرية', r.b10)}${row(11, 'المشتريات المعفاة', z)}${row(12, 'إجمالي المشتريات', r.b12, 1)}
      <tr style="font-weight:800"><td class="n">13</td><td>إجمالي ضريبة القيمة المضافة المستحقة عن الفترة الحالية</td><td></td><td></td><td class="n">${fm(r.b13, 2)}</td></tr>
      <tr><td class="n">14</td><td>تصحيحات من الفترات السابقة (بين ±5,000 ر.س)</td><td></td><td></td><td class="n">${fm(x.corr, 2)}</td></tr>
      <tr><td class="n">15</td><td>ضريبة القيمة المضافة المرحّلة من الفترة/الفترات السابقة (رصيد دائن)</td><td></td><td></td><td class="n">${fm(-x.credit, 2)}</td></tr>
      <tr style="background:var(--navy);color:#fff;font-weight:900"><td class="n">16</td><td>${r.net >= 0 ? 'صافي الضريبة المستحقة للسداد' : 'صافي الضريبة المستردة / المرحّلة'}</td><td></td><td></td><td class="n">${fm(r.net, 2)}</td></tr></tbody></table></div>
      ${r.exc.n ? `<div class="note" style="margin:8px 0">مستبعد من هذا الإقرار <b>${r.exc.n}</b> فاتورة: ضريبة مخرجات ${fm(r.exc.outV, 2)} ر.س وضريبة مدخلات ${fm(r.exc.inV, 2)} ر.س — راجعها من تبويب «استبعاد فواتير».</div>` : ''}<p class="mut small">المبالغ قبل الضريبة. التعديلات = المرتجعات (مردود المبيعات في المبيعات، ومردود المشتريات في المشتريات). البند 1 و3 يشملان مبيعات وصفتي لأنها توريدات فعلية ضريبياً.</p>`, `<button class="sm" id="vatXl">تصدير Excel</button>`)
      + card('مبالغ من خارج البرنامج وتصحيحات (تُحفظ لهذه الفترة)', `${partial ? `<div class="note" style="margin:0 0 10px">بيانات البرنامج تبدأ من <b>${S.D.minD}</b> بينما تبدأ الفترة من ${P.from}. أضف هنا مبيعات ومشتريات الأيام السابقة من نظامك القديم أو أي فواتير يدوية.</div>` : ''}<div class="form">${inp('sStdB', 'مبيعات خاضعة 15% (قبل الضريبة)')}${inp('sStdV', 'ضريبتها')}${inp('sZero', 'مبيعات صفرية')}${inp('pStdB', 'مشتريات خاضعة 15% (قبل الضريبة)')}${inp('pStdV', 'ضريبتها')}${inp('pZero', 'مشتريات صفرية')}${inp('corr', 'بند 14: تصحيحات فترات سابقة')}${inp('credit', 'بند 15: رصيد دائن مرحّل')}</div>`);
    else if (sub === 'cls') body = `<div class="note" style="margin:0 0 12px">قواعد فحص تلقائية بالاسم والقسم ونسبة الضريبة في بطاقة الصنف. التصنيف النهائي حسب قوائم هيئة الزكاة والضريبة والجمارك وتسجيل الصنف لدى هيئة الغذاء والدواء — صحّح النسبة من بطاقة الصنف في أوريجا.</div>
      <div class="kpis">${kpi('أصناف بضريبة 0% يُرجّح أنها 15%', fm(cls.R.filter(x => x.kind === 'std').length), 'warn', 'ضريبة محتملة غير محصّلة ' + fm(sum(cls.R.filter(x => x.kind === 'std'), x => x.imp)) + ' ر.س في الفترة المحددة أعلاه')}${kpi('أدوية بضريبة 15% يُرجّح أنها صفرية', fm(cls.R.filter(x => x.kind === 'zero').length), '', 'ضريبة زائدة على العملاء ' + fm(sum(cls.R.filter(x => x.kind === 'zero'), x => x.imp)) + ' ر.س')}${kpi('أسطر بيع تخالف بطاقة الصنف', fm(cls.mism.length))}</div>`
      + card('الأصناف المشتبه في تصنيفها الضريبي', table('tVc', { title: 'التحقق من التصنيف الضريبي', sheet: 'التصنيف الضريبي', rows: cls.R, sort: { k: 'الأثر الضريبي', dir: -1 }, cols: [...colItem, { h: 'النسبة الحالية', k: x => (+x.p.taxp || 0) + '%' }, { h: 'المقترح', k: x => x.kind === 'std' ? '15%' : '0%' }, { h: 'الثقة', k: 'conf' }, { h: 'السبب', k: 'why', wrap: 1 }, { h: 'المبيعات في الفترة', k: 's', t: 'money', sum: 1 }, { h: 'الأثر الضريبي', k: 'imp', t: 'money', sum: 1 }] }))
      + (cls.mism.length ? card('أسطر بيع ضريبتها تخالف بطاقة الصنف', table('tVm', { title: 'أسطر تخالف بطاقة الصنف', sheet: 'مخالفة البطاقة', rows: cls.mism, cols: [{ h: 'التاريخ', k: x => x.h.d, t: 'date' }, { h: 'الفاتورة', k: x => x.h.id, t: 'int' }, { h: 'الصنف', k: x => x.p.name, wrap: 1 }, { h: 'نسبة البطاقة', k: x => (+x.p.taxp || 0) + '%' }, { h: 'قيمة السطر', k: x => x.l.tot, t: 'money' }, { h: 'ضريبة السطر', k: x => x.l.tax, t: 'money' }] })) : '');
    else if (sub === 'sup') { const pur = {}; for (const h of S.D.PH) { const o = pur[h.aid] ||= { n: 0, v: 0, t: 0 }; o.n++; o.v += h.tot; o.t += h.tax; } const rows = Object.entries(S.raw.sups || {}).map(([id, s]) => ({ id, name: s[0], vat: s[1], ok: vatOk(s[1]), ...(pur[id] || { n: 0, v: 0, t: 0 }) }));
      body = `<div class="note" style="margin:0 0 12px">لا يحق لك خصم ضريبة المشتريات إلا بفاتورة ضريبية عليها الرقم الضريبي الصحيح للمورد (15 رقماً يبدأ وينتهي بالرقم 3). صحّح الأرقام من بطاقة المورد في أوريجا، واطلب من المورد فاتورة ضريبية صحيحة.</div>
      <div class="kpis">${kpi('موردون برقم صحيح', fm(rows.filter(x => x.ok).length), 'ok')}${kpi('موردون برقم ناقص/خاطئ', fm(rows.filter(x => !x.ok).length), rows.some(x => !x.ok) ? 'bad' : '')}${kpi('ضريبة مشتريات معرّضة للرفض (الفترة)', fm(r.riskV, 2) + ' ر.س', r.riskV > 0 ? 'warn' : '')}</div>`
      + card('الأرقام الضريبية للموردين', table('tVs', { title: 'الأرقام الضريبية للموردين', sheet: 'الأرقام الضريبية', rows, sort: { k: 'الحالة', dir: 1 }, cols: [{ h: 'المورد', k: 'name' }, { h: 'الرقم الضريبي', k: x => x.vat || '—' }, { h: 'عدد الأرقام', k: x => String(x.vat || '').length, t: 'int' }, { h: 'الحالة', k: x => x.ok ? 'صحيح' : !x.vat ? 'غير مسجل' : 'غير صحيح', html: x => `<span class="tag ${x.ok ? 't-ok' : 't-bad'}">${x.ok ? 'صحيح' : !x.vat ? 'غير مسجل' : 'غير صحيح'}</span>` }, { h: 'فواتير الشراء', k: 'n', t: 'int', sum: 1 }, { h: 'قيمة المشتريات', k: 'v', t: 'money', sum: 1 }, { h: 'ضريبة المشتريات', k: 't', t: 'money', sum: 1 }] })); }
    else if (sub === 'exc') body = vatExclBody(P, r);
    else { const R = Object.values(r.months).sort((a, b) => a.m < b.m ? -1 : 1); R.forEach(o => o.net = o.out - o.outR - (o.inp - o.inpR)); S._vatM = R;
      body = `<div class="grid g2">${card('ضريبة المخرجات والمدخلات شهرياً', cv('vatM'))}${card('هيكل المبيعات الضريبي للفترة', cv('vatS'))}</div>` + card('التفصيل الشهري', table('tVt', { title: 'التفصيل الشهري للضريبة', sheet: 'شهري', rows: R, cols: [{ h: 'الشهر', k: o => mName(o.m) }, { h: 'المبيعات قبل الضريبة', k: 'sales', t: 'money', sum: 1 }, { h: 'ضريبة المبيعات', k: 'out', t: 'money', sum: 1 }, { h: 'ضريبة المرتجعات', k: 'outR', t: 'money', sum: 1 }, { h: 'المشتريات قبل الضريبة', k: 'pur', t: 'money', sum: 1 }, { h: 'ضريبة المشتريات', k: 'inp', t: 'money', sum: 1 }, { h: 'ضريبة مردود المشتريات', k: 'inpR', t: 'money', sum: 1 }, { h: 'الصافي', k: 'net', t: 'money', sum: 1 }] })); }
    const zl = S.raw.zatcaLog;
    return `<div class="toolbar" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><label class="mut">الفترة الضريبية <select id="vatP">${PL.map(p => `<option value="${p.key}" ${p.key === key ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select></label><label class="mut">دورية الإقرار <select id="vatF"><option value="q" ${AC.vat.freq !== 'm' ? 'selected' : ''}>ربع سنوي (توريدات ≤ 40 مليون)</option><option value="m" ${AC.vat.freq === 'm' ? 'selected' : ''}>شهري (أكثر من 40 مليون)</option></select></label></div>
    <div class="kpis">${kpi('صافي الضريبة المستحقة', fm(r.net, 2) + ' ر.س', 'hl', esc(P.label))}${kpi('ضريبة المخرجات', fm(r.b6[2], 2) + ' ر.س', '', 'منها وصفتي على مبيعات ' + fm(r.wStdB) + ' ر.س')}${kpi('ضريبة المدخلات', fm(r.b12[2], 2) + ' ر.س')}${kpi('موعد التقديم والسداد', P.due, due < 0 ? 'bad' : due <= 15 ? 'warn' : '', daysTxt(due) + ' — ' + hijri(P.due))}${kpi('ضريبة مدخلات معرّضة للرفض', fm(r.riskV, 2) + ' ر.س', r.riskV > 0 ? 'warn' : '', 'موردون بلا رقم ضريبي صحيح')}${r.exc.n ? kpi('فواتير مستبعدة', fm(r.exc.n), 'warn', 'أثرها على الصافي ' + fm(-(r.exc.outV - r.exc.inV), 2) + ' ر.س') : ''}${kpi('مطابقة الفواتير', Math.abs(r.hdrSV - r.lineSV) < 1 ? 'مطابق' : 'فرق ' + fm(r.hdrSV - r.lineSV, 2), Math.abs(r.hdrSV - r.lineSV) < 1 ? 'ok' : 'warn', 'إجمالي ضريبة الفواتير = مجموع ضريبة الأصناف')}</div>
    ${zl === 0 ? '<div class="note" style="margin:0 0 12px">لم يُسجَّل أي إرسال في سجل الربط مع منصة «فاتورة» داخل قاعدة بيانات أوريجا. تأكد من مزوّد أوريجا أن الربط (المرحلة الثانية من الفوترة الإلكترونية) مفعّل لمنشأتك.</div>' : ''}
    <div class="tabs">${tabs.map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="vatT" data-v="${k}">${l}</button>`).join('')}</div>${body}`;
  },
  after() {
    if ((S.sub.vatT || 'ret') !== 'mon') return; const R = S._vatM || [], r = S._vat.r;
    chart('vatM', 'bar', { labels: R.map(o => mName(o.m)), datasets: [{ label: 'ضريبة المخرجات', data: R.map(o => o.out - o.outR), backgroundColor: NAVY, borderRadius: 4 }, { label: 'ضريبة المدخلات', data: R.map(o => o.inp - o.inpR), backgroundColor: GOLD, borderRadius: 4 }, { type: 'line', label: 'الصافي', data: R.map(o => o.net), borderColor: '#c0392b', tension: .3 }] });
    chart('vatS', 'doughnut', { labels: ['خاضعة 15% (نقدي)', 'خاضعة 15% (وصفتي)', 'صفرية (نقدي)', 'صفرية (وصفتي)'], datasets: [{ data: [r.sStdB - r.wStdB, r.wStdB, r.sZero - r.wZero, r.wZero], backgroundColor: [NAVY, SKY, GOLD, '#9aa8bf'] }] }, { plugins: { legend: { position: 'bottom' } } });
  }
};
function vatExcel() {
  const { P, r } = S._vat, z = [0, 0, 0], L = [[1, 'المبيعات الخاضعة للنسبة الأساسية', ...r.b1], [2, 'المبيعات للمواطنين (الخدمات الصحية/التعليم الخاص)', ...z], [3, 'المبيعات المحلية الخاضعة للنسبة الصفرية', ...r.b3], [4, 'الصادرات', ...z], [5, 'المبيعات المعفاة', ...z], [6, 'إجمالي المبيعات', ...r.b6], [7, 'المشتريات الخاضعة للنسبة الأساسية', ...r.b7], [8, 'الاستيرادات الخاضعة للضريبة المدفوعة في الجمارك', ...z], [9, 'الاستيرادات بآلية الاحتساب العكسي', ...z], [10, 'المشتريات الخاضعة للنسبة الصفرية', ...r.b10], [11, 'المشتريات المعفاة', ...z], [12, 'إجمالي المشتريات', ...r.b12], [13, 'إجمالي الضريبة المستحقة عن الفترة', '', '', r.b13], [14, 'تصحيحات من الفترات السابقة', '', '', r.x.corr], [15, 'الرصيد الدائن المرحّل', '', '', -r.x.credit], [16, 'صافي الضريبة المستحقة', '', '', r.net]];
  const sheets = [{ name: 'الإقرار', title: 'إقرار ضريبة القيمة المضافة — ' + P.label, subtitle: `من ${P.from} إلى ${P.to} — آخر موعد للتقديم والسداد ${P.due}`, columns: [{ h: 'البند', t: 'int' }, { h: 'الوصف', t: 'text', w: 52 }, { h: 'المبلغ', t: 'money' }, { h: 'التعديلات', t: 'money' }, { h: 'الضريبة', t: 'money' }], rows: L.map(x => x.map(v => typeof v === 'number' ? +v.toFixed(2) : v)) }];
  const cls = vatClassify(); sheets.push({ name: 'التصنيف الضريبي', title: 'أصناف تحتاج مراجعة التصنيف الضريبي', columns: [{ h: 'الباركود', t: 'text' }, { h: 'الصنف', t: 'text', w: 44 }, { h: 'النسبة الحالية', t: 'text' }, { h: 'المقترح', t: 'text' }, { h: 'السبب', t: 'text', w: 50 }, { h: 'الأثر الضريبي', t: 'money', sum: 1 }], rows: cls.R.map(x => [x.p.code, x.p.name, (+x.p.taxp || 0) + '%', x.kind === 'std' ? '15%' : '0%', x.why, +x.imp.toFixed(2)]) });
  const XL = vatExclRows(P).filter(x => x.ex); if (XL.length) sheets.push({ name: 'الفواتير المستبعدة', title: 'فواتير مستبعدة من الإقرار — ' + P.label, columns: [{ h: 'النوع', t: 'text' }, { h: 'رقم الفاتورة', t: 'int' }, { h: 'التاريخ', t: 'date' }, { h: 'الطرف', t: 'text', w: 30 }, { h: 'المبلغ قبل الضريبة', t: 'money', sum: 1 }, { h: 'الضريبة', t: 'money', sum: 1 }, { h: 'السبب', t: 'text', w: 40 }], rows: XL.map(x => [x.tn, x.id, x.d, x.party, +x.base.toFixed(2), +x.tax.toFixed(2), x.ex.reason || '']) });
  sheets.push({ name: 'الأرقام الضريبية', title: 'الأرقام الضريبية للموردين', columns: [{ h: 'المورد', t: 'text', w: 40 }, { h: 'الرقم الضريبي', t: 'text', w: 22 }, { h: 'الحالة', t: 'text' }], rows: Object.values(S.raw.sups || {}).map(s => [s[0], s[1] || '—', vatOk(s[1]) ? 'صحيح' : 'يحتاج تصحيح']) });
  exportSheets(`إقرار القيمة المضافة ${P.key}.xlsx`, sheets);
}

const VX_T = { s: 'فاتورة مبيعات', r: 'مردود مبيعات', p: 'فاتورة مشتريات', pr: 'مردود مشتريات' };
function vatExclRows(P) {
  const EX = AC.vat.excl || {}, D = S.D, L = [], inP_ = h => h.d >= P.from && h.d <= P.to;
  const add = (t, h, party, base, tax, extra) => L.push({ t, tn: VX_T[t], key: t + ':' + h.id, id: h.id, d: h.d, party, base, tax, extra, ex: EX[t + ':' + h.id] });
  for (const h of D.SH) if (inP_(h)) add('s', h, h.acc || h.u, h.tot - h.tax, h.tax, h.w ? 'وصفتي' : h.u);
  for (const h of D.RH) if (inP_(h)) add('r', h, h.acc || h.u, h.tot - h.tax, h.tax, h.w ? 'وصفتي' : h.u);
  for (const h of D.PH) if (inP_(h)) add('p', h, h.sup, h.net, h.tax, (S.raw.sups || {})[h.aid] && vatOk(S.raw.sups[h.aid][1]) ? 'رقم ضريبي صحيح' : 'بلا رقم ضريبي صحيح');
  for (const h of D.PRH) if (inP_(h)) add('pr', h, h.sup, h.net, h.tax, '');
  return L;
}
function vatExclBody(P, r) {
  const T = S.sub.vxType || 'x', onlyTax = S.sub.vxTax !== false, all = vatExclRows(P);
  const rows = all.filter(x => (T === 'x' ? x.ex : x.t === T) && (!onlyTax || T === 'x' || Math.abs(x.tax) > 0.005));
  const ex = all.filter(x => x.ex), sOut = sum(ex.filter(x => x.t === 's'), x => x.tax) - sum(ex.filter(x => x.t === 'r'), x => x.tax), sIn = sum(ex.filter(x => x.t === 'p'), x => x.tax) - sum(ex.filter(x => x.t === 'pr'), x => x.tax);
  return `<div class="note" style="margin:0 0 12px">ضع علامة على أي فاتورة لا تريد احتسابها في هذا الإقرار (مثل فاتورة مكررة، أو فاتورة تخص فترة أخرى، أو فاتورة شراء بلا فاتورة ضريبية صحيحة من المورد)، واكتب السبب. يُعاد حساب الإقرار فوراً، ويظهر الاستبعاد في ملف Excel. الاستبعاد يخص الإقرار فقط ولا يغيّر شيئاً في برنامج الكاشير.</div>
  <div class="kpis">${kpi('فواتير مستبعدة', fm(ex.length), ex.length ? 'warn' : '', esc(P.label))}${kpi('ضريبة مخرجات مستبعدة', fm(sOut, 2) + ' ر.س')}${kpi('ضريبة مدخلات مستبعدة', fm(sIn, 2) + ' ر.س')}${kpi('أثرها على صافي الضريبة', fm(sIn - sOut, 2) + ' ر.س', '', 'موجب = يزيد المستحق للسداد، سالب = يقلله')}</div>
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><label class="mut">عرض <select id="vxType"><option value="x" ${T === 'x' ? 'selected' : ''}>المستبعدة فقط</option>${Object.entries(VX_T).map(([k, v]) => `<option value="${k}" ${T === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>${T !== 'x' ? `<label class="mut" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="vxTax" ${onlyTax ? 'checked' : ''} style="width:auto"> الفواتير التي عليها ضريبة فقط</label>` : ''}
  <span style="margin-inline-start:auto"></span><input id="vxIds" placeholder="أرقام فواتير مفصولة بفاصلة" style="width:230px"><select id="vxIdsT">${Object.entries(VX_T).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input id="vxIdsR" placeholder="السبب" style="width:160px"><button class="sm pri" id="vxAdd">استبعاد</button>${ex.length ? '<button class="sm link" id="vxClr">إلغاء كل الاستبعادات في الفترة</button>' : ''}</div>
  ${card(T === 'x' ? 'الفواتير المستبعدة' : VX_T[T] + ' — ' + esc(P.label), table('tVx', { title: 'الفواتير المستبعدة من الإقرار', sheet: 'مستبعدة', rows, sort: { k: 'الضريبة', dir: -1 }, cols: [{ h: 'استبعاد', k: x => x.ex ? 'مستبعدة' : '', html: x => `<input type="checkbox" data-vx="${x.key}" ${x.ex ? 'checked' : ''} style="width:auto">` }, { h: 'النوع', k: 'tn' }, { h: 'رقم الفاتورة', k: 'id', t: 'int' }, { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'الطرف', k: 'party', wrap: 1 }, { h: 'ملاحظة', k: 'extra' }, { h: 'المبلغ قبل الضريبة', k: 'base', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'سبب الاستبعاد', k: x => x.ex ? x.ex.reason : '', html: x => x.ex ? `<input data-vxr="${x.key}" value="${esc(x.ex.reason || '')}" placeholder="اكتب السبب" style="width:180px">` : '' }] }))}`;
}

/* ================= 2) ذمم الموردين ================= */
function supLedger(asOf = '9999') {
  const cfg = AC.sup, def = +S.set.supDays || 30, by = {};
  const S_ = n => by[n] ||= { sup: n, inv: [], pur: 0, ret: 0, paid: 0, opening: AYN((cfg[n] || {}).opening), days: (cfg[n] || {}).days ?? def, lastPay: '' };
  for (const h of S.D.PH) if (h.d <= asOf) { const o = S_(h.sup); o.inv.push({ id: h.id, d: h.d, amt: h.tot, due: addD(h.d, +o.days || 0), left: h.tot }); o.pur += h.tot; }
  for (const h of S.D.PRH) if (h.d <= asOf) S_(h.sup).ret += h.tot;
  for (const p of AC.pays) if (p.d <= asOf) { const o = S_(p.sup); o.paid += +p.amt; if (p.d > o.lastPay) o.lastPay = p.d; if (p.inv && p.inv.length) (o.tp ||= []).push(p); }
  for (const n in cfg) if (AYN(cfg[n].opening)) S_(n);
  const L = Object.values(by);
  for (const o of L) {
    if (o.opening) o.inv.unshift({ id: 'رصيد افتتاحي', d: S.D.minD, amt: o.opening, due: S.D.minD, left: o.opening });
    o.inv.sort((a, b) => a.d < b.d ? -1 : 1); let credit = o.paid + o.ret;
    // السداد المحدد لفواتير بعينها يُطبَّق عليها أولاً، والباقي يُوزَّع على الأقدم
    for (const p of o.tp || []) { let a = +p.amt; credit -= a; for (const id of p.inv) { const i = o.inv.find(x => String(x.id) === String(id)); if (!i || a <= 0) continue; const t = Math.min(i.left, a); i.left -= t; a -= t; i.settled = p.d; } credit += a; }
    for (const i of o.inv) { const t = Math.min(i.left, credit); i.left -= t; credit -= t; }
    o.adv = credit; o.bal = sum(o.inv, i => i.left) - credit;
    const ref = asOf === '9999' ? TODAY : asOf; o.b = [0, 0, 0, 0, 0]; o.overdue = 0; o.next7 = 0; o.oldestDue = '';
    for (const i of o.inv) { if (i.left <= 0.005) continue; const late = days(i.due, ref); const k = late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4; o.b[k] += i.left; if (late > 0) o.overdue += i.left; else if (late > -7) o.next7 += i.left; if (!o.oldestDue || i.due < o.oldestDue) o.oldestDue = i.due; }
  }
  return L.sort((a, b) => b.bal - a.bal);
}
PAGES.payables = {
  html() {
    const L = supLedger(), tot = sum(L, o => o.bal), od = sum(L, o => o.overdue), n7 = sum(L, o => o.next7), sub = S.sub.payT || 'sum';
    const d90 = addD(S.D.maxD, -89), pur90 = sum(S.D.PH.filter(h => h.d >= d90), h => h.tot), span = Math.min(90, days(S.D.minD, S.D.maxD) + 1), dpo = pur90 ? tot / (pur90 / span) : NaN;
    const supNames = [...new Set([...S.D.PH.map(h => h.sup), ...Object.keys(AC.sup)])].sort();
    let body = '';
    if (sub === 'sum') body = card('أرصدة الموردين وأعمار الديون', table('tPy', { title: 'أعمار ديون الموردين', sheet: 'أعمار الديون', rows: L, sort: { k: 'الرصيد المستحق', dir: -1 }, cols: [{ h: 'المورد', k: 'sup' }, { h: 'مدة السداد (يوم)', k: 'days', t: 'int', html: o => `<input type="number" data-sdays="${esc(o.sup)}" value="${o.days}" style="width:70px">` }, { h: 'رصيد افتتاحي', k: 'opening', t: 'money', html: o => `<input type="number" data-sopen="${esc(o.sup)}" value="${o.opening || ''}" style="width:100px">` }, { h: 'المشتريات', k: 'pur', t: 'money', sum: 1 }, { h: 'المرتجعات', k: 'ret', t: 'money', sum: 1 }, { h: 'المسدد', k: 'paid', t: 'money', sum: 1 }, { h: 'الرصيد المستحق', k: 'bal', t: 'money', sum: 1 }, { h: 'غير مستحق بعد', k: o => o.b[0], t: 'money', sum: 1 }, { h: 'متأخر 1-30', k: o => o.b[1], t: 'money', sum: 1 }, { h: 'متأخر 31-60', k: o => o.b[2], t: 'money', sum: 1 }, { h: 'متأخر 61-90', k: o => o.b[3], t: 'money', sum: 1 }, { h: 'متأخر +90', k: o => o.b[4], t: 'money', sum: 1 }, { h: 'أقدم استحقاق', k: 'oldestDue', t: 'date' }, { h: 'آخر سداد', k: 'lastPay', t: 'date' }, { h: '', k: () => '', html: o => o.bal > 0.01 ? `<button class="sm" data-spayall="${esc(o.sup)}">تسوية حتى تاريخ…</button>` : '' }] }));
    else if (sub === 'inv') {
      const rows = L.flatMap(o => o.inv.filter(i => i.left > 0.005).map(i => ({ ...i, sup: o.sup, late: days(i.due, TODAY), key: o.sup + '|' + i.id })));
      const sel = S._pySel ||= new Set(); for (const k of [...sel]) if (!rows.some(r => r.key === k)) sel.delete(k);
      const chosen = rows.filter(r => sel.has(r.key)), tot = sum(chosen, r => r.left), sups = new Set(chosen.map(r => r.sup));
      const fs = S.sub.pyF || '', V = fs ? rows.filter(r => r.sup === fs) : rows;
      const bar = `<div class="py-bar ${chosen.length ? 'on' : ''}"><div class="py-sel"><b>${chosen.length ? `تم تحديد ${fm(chosen.length)} فاتورة` : 'حدد الفواتير المراد تسويتها'}</b>${chosen.length ? `<span>الإجمالي <b>${fm(tot, 2)}</b> ر.س${sups.size > 1 ? ` — ${sups.size} موردين (سيُسجَّل سداد لكل مورد)` : ` — ${esc([...sups][0])}`}</span>` : '<span class="mut small">اختر من القائمة أو استخدم «تحديد كل فواتير المورد»</span>'}</div>
        <label>التاريخ<input type="date" id="psD" value="${TODAY}"></label><label>الطريقة<select id="psM"><option>تحويل بنكي</option><option>نقداً</option><option>شيك</option><option>مقاصة</option><option>تسوية</option></select></label><label>المرجع<input id="psR" placeholder="رقم الحوالة / الشيك"></label>
        <button class="pri" id="psGo" ${chosen.length ? '' : 'disabled'}>✔ تسوية المحدد</button>${chosen.length ? '<button class="sm link" id="psClr">إلغاء التحديد</button>' : ''}</div>
        <div class="py-tools"><label>المورد <select id="pyF"><option value="">كل الموردين</option>${[...new Set(rows.map(r => r.sup))].sort().map(n => `<option ${fs === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>${fs ? `<button class="sm" id="psAllSup">تحديد كل فواتير ${esc(fs)} (${fm(V.length)})</button>` : ''}<button class="sm" id="psLate">تحديد المتأخرة${fs ? '' : ' (كل الموردين)'}</button></div>`;
      body = card('الفواتير غير المسددة', bar + table('tPi', { title: 'فواتير الموردين غير المسددة', sheet: 'فواتير غير مسددة', rows: V, sort: { k: 'التأخير (يوم)', dir: -1 }, cols: [{ h: '✔', k: () => '', html: i => `<input type="checkbox" class="py-ck" data-pysel="${esc(i.key)}" ${sel.has(i.key) ? 'checked' : ''}>` }, { h: 'المورد', k: 'sup' }, { h: 'الفاتورة', k: 'id' }, { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'الاستحقاق', k: 'due', t: 'date' }, { h: 'القيمة', k: 'amt', t: 'money', sum: 1 }, { h: 'المتبقي', k: 'left', t: 'money', sum: 1 }, { h: 'التأخير (يوم)', k: 'late', t: 'int', html: i => `<span class="tag ${i.late > 0 ? 't-bad' : i.late > -7 ? 't-warn' : 't-ok'}">${daysTxt(-i.late)}</span>` }, { h: '', k: () => '', html: i => `<button class="sm" data-pyone="${esc(i.key)}">تسوية</button>` }] }));
    }
    else body = card('سجل السداد للموردين', table('tPp', { title: 'سجل السداد للموردين', sheet: 'السداد', rows: AC.pays, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'المورد', k: 'sup' }, { h: 'المبلغ', k: 'amt', t: 'money', sum: 1 }, { h: 'الطريقة', k: 'method' }, { h: 'المرجع', k: 'ref' }, { h: 'الفواتير المسددة', k: p => (p.inv || []).join('، '), wrap: 1 }, { h: 'ملاحظات', k: 'note', wrap: 1 }, { h: '', k: () => '', html: p => `<button class="sm link" data-pdel="${p.id}">حذف</button>` }] }));
    return (!AC.pays.length ? `<div class="note" style="margin:0 0 12px;background:#fde2de;color:#8c1d12"><b>ابدأ من هنا:</b> لم تُسجَّل أي مدفوعات بعد، فكل فواتير الشراء منذ ${S.D.minD} تظهر غير مسددة. استخدم زر «تسوية حتى تاريخ…» لكل مورد لاعتبار الفواتير التي سددتها مسددة، ثم سجّل كل سداد جديد.</div>` : '') + `<div class="note" style="margin:0 0 12px">أوريجا لا يسجّل مدفوعاتك للموردين، لذلك سجّلها هنا (أو استخدم «تسوية حتى تاريخ» لاعتبار الفواتير القديمة مسددة). السداد يُخصم من أقدم فاتورة أولاً، ومردود المشتريات يُخصم تلقائياً. تاريخ الاستحقاق = تاريخ الفاتورة + مدة السداد للمورد.</div>
    <div class="kpis">${kpi('إجمالي المستحق للموردين', fm(tot) + ' ر.س', 'hl')}${kpi('متأخر السداد', fm(od) + ' ر.س', od > 0 ? 'bad' : '', L.filter(o => o.overdue > 0).length + ' مورد')}${kpi('يستحق خلال 7 أيام', fm(n7) + ' ر.س', n7 > 0 ? 'warn' : '')}${kpi('أيام سداد الموردين DPO', fm(dpo) + ' يوم', '', 'الرصيد ÷ متوسط المشتريات اليومية')}${kpi('المسدد المسجل', fm(sum(AC.pays, p => +p.amt)) + ' ر.س', '', AC.pays.length + ' عملية')}</div>
    <div class="grid g2">${card('أعمار الديون', cv('pyA'))}${card('جدول الاستحقاقات للأسابيع القادمة', cv('pyW'))}</div>
    ${card('تسجيل سداد لمورد', `<div class="form"><label>المورد<select id="pyS">${supNames.map(n => `<option>${esc(n)}</option>`).join('')}</select></label><label>التاريخ<input type="date" id="pyD" value="${TODAY}"></label><label>المبلغ<input type="number" id="pyAm" step="0.01"></label><label>الطريقة<select id="pyM"><option>تحويل بنكي</option><option>نقداً</option><option>شيك</option><option>مقاصة</option></select></label><label>المرجع<input id="pyR"></label><label>ملاحظات<input id="pyN"></label></div><button class="pri" id="pyAdd" style="margin-top:10px">حفظ السداد</button> <label class="mut small" style="margin-inline-start:12px">مدة السداد الافتراضية لكل الموردين <input type="number" id="pyDef" value="${+S.set.supDays || 30}" style="width:70px"> يوم</label>`)}
    <div class="tabs">${[['sum', 'ملخص الموردين'], ['inv', 'الفواتير غير المسددة'], ['pay', 'سجل السداد']].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="payT" data-v="${k}">${l}</button>`).join('')}</div>${body}`;
  },
  after() {
    const L = supLedger(), lb = ['غير مستحق', '1-30', '31-60', '61-90', '+90'];
    chart('pyA', 'bar', { labels: lb, datasets: [{ label: 'ر.س', data: lb.map((_, i) => sum(L, o => o.b[i])), backgroundColor: ['#12805a', '#e6a23c', '#e67e22', '#d35400', '#c0392b'], borderRadius: 5 }] }, { plugins: { legend: { display: false } } });
    const W = []; for (let i = 0; i < 8; i++) W.push(addD(weekStart(TODAY), i * 7)); const v = W.map(() => 0); let over = 0;
    for (const o of L) for (const iv of o.inv) { if (iv.left <= 0.005) continue; if (iv.due < W[0]) { over += iv.left; continue; } const k = W.findIndex((w, j) => iv.due >= w && (j === 7 || iv.due < W[j + 1])); if (k >= 0) v[k] += iv.left; }
    chart('pyW', 'bar', { labels: ['متأخر', ...W.map(w => 'أسبوع ' + w.slice(5))], datasets: [{ label: 'مستحق', data: [over, ...v], backgroundColor: ['#c0392b', ...v.map(() => NAVY)], borderRadius: 5 }] }, { plugins: { legend: { display: false } } });
  }
};

/* ================= 3) مستحقات وصفتي ================= */
// المستحق من وصفتي = تكلفة نوبكو + (تكلفة أوريجا − تكلفة نوبكو) + العمولة الشهرية = تكلفة أوريجا (صافي) + العمولة
function wasfatyAR(asOf = '9999') {
  if (asOf === '9999' && S.cache && S.cache.warAR) return S.cache.warAR;
  const m = {}; const M = k => m[k] ||= { m: k, pub: 0, cost: 0, retCost: 0, ret: 0, nup: 0, retNup: 0, n: 0, col: 0, rej: 0, comm: 0, lastCol: '' };
  const WASe = (window.WAS && S.wasList) ? window.WAS : null, P = S.D.P;
  for (const h of S.D.SH) if (h.w && h.d <= asOf) { const o = M(h.d.slice(0, 7)); o.pub += h.tot; o.cost += h.cost; o.n++; if (WASe) for (const l of h.lines) { const r = WASe.resolve(P[l.p] || {}, l.p); if (r.w && r.w.price != null) o.nup += l.q * r.w.price; } }
  for (const h of S.D.RH) if (h.w && h.d <= asOf) { const o = M(h.d.slice(0, 7)); o.ret += h.tot; o.retCost += h.cost; if (WASe) for (const l of (h.lines || [])) { const r = WASe.resolve(P[l.p] || {}, l.p); if (r.w && r.w.price != null) o.retNup += l.q * r.w.price; } }
  for (const e of AC.war) if ((e.d || '0') <= asOf) { const o = M(e.m); if (e.type === 'rej') o.rej += +e.amt; else { o.col += +e.amt; if (e.d > o.lastCol) o.lastCol = e.d; } }
  const comm = AC.wasComm || {};
  for (const k in comm) if (+comm[k]) M(k); // أظهر الأشهر التي لها عمولة فقط
  const ref = asOf === '9999' ? TODAY : asOf;
  const res = Object.values(m).sort((a, b) => a.m < b.m ? -1 : 1).map(o => {
    o.comm = +(comm[o.m] || 0);
    o.costNet = o.cost - o.retCost;            // تكلفة أوريجا صافي المرتجعات
    o.nupNet = o.nup - o.retNup;              // تكلفة نوبكو صافي المرتجعات
    o.diff = o.costNet - o.nupNet;            // الفرق: أوريجا − نوبكو
    o.claim = o.nupNet + o.diff + o.comm;     // المستحق = نوبكو + (أوريجا − نوبكو) + العمولة
    o.net = o.claim;                          // صافي المطالبة = المستحق
    o.out = o.net - o.col - o.rej;            // المتبقي
    o.age = Math.max(0, days(mEnd(o.m), ref));
    o.colR = o.net ? o.col / o.net : NaN; o.rejR = o.net ? o.rej / o.net : NaN;
    o.colDays = o.lastCol ? days(mEnd(o.m), o.lastCol) : NaN;
    return o;
  });
  if (asOf === '9999' && S.cache) S.cache.warAR = res;
  return res;
}
// مقارنة أسعار مبيعات وصفتي خلال الفترة: سعر الجمهور / تكلفة أوريجا / تكلفة نوبكو
function wasPriceCalc() {
  const WASe = window.WAS; let pub = 0, oreg = 0, nup = 0, nupQty = 0, totQty = 0;
  for (const h of S.D.SH) { if (!h.w || !inP(h.d)) continue; for (const l of h.lines) { pub += l.tot; oreg += l.cost; totQty += l.q; const r = WASe ? WASe.resolve(S.D.P[l.p] || {}, l.p) : { w: null }; if (r.w && r.w.price != null) { nup += l.q * r.w.price; nupQty += l.q; } } }
  return { pub, oreg, nup, nupQty, totQty, cov: totQty ? nupQty / totQty : 0 };
}
PAGES.wasar = {
  html() {
    const Rall = wasfatyAR(), fromM = (S.from || '').slice(0, 7), toM = (S.to || '').slice(0, 7);
    const R = Rall.filter(o => o.m >= fromM && o.m <= toM); // احترام الفترة المحددة أعلى الصفحة
    const out = sum(R, o => Math.max(0, o.out)), old = R.filter(o => o.out > 1 && o.age > 60), cd = R.filter(o => fin(o.colDays)), months = Rall.map(o => o.m);
    const PCW = wasPriceCalc();
    const calcCard = card('مقارنة أسعار مبيعات وصفتي خلال الفترة المحددة', `
      <div class="kpis">
        ${kpi('① إجمالي سعر الجمهور', fm(PCW.pub, 2) + ' ر.س', 'hl', 'قيمة مبيعات وصفتي')}
        ${kpi('② إجمالي تكلفة المبيعات (أوريجا)', fm(PCW.oreg, 2) + ' ر.س')}
        ${kpi('③ إجمالي تكلفة المبيعات (نوبكو)', fm(PCW.nup, 2) + ' ر.س', PCW.cov < 0.999 ? 'warn' : '', 'تغطية السعر ' + pc(PCW.cov))}
      </div>
      <div class="kpis">
        ${kpi('الفرق: الجمهور − أوريجا (①−②)', fm(PCW.pub - PCW.oreg, 2) + ' ر.س', PCW.pub - PCW.oreg >= 0 ? 'good' : 'bad', 'مجمل ربح وصفتي على تكلفة أوريجا')}
        ${kpi('الفرق: الجمهور − نوبكو (①−③)', fm(PCW.pub - PCW.nup, 2) + ' ر.س', PCW.pub - PCW.nup >= 0 ? 'good' : 'bad', 'الفرق على سعر نوبكو')}
        ${kpi('الفرق: أوريجا − نوبكو (②−③)', fm(PCW.oreg - PCW.nup, 2) + ' ر.س', PCW.oreg - PCW.nup >= 0 ? 'good' : 'bad', 'فرق تكلفتك عن سعر نوبكو')}
      </div>
      ${PCW.cov < 0.999 ? `<div class="note" style="background:#fdf0ee;border-color:#f3c9bf;margin-top:8px">تكلفة نوبكو محسوبة على ${pc(PCW.cov)} من الكمية المصروفة فقط (الأصناف المرتبطة). اربط باقي الأصناف من «سعر نوبكو ← غير مرتبطة» ليكتمل الحساب.</div>` : ''}`);
    const curM = months.length ? months[months.length - 1] : (TODAY.slice(0, 7));
    const commCur = +((AC.wasComm || {})[curM] || 0);
    return `<div class="note" style="margin:0 0 12px">المستحق من وصفتي = <b>تكلفة المبيعات (نوبكو) + (تكلفة أوريجا − تكلفة نوبكو) + العمولة الشهرية</b> التي تُدخلها لكل شهر (أي تكلفة أوريجا صافي المرتجعات + العمولة). كل الأرقام أدناه <b>تحترم الفترة المحددة أعلى الصفحة</b> (${R.length ? mName(R[0].m) + (R.length > 1 ? ' — ' + mName(R[R.length - 1].m) : '') : 'لا أشهر في الفترة'}). سجّل العمولة لكل شهر، ثم سجّل ما يصلك من تحصيل أو رفض/خصم.</div>
    ${calcCard}
    <div class="kpis">${kpi('المستحق من وصفتي', fm(out) + ' ر.س', 'hl', 'خلال الفترة — تكلفة أوريجا + العمولة − المحصّل')}${kpi('مطالبات عمرها +60 يوم', fm(sum(old, o => o.out)) + ' ر.س', old.length ? 'bad' : '', old.length + ' شهر')}${kpi('المحصّل', fm(sum(R, o => o.col)) + ' ر.س', '', pc(sum(R, o => o.col) / (sum(R, o => o.net) || 1)))}${kpi('المرفوض / المخصوم', fm(sum(R, o => o.rej)) + ' ر.س', '', pc(sum(R, o => o.rej) / (sum(R, o => o.net) || 1)))}${kpi('إجمالي العمولة المسجّلة', fm(sum(R, o => o.comm)) + ' ر.س', '', 'خلال الفترة')}</div>
    <div class="grid g2">${card('المطالبات والتحصيل شهرياً', cv('waM', 'tall'))}${card('تسجيل عمولة الشهر والتحصيل', `
      <div class="form" style="border-bottom:1px dashed var(--bd,#d9e1ef);padding-bottom:10px;margin-bottom:10px">
        <label>شهر العمولة<select id="waCmMo">${months.slice().reverse().map(m => `<option value="${m}">${mName(m)}</option>`).join('') || `<option value="${curM}">${mName(curM)}</option>`}</select></label>
        <label>عمولة وصفتي لهذا الشهر (ر.س)<input type="number" id="waCmAm" step="0.01" value="${commCur || ''}" placeholder="مثال: 1500"></label>
        <button class="pri" id="waCmAdd" style="align-self:end">حفظ العمولة</button>
      </div>
      <div class="form"><label>شهر المطالبة<select id="waMo">${months.slice().reverse().map(m => `<option value="${m}">${mName(m)}</option>`).join('')}</select></label><label>النوع<select id="waTy"><option value="col">تحصيل</option><option value="rej">رفض / خصم</option></select></label><label>المبلغ<input type="number" id="waAm" step="0.01"></label><label>تاريخ الاستلام<input type="date" id="waD" value="${TODAY}"></label><label>ملاحظات (سبب الرفض…)<input id="waN"></label></div><button class="pri" id="waAdd" style="margin-top:10px">حفظ التحصيل/الرفض</button>`)}</div>
    ${card('كشف مستحقات وصفتي الشهري', table('tWa', { title: 'مستحقات وصفتي', sheet: 'مستحقات وصفتي', rows: R, cols: [{ h: 'الشهر', k: o => mName(o.m) }, { h: 'عدد الوصفات', k: 'n', t: 'int', sum: 1 }, { h: 'سعر الجمهور', k: 'pub', t: 'money', sum: 1 }, { h: 'تكلفة نوبكو', k: 'nupNet', t: 'money', sum: 1 }, { h: 'الفرق (أوريجا − نوبكو)', k: 'diff', t: 'money', sum: 1 }, { h: 'تكلفة أوريجا', k: 'costNet', t: 'money', sum: 1 }, { h: 'العمولة', k: 'comm', t: 'money', sum: 1 }, { h: 'المستحق (نوبكو + الفرق + العمولة)', k: 'claim', t: 'money', sum: 1 }, { h: 'المحصّل', k: 'col', t: 'money', sum: 1 }, { h: 'المرفوض/المخصوم', k: 'rej', t: 'money', sum: 1 }, { h: 'المتبقي', k: 'out', t: 'money', sum: 1 }, { h: 'نسبة التحصيل', k: 'colR', t: 'pct' }, { h: 'العمر (يوم)', k: 'age', t: 'int', html: o => `<span class="tag ${o.out <= 1 ? 't-ok' : o.age > 90 ? 't-bad' : o.age > 60 ? 't-warn' : 't-info'}">${o.out <= 1 ? 'مُسوّى' : o.age + ' يوم'}</span>` }] }))}
    ${AC.war.length ? card('سجل التحصيل والرفض', table('tWe', { title: 'سجل تحصيل وصفتي', sheet: 'سجل التحصيل', rows: AC.war, sort: { k: 'تاريخ الاستلام', dir: -1 }, cols: [{ h: 'تاريخ الاستلام', k: 'd', t: 'date' }, { h: 'شهر المطالبة', k: e => mName(e.m) }, { h: 'النوع', k: e => e.type === 'rej' ? 'رفض/خصم' : 'تحصيل' }, { h: 'المبلغ', k: 'amt', t: 'money', sum: 1 }, { h: 'ملاحظات', k: 'note', wrap: 1 }, { h: '', k: () => '', html: e => `<button class="sm link" data-wdel="${e.id}">حذف</button>` }] })) : ''}`;
  },
  after() { const fromM = (S.from || '').slice(0, 7), toM = (S.to || '').slice(0, 7); const R = wasfatyAR().filter(o => o.m >= fromM && o.m <= toM); chart('waM', 'bar', { labels: R.map(o => mName(o.m)), datasets: [{ label: 'المحصّل', data: R.map(o => o.col), backgroundColor: '#12805a', stack: 's', borderRadius: 4 }, { label: 'المرفوض', data: R.map(o => o.rej), backgroundColor: '#c0392b', stack: 's' }, { label: 'المتبقي', data: R.map(o => Math.max(0, o.out)), backgroundColor: GOLD, stack: 's', borderRadius: 4 }] }, { scales: { x: { stacked: true }, y: { stacked: true } } }); }
};

/* ================= 4) التدفق النقدي ================= */
function monthlyExpense(m) { const e = (S.expenses || {})[m]; if (e && sum(EXP_CATS, k => +e[k] || 0) > 0) return sum(EXP_CATS, k => +e[k] || 0); const b = sum(EXP_CATS, k => +AC.bud[k] || 0); if (b) return b; const ms = Object.keys(S.expenses || {}).sort(); const last = ms.reverse().find(x => sum(EXP_CATS, k => +(S.expenses[x] || {})[k] || 0) > 0); return last ? sum(EXP_CATS, k => +S.expenses[last][k] || 0) : 0; }
function cashFlow() {
  const W = {}, wk = d => W[weekStart(d)] ||= { w: weekStart(d), sales: 0, was: 0, sup: 0, exp: 0, dr: 0, fc: false };
  const first = weekStart(S.D.minD);
  for (const h of S.D.SH) if (!h.w) wk(h.d).sales += h.tot;
  for (const h of S.D.RH) if (!h.w) wk(h.d).sales -= h.tot;
  for (const e of AC.war) if (e.type !== 'rej' && e.d >= first) wk(e.d).was += +e.amt;
  for (const p of AC.pays) if (p.d >= first) wk(p.d).sup += +p.amt;
  for (const d of AC.draws) if (d.d >= first) wk(d.d).dr += +d.amt;
  for (let d = first; d <= TODAY; d = addD(d, 1)) { const m = d.slice(0, 7), dim = +mEnd(m).slice(8); wk(d).exp += monthlyExpense(m) / dim; }
  const hist = Object.values(W).filter(o => o.w <= weekStart(TODAY)).sort((a, b) => a.w < b.w ? -1 : 1);
  const recent = hist.filter(o => o.w < weekStart(TODAY)).slice(-4), avgS = recent.length ? sum(recent, o => o.sales) / recent.length : 0;
  const recD = AC.draws.filter(d => d.d >= addD(TODAY, -56)), avgDr = sum(recD, d => +d.amt) / 8;
  const lag = +(AC.cf.wasLag || 60), war = wasfatyAR(), L = supLedger(), F = [];
  for (let i = 1; i <= 8; i++) {
    const w = addD(weekStart(TODAY), i * 7), we = addD(w, 6), o = { w, sales: avgS, was: 0, sup: 0, exp: 0, dr: avgDr, fc: true };
    for (const r of war) { if (r.out <= 1) continue; const exp = addD(mEnd(r.m), lag); if ((exp >= w && exp <= we) || (i === 1 && exp < w)) o.was += r.out; }
    for (const s of L) for (const iv of s.inv) { if (iv.left <= 0.005) continue; if ((iv.due >= w && iv.due <= we) || (i === 1 && iv.due < w)) o.sup += iv.left; }
    for (let d = w; d <= we; d = addD(d, 1)) { const m = d.slice(0, 7); o.exp += monthlyExpense(m) / +mEnd(m).slice(8); }
    F.push(o);
  }
  let bal = AYN(AC.cf.opening); const all = [...hist, ...F];
  for (const o of all) { o.inT = o.sales + o.was; o.outT = o.sup + o.exp + o.dr; o.net = o.inT - o.outT; bal += o.net; o.bal = bal; }
  return { all, hist, F };
}
PAGES.cashflow = {
  html() {
    const { all, F } = cashFlow(), neg = F.filter(o => o.bal < 0), cur = all.filter(o => !o.fc).slice(-1)[0] || {};
    return `<div class="note" style="margin:0 0 12px">الداخل: المبيعات الحقيقية (بدون وصفتي) + تحصيلات وصفتي المسجلة. الخارج: سداد الموردين المسجل + المصروفات الشهرية (من «الأرباح والمصروفات» أو الميزانية، موزعة على الأيام) + مسحوبات المالك. التوقع للأسابيع الثمانية القادمة يعتمد على متوسط مبيعات آخر 4 أسابيع، واستحقاقات الموردين، ومستحقات وصفتي بعد ${AC.cf.wasLag || 60} يوماً من نهاية الشهر.</div>
    <div class="form" style="margin-bottom:12px"><label>رصيد النقد والبنك في بداية البيانات (${S.D.minD})<input type="number" id="cfOpen" value="${AC.cf.opening ?? ''}"></label><label>متوسط أيام تحصيل وصفتي<input type="number" id="cfLag" value="${AC.cf.wasLag || 60}"></label></div>
    <div class="kpis">${kpi('الرصيد النقدي التقديري الآن', fm(cur.bal) + ' ر.س', 'hl')}${kpi('صافي التدفق هذا الأسبوع', fm(cur.net) + ' ر.س', cur.net < 0 ? 'warn' : '')}${kpi('الداخل المتوقع (8 أسابيع)', fm(sum(F, o => o.inT)) + ' ر.س')}${kpi('الخارج المتوقع (8 أسابيع)', fm(sum(F, o => o.outT)) + ' ر.س')}${kpi('أقل رصيد متوقع', fm(Math.min(...F.map(o => o.bal))) + ' ر.س', neg.length ? 'bad' : 'ok', neg.length ? 'عجز نقدي متوقع أسبوع ' + neg[0].w : 'لا عجز متوقع')}</div>
    ${card('التدفق النقدي الأسبوعي (فعلي + متوقع)', cv('cfW', 'tall'))}
    ${card('جدول التدفق النقدي', table('tCf', { title: 'التدفق النقدي الأسبوعي', sheet: 'التدفق النقدي', rows: all, cols: [{ h: 'الأسبوع يبدأ', k: 'w', t: 'date' }, { h: 'النوع', k: o => o.fc ? 'متوقع' : 'فعلي', html: o => `<span class="tag ${o.fc ? 't-info' : 't-ok'}">${o.fc ? 'متوقع' : 'فعلي'}</span>` }, { h: 'المبيعات النقدية', k: 'sales', t: 'money', sum: 1 }, { h: 'تحصيل وصفتي', k: 'was', t: 'money', sum: 1 }, { h: 'إجمالي الداخل', k: 'inT', t: 'money', sum: 1 }, { h: 'سداد الموردين', k: 'sup', t: 'money', sum: 1 }, { h: 'المصروفات', k: 'exp', t: 'money', sum: 1 }, { h: 'مسحوبات المالك', k: 'dr', t: 'money', sum: 1 }, { h: 'إجمالي الخارج', k: 'outT', t: 'money', sum: 1 }, { h: 'الصافي', k: 'net', t: 'money', sum: 1 }, { h: 'الرصيد', k: 'bal', t: 'money', html: o => `<b class="${o.bal < 0 ? 'down' : ''}">${fm(o.bal)}</b>` }] }))}`;
  },
  after() { const { all } = cashFlow(); chart('cfW', 'bar', { labels: all.map(o => (o.fc ? '◌ ' : '') + o.w.slice(5)), datasets: [{ label: 'الداخل', data: all.map(o => o.inT), backgroundColor: all.map(o => o.fc ? 'rgba(18,128,90,.45)' : '#12805a'), borderRadius: 4 }, { label: 'الخارج', data: all.map(o => -o.outT), backgroundColor: all.map(o => o.fc ? 'rgba(192,57,43,.45)' : '#c0392b'), borderRadius: 4 }, { type: 'line', label: 'الرصيد', data: all.map(o => o.bal), borderColor: NAVY, tension: .3, yAxisID: 'y' }] }); }
};

/* ================= 5) مسحوبات المالك ================= */
PAGES.draws = {
  html() {
    const R = pnl(), dm = {}; for (const d of AC.draws) dm[d.d.slice(0, 7)] = (dm[d.d.slice(0, 7)] || 0) + +d.amt;
    const rows = R.map(o => ({ m: o.m, np: o.np, dr: dm[o.m] || 0 })); for (const m in dm) if (!rows.find(r => r.m === m)) rows.push({ m, np: 0, dr: dm[m] });
    rows.sort((a, b) => a.m < b.m ? -1 : 1).forEach(r => { r.ret = r.np - r.dr; r.pct = r.np > 0 ? r.dr / r.np : NaN; }); S._dr = rows;
    const cm = TODAY.slice(0, 7), c = rows.find(r => r.m === cm) || { np: 0, dr: 0, ret: 0 };
    return `<div class="note" style="margin:0 0 12px">مسحوبات المالك ليست مصروفاً — هي توزيع من الربح. لا تضعها في المصروفات (الرواتب أو «أخرى») حتى يظهر صافي الربح الحقيقي، وسجّلها هنا لتعرف كم تبقّى في الصيدلية لتمويل المخزون والنمو.</div>
    <div class="kpis">${kpi('صافي الربح هذا الشهر', fm(c.np) + ' ر.س', 'hl', 'قبل المسحوبات')}${kpi('مسحوبات هذا الشهر', fm(c.dr) + ' ر.س', c.dr > c.np && c.np > 0 ? 'bad' : '')}${kpi('المتبقي في الصيدلية', fm(c.ret) + ' ر.س', c.ret < 0 ? 'bad' : 'ok')}${kpi('إجمالي المسحوبات', fm(sum(AC.draws, d => +d.amt)) + ' ر.س', '', AC.draws.length + ' عملية')}</div>
    <div class="grid g2">${card('صافي الربح مقابل المسحوبات', cv('drC'))}${card('تسجيل سحب', `<div class="form"><label>التاريخ<input type="date" id="drD" value="${TODAY}"></label><label>المبلغ<input type="number" id="drA" step="0.01"></label><label>الشريك / المستفيد<input id="drW" value="${esc(S.set.ownerName || '')}"></label><label>ملاحظات<input id="drN"></label></div><button class="pri" id="drAdd" style="margin-top:10px">حفظ</button>`)}</div>
    ${card('المسحوبات شهرياً', table('tDr2', { title: 'صافي الربح والمسحوبات', sheet: 'المسحوبات', rows, cols: [{ h: 'الشهر', k: r => mName(r.m) }, { h: 'صافي الربح', k: 'np', t: 'money', sum: 1 }, { h: 'المسحوبات', k: 'dr', t: 'money', sum: 1 }, { h: 'المتبقي', k: 'ret', t: 'money', sum: 1 }, { h: 'نسبة السحب من الربح', k: 'pct', t: 'pct' }] }))}
    ${AC.draws.length ? card('سجل المسحوبات', table('tDl', { title: 'سجل المسحوبات', sheet: 'سجل المسحوبات', rows: AC.draws, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'المبلغ', k: 'amt', t: 'money', sum: 1 }, { h: 'المستفيد', k: 'who' }, { h: 'ملاحظات', k: 'note', wrap: 1 }, { h: '', k: () => '', html: d => `<button class="sm link" data-drdel="${d.id}">حذف</button>` }] })) : ''}`;
  },
  after() { const R = S._dr || []; chart('drC', 'bar', { labels: R.map(r => mName(r.m)), datasets: [{ label: 'صافي الربح', data: R.map(r => r.np), backgroundColor: NAVY, borderRadius: 4 }, { label: 'المسحوبات', data: R.map(r => r.dr), backgroundColor: GOLD, borderRadius: 4 }, { type: 'line', label: 'المتبقي', data: R.map(r => r.ret), borderColor: '#12805a', tension: .3 }] }); }
};

/* ================= 6) الميزانية مقابل الفعلي ================= */
function budgetRows(m) { const e = (S.expenses || {})[m] || {}; return EXP_CATS.map(k => { const b = +AC.bud[k] || 0, a = +e[k] || 0; return { k, b, a, v: b - a, u: b ? a / b : NaN, st: !b ? (a ? 'بلا ميزانية' : '—') : a > b ? 'تجاوز' : a > b * .9 ? 'قارب الحد' : 'ضمن الميزانية' }; }); }
PAGES.budget = {
  html() {
    const m = S.sub.budM || TODAY.slice(0, 7), R = budgetRows(m), over = R.filter(r => r.st === 'تجاوز'), months = Object.keys(S.expenses || {}).sort();
    const ytd = months.filter(x => x.slice(0, 4) === m.slice(0, 4)).map(x => ({ m: x, b: sum(EXP_CATS, k => +AC.bud[k] || 0), a: sum(EXP_CATS, k => +(S.expenses[x] || {})[k] || 0) })); S._bud = { R, ytd };
    return `<div class="note" style="margin:0 0 12px">حدّد ميزانية شهرية لكل بند مصروف. القيم الفعلية تأتي من صفحة «الأرباح والمصروفات». يظهر تنبيه في مركز القرارات عند تجاوز أي بند.</div>
    <div class="kpis">${kpi('الميزانية الشهرية', fm(sum(R, r => r.b)) + ' ر.س', 'hl')}${kpi('الفعلي ' + mName(m), fm(sum(R, r => r.a)) + ' ر.س')}${kpi('الفرق', fm(sum(R, r => r.v)) + ' ر.س', sum(R, r => r.v) < 0 ? 'bad' : 'ok')}${kpi('بنود متجاوزة', fm(over.length), over.length ? 'bad' : '', over.map(r => r.k).join('، '))}</div>
    <div class="grid g2">${card('الميزانية مقابل الفعلي — ' + mName(m), cv('buC'))}${card('الميزانية الشهرية لكل بند', `<div class="form"><label>الشهر المعروض<input type="month" id="budM" value="${m}"></label>${EXP_CATS.map(k => `<label>${k}<input type="number" data-bud="${k}" value="${AC.bud[k] || ''}"></label>`).join('')}</div><p class="mut small">أدخل المصروف الفعلي من صفحة «الأرباح والمصروفات».</p>`)}</div>
    ${card('المقارنة التفصيلية', table('tBu', { title: 'الميزانية مقابل الفعلي ' + m, sheet: 'الميزانية', rows: R, cols: [{ h: 'البند', k: 'k' }, { h: 'الميزانية', k: 'b', t: 'money', sum: 1 }, { h: 'الفعلي', k: 'a', t: 'money', sum: 1 }, { h: 'الفرق', k: 'v', t: 'money', sum: 1 }, { h: 'نسبة الاستهلاك', k: 'u', t: 'pct' }, { h: 'الحالة', k: 'st', html: r => `<span class="tag ${r.st === 'تجاوز' ? 't-bad' : r.st === 'قارب الحد' ? 't-warn' : r.st === 'ضمن الميزانية' ? 't-ok' : 't-info'}">${r.st}</span>` }] }))}
    ${ytd.length ? card('منذ بداية السنة', table('tBy', { title: 'الميزانية منذ بداية السنة', sheet: 'منذ بداية السنة', rows: ytd, cols: [{ h: 'الشهر', k: r => mName(r.m) }, { h: 'الميزانية', k: 'b', t: 'money', sum: 1 }, { h: 'الفعلي', k: 'a', t: 'money', sum: 1 }, { h: 'الفرق', k: r => r.b - r.a, t: 'money', sum: 1 }] })) : ''}`;
  },
  after() { const R = S._bud.R; chart('buC', 'bar', { labels: R.map(r => r.k), datasets: [{ label: 'الميزانية', data: R.map(r => r.b), backgroundColor: '#9aa8bf', borderRadius: 4 }, { label: 'الفعلي', data: R.map(r => r.a), backgroundColor: R.map(r => r.b && r.a > r.b ? '#c0392b' : NAVY), borderRadius: 4 }] }); }
};

/* ================= 7) العجز الجردي ================= */
function countSessions() {
  const P = S.D.P, sess = {};
  for (const c of (S.raw.counts || [])) { const [h, d, p, qb, qd, qu, cost, note] = c; const o = sess['o' + h] ||= { id: 'o' + h, src: 'أوريجا', d, note, items: [], prods: new Set() }; o.items.push({ p: P[p] || { name: '#' + p, code: '', gname: '' }, qb, counted: qb - qd + qu, short: qd, over: qu, cost }); o.prods.add(p); }
  for (const s of AC.counts) sess[s.id] = { ...s, src: 'جرد يدوي', prods: new Set(s.items.map(i => i.pid)), items: s.items.map(i => ({ ...i, p: P[i.pid] || { name: i.name, code: i.code, gname: '' } })) };
  const L = Object.values(sess).sort((a, b) => a.d < b.d ? -1 : 1);
  L.forEach((o, i) => {
    o.n = o.items.length; o.sysV = sum(o.items, x => x.qb * x.cost); o.shortV = sum(o.items, x => x.short * x.cost); o.overV = sum(o.items, x => x.over * x.cost); o.net = o.shortV - o.overV;
    const from = i ? L[i - 1].d : S.D.minD; let all = 0, items = 0;
    for (const h of S.D.SH) if (h.d > from && h.d <= o.d) for (const l of h.lines) { const ex = l.tot - l.tax; all += ex; if (o.prods.has(l.p)) items += ex; }
    o.from = from; o.salesAll = all; o.salesItems = items; o.pctAll = all ? o.net / all : NaN; o.pctItems = items ? o.net / items : NaN;
  });
  return L;
}
PAGES.shrink = {
  html() {
    const L = countSessions(), sel = L.find(o => o.id === S.sub.shS) || L[L.length - 1];
    const tot = { short: sum(L, o => o.shortV), over: sum(L, o => o.overV), net: sum(L, o => o.net) };
    const items = sel ? sel.items.filter(x => x.short || x.over).map(x => ({ ...x, v: (x.short - x.over) * x.cost })) : [];
    return `<div class="note" style="margin:0 0 12px">العجز الجردي = قيمة النقص بالتكلفة − قيمة الزيادة، بعد كل جرد. يُقارن بمبيعات الفترة منذ الجرد السابق (قبل الضريبة). المعيار المقبول عادة أقل من <b>0.5%</b>. جرد أوريجا (تسويات المخزون) يُقرأ تلقائياً، ويمكنك استيراد جرد يدوي من Excel (عمود الباركود + الكمية المعدودة).</div>
    <div class="kpis">${kpi('عدد عمليات الجرد', fm(L.length), 'hl')}${kpi('إجمالي النقص', fm(tot.short) + ' ر.س', tot.short ? 'warn' : '')}${kpi('إجمالي الزيادة', fm(tot.over) + ' ر.س')}${kpi('صافي العجز', fm(tot.net) + ' ر.س', tot.net > 0 ? 'bad' : 'ok')}${sel ? kpi('آخر جرد: العجز من مبيعات الأصناف المجرودة', pc(sel.pctItems), sel.pctItems > .005 ? 'bad' : 'ok', 'من كل المبيعات ' + pc(sel.pctAll)) : ''}</div>
    <div style="margin-bottom:12px"><button id="shImp">استيراد جرد يدوي من Excel</button></div>
    ${card('عمليات الجرد', table('tSh', { title: 'عمليات الجرد والعجز', sheet: 'الجرد', rows: L, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'المصدر', k: 'src' }, { h: 'الوصف', k: 'note', wrap: 1 }, { h: 'أصناف مجرودة', k: 'n', t: 'int' }, { h: 'قيمة الرصيد الدفتري', k: 'sysV', t: 'money', sum: 1 }, { h: 'النقص', k: 'shortV', t: 'money', sum: 1 }, { h: 'الزيادة', k: 'overV', t: 'money', sum: 1 }, { h: 'صافي العجز', k: 'net', t: 'money', sum: 1 }, { h: 'من مبيعات الأصناف المجرودة', k: 'pctItems', t: 'pct', html: o => `<span class="tag ${o.pctItems > .005 ? 't-bad' : 't-ok'}">${pc(o.pctItems)}</span>` }, { h: 'من كل المبيعات', k: 'pctAll', t: 'pct' }, { h: '', k: () => '', html: o => `<button class="sm" data-sub="shS" data-v="${o.id}">التفاصيل</button>${o.src === 'جرد يدوي' ? ` <button class="sm link" data-cdel="${o.id}">حذف</button>` : ''}` }] }))}
    ${sel ? card(`فروقات جرد ${sel.d} — ${esc(sel.note || sel.src)}`, table('tShi', { title: 'فروقات الجرد ' + sel.d, sheet: 'فروقات', rows: items, sort: { k: 'قيمة العجز', dir: -1 }, cols: [{ h: 'الباركود', k: x => x.p.code }, { h: 'الصنف', k: x => x.p.name, wrap: 1 }, { h: 'القسم', k: x => x.p.gname }, { h: 'الرصيد الدفتري', k: 'qb', t: 'num' }, { h: 'المعدود', k: 'counted', t: 'num' }, { h: 'نقص', k: 'short', t: 'num', sum: 1 }, { h: 'زيادة', k: 'over', t: 'num', sum: 1 }, { h: 'تكلفة الوحدة', k: 'cost', t: 'money' }, { h: 'قيمة العجز', k: 'v', t: 'money', sum: 1 }] })) : '<div class="empty">لا توجد عمليات جرد بعد.</div>'}`;
  }
};
async function importCount() {
  const r = await window.api.readExcel(); if (!r || !r.head) return;
  const H = r.head, f = re => H.find(h => re.test(normName(h))), kB = f(/باركود|barcode|code|كود/), kN = f(/اسم|صنف|name|item/), kQ = f(/معدود|الكميه|كميه|count|qty|quantity|العدد/);
  if (!kQ || (!kB && !kN)) return toast('يحتاج الملف عمود الكمية المعدودة وعمود الباركود أو الاسم');
  const byC = new Map(), byN = new Map(); for (const p of Object.values(S.D.P)) { if (p.code) byC.set(String(p.code).replace(/^0+/, ''), p); byN.set(normName(p.name), p); }
  const items = []; let miss = 0;
  for (const row of r.rows) { const q = parseFloat(row[kQ]); if (!fin(q)) continue; const p = (kB && byC.get(String(row[kB] ?? '').trim().replace(/^0+/, ''))) || (kN && byN.get(normName(row[kN]))); if (!p) { miss++; continue; } const diff = q - p.st; items.push({ pid: p.id, name: p.name, code: p.code, qb: p.st, counted: q, short: diff < 0 ? -diff : 0, over: diff > 0 ? diff : 0, cost: p.cost || 0 }); }
  AC.counts.push({ id: uid(), d: TODAY, note: 'جرد يدوي ' + TODAY, items }); await save('counts', AC.counts); toast(`استُورد ${items.length} صنفاً${miss ? ` — ${miss} سطراً لم يُطابق` : ''}`, 4000); render();
}

/* ================= 8) دورة النقد ================= */
function cccAt(end, span = 30) {
  const from = addD(end, -(span - 1)); let cogs = 0, sales = 0, wsales = 0, pur = 0;
  for (const h of S.D.SH) if (h.d >= from && h.d <= end) { cogs += h.cost; sales += h.tot; if (h.w) wsales += h.tot; }
  for (const h of S.D.RH) if (h.d >= from && h.d <= end) { cogs -= h.cost; sales -= h.tot; if (h.w) wsales -= h.tot; }
  for (const h of S.D.PH) if (h.d >= from && h.d <= end) pur += h.tot;
  const st = stockAt(end), inv = sum(Object.keys(st), id => Math.max(0, st[id]) * ((S.D.P[id] || {}).cost || 0));
  const ar = sum(wasfatyAR(end), o => Math.max(0, o.out)), ap = sum(supLedger(end), o => Math.max(0, o.bal));
  const n = Math.min(span, days(S.D.minD, end) + 1);
  const dio = cogs > 0 ? inv / (cogs / n) : NaN, dso = sales > 0 ? ar / (sales / n) : NaN, dpo = pur > 0 ? ap / (pur / n) : NaN;
  return { end, inv, ar, ap, dio, dso, dpo, ccc: (fin(dio) ? dio : 0) + (fin(dso) ? dso : 0) - (fin(dpo) ? dpo : 0), wdso: wsales > 0 ? ar / (wsales / n) : NaN };
}
PAGES.ccc = {
  html() {
    const c = cccAt(S.D.maxD), ms = monthsBetween(S.D.minD, S.D.maxD).map(m => mEnd(m) > S.D.maxD ? S.D.maxD : mEnd(m)), T = ms.map(d => cccAt(d)); S._ccc = T;
    const tips = []; if (c.dio > 60) tips.push(`المخزون يكفي ${fm(c.dio)} يوماً — قلّل الكميات في أوامر الشراء ونفّذ عروض تصفية للرواكد لتحرير ${fm(c.inv * (1 - 45 / c.dio))} ر.س تقريباً إذا نزلت إلى 45 يوماً.`);
    if (c.wdso > 60) tips.push(`وصفتي تتأخر ${fm(c.wdso)} يوماً في السداد — تابع المطالبات القديمة وأسباب الرفض.`);
    if (c.dpo < c.dio) tips.push(`تسدد الموردين أسرع (${fm(c.dpo)} يوماً) مما تبيع المخزون (${fm(c.dio)} يوماً) — فاوض على مدة سداد أطول (60–90 يوماً) خصوصاً مع الموردين الكبار.`);
    if (!AC.pays.length) tips.push('سجّل مدفوعات الموردين في صفحة «ذمم الموردين» حتى يكون حساب أيام السداد DPO دقيقاً (حالياً يُفترض أن كل الفواتير غير مسددة).');
    return `<div class="note" style="margin:0 0 12px">دورة النقد = أيام المخزون (DIO) + أيام التحصيل (DSO) − أيام سداد الموردين (DPO). كلما قلّت، أسرع ما تعود فلوسك نقداً. الحساب على آخر 30 يوماً.</div>
    <div class="kpis">${kpi('دورة النقد', fm(c.ccc) + ' يوم', 'hl', c.ccc <= 30 ? 'ممتاز' : c.ccc <= 60 ? 'جيد' : 'تحتاج تحسين')}${kpi('أيام المخزون DIO', fm(c.dio) + ' يوم', c.dio > 60 ? 'warn' : '', 'مخزون ' + fm(c.inv) + ' ر.س بالتكلفة')}${kpi('أيام التحصيل DSO', fm(c.dso) + ' يوم', '', 'وصفتي وحدها ' + fm(c.wdso) + ' يوم — مستحق ' + fm(c.ar) + ' ر.س')}${kpi('أيام سداد الموردين DPO', fm(c.dpo) + ' يوم', '', 'مستحق للموردين ' + fm(c.ap) + ' ر.س')}${kpi('رأس المال العامل في الدورة', fm(c.inv + c.ar - c.ap) + ' ر.س', '', 'مخزون + مستحقات − ذمم موردين')}</div>
    <div class="grid g2">${card('مكونات دورة النقد', cv('ccB'))}${card('تطور دورة النقد شهرياً', cv('ccT'))}</div>
    <div class="card"><h3>كيف تقصّر دورة النقد</h3><ul class="tips">${tips.map(t => `<li>${t}</li>`).join('') || '<li>الدورة في وضع جيد — حافظ على مستوى المخزون ومدة السداد الحالية.</li>'}</ul></div>`;
  },
  after() { const T = S._ccc, c = T[T.length - 1]; chart('ccB', 'bar', { labels: ['أيام المخزون', 'أيام التحصيل', 'أيام سداد الموردين', 'دورة النقد'], datasets: [{ data: [c.dio, c.dso, -c.dpo, c.ccc].map(v => fin(v) ? +v.toFixed(1) : 0), backgroundColor: [NAVY, SKY, GOLD, '#12805a'], borderRadius: 5 }] }, { plugins: { legend: { display: false } } });
    chart('ccT', 'line', { labels: T.map(o => o.end), datasets: [{ label: 'DIO', data: T.map(o => o.dio), borderColor: NAVY }, { label: 'DSO', data: T.map(o => o.dso), borderColor: SKY }, { label: 'DPO', data: T.map(o => o.dpo), borderColor: GOLD }, { label: 'دورة النقد', data: T.map(o => o.ccc), borderColor: '#12805a', borderWidth: 3 }] }); }
};

/* ================= 9) الزكاة وجرد آخر السنة ================= */
function fyEnd() { const e = AC.zk.fyEnd || '12-31', y = +TODAY.slice(0, 4); let d = `${y}-${e}`; if (d < TODAY) d = `${y + 1}-${e}`; return d; }
function zakatInv(X) {
  const st = stockAt(X), exp = {}, dmg = AC.zk.damaged || {};
  for (const b of S.D.B) if (b.e && b.e <= X) exp[b.p.id] = (exp[b.p.id] || 0) + b.q;
  const rows = []; for (const id in st) { const q = st[id]; if (!(q > 0)) continue; const p = S.D.P[id]; if (!p) continue; const e = Math.min(q, exp[id] || 0), dm = Math.min(q - e, +dmg[id] || 0), ok = q - e - dm; rows.push({ p, q, cost: p.cost || 0, val: q * (p.cost || 0), eq: e, ev: e * (p.cost || 0), dq: dm, dv: dm * (p.cost || 0), okv: ok * (p.cost || 0) }); }
  return rows;
}
function zakatCalc() {
  const z = AC.zk, X = S.D.maxD, inv = zakatInv(X), invOk = sum(inv, r => r.okv), war = sum(wasfatyAR(), o => Math.max(0, o.out)), apL = sum(supLedger(), o => Math.max(0, o.bal)), apM = z.apManual !== undefined && z.apManual !== '', ap = apM ? AYN(z.apManual) : apL;
  const cash = AYN(z.cash), bank = AYN(z.bank), orec = AYN(z.otherRec), olia = AYN(z.otherLiab), rate = fin(+z.rate) && +z.rate > 0 ? +z.rate : 2.5775;
  const base = Math.max(0, invOk + cash + bank + war + orec - ap - olia), zk = base * rate / 100;
  const fe = fyEnd(), fs = addD(`${+fe.slice(0, 4) - 1}${fe.slice(4)}`, 1), months = monthsBetween(fs, fe), done = sum(months, m => +(z.res || {})[m] || 0);
  const left = months.filter(m => m >= TODAY.slice(0, 7) && !((z.res || {})[m] > 0)).length || 1;
  return { apM, apL, inv, invOk, invAll: sum(inv, r => r.val), exp: sum(inv, r => r.ev), dmg: sum(inv, r => r.dv), war, ap, cash, bank, orec, olia, rate, base, zk, fe, fs, months, done, monthly: Math.max(0, (zk - done) / left), due: addD(fe, 120) };
}
PAGES.zakat = {
  html() {
    const c = zakatCalc(), z = AC.zk, sub = S.sub.zkT || 'est', due = days(TODAY, c.due), prevDue = addD(`${+c.fe.slice(0, 4) - 1}${c.fe.slice(4)}`, 120);
    const inp = (k, l, v = z[k]) => `<label>${l}<input type="number" step="0.01" data-zk="${k}" value="${v ?? ''}"></label>`;
    let body = '';
    if (sub === 'est') body = (!AC.pays.length && !c.apM ? `<div class="note" style="margin:0 0 12px;background:#fde2de;color:#8c1d12">لم تُسجَّل أي مدفوعات للموردين بعد، لذلك تُحسب كل فواتير الشراء غير مسددة (${fm(c.apL)} ر.س) فيصغر الوعاء. سجّل السداد أو «تسوية حتى تاريخ» في صفحة ذمم الموردين، أو أدخل رصيد الموردين الفعلي يدوياً أدناه.</div>` : '') + `<div class="grid g2">${card('مكوّنات الوعاء الزكوي التقديري', `<div class="tw"><table><tbody>
      <tr><td>المخزون بالتكلفة (صالح)</td><td class="n">${fm(c.invOk, 2)}</td></tr><tr class="mut"><td>— مستبعد: منتهي الصلاحية (تقدير)</td><td class="n">${fm(c.exp, 2)}</td></tr><tr class="mut"><td>— مستبعد: تالف (مُدخل يدوياً)</td><td class="n">${fm(c.dmg, 2)}</td></tr>
      <tr><td>النقد في الصندوق</td><td class="n">${fm(c.cash, 2)}</td></tr><tr><td>أرصدة البنوك</td><td class="n">${fm(c.bank, 2)}</td></tr><tr><td>مستحقات وصفتي (من صفحة مستحقات وصفتي)</td><td class="n">${fm(c.war, 2)}</td></tr><tr><td>مستحقات أخرى لك</td><td class="n">${fm(c.orec, 2)}</td></tr>
      <tr><td>ناقص: مستحقات الموردين (${c.apM ? 'مُدخل يدوياً' : 'من صفحة ذمم الموردين'})</td><td class="n down">−${fm(c.ap, 2)}</td></tr><tr><td>ناقص: التزامات قصيرة أخرى (رواتب مستحقة، إيجار…)</td><td class="n down">−${fm(c.olia, 2)}</td></tr>
      <tr style="background:var(--soft);font-weight:800"><td>الوعاء الزكوي التقديري</td><td class="n">${fm(c.base, 2)}</td></tr><tr style="background:var(--navy);color:#fff;font-weight:900"><td>الزكاة التقديرية (${c.rate}%)</td><td class="n">${fm(c.zk, 2)}</td></tr></tbody></table></div>`)}
      ${card('بيانات تُدخلها أنت', `<div class="form">${inp('cash', 'النقد في الصندوق')}${inp('bank', 'أرصدة البنوك')}${inp('otherRec', 'مستحقات أخرى لك')}${inp('otherLiab', 'التزامات قصيرة أخرى')}${inp('apManual', 'مستحقات الموردين (يدوي، اتركه فارغاً للحساب التلقائي)')}${inp('rate', 'نسبة الزكاة %', z.rate ?? 2.5775)}<label>نهاية السنة المالية (شهر-يوم)<input id="zkFy" value="${z.fyEnd || '12-31'}" placeholder="12-31"></label></div><p class="mut small">النسبة الافتراضية 2.5775% للسنة الميلادية (تعادل 2.5% للسنة الهجرية). أكّدها مع محاسبك. المنتهي يُقدَّر من تواريخ الصلاحية في المشتريات، والتالف تُدخله من تبويب «جرد آخر السنة».</p>`)}</div>`;
    else if (sub === 'res') { const rows = c.months.map(m => ({ m, sug: m >= TODAY.slice(0, 7) ? c.monthly : 0, res: +(z.res || {})[m] || 0 })); body = card(`جدول التجنيب الشهري — السنة المالية ${c.fs} إلى ${c.fe}`, `<div class="tw"><table><thead><tr><th>الشهر</th><th>المقترح تجنيبه</th><th>المُجنَّب فعلياً</th><th>الحالة</th></tr></thead><tbody>${rows.map(r => `<tr><td>${mName(r.m)}</td><td class="n">${r.m >= TODAY.slice(0, 7) && !r.res ? fm(r.sug, 2) : '—'}</td><td><input type="number" step="0.01" data-zres="${r.m}" value="${r.res || ''}" style="width:130px"></td><td>${r.res ? '<span class="tag t-ok">تم</span>' : r.m < TODAY.slice(0, 7) ? '<span class="tag t-bad">لم يُجنَّب</span>' : r.m === TODAY.slice(0, 7) ? '<span class="tag t-warn">هذا الشهر</span>' : '<span class="tag t-info">قادم</span>'}</td></tr>`).join('')}<tr style="font-weight:800;background:var(--soft)"><td>الإجمالي</td><td class="n">${fm(c.zk, 2)}</td><td class="n">${fm(c.done, 2)}</td><td>${pc(c.zk ? c.done / c.zk : NaN)}</td></tr></tbody></table></div><p class="mut small">المقترح = (الزكاة التقديرية − ما جُنِّب) ÷ الأشهر المتبقية. ضع المبلغ في حساب بنكي منفصل حتى موعد السداد.</p>`); }
    else { const X = S.sub.zkD || (c.fe <= S.D.maxD ? c.fe : S.D.maxD), R = zakatInv(X); S._zkInv = { X, R };
      body = `<div class="note" style="margin:0 0 12px">قيمة المخزون بالتكلفة في تاريخ محدد (يُحسب بالرجوع من الرصيد الحالي بحركات البيع والشراء بعد التاريخ). نفّذ الجرد الفعلي يوم 31/12 وصحّح الأرصدة في أوريجا، ثم صدّر هذا التقرير لمحاسبك. المنتهي = تشغيلات تاريخ صلاحيتها قبل أو في تاريخ الجرد.</div>
      <div class="form" style="margin-bottom:12px"><label>تاريخ الجرد<input type="date" id="zkD" value="${X}" max="${S.D.maxD}"></label><label>إضافة تالف: الصنف<input id="zkDp" list="zkList"></label><label>الكمية التالفة<input type="number" id="zkDq" value="1"></label></div><datalist id="zkList">${Object.values(S.D.P).filter(p => p.st > 0).slice(0, 4000).map(p => `<option value="${esc(p.name)}">`).join('')}</datalist><button id="zkDadd">تسجيل كتالف</button>
      <div class="kpis" style="margin-top:12px">${kpi('إجمالي المخزون بالتكلفة', fm(sum(R, r => r.val)) + ' ر.س', 'hl', R.length + ' صنف')}${kpi('منتهي الصلاحية', fm(sum(R, r => r.ev)) + ' ر.س', 'warn')}${kpi('تالف', fm(sum(R, r => r.dv)) + ' ر.س')}${kpi('الصالح (يدخل في الوعاء)', fm(sum(R, r => r.okv)) + ' ر.س', 'ok')}</div>`
      + card('جرد آخر السنة', table('tZk', { title: 'جرد المخزون بالتكلفة في ' + X, sheet: 'جرد آخر السنة', rows: R, sort: { k: 'القيمة', dir: -1 }, cols: [...colItem, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'تكلفة الوحدة', k: 'cost', t: 'money' }, { h: 'القيمة', k: 'val', t: 'money', sum: 1 }, { h: 'منتهي (كمية)', k: 'eq', t: 'num', sum: 1 }, { h: 'منتهي (قيمة)', k: 'ev', t: 'money', sum: 1 }, { h: 'تالف (كمية)', k: 'dq', t: 'num', sum: 1, html: r => r.dq ? `${f2(r.dq)} <button class="sm link" data-zkdel="${r.p.id}">إلغاء</button>` : '' }, { h: 'تالف (قيمة)', k: 'dv', t: 'money', sum: 1 }, { h: 'الصالح (قيمة)', k: 'okv', t: 'money', sum: 1 }] })); }
    return disclaimer + `<div class="kpis">${kpi('الزكاة التقديرية للسنة', fm(c.zk) + ' ر.س', 'hl', 'الوعاء ' + fm(c.base) + ' ر.س × ' + c.rate + '%')}${kpi('المقترح تجنيبه شهرياً', fm(c.monthly) + ' ر.س', 'gold')}${kpi('المُجنَّب حتى الآن', fm(c.done) + ' ر.س', '', pc(c.zk ? c.done / c.zk : NaN) + ' من التقدير')}${kpi('نهاية السنة المالية', c.fe, '', hijri(c.fe))}${kpi('آخر موعد لتقديم الإقرار والسداد', c.due, due <= 30 ? 'warn' : '', daysTxt(due) + ' — خلال 120 يوماً من نهاية السنة')}${prevDue >= TODAY ? kpi('إقرار السنة السابقة', prevDue, days(TODAY, prevDue) <= 30 ? 'bad' : 'warn', daysTxt(days(TODAY, prevDue))) : ''}</div>
    <div class="tabs">${[['est', 'التقدير والوعاء'], ['res', 'التجنيب الشهري'], ['inv', 'جرد آخر السنة']].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="zkT" data-v="${k}">${l}</button>`).join('')}</div>${body}`;
  }
};

/* ================= تنبيهات مركز القرارات ================= */
const _actions0 = computeActions;
computeActions = function () {
  const A = _actions0();
  try {
    const PL = vatPeriods(), cur = PL.find(p => p.to < TODAY && days(TODAY, p.due) >= 0) || PL[0];
    if (cur) { const dd = days(TODAY, cur.due); if (dd <= 20) { const r = vatCalc(cur.from, cur.to, cur.key); A.push({ id: 'vat-due', cat: 'ضريبة', role: 'المالك', type: 'tax', impact: Math.max(0, r.net), title: `إقرار القيمة المضافة (${cur.label}) — ${daysTxt(dd)}`, detail: `صافي تقديري ${fm(r.net, 2)} ر.س — آخر موعد ${cur.due}`, basis: 'تجنّب غرامة التأخير', go: 'vat', urgent: dd <= 7 ? 1 : 0 }); } }
    const cls = vatClassify().R.filter(x => x.kind === 'std' && x.conf === 'مرتفع'); if (cls.length) A.push({ id: 'vat-cls', cat: 'ضريبة', role: 'المالك', type: 'tax', impact: sum(cls, x => x.imp), title: `${cls.length} صنف تجميل/عناية مسجّل بضريبة 0%`, detail: cls.slice(0, 4).map(x => x.p.name).join('، '), basis: 'ضريبة محتملة غير محصّلة في الفترة', go: 'vat' });
    const bad = Object.values(S.raw.sups || {}).filter(s => !vatOk(s[1]) && s[0] !== 'رمزى'); if (bad.length) A.push({ id: 'vat-sup', cat: 'ضريبة', role: 'مدير المشتريات', type: 'tax', impact: 0, title: `${bad.length} مورد رقمه الضريبي ناقص أو خاطئ`, detail: bad.map(s => s[0]).join('، '), basis: 'ضريبة المشتريات منهم معرّضة للرفض', go: 'vat' });
    const L = supLedger(), od = sum(L, o => o.overdue); if (AC.pays.length && od > 0) A.push({ id: 'ap-od', cat: 'حسابات', role: 'المالك', type: 'ap', impact: od * .02, title: `مستحقات موردين متأخرة ${fm(od)} ر.س`, detail: L.filter(o => o.overdue > 0).slice(0, 4).map(o => `${o.sup}: ${fm(o.overdue)}`).join('، '), basis: 'حافظ على علاقتك بالموردين وخصوماتهم', go: 'payables' });
    const war = wasfatyAR().filter(o => o.out > 1 && o.age > 60); if (war.length) A.push({ id: 'war-old', cat: 'حسابات', role: 'المالك', type: 'ar', impact: sum(war, o => o.out), title: `مطالبات وصفتي متأخرة: ${war.map(o => mName(o.m)).join('، ')}`, detail: `المتبقي ${fm(sum(war, o => o.out))} ر.س — سجّل التحصيل أو تابع المطالبة`, basis: 'نقد محتجز', go: 'wasar' });
    const over = budgetRows(TODAY.slice(0, 7)).filter(r => r.st === 'تجاوز'); if (over.length) A.push({ id: 'bud-over', cat: 'حسابات', role: 'المالك', type: 'budget', impact: -sum(over, r => r.v), title: `تجاوز الميزانية في ${over.map(r => r.k).join('، ')}`, detail: over.map(r => `${r.k}: ${fm(r.a)} من ${fm(r.b)}`).join('، '), basis: 'قيمة التجاوز', go: 'budget' });
    const z = zakatCalc(), cm = TODAY.slice(0, 7); if (z.zk > 0 && !((AC.zk.res || {})[cm] > 0) && +TODAY.slice(8) >= 20) A.push({ id: 'zk-res', cat: 'زكاة', role: 'المالك', type: 'zakat', impact: z.monthly, title: `جنّب ${fm(z.monthly)} ر.س للزكاة هذا الشهر`, detail: `الزكاة التقديرية للسنة ${fm(z.zk)} ر.س — آخر موعد ${z.due}`, basis: 'حتى لا تفاجئك في نهاية السنة', go: 'zakat' });
    const cf = cashFlow().F.find(o => o.bal < 0); if (cf && AC.cf.opening != null && AC.cf.opening !== '') A.push({ id: 'cf-neg', cat: 'حسابات', role: 'المالك', type: 'cash', impact: -cf.bal, title: `عجز نقدي متوقع أسبوع ${cf.w}`, detail: `الرصيد المتوقع ${fm(cf.bal)} ر.س — أجّل طلبيات غير ضرورية أو فاوض على مدة السداد`, basis: 'حجم العجز المتوقع', go: 'cashflow', urgent: 1 });
  } catch (e) { window.api.log('acct actions ' + e.message); }
  return A.sort((a, b) => (b.urgent || 0) - (a.urgent || 0) || b.impact - a.impact);
};

/* ================= الأحداث ================= */
document.addEventListener('click', async e => {
  const b = e.target.closest('#vatXl,#vxAdd,#vxClr,#pyAdd,[data-pdel],[data-spayall],#waAdd,#waCmAdd,[data-wdel],#drAdd,[data-drdel],#shImp,[data-cdel],#zkDadd,[data-zkdel]'); if (!b) return; const d = b.dataset;
  if (b.id === 'vatXl') vatExcel();
  else if (b.id === 'vxAdd') { const t = $('#vxIdsT').value, ids = $('#vxIds').value.split(/[,،\s]+/).map(x => x.trim()).filter(Boolean), src = { s: S.D.SH, r: S.D.RH, p: S.D.PH, pr: S.D.PRH }[t], have = new Set(src.map(h => String(h.id))); let n = 0, miss = []; AC.vat.excl = AC.vat.excl || {}; for (const id of ids) { if (!have.has(id)) { miss.push(id); continue; } AC.vat.excl[t + ':' + id] = { reason: $('#vxIdsR').value.trim(), at: TODAY }; n++; } await save('vat', AC.vat); S.cache = {}; S.sub.vxType = 'x'; toast(`استُبعدت ${n} فاتورة${miss.length ? ' — غير موجودة: ' + miss.join('، ') : ''}`, 5000); render(); }
  else if (b.id === 'vxClr') { const P = S._vat.P; for (const x of vatExclRows(P)) if (x.ex) delete AC.vat.excl[x.key]; await save('vat', AC.vat); S.cache = {}; render(); }
  else if (b.id === 'pyAdd') { const amt = +$('#pyAm').value; if (!(amt > 0)) return toast('اكتب المبلغ'); AC.pays.push({ id: uid(), sup: $('#pyS').value, d: $('#pyD').value || TODAY, amt, method: $('#pyM').value, ref: $('#pyR').value.trim(), note: $('#pyN').value.trim() }); await save('payments', AC.pays); toast('حُفظ السداد'); render(); }
  else if (d.pdel) { AC.pays = AC.pays.filter(p => p.id !== d.pdel); await save('payments', AC.pays); render(); }
  else if (d.spayall) { const sup = d.spayall; modal(`<h3 style="margin-top:0">تسوية فواتير ${esc(sup)}</h3><p>اعتبر كل فواتير هذا المورد حتى التاريخ التالي مسددة (يُسجَّل سداد واحد بقيمة المتبقي عليها):</p><div class="form"><label>حتى تاريخ<input type="date" id="spD" value="${TODAY}"></label></div><div style="display:flex;gap:8px;margin-top:12px"><button class="pri" id="spOk">تسوية</button><button onclick="document.getElementById('modal').classList.remove('on')">إلغاء</button></div>`);
    $('#spOk').onclick = async () => { const X = $('#spD').value || TODAY, o = supLedger().find(x => x.sup === sup); const amt = sum(o.inv.filter(i => i.d <= X), i => i.left); if (amt > 0.005) { AC.pays.push({ id: uid(), sup, d: X, amt: +amt.toFixed(2), method: 'تسوية', ref: '', note: 'تسوية الفواتير حتى ' + X }); await save('payments', AC.pays); } $('#modal').classList.remove('on'); toast('تمت التسوية: ' + fm(amt, 2) + ' ر.س'); render(); }; }
  else if (b.id === 'waAdd') { const amt = +$('#waAm').value; if (!(amt > 0)) return toast('اكتب المبلغ'); AC.war.push({ id: uid(), m: $('#waMo').value, type: $('#waTy').value, amt, d: $('#waD').value || TODAY, note: $('#waN').value.trim() }); await save('wasar', AC.war); render(); }
  else if (b.id === 'waCmAdd') { const mo = $('#waCmMo').value, amt = +$('#waCmAm').value; if (!mo) return toast('اختر الشهر'); if (!(amt >= 0)) return toast('اكتب قيمة العمولة'); AC.wasComm = AC.wasComm || {}; if (amt > 0) AC.wasComm[mo] = r2(amt); else delete AC.wasComm[mo]; await save('wasComm', AC.wasComm); S.cache = {}; toast('حُفظت عمولة ' + mName(mo)); render(); }
  else if (d.wdel) { AC.war = AC.war.filter(x => x.id !== d.wdel); await save('wasar', AC.war); render(); }
  else if (b.id === 'drAdd') { const amt = +$('#drA').value; if (!(amt > 0)) return toast('اكتب المبلغ'); AC.draws.push({ id: uid(), d: $('#drD').value || TODAY, amt, who: $('#drW').value.trim(), note: $('#drN').value.trim() }); await save('draws', AC.draws); render(); }
  else if (d.drdel) { AC.draws = AC.draws.filter(x => x.id !== d.drdel); await save('draws', AC.draws); render(); }
  else if (b.id === 'shImp') importCount();
  else if (d.cdel) { AC.counts = AC.counts.filter(x => x.id !== d.cdel); await save('counts', AC.counts); render(); }
  else if (b.id === 'zkDadd') { const p = Object.values(S.D.P).find(x => x.name === $('#zkDp').value), q = +$('#zkDq').value; if (!p || !(q > 0)) return toast('اختر الصنف والكمية'); AC.zk.damaged = AC.zk.damaged || {}; AC.zk.damaged[p.id] = (AC.zk.damaged[p.id] || 0) + q; await save('zakat', AC.zk); render(); }
  else if (d.zkdel) { delete AC.zk.damaged[d.zkdel]; await save('zakat', AC.zk); render(); }
}, true);
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'vatP') { S.sub.vatP = t.value; render(); }
  else if (t.id === 'vatF') { AC.vat.freq = t.value; S.sub.vatP = ''; await save('vat', AC.vat); render(); }
  else if (d.vx !== undefined) { AC.vat.excl = AC.vat.excl || {}; if (t.checked) AC.vat.excl[d.vx] = { reason: AC.vat.excl[d.vx]?.reason || '', at: TODAY }; else delete AC.vat.excl[d.vx]; await save('vat', AC.vat); S.cache = {}; render(); }
  else if (d.vxr !== undefined) { if (AC.vat.excl && AC.vat.excl[d.vxr]) { AC.vat.excl[d.vxr].reason = t.value; await save('vat', AC.vat); } }
  else if (t.id === 'vxType' || t.id === 'vxTax') { S.sub[t.id] = t.type === 'checkbox' ? t.checked : t.value; render(); }
  else if (d.vadj) { const k = S._vat.P.key; AC.vat.adj = AC.vat.adj || {}; (AC.vat.adj[k] ||= {})[d.vadj] = t.value === '' ? '' : +t.value; await save('vat', AC.vat); render(); }
  else if (d.sdays || d.sopen) { const n = d.sdays || d.sopen; (AC.sup[n] ||= {})[d.sdays ? 'days' : 'opening'] = t.value === '' ? undefined : +t.value; await save('supcfg', AC.sup); render(); }
  else if (t.id === 'pyDef') { S.set.supDays = +t.value || 30; await window.api.setSettings(S.set); render(); }
  else if (t.id === 'cfOpen' || t.id === 'cfLag') { AC.cf[t.id === 'cfOpen' ? 'opening' : 'wasLag'] = t.value === '' ? '' : +t.value; await save('cashcfg', AC.cf); render(); }
  else if (d.bud) { AC.bud[d.bud] = +t.value || 0; await save('budget', AC.bud); render(); }
  else if (t.id === 'budM') { S.sub.budM = t.value; render(); }
  else if (d.zk) { AC.zk[d.zk] = t.value === '' ? '' : +t.value; await save('zakat', AC.zk); render(); }
  else if (t.id === 'zkFy') { if (/^\d{2}-\d{2}$/.test(t.value)) { AC.zk.fyEnd = t.value; await save('zakat', AC.zk); render(); } else toast('اكتب الشهر واليوم بالشكل 12-31'); }
  else if (d.zres) { AC.zk.res = AC.zk.res || {}; AC.zk.res[d.zres] = +t.value || 0; await save('zakat', AC.zk); render(); }
  else if (t.id === 'zkD') { S.sub.zkD = t.value; render(); }
}, true);

/* ================= التحميل ================= */
(async function acctInit() {
  const [vat, zk, pays, sup, war, draws, bud, counts, cf, wasComm] = await Promise.all(['vat', 'zakat', 'payments', 'supcfg', 'wasar', 'draws', 'budget', 'counts', 'cashcfg', 'wasComm'].map(n => store.get(n, null)));
  Object.assign(AC, { vat: vat || { freq: 'q', adj: {} }, zk: zk || {}, pays: pays || [], sup: sup || {}, war: war || [], draws: draws || [], bud: bud || {}, counts: counts || [], cf: cf || {}, wasComm: wasComm || {} });
  renderNav(); if (S.D) render();
})();

/* ---------- تسوية فاتورة أو عدة فواتير موردين ---------- */
async function pySettle(keys) {
  const L = supLedger(), by = {};
  for (const k of keys) { const i = k.lastIndexOf('|'), sup = k.slice(0, i), id = k.slice(i + 1), o = L.find(x => x.sup === sup); const iv = o && o.inv.find(x => String(x.id) === id); if (!iv || iv.left <= .005 || iv.id === 'رصيد افتتاحي' && false) continue; (by[sup] ||= []).push(iv); }
  const sups = Object.keys(by); if (!sups.length) return toast('لا توجد فواتير غير مسددة محددة');
  const d = ($('#psD') && $('#psD').value) || TODAY, method = ($('#psM') && $('#psM').value) || 'تحويل بنكي', ref = ($('#psR') && $('#psR').value.trim()) || '';
  const total = sum(sups, s2 => sum(by[s2], i => i.left));
  if (!confirm(`تسوية ${keys.length} فاتورة بإجمالي ${fm(total, 2)} ر.س${sups.length > 1 ? ` لـ ${sups.length} موردين` : ` للمورد ${sups[0]}`}؟`)) return;
  for (const sup of sups) { const inv = by[sup]; AC.pays.push({ id: uid(), sup, d, amt: +sum(inv, i => i.left).toFixed(2), method, ref, inv: inv.map(i => i.id), note: 'تسوية ' + (inv.length === 1 ? 'فاتورة ' : 'فواتير ') + inv.map(i => i.id).join('، ') }); }
  await store.set('payments', AC.pays); S._pySel && keys.forEach(k => S._pySel.delete(k)); toast(`تمت تسوية ${keys.length} فاتورة — ${fm(total, 2)} ر.س`); render();
}
document.addEventListener('change', e => {
  const c = e.target.closest('[data-pysel]'); if (c) { const sel = S._pySel ||= new Set(); c.checked ? sel.add(c.dataset.pysel) : sel.delete(c.dataset.pysel); const sc = $('#view').scrollTop; render(); $('#view').scrollTop = sc; return; }
  if (e.target.id === 'pyF') { S.sub.pyF = e.target.value; render(); }
});
document.addEventListener('click', e => {
  const one = e.target.closest('[data-pyone]'); if (one) { e.preventDefault(); return pySettle([one.dataset.pyone]); }
  const b = e.target.closest('#psGo,#psClr,#psAllSup,#psLate'); if (!b) return;
  const L = supLedger(), sel = S._pySel ||= new Set(), fs = S.sub.pyF || '';
  const rows = L.filter(o => !fs || o.sup === fs).flatMap(o => o.inv.filter(i => i.left > .005).map(i => ({ key: o.sup + '|' + i.id, late: days(i.due, TODAY) })));
  if (b.id === 'psGo') return pySettle([...sel]);
  if (b.id === 'psClr') sel.clear();
  if (b.id === 'psAllSup') rows.forEach(r => sel.add(r.key));
  if (b.id === 'psLate') rows.filter(r => r.late > 0).forEach(r => sel.add(r.key));
  const sc = $('#view').scrollTop; render(); $('#view').scrollTop = sc;
});
