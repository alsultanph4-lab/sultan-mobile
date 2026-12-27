'use strict';
/* ================= أسعار الهيئة: قائمة الأدوية المسجلة + مطابقة أصنافنا + التحديث من موقع الهيئة =================
   بنية الصنف في S.sfda.items (مصفوفة مضغوطة):
   0 رقم التسجيل، 1 الاسم التجاري EN، 2 الاسم العربي، 3 العلمي، 4 التركيز، 5 وحدة التركيز، 6 الشكل EN، 7 الحجم، 8 وحدة الحجم،
   9 نوع العبوة، 10 حجم العبوة، 11 السعر، 12 وصفة(1)/بدون(0)/غير معروف(''), 13 مكان التوزيع، 14 المراقبة، 15 الشركة، 16 بلدها،
   17 الوكلاء، 18 ATC، 19 الصلاحية (شهر)، 20 التخزين، 21 طريقة الاستعمال، 22 الشكل بالعربي
   S.sfda.map: { رقم الصنف لدينا: رقم التسجيل (ربط يدوي) أو '-' (لا يُطابق) } — S.sfda.hist: سجل التحديثات */
const SFX = { r: 0, n: 1, na: 2, sci: 3, st: 4, su: 5, f: 6, sz: 7, szu: 8, pt: 9, ps: 10, p: 11, rx: 12, dist: 13, ctl: 14, co: 15, cc: 16, ag: 17, atc: 18, sh: 19, sto: 20, rt: 21, fa: 22 };
const SF_URL = 'https://www.sfda.gov.sa/en/drugs-list';
let _sfLoad = null, _sfIx = null, _sfM = null, _sfRun = null;

/* ---------- تحميل القائمة الأساسية المرفقة مع البرنامج (أول مرة فقط) ---------- */
function sfdaEnsure() {
  if (S.sfda && S.sfda.v === 2) return Promise.resolve(true);
  return _sfLoad ||= new Promise(res => {
    const sc = document.createElement('script'); sc.src = 'sfda-base.js';
    sc.onload = async () => {
      const B = window.SFDA_BASE; window.SFDA_BASE = null;
      if (B && !(S.sfda && S.sfda.v === 2)) { S.sfda = { ...B, map: {}, hist: [{ at: B.at, src: B.src, n: B.items.length, ch: [], add: [], rem: [], first: 1 }] }; await store.set('sfda', S.sfda); }
      _sfM = null; S.cache = {}; try { sfdaCheck(); } catch { /* */ } res(true);
      if (S.page === 'sfda' || S.page === 'market') render();
    };
    sc.onerror = () => { _sfLoad = null; res(false); };
    document.head.appendChild(sc);
  });
}
const sfSave = () => store.set('sfda', S.sfda);

/* ---------- المطابقة بالاسم (قائمة الهيئة بلا باركود) ---------- */
const SF_FM = { TAB: 'tablet', TABS: 'tablet', TABLET: 'tablet', TABLETS: 'tablet', TAP: 'tablet', CAP: 'capsule', CAPS: 'capsule', CAPSULE: 'capsule', CAPSULES: 'capsule', SYP: 'syrup|oral solution|oral suspension|oral liquid', SYRUP: 'syrup|oral solution|oral suspension|oral liquid', SUSP: 'suspension', SYR: 'syrup|oral solution|oral suspension|oral liquid', SOL: 'solution', SOLN: 'solution', LIQ: 'liquid|solution',  SUSPENSION: 'suspension', DROP: 'drop', DROPS: 'drop', CR: 'cream', CREAM: 'cream', OINT: 'ointment', OINTMENT: 'ointment', GEL: 'gel', SPRAY: 'spray', INJ: 'inject|infusion', AMP: 'inject|infusion', VIAL: 'inject|infusion', SUPP: 'suppositor', SUPPOS: 'suppositor', PESSARIES: 'pessar|vagin', LOTION: 'lotion|cutaneous', SHAMPOO: 'shampoo', INHALER: 'inhal', INHALATION: 'inhal', EFF: 'effervescent', SACHET: 'sachet|granules|powder', SACH: 'sachet|granules|powder', LOZENGES: 'lozenge', PATCH: 'patch', EYE: 'eye', EAR: 'ear', NASAL: 'nasal', VAG: 'vagin' };
const SF_LOC = new Set(['EYE', 'EAR', 'NASAL', 'VAG']), SF_SKIP = new Set(['MG', 'MCG', 'ML', 'GM', 'G', 'NEW', 'IU', 'PED', 'JR']);
const SF_DESC = new Set(['FILM', 'COATED', 'FC', 'ORAL', 'SOLUTION', 'TABLETS', 'CAPSULES', 'HARD', 'SOFT', 'POWDER', 'FOR', 'GRANULES', 'GRANULE', 'DROPS', 'INJECTION', 'INFUSION', 'EXTENDED', 'RELEASE', 'SR', 'XR', 'MR', 'ER', 'DISPERSABLE', 'DISPERSIBLE', 'GASTRO', 'SUSPENSION', 'SUSPN', 'OINTMENT', 'EXPECTORANT', 'ADULT', 'ADULTS', 'PEDIATRIC', 'CHEWABLE', 'EFFERVESCENT', 'SACHETS', 'AMPOULE', 'AMPOULES', 'PER', 'IN', 'WITH', 'AND', 'MG', 'ML', 'MCG', 'GM', 'PRE', 'FILLED', 'SYRINGE', 'PEN', 'DELAYED', 'PROLONGED', 'MODIFIED', 'CONCENTRATE', 'TOPICAL', 'CUTANEOUS', 'PESSARY', 'VAGINAL', 'RECTAL', 'OPHTHALMIC', 'OPTH', 'NASAL', 'EYE', 'EAR', 'SOLU', 'SOLN', 'UNIT', 'DOSE', 'SINGLE', 'MULTI', 'FORTE']);
const sfToks = s => String(s || '').toUpperCase().replace(/[؀-ۿ]+/g, ' ').replace(/(\d)\s*(MG|MCG|ML|GM|G|IU|%|MM)\b/g, '$1 $2').replace(/(\d)(MG|MCG|ML|GM|IU|%)/g, '$1 $2').split(/[^A-Z0-9.%]+/).map(t => t.replace(/^\.+|\.+$/g, '')).filter(Boolean);
const sfNums = s => new Set((String(s ?? '').match(/\d+(?:\.\d+)?/g) || []).map(Number));
function sfIdx() {
  const L = S.sfda; if (!L || !L.items) return null;
  if (_sfIx && _sfIx.items === L.items && _sfIx.n === L.items.length) return _sfIx;
  const byR = new Map(), byB = new Map(), F = [];
  L.items.forEach((x, i) => {
    byR.set(String(x[0]), i);
    const t = sfToks(x[1]); F[i] = { t, st: sfNums(x[4]), f: (String(x[6] || '') + ' ' + String(x[22] || '')).toLowerCase(), sz: +x[7] || 0, ps: +x[10] || 0, ph: x[13] === 'صيدلة' };
    if (t[0] && /[A-Z]/.test(t[0])) { const a = byB.get(t[0]); a ? a.push(i) : byB.set(t[0], [i]); }
  });
  return _sfIx = { items: L.items, n: L.items.length, byR, byB, F };
}
function sfScore(p, i, I) {
  const x = I.items[i], F = I.F[i], t = sfToks(p.name), xa = new Set(F.t.slice(1)); let sc = 3;
  const ta = t.slice(1, 4).filter(w => /^[A-Z]{2,}$/.test(w) && !SF_FM[w] && !SF_SKIP.has(w)).slice(0, 2);
  for (const w of ta) sc += xa.has(w) ? 1.5 : -1;
  const own = new Set(t), w2 = F.t[1]; if (w2 && /^[A-Z]{3,}$/.test(w2) && !SF_FM[w2] && !SF_DESC.has(w2) && !own.has(w2)) sc -= 2;
  t.forEach((w, k) => {
    if (!/^\d+(\.\d+)?$/.test(w)) return; const v = +w, u = t[k + 1] || '';
    if (['MG', 'MCG', '%', 'IU'].includes(u)) sc += F.st.has(v) ? 3 : -3;
    else if (u === 'GM' || u === 'G') sc += F.st.has(v) ? 3 : F.sz === v ? 1.5 : -1;
    else if (u === 'ML') sc += F.sz === v ? 1.5 : F.st.has(v) ? 1 : F.sz && v > 9 ? -2 : 0;
    else if (SF_FM[u] || u === 'PCS') sc += F.ps === v ? 2 : -1;
    else sc += F.st.has(v) ? 2 : F.ps === v ? 1.5 : 0;
  });
  const fw = t.filter(w => SF_FM[w]);
  if (fw.length) { if (fw.some(w => new RegExp(SF_FM[w]).test(F.f))) sc += 2; else if (!SF_LOC.has(fw[0])) sc -= 2; }
  if (p.price > 0 && Math.abs((+x[11] || 0) - p.price) < .011) sc += 4;
  if (F.ph) sc += .5;
  return sc;
}
function sfCands(p, n = 8) {
  const I = sfIdx(); if (!I) return []; const t = sfToks(p.name)[0]; const C = (t && I.byB.get(t)) || [];
  return C.map(i => ({ i, sc: sfScore(p, i, I) })).sort((a, b) => b.sc - a.sc).slice(0, n);
}
const SF_CONF = { m: ['يدوي', 't-info'], h: ['عالية', 't-ok'], g: ['متوسطة', 't-warn'] };
// يرجع Map: رقم صنفنا ← { x: صنف الهيئة، sc، c: درجة الثقة m/h/g }
function sfdaMatch() {
  const I = sfIdx(); if (!I || !S.D) return new Map();
  if (_sfM && _sfM.I === I && _sfM.D === S.D && _sfM.mv === (S.sfda.mv || 0)) return _sfM.M;
  const M = new Map(), map = S.sfda.map || {};
  for (const p of Object.values(S.D.P)) {
    const mm = map[p.id];
    if (mm === '-') continue;
    if (mm) { const i = I.byR.get(String(mm)); if (i != null) M.set(p.id, { x: I.items[i], sc: 99, c: 'm' }); continue; }
    if (!p.name) continue;
    const C = sfCands(p, 6); if (!C.length) continue;
    const b = C[0], s2 = C[1] ? C[1].sc : -99, need = p.g === 1 ? 5 : 7;
    if (b.sc < need) continue;
    const eq = Math.abs(+I.items[b.i][11] - p.price) < .011; if (!eq && b.sc < 9) continue;
    const tied = C.filter(c => c.sc >= b.sc - .001), samePrice = tied.every(c => Math.abs(+I.items[c.i][11] - +I.items[b.i][11]) < .011);
    if (b.sc - s2 < 1 && !samePrice) continue;
    M.set(p.id, { x: I.items[b.i], sc: b.sc, c: b.sc >= 9 ? 'h' : 'g' });
  }
  _sfM = { I, D: S.D, mv: S.sfda.mv || 0, M };
  return M;
}
const sfMapSet = (pid, v) => { S.sfda.map ||= {}; if (v == null) delete S.sfda.map[pid]; else S.sfda.map[pid] = v; S.sfda.mv = (S.sfda.mv || 0) + 1; _sfM = null; S.cache = {}; sfSave(); };

/* ---------- فحص الالتزام (يُستخدم أيضاً في التنبيهات) ---------- */
sfdaCheck = function () {
  const L = S.sfda; if (!L || L.v !== 2 || !S.D) { S.sfdaViol = []; return { viol: [], under: [], ok: [], matched: 0, all: [] }; }
  const M = sfdaMatch(), viol = [], under = [], ok = [], all = [];
  for (const [pid, m] of M) {
    const p = S.D.P[pid], sp = +m.x[11]; if (!p || !(p.price > 0) || !(sp > 0)) continue;
    const r = { p, sp, x: m.x, c: m.c, over: p.price - sp, d: (p.price - sp) / sp }; all.push(r);
    if (!(p.st > 0 || p.vel > 0)) continue;
    if (r.over > .01) viol.push(r); else if (r.d < -.05) under.push(r); else ok.push(r);
  }
  S.sfdaViol = viol; return { viol, under, ok, matched: all.length, all };
};

/* ---------- الصفحة ---------- */
const sfRx = x => x[12] === 1 ? 'وصفة طبية' : x[12] === 0 ? 'بدون وصفة' : '—';
const sfPack = x => [x[10], x[9]].filter(v => v !== '' && v != null).join(' ') + (x[7] ? ` (${x[7]} ${x[8] || ''})` : '');
const sfStr = x => [x[4], x[5]].filter(Boolean).join(' ');
const sfName = x => esc(x[1] || '') + (x[2] ? `<div class="mut small">${esc(x[2])}</div>` : '');
const sfConf = r => { const c = SF_CONF[r.c] || ['', '']; return `<span class="tag ${c[1]}">${c[0]}</span> <button class="sm" data-sfl="${r.p.id}" title="تغيير الربط">🔗</button>`; };
const SF_TABS = [['viol', 'المخالفات'], ['under', 'أقل من المعتمد'], ['ours', 'أصنافنا المرتبطة'], ['unl', 'أدوية غير مرتبطة'], ['list', 'قائمة الهيئة كاملة'], ['hist', 'سجل التحديثات']];
PAGES.sfda = {
  html() {
    const L = S.sfda;
    if (!L || L.v !== 2) { sfdaEnsure(); return '<div class="note">⏳ جارٍ تحميل قائمة أدوية الهيئة…</div>'; }
    const r = sfdaCheck(), M = sfdaMatch(), f = S.sub.sfT || 'viol', I = sfIdx();
    const meds = Object.values(S.D.P).filter(p => p.g === 1 && p.name), unl = meds.filter(p => !M.has(p.id) && (S.sfda.map || {})[p.id] !== '-');
    const last = (L.hist || [])[0] || {}, otc = L.items.filter(x => x[12] === 0).length, ourCh = new Set((last.ch || []).map(c => String(c[0])));
    const ourChN = r.all.filter(x => ourCh.has(String(x.x[0]))).length;
    const T = (rows, title) => ({ title, sheet: title, rows, sort: { k: 'الفرق', dir: f === 'viol' ? -1 : 1 }, cols: [...colItem, { h: 'سعرنا', k: x => x.p.price, t: 'money' }, { h: 'سعر الهيئة', k: 'sp', t: 'money' }, { h: 'الفرق', k: 'over', t: 'money' }, { h: 'النسبة', k: 'd', t: 'pct' }, { h: 'البيع اليومي', k: x => x.p.vel, t: 'num' }, { h: 'الاسم في الهيئة', k: x => x.x[1], html: x => sfName(x.x), wrap: 1 }, { h: 'العبوة', k: x => sfPack(x.x) }, { h: 'الثقة', k: x => (SF_CONF[x.c] || [''])[0], html: sfConf }] });
    let body = '';
    if (f === 'viol' || f === 'under') body = card(f === 'viol' ? 'أصناف سعرها أعلى من سعر الهيئة — صحّحها فوراً' : 'أصناف سعرها أقل من سعر الهيئة بأكثر من 5%', table('tSf', T(f === 'viol' ? r.viol : r.under, f === 'viol' ? 'مخالفات سعر الهيئة' : 'أقل من سعر الهيئة')));
    else if (f === 'ours') body = card('كل أصنافنا المرتبطة بقائمة الهيئة', table('tSfO', { title: 'أصنافنا وأسعار الهيئة', sheet: 'أصنافنا', rows: r.all, sort: { k: 'الحالة', dir: 1 }, cols: [...colItem, { h: 'سعرنا', k: x => x.p.price, t: 'money' }, { h: 'سعر الهيئة', k: 'sp', t: 'money' }, { h: 'الفرق', k: 'over', t: 'money' }, { h: 'الحالة', k: x => x.over > .01 ? 'أعلى من المعتمد' : x.d < -.05 ? 'أقل من المعتمد' : 'مطابق', html: x => x.over > .01 ? '<span class="tag t-bad">أعلى من المعتمد</span>' : x.d < -.05 ? '<span class="tag t-warn">أقل من المعتمد</span>' : '<span class="tag t-ok">مطابق</span>' }, { h: 'الاسم في الهيئة', k: x => x.x[1], html: x => sfName(x.x), wrap: 1 }, { h: 'رقم التسجيل', k: x => String(x.x[0]) }, { h: 'العبوة', k: x => sfPack(x.x) }, { h: 'الصرف', k: x => sfRx(x.x) }, { h: 'المخزون', k: x => x.p.st, t: 'num' }, { h: 'الثقة', k: x => (SF_CONF[x.c] || [''])[0], html: sfConf }] }));
    else if (f === 'unl') body = card('أدوية في أوريجا لم يتم ربطها بقائمة الهيئة — اضغط «ربط» واختر الصنف الصحيح', table('tSfU', { title: 'أدوية غير مرتبطة', sheet: 'غير مرتبطة', rows: unl.map(p => ({ p, c: sfCands(p, 1)[0] })), sort: { k: 'المخزون', dir: -1 }, cols: [...colItem, { h: 'سعرنا', k: x => x.p.price, t: 'money' }, { h: 'المخزون', k: x => x.p.st, t: 'num' }, { h: 'البيع اليومي', k: x => x.p.vel, t: 'num' }, { h: 'أقرب اقتراح', k: x => x.c ? I.items[x.c.i][1] : '', html: x => x.c ? `${sfName(I.items[x.c.i])}<div class="mut small">${fm(+I.items[x.c.i][11], 2)} ر.س — ${esc(sfPack(I.items[x.c.i]))}</div>` : '<span class="mut">لا يوجد</span>', wrap: 1 }, { h: 'إجراء', k: () => '', html: x => `<button class="sm pri" data-sfl="${x.p.id}">🔗 ربط</button> <button class="sm" data-sfu="${x.p.id}" title="صنف غير مسجل كدواء (مكمل/مستلزم)">ليس دواء مسجلاً</button>` }] }));
    else if (f === 'list') {
      const own = new Map(); for (const x of r.all) own.set(String(x.x[0]), x.p);
      const lf = S.sub.sfL || 'all', rows = L.items.filter(x => lf === 'all' || (lf === 'otc' ? x[12] === 0 : lf === 'ph' ? x[13] === 'صيدلة' : own.has(String(x[0]))));
      body = `<div class="tgl-grp" style="margin-bottom:10px">${[['all', 'الكل', L.items.length], ['ph', 'توزيع صيدليات', L.items.filter(x => x[13] === 'صيدلة').length], ['otc', 'بدون وصفة', otc], ['own', 'المرتبطة بأصنافنا', own.size]].map(([k, n, c]) => `<button data-sub="sfL" data-v="${k}" class="${lf === k ? 'on' : ''}">${n} <em class="sf-em">${fm(c)}</em></button>`).join('')}</div>` +
        card('قائمة الأدوية البشرية المسجلة — الهيئة العامة للغذاء والدواء', table('tSfL', { title: 'قائمة أدوية الهيئة', sheet: 'قائمة الهيئة', rows, sort: { k: 'الاسم التجاري', dir: 1 }, cols: [{ h: 'رقم التسجيل', k: x => String(x[0]) }, { h: 'الاسم التجاري', k: x => x[1], wrap: 1 }, { h: 'الاسم العربي', k: x => x[2], wrap: 1 }, { h: 'الاسم العلمي', k: x => x[3], wrap: 1 }, { h: 'التركيز', k: sfStr }, { h: 'الشكل', k: x => x[6] }, { h: 'العبوة', k: sfPack }, { h: 'السعر', k: x => +x[11], t: 'money' }, { h: 'الصرف', k: sfRx }, { h: 'التوزيع', k: x => x[13] }, { h: 'الشركة', k: x => x[15], wrap: 1 }, { h: 'لدينا', k: x => (own.get(String(x[0])) || {}).name || '', html: x => { const p = own.get(String(x[0])); return p ? `<b>${esc(p.name)}</b><div class="mut small">${fm(p.price, 2)} ر.س</div>` : ''; }, wrap: 1 }] }));
    } else {
      const own = new Map(); for (const x of r.all) own.set(String(x.x[0]), x.p);
      const H = []; for (const h of L.hist || []) { for (const c of h.ch || []) { const i = I.byR.get(String(c[0])), x = i != null ? I.items[i] : null; H.push({ at: h.at, src: h.src, ty: 'تغيّر سعر', r: c[0], n: x ? x[1] : '', o: c[1], v: c[2] }); } for (const a of h.add || []) { const i = I.byR.get(String(a)), x = i != null ? I.items[i] : null; H.push({ at: h.at, src: h.src, ty: 'صنف جديد', r: a, n: x ? x[1] : '', o: NaN, v: x ? +x[11] : NaN }); } for (const d of h.rem || []) H.push({ at: h.at, src: h.src, ty: 'أُزيل من القائمة', r: d[0], n: d[1], o: d[2], v: NaN }); }
      body = `<div class="sf-hl">${(L.hist || []).slice(0, 12).map(h => `<div class="sf-hi"><b dir="ltr">${esc(h.at)}</b><span>${esc(h.src || '')}</span><span>${fm(h.n || 0)} مستحضر</span>${h.first ? '<span class="tag t-info">القائمة الأولى</span>' : `<span class="tag ${h.ch && h.ch.length ? 't-warn' : 't-ok'}">${fm((h.ch || []).length)} تغيّر سعر</span><span class="tag t-info">${fm((h.add || []).length)} جديد</span><span class="tag ${h.rem && h.rem.length ? 't-bad' : 't-ok'}">${fm((h.rem || []).length)} أُزيل</span>`}${h.part ? '<span class="tag t-warn">تحديث جزئي</span>' : ''}</div>`).join('')}</div>` +
        card('تفاصيل التغييرات', table('tSfH', { title: 'سجل تحديثات أسعار الهيئة', sheet: 'سجل التحديثات', rows: H, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'التاريخ', k: 'at' }, { h: 'المصدر', k: 'src' }, { h: 'النوع', k: 'ty' }, { h: 'رقم التسجيل', k: x => String(x.r) }, { h: 'الاسم', k: 'n', wrap: 1 }, { h: 'السعر القديم', k: 'o', t: 'money' }, { h: 'السعر الجديد', k: 'v', t: 'money' }, { h: 'التغيّر', k: x => fin(x.o) && fin(x.v) && x.o ? (x.v - x.o) / x.o : NaN, t: 'pct' }, { h: 'لدينا', k: x => (own.get(String(x.r)) || {}).name || '' }] }));
    }
    return `<div class="sf-head"><div class="sf-src"><b>🏛 قائمة الأدوية البشرية المسجلة — الهيئة العامة للغذاء والدواء</b>
        <div class="mut">آخر تحديث <b dir="ltr">${esc(last.at || L.at)}</b> — المصدر: ${esc(L.src || '')} — ${fm(L.items.length)} مستحضر (${fm(otc)} بدون وصفة)</div>
        <div class="mut small">الأسعار هي أسعار البيع للجمهور المعتمدة. القائمة لا تحتوي باركود، لذلك يربط البرنامج أصنافك بالاسم والتركيز والعبوة والسعر، وتقدر تصحّح أي ربط يدوياً.</div></div>
      <div class="sf-act"><button class="pri" id="sfSync">🔄 تحديث الأسعار والأصناف</button><button id="sfdaImp">📥 استيراد ملف</button></div></div>
      <div id="sfProg" class="sf-prog" ${_sfRun ? '' : 'hidden'}>${_sfRun ? sfProgHtml() : ''}</div>
      <div class="kpis">${kpi('مستحضرات الهيئة', fm(L.items.length), 'hl')}${kpi('أصنافنا المرتبطة', fm(r.matched), '', `${fm(meds.length - unl.length)} من ${fm(meds.length)} دواء`)}${kpi('مخالفات (أعلى من المعتمد)', fm(r.viol.length), r.viol.length ? 'bad' : '')}${kpi('أقل من المعتمد بأكثر من 5%', fm(r.under.length), r.under.length ? 'warn' : '')}${kpi('ربح شهري ضائع تقريبي', fm(sum(r.under, x => -x.over * (x.p.vel || 0) * 30)) + ' ر.س')}${kpi('أدوية غير مرتبطة', fm(unl.length), unl.length ? 'warn' : '')}${last.first ? '' : kpi('تغيّرات آخر تحديث', fm((last.ch || []).length), '', `${fm(ourChN)} منها في أصنافنا`)}</div>
      <div class="tabs">${SF_TABS.map(([k, n]) => `<button class="${f === k ? 'on' : ''}" data-sub="sfT" data-v="${k}">${n}${k === 'viol' && r.viol.length ? ` <em class="sf-em bad">${r.viol.length}</em>` : k === 'unl' && unl.length ? ` <em class="sf-em">${unl.length}</em>` : ''}</button>`).join('')}</div>${body}`;
  },
  after() {
    const b = $('#sfSync'); if (b) { b.onclick = () => sfdaSync(); b.disabled = !!_sfRun; }
  }
};

/* ---------- الربط اليدوي ---------- */
function sfLink(pid) {
  const p = S.D.P[pid]; if (!p) return; const I = sfIdx(), M = sfdaMatch(), cur = M.get(p.id);
  const row = (i, sc) => { const x = I.items[i]; return `<div class="sf-pick ${cur && cur.x === x ? 'on' : ''}" data-sfpick="${esc(String(x[0]))}"><div><b>${esc(x[1])}</b> <span class="mut small">${esc(x[2] || '')}</span><div class="mut small">${esc(sfStr(x))} — ${esc(x[6] || '')} — ${esc(sfPack(x))} — ${sfRx(x)} — ${esc(x[15] || '')} — <span dir="ltr">${esc(String(x[0]))}</span></div></div><b class="n">${fm(+x[11], 2)}</b>${sc != null ? `<span class="mut small">تطابق ${Math.round(sc)}</span>` : ''}</div>`; };
  const sug = sfCands(p, 8).map(c => row(c.i, c.sc)).join('');
  modal(`<div class="pc"><div class="pc-h"><div><h3>🔗 ربط صنف بقائمة الهيئة</h3><b>${esc(p.name)}</b> <span class="mut">— سعرنا ${fm(p.price, 2)} ر.س — ${esc(p.code || '')}</span></div><button class="ico-btn" id="pcX">✕</button></div>
    ${cur ? `<div class="note" style="margin:8px 0">مرتبط حالياً بـ <b>${esc(cur.x[1])}</b> (${fm(+cur.x[11], 2)} ر.س) — ثقة ${(SF_CONF[cur.c] || [''])[0]}</div>` : ''}
    <input id="sfQ" type="search" placeholder="🔍 ابحث بالاسم التجاري أو العربي أو العلمي أو رقم التسجيل" style="width:100%;margin:8px 0">
    <div id="sfRes" class="sf-res">${sug ? '<div class="mut small">اقتراحات:</div>' + sug : '<div class="mut">لا توجد اقتراحات — ابحث بالاسم</div>'}</div>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button id="sfAuto">↺ رجوع للمطابقة التلقائية</button><button id="sfNone">ليس دواء مسجلاً (لا يُطابق)</button></div></div>`);
  const box = $('#mbox'), q = $('#sfQ');
  q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => {
    const s = normName(q.value); if (s.length < 2) { $('#sfRes').innerHTML = sug; return; }
    const out = []; for (let i = 0; i < I.items.length && out.length < 40; i++) { const x = I.items[i]; if (String(x[0]) === q.value.trim() || normName(x[1]).includes(s) || normName(x[2]).includes(s) || normName(x[3]).includes(s)) out.push(row(i)); }
    $('#sfRes').innerHTML = out.join('') || '<div class="mut">لا نتائج</div>';
  }, 200); };
  box.onclick = e => {
    const k = e.target.closest('[data-sfpick]');
    if (k) { sfMapSet(p.id, k.dataset.sfpick); closeModal(); box.onclick = null; toast('تم الربط'); render(); return; }
    if (e.target.id === 'pcX') { closeModal(); box.onclick = null; }
    else if (e.target.id === 'sfAuto') { sfMapSet(p.id, null); closeModal(); box.onclick = null; render(); }
    else if (e.target.id === 'sfNone') { sfMapSet(p.id, '-'); closeModal(); box.onclick = null; toast('لن يُطابق هذا الصنف'); render(); }
  };
  setTimeout(() => q.focus(), 50);
}
document.addEventListener('click', e => {
  const l = e.target.closest('[data-sfl]'); if (l) { e.stopPropagation(); return sfLink(+l.dataset.sfl); }
  const u = e.target.closest('[data-sfu]'); if (u) { e.stopPropagation(); sfMapSet(+u.dataset.sfu, '-'); toast('تم — لن يُطابق هذا الصنف'); render(); }
  if (e.target.id === 'sfCancel' && _sfRun) { _sfRun.stop = true; e.target.disabled = true; e.target.textContent = 'جارٍ الإيقاف…'; }
}, true);

/* ---------- تطبيق قائمة جديدة (من ملف أو من الموقع) مع تسجيل التغييرات ---------- */
function sfApply(rows, src, complete, part) {
  const L = S.sfda, by = new Map(L.items.map(x => [String(x[0]), x])), ch = [], add = [], rem = [], seen = new Set();
  for (const o of rows) {
    const r = String(o[0]); if (seen.has(r)) continue; seen.add(r);
    const x = by.get(r);
    if (x) { if (fin(+o[11]) && Math.abs(+x[11] - +o[11]) >= .005) { ch.push([r, +x[11], +o[11]]); } o.forEach((v, j) => { if (v !== '' && v != null && (j === 11 || o.length > 12 || x[j] === '' || x[j] == null)) x[j] = v; }); }
    else { const it = Array(23).fill(''); o.forEach((v, j) => it[j] = v ?? ''); L.items.push(it); add.push(r); }
  }
  if (complete) { L.items = L.items.filter(x => { if (seen.has(String(x[0]))) return true; rem.push([String(x[0]), x[1], +x[11]]); return false; }); }
  const dn = new Date(), z = n => String(n).padStart(2, '0'), at = `${dn.getFullYear()}-${z(dn.getMonth() + 1)}-${z(dn.getDate())} ${z(dn.getHours())}:${z(dn.getMinutes())}`;
  L.at = TODAY; L.src = src; (L.hist ||= []).unshift({ at, src, n: seen.size, ch, add, rem, part: part ? 1 : 0 }); L.hist = L.hist.slice(0, 40);
  _sfIx = null; _sfM = null; S.cache = {};
  return { ch, add, rem };
}
function sfReport(res, src) {
  const M = sfdaMatch(), I = sfIdx(), ourBy = new Map(); for (const [pid, m] of M) ourBy.set(String(m.x[0]), S.D.P[pid]);
  const our = res.ch.filter(c => ourBy.has(String(c[0])));
  modal(`<div class="pc"><div class="pc-h"><div><h3>✅ اكتمل تحديث أسعار الهيئة</h3><span class="mut">${esc(src)}</span></div><button class="ico-btn" id="pcX">✕</button></div>
    <div class="pc-g">${[['تغيّر سعر', fm(res.ch.length)], ['أصناف جديدة', fm(res.add.length)], ['أُزيلت من القائمة', fm(res.rem.length)], ['تغيّرات تخص أصنافنا', fm(our.length)]].map(([l, v]) => `<div class="pc-k"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
    ${our.length ? `<div class="tw" style="max-height:340px;margin-top:10px"><table class="dy-t"><thead><tr><th>صنفنا</th><th>سعرنا الحالي</th><th>سعر الهيئة القديم</th><th>الجديد</th></tr></thead><tbody>${our.map(c => { const p = ourBy.get(String(c[0])); return `<tr><td>${esc(p.name)}</td><td class="n">${fm(p.price, 2)}</td><td class="n">${fm(c[1], 2)}</td><td class="n"><b>${fm(c[2], 2)}</b></td></tr>`; }).join('')}</tbody></table></div><div class="note" style="margin-top:8px">عدّل أسعار هذه الأصناف في أوريجا سوفت لتطابق السعر الجديد — البرنامج لا يغيّر شيئاً في نظام الكاشير.</div>` : '<div class="note" style="margin-top:8px">لا توجد تغييرات أسعار تخص أصنافك.</div>'}</div>`);
  $('#pcX').onclick = closeModal; void I;
}

/* ---------- استيراد ملف قائمة الهيئة (Excel) ---------- */
const SF_HEAD = [[0, /^رقم التسجيل$|register ?number|reg ?no/i], [1, /الاسم التجاري \(english\)|^trade ?name$/i], [2, /الاسم التجاري \(عربي\)|trade ?name ?ar/i], [3, /الاسم العلمي|scientific/i], [4, /^التركيز$|^strength$/i], [5, /وحدة التركيز|strength ?unit/i], [6, /^dosage ?form$|doesage ?form/i], [7, /^الحجم$|^size$/i], [8, /وحدة الحجم|size ?unit/i], [9, /نوع العبوة|package ?type/i], [10, /حجم العبوة|package ?size/i], [11, /السعر|^price$/i], [12, /طريقة الصرف|legal ?status/i], [13, /مكان التوزيع|distribution/i], [14, /^المراقبة$|product ?control/i], [15, /الشركة المسوقة$|company ?name/i], [16, /بلد الشركة|company ?country/i], [17, /الوكلاء|agent/i], [18, /^atc ?1$|atc ?code ?1/i], [19, /الصلاحية|shelf/i], [20, /التخزين|storage/i], [21, /طريقة الاستعمال|administration/i], [22, /الشكل الصيدلاني/]];
importSfda = async function () {
  await sfdaEnsure();
  const r = await window.api.readExcel(); if (!r || !r.head) return;
  const H = r.head, col = SF_HEAD.map(([j, re]) => [j, H.find(h => re.test(String(h).trim()))]);
  if (!col.find(c => c[0] === 0)[1] || !col.find(c => c[0] === 11)[1]) return toast('الملف ليس بصيغة قائمة أدوية الهيئة (يلزم عمود «رقم التسجيل» و«السعر»)', 5000);
  const rows = []; for (const o of r.rows) {
    const it = Array(23).fill(''); for (const [j, h] of col) if (h) { let v = o[h]; if (v && typeof v === 'object') v = v.text ?? v.result ?? ''; it[j] = typeof v === 'string' ? v.trim() : v ?? ''; }
    it[0] = String(it[0]).trim(); it[11] = parseFloat(String(it[11]).replace(/[^\d.]/g, '')); if (!it[0] || !fin(it[11])) continue;
    it[12] = /يحتاج|prescription/i.test(String(it[12])) ? 1 : /لا يتطلب|otc|over/i.test(String(it[12])) ? 0 : ''; rows.push(it);
  }
  if (rows.length < 100) return toast('الملف لا يحتوي قائمة كافية', 4000);
  const res = sfApply(rows, 'ملف Excel', true); await sfSave(); render(); sfReport(res, `استيراد ملف — ${fm(rows.length)} مستحضر`);
};

/* ---------- التحديث المباشر من موقع الهيئة ---------- */
function sfProgHtml() {
  const R = _sfRun; if (!R) return ''; const pc0 = R.total ? Math.min(1, R.done / R.total) : 0, el = (Date.now() - R.t0) / 1000, eta = R.done > 2 && R.total ? Math.max(0, el / R.done * (R.total - R.done)) : NaN;
  return `<div class="sf-pt"><b>🔄 جارٍ التحديث من موقع الهيئة…</b><span>${R.total ? `صفحة ${fm(R.done)} من ${fm(R.total)}` : 'قراءة الصفحة الأولى…'} — ${fm(R.rows.size)} مستحضر${R.err ? ` — <span class="bad">${R.err} صفحة تعذّرت</span>` : ''}${fin(eta) ? ` — متبقٍ تقريباً ${eta > 90 ? Math.round(eta / 60) + ' دقيقة' : Math.round(eta) + ' ثانية'}` : ''}${R.render ? ' — وضع المتصفح' : ''}</span><button class="sm" id="sfCancel" ${R.stop ? 'disabled' : ''}>${R.stop ? 'جارٍ الإيقاف…' : 'إيقاف'}</button></div><div class="sf-bar"><i style="width:${(pc0 * 100).toFixed(1)}%"></i></div>`;
}
const sfProg = () => { const e = $('#sfProg'); if (e) { e.hidden = !_sfRun; e.innerHTML = sfProgHtml(); } const b = $('#sfSync'); if (b) b.disabled = !!_sfRun; };
function sfParse(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'), out = []; let last = 0;
  doc.querySelectorAll('a[href*="page="]').forEach(a => { const m = /[?&]page=(\d+)/.exec(a.getAttribute('href') || ''); if (m) last = Math.max(last, +m[1]); });
  const heads = new Map();
  for (const a of doc.querySelectorAll('a[href*="details_data"]')) {
    const tr = a.closest('tr'); if (!tr) continue; const tb = tr.closest('table');
    let hx = heads.get(tb);
    if (!hx) { const th = [...tb.querySelectorAll('thead th, tr:first-child th')].map(t => t.textContent.trim().toLowerCase()); const fi = re => th.findIndex(t => re.test(t)); hx = { sci: fi(/scientific|العلمي/), n: fi(/trade|التجاري/), st: fi(/strength|التركيز/), f: fi(/form|الشكل/), p: fi(/price|السعر/) }; if (hx.p < 0) hx = { sci: 0, n: 1, st: 2, f: 3, p: 4 }; heads.set(tb, hx); }
    const td = [...tr.querySelectorAll('td')].map(t => t.textContent.replace(/\s+/g, ' ').trim()), g = i => i >= 0 ? td[i] || '' : '';
    const id = decodeURIComponent((/[?&]id=([^&#]+)/.exec(a.getAttribute('href') || '') || [])[1] || '').trim(), p = parseFloat(g(hx.p).replace(/[^\d.]/g, ''));
    if (!id || !fin(p)) continue;
    const it = Array(12).fill(''); it[0] = id; it[1] = g(hx.n); it[3] = g(hx.sci); it[4] = g(hx.st); it[6] = g(hx.f); it[11] = p; out.push(it);
  }
  return { rows: out, last };
}
async function sfPage(pg, R) {
  for (let a = 0; a < 3 && !R.stop; a++) {
    const r = await window.api.sfdaFetch(`${SF_URL}?page=${pg}`, R.render).catch(e => ({ ok: false, err: e.message }));
    if (r && r.ok && r.text) { const x = sfParse(r.text); if (x.rows.length || a === 2) return x; }
    else R.lastErr = (r && (r.err || r.status)) || 'خطأ';
    await new Promise(res => setTimeout(res, 900 * (a + 1)));
  }
  return { rows: [], last: 0, fail: true };
}
async function sfdaSync() {
  if (_sfRun) return; await sfdaEnsure();
  if (!window.api.sfdaFetch) return toast('أعد تشغيل البرنامج لتفعيل التحديث من موقع الهيئة', 5000);
  const R = _sfRun = { stop: false, done: 0, total: 0, rows: new Map(), err: 0, t0: Date.now(), render: false }; sfProg();
  const tick = setInterval(sfProg, 700); let fails = [];
  try {
    let f = await sfPage(0, R);
    if (!f.rows.length && !R.stop) { R.render = true; sfProg(); f = await sfPage(0, R); }
    if (!f.rows.length) throw new Error(R.stop ? 'أُوقف التحديث' : `تعذّر قراءة قائمة الأدوية من موقع الهيئة${R.lastErr ? ' (' + R.lastErr + ')' : ''} — تأكد من الاتصال بالإنترنت، أو استورد ملف القائمة`);
    for (const it of f.rows) R.rows.set(it[0], it);
    R.total = Math.max(1, f.last + 1); R.done = 1;
    let next = 1; const per = f.rows.length;
    const worker = async () => { while (!R.stop) { const pg = next++; if (pg >= R.total) return; const x = await sfPage(pg, R); if (x.fail) { R.err++; fails.push(pg); } for (const it of x.rows) R.rows.set(it[0], it); if (x.last + 1 > R.total) R.total = x.last + 1; R.done++; } };
    await Promise.all(Array.from({ length: R.render ? 1 : 4 }, worker));
    // محاولة ثانية للصفحات التي فشلت
    if (fails.length && !R.stop) { const F = fails; fails = []; R.err = 0; for (const pg of F) { if (R.stop) break; const x = await sfPage(pg, R); if (x.fail) { R.err++; fails.push(pg); } for (const it of x.rows) R.rows.set(it[0], it); } }
    // تأكد أنه لا توجد صفحات بعد آخر صفحة معروفة
    for (let pg = R.total, k = 0; k < 30 && !R.stop; pg++, k++) { const x = await sfPage(pg, R); if (!x.rows.length) break; let nw = 0; for (const it of x.rows) { if (!R.rows.has(it[0])) nw++; R.rows.set(it[0], it); } R.total = pg + 1; R.done++; if (!nw || x.rows.length < per) break; }
    if (R.stop && R.rows.size < 50) throw new Error('أُوقف التحديث');
    const known = [...R.rows.keys()].filter(k => sfIdx().byR.has(String(k))).length, complete = !R.stop && !fails.length && R.rows.size >= S.sfda.items.length * .9 && known >= R.rows.size * .8;
    const res = sfApply([...R.rows.values()], 'موقع الهيئة', complete, !complete);
    await sfSave();
    clearInterval(tick); _sfRun = null; window.api.sfdaDone && window.api.sfdaDone(); render();
    sfReport(res, `موقع الهيئة — ${fm(R.rows.size)} مستحضر${complete ? '' : ' — تحديث جزئي (لم تُحذف أي أصناف)'}`);
  } catch (e) { toast(e.message, 7000); }
  finally { clearInterval(tick); _sfRun = null; window.api.sfdaDone && window.api.sfdaDone(); sfProg(); const b = $('#sfSync'); if (b) b.disabled = false; }
}

// تحميل القائمة عند بدء البرنامج إن لم تكن محفوظة
setTimeout(() => { if (!(S.sfda && S.sfda.v === 2)) sfdaEnsure(); else { _sfM = null; try { sfdaCheck(); } catch { /* */ } } }, 2500);

/* ---------- ربط التسعير بمركز القرارات: حماية الأدوية من مخالفات التسعير ----------
   - لا يُقترح رفع سعر أي دواء فوق سعر الهيئة، ولا رفع سعر دواء غير مربوط بالقائمة (لا يمكن التحقق منه)
   - لا عروض/باقات/تصفية ترويجية على أدوية الوصفة الطبية
   - قرارات جديدة: أقل من سعر الهيئة، تكلفة أعلى من سعر الهيئة، أدوية غير مربوطة، تغيّر أسعار الهيئة لأصنافنا */
const sfOf = p => { if (!p || p.g !== 1 || !(S.sfda && S.sfda.v === 2)) return null; const m = sfdaMatch().get(p.id); return m && +m.x[11] > 0 ? m : null; };
const sfIsRx = p => { if (!p) return false; const m = sfOf(p); if (m && m.x[12] === 1) return true; if (m && m.x[12] === 0) return false; return p.g === 1 && (typeof isRx === 'function' ? isRx(p) : true); };
const sfLine = (L, f, n = 5) => L.slice(0, n).map(f).join('، ') + (L.length > n ? ` … و${L.length - n} أخرى` : '');
{
  const ca0 = computeActions;
  computeActions = function () {
    const A = ca0();
    if (!(S.sfda && S.sfda.v === 2) || !S.D) return A;
    const P = S.D.P, chk = sfdaCheck(), M = sfdaMatch(), out = [], ex = p => typeof exVat === 'function' ? exVat(p) : p.price;
    const last = (S.sfda.hist || [])[0], chg = new Map(last && !last.first ? (last.ch || []).map(c => [String(c[0]), c]) : []);
    for (const a of A) {
      if (a.id === 'sfda') {
        const v = chk.viol.sort((x, y) => y.over * Math.max(y.p.vel, .1) - x.over * Math.max(x.p.vel, .1));
        if (!v.length) continue;
        out.push({ ...a, cat: 'التزام', title: `🚫 مخالفة تسعير: ${v.length} دواء سعره أعلى من سعر الهيئة — عدّله فوراً في أوريجا`, detail: sfLine(v, x => `${x.p.name}: ${f2(x.p.price)} ← عدّله إلى ${f2(x.sp)}${chg.has(String(x.x[0])) ? ' (الهيئة خفّضت السعر مؤخراً)' : ''}`), basis: 'البيع بأعلى من السعر المعتمد مخالفة نظامية — الأثر = الفرق × البيع الشهري', items: v.map(x => x.p.id), go: 'sfda', urgent: 2 });
      } else if (a.id === 'raise-horse' || a.id === 'raise-market') {
        // الأدوية تُعالج في قرار «أقل من سعر الهيئة» فقط — هنا غير الأدوية
        const ids = (a.items || []).filter(id => P[id] && P[id].g !== 1); if (!ids.length) continue;
        const k = ids.length / (a.items || ids).length;
        out.push({ ...a, items: ids, impact: a.impact * k, title: a.id === 'raise-horse' ? `ارفع أسعار ${ids.length} صنفاً (غير الأدوية) مطلوباً بهامش ضعيف 3%` : `${ids.length} صنفاً (غير الأدوية) أرخص من السوق بأكثر من 10%`, detail: sfLine(ids.map(id => P[id]), p => p.name), basis: a.basis.replace(' — راجع سعر الهيئة للأدوية أولاً', '') + ' — الأدوية مستبعدة (سعرها تحدده الهيئة)' });
      } else if (a.id === 'fix-below') {
        const L = (a.items || []).map(id => P[id]).filter(Boolean), capped = L.filter(p => { const m = sfOf(p); return m && p.price >= +m.x[11] - .01; }), rest = L.filter(p => !capped.includes(p));
        if (rest.length) out.push({ ...a, items: rest.map(p => p.id), impact: sum(rest, p => (p.cost - ex(p)) * Math.max(p.vel * 30, 1)), title: `${rest.length} صنفاً يُباع بأقل من التكلفة`, detail: sfLine(rest, p => { const m = sfOf(p); return `${p.name} (${f2(p.price)} مقابل تكلفة ${f2(p.cost)}${m ? ` — الحد الأعلى سعر الهيئة ${f2(+m.x[11])}` : p.g === 1 ? ' — دواء غير مربوط بالهيئة: تحقق من السعر المعتمد قبل الرفع' : ''})`; }) });
        if (capped.length) out.push({ id: 'cost-sfda', cat: 'شراء', role: 'مدير المشتريات', type: 'cost', impact: sum(capped, p => (p.cost - ex(p)) * Math.max(p.vel * 30, 1)), title: `${capped.length} دواء تكلفته أعلى من سعر الهيئة — لا ترفع السعر، فاوض المورد`, detail: sfLine(capped, p => `${p.name}: التكلفة ${f2(p.cost)} وسعر الهيئة ${f2(p.price)}`), basis: 'خسارة شهرية — الحل في التكلفة (مورد آخر/خصم كمية/مرتجع) وليس في السعر', items: capped.map(p => p.id), go: 'suppliers' });
      } else if (a.id === 'clear-dead') {
        const rx = (a.items || []).filter(id => sfIsRx(P[id]));
        out.push(rx.length ? { ...a, detail: a.detail + ` — منها ${rx.length} دواء بوصفة طبية: لا عروض ترويجية عليها، أرجعها للمورد أو انقلها لفرع آخر` } : a);
      } else if (a.id === 'bundle') {
        const B = (typeof bundles === 'function' ? bundles() : []).find(b => !sfIsRx(b.a) && !sfIsRx(b.b));
        if (B) out.push({ ...a, impact: B.v * (B.a.price + B.b.price) * .1 * 4, title: `أطلق باقة: ${B.a.name} + ${B.b.name}`, detail: `تكرر شراؤهما معاً ${B.v} مرة — باقة بخصم 10% (أدوية الوصفة مستبعدة من العروض)` });
      } else out.push(a);
    }
    if (chk.under.length) { const u = chk.under.sort((x, y) => (y.sp - y.p.price) * y.p.vel - (x.sp - x.p.price) * x.p.vel); out.push({ id: 'sfda-under', cat: 'تسعير', role: 'المالك', type: 'price', impact: sum(u, x => (x.sp - x.p.price) * x.p.vel * 30), title: `${u.length} دواء سعره أقل من سعر الهيئة — يمكن رفعه حتى المعتمد فقط`, detail: sfLine(u, x => `${x.p.name}: ${f2(x.p.price)} ← حتى ${f2(x.sp)}`), basis: 'ربح شهري إضافي — لا تتجاوز سعر الهيئة أبداً', items: u.map(x => x.p.id), go: 'sfda' }); }
    if (chg.size) { const up = []; for (const [pid, m] of M) { const c = chg.get(String(m.x[0])), p = P[pid]; if (c && p && p.price < c[2] - .01 && (p.st > 0 || p.vel > 0)) up.push({ p, c }); } if (up.length) out.push({ id: 'sfda-chg', cat: 'تسعير', role: 'المالك', type: 'price', impact: sum(up, x => (x.c[2] - x.p.price) * x.p.vel * 30), title: `الهيئة رفعت سعر ${up.length} من أدويتك (تحديث ${last.at}) — حدّث السعر في أوريجا`, detail: sfLine(up, x => `${x.p.name}: ${f2(x.c[1])} ← ${f2(x.c[2])} (سعرنا ${f2(x.p.price)})`), basis: 'ربح شهري إضافي بالسعر الجديد المعتمد', items: up.map(x => x.p.id), go: 'sfda' }); }
    const unl = Object.values(P).filter(p => p.g === 1 && p.price > 0 && (p.vel > 0 || p.st > 0) && !M.has(p.id) && (S.sfda.map || {})[p.id] !== '-').sort((a, b) => b.vel * b.price - a.vel * a.price);
    if (unl.length) out.push({ id: 'sfda-unl', cat: 'التزام', role: 'الصيدلي', type: 'sfda-link', impact: sum(unl, p => p.vel * 30 * p.price) * .02, title: `${unl.length} دواء غير مربوط بقائمة الهيئة — لا يمكن التحقق من التزام سعره`, detail: 'الأكثر بيعاً: ' + sfLine(unl, p => p.name), basis: 'اربطها من تبويب «أسعار الهيئة ← أدوية غير مرتبطة» حتى يكشف البرنامج أي مخالفة (الأثر = 2% من مبيعاتها الشهرية كمخاطرة)', items: unl.map(p => p.id), go: 'sfda' });
    return out.sort((a, b) => (b.urgent || 0) - (a.urgent || 0) || b.impact - a.impact);
  };
  const tm0 = taskMeasure;
  taskMeasure = function (t) {
    if (S.sfda && S.sfda.v === 2 && t.items && ['sfda', 'sfda-under', 'sfda-chg', 'sfda-unl'].includes(t.aid)) {
      const P = S.D.P, L = t.items.map(id => P[id]).filter(Boolean);
      if (t.aid === 'sfda-unl') return `${L.filter(p => sfOf(p) || (S.sfda.map || {})[p.id] === '-').length} من ${L.length} دواء تم ربطه`;
      const ok = L.filter(p => { const m = sfOf(p); return m && (t.aid === 'sfda' ? p.price <= +m.x[11] + .01 : Math.abs(p.price - +m.x[11]) <= .01); }).length;
      return t.aid === 'sfda' ? `${ok} من ${L.length} دواء سعره الآن ضمن سعر الهيئة` : `${ok} من ${L.length} دواء سعره الآن = سعر الهيئة`;
    }
    return tm0(t);
  };
}
