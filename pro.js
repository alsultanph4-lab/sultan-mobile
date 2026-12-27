'use strict';
/* PharmaDash Pro — صفحات القرار والرقابة والنمو */

/* ================= القائمة والباقات ================= */
NAV.length = 0;
NAV.push(
  ['grp', 'الإدارة'], ['today', 'مركز القرارات اليومية'], ['overview', 'نظرة عامة'], ['alerts', 'التنبيهات'], ['tips', 'النصائح حسب الدور'], ['insights', 'تحليل الأسباب وماذا لو'], ['ai', 'المساعد الذكي'],
  ['grp', 'المبيعات'], ['salesKpi', 'مؤشرات أداء المبيعات KPIs'], ['sales', 'فواتير المبيعات'], ['salesItems', 'أصناف المبيعات'], ['returns', 'مردود المبيعات'], ['wasfaty', 'وصفتي'], ['employees', 'الموظفون والأوقات'], ['incentives', 'الحوافز والعمولات'],
  ['grp', 'المشتريات'], ['purKpi', 'مؤشرات أداء المشتريات KPIs'], ['po', 'أوامر الشراء الذكية'], ['forecast', 'التنبؤ بالطلب'], ['purchases', 'فواتير المشتريات'], ['purItems', 'أصناف المشتريات'], ['purReturns', 'مردود المشتريات'], ['suppliers', 'تقييم الموردين'],
  ['grp', 'المخزون والتسعير'], ['stock', 'المخزون والدوران'], ['expiry', 'تواريخ الصلاحية'], ['pricing', 'الربحية والتكلفة'], ['market', 'مقارنة سعر السوق'], ['sfda', 'التزام أسعار الهيئة'], ['tax', 'الضريبة'],
  ['grp', 'الرقابة والمالية'], ['audit', 'التدقيق ومنع الهدر'], ['finance', 'الأرباح والمصروفات'], ['recon', 'المطابقة مع الكاشير'], ['quality', 'جودة البيانات'],
  ['grp', 'العملاء والتسويق'], ['crm', 'العملاء وتذكير الصرف'], ['offers', 'العروض والتقسيم التلقائي'], ['promo', 'قياس عائد العروض'],
  ['grp', 'النظام'], ['branches', 'الفروع'], ['settings', 'الإعدادات'], ['support', 'التحديثات والدعم'], ['license', 'الترخيص']
);
NODATA.push('support', 'branches', 'crm', 'ai');
const TIER_PAGES = { basic: ['today', 'overview', 'alerts', 'tips', 'sales', 'salesItems', 'returns', 'wasfaty', 'purchases', 'purItems', 'purReturns', 'stock', 'expiry', 'tax', 'offers', 'settings', 'license', 'support'] };
const TIER_N = { basic: 'الأساسية', pro: 'الاحترافية', chain: 'السلاسل' };
const allowed = p => { const t = S.lic.tier || 'pro'; if (t === 'chain') return true; if (t === 'pro') return p !== 'branches'; return TIER_PAGES.basic.includes(p); };
const _render0 = render;
render = function () {
  if (S.lic.active && !allowed(S.page)) { $('#pageTitle').textContent = (NAV.find(n => n[0] === S.page) || [])[1] || ''; $('#view').innerHTML = card('هذه الميزة غير متاحة في باقتك', `<p>باقتك الحالية: <b>${TIER_N[S.lic.tier] || ''}</b>. هذه الصفحة متاحة في الباقة ${S.page === 'branches' ? 'السلاسل' : 'الاحترافية'}.</p><p>للترقية تواصل مع البائع: <b>${esc((S.lic.seller || {}).sellerPhone || '')}</b></p>`); return; }
  _render0();
  $('#hijri').textContent = hijri(S.from) + ' — ' + hijri(S.to);
};

/* ================= أدوات عامة ================= */
const hijri = d => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }).format(pd(d)); } catch { return ''; } };
const store = { async get(n, d) { return (await window.api.storeGet(n, d)) ?? d; }, set: (n, v) => window.api.storeSet(n, v) };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const exVat = p => p.price / (1 + (p.taxp || 0) / 100);
const unitProfit = p => exVat(p) - (p.cost || 0);
const pname = id => (S.D.P[id] || {}).name || ('#' + id);
const normName = s => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
const _logged = new Set(); const logOnce = m => { if (!m || /ResizeObserver loop/.test(m) || _logged.has(m) || _logged.size > 50) return; _logged.add(m); window.api.log && window.api.log(m); };
window.addEventListener('error', e => logOnce(`${e.message} @${String(e.filename).split('/').pop()}:${e.lineno} [${S.page}]`));
window.addEventListener('unhandledrejection', e => logOnce('P ' + (e.reason && e.reason.message || e.reason) + ` [${S.page}]`));
function modal(html) { $('#mbox').innerHTML = html; $('#modal').classList.add('on'); }
const closeModal = () => $('#modal').classList.remove('on');

/* ---------- إرسال واتساب عام (مهمة، طلبية، تذكير، تقرير) ---------- */
function waCompose({ title, text, role = 'المالك', phone = '', name = '', onSent }) {
  S._wc = { onSent };
  modal(`<h3 style="margin-top:0">${esc(title)}</h3>${phone ? `<div class="form"><label>الاسم<input id="wcName" value="${esc(name)}"></label><label>رقم الواتساب<input id="wcPhone" value="${esc(phone)}"></label></div>` : `<div id="waPick">${personPicker(role)}</div>`}
   <label class="mut" style="display:block;margin-top:12px;font-weight:700">نص الرسالة (يمكنك تعديله)</label><textarea id="waText" style="width:100%;min-height:240px;border:1px solid var(--line);border-radius:10px;padding:10px;font:inherit">${esc(text)}</textarea>
   <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="pri" id="wcSend">فتح واتساب وإرسال</button>${S.set.waApiUrl ? '<button class="gold" id="wcApi">إرسال مباشر عبر API</button>' : ''}<button id="waCancel">إلغاء</button></div>`);
  S._wa = { mode: 'custom' };
}
async function wcTarget() {
  if ($('#wcPhone')) { const phone = normPhone($('#wcPhone').value); if (phone.length < 9) { toast('رقم غير صحيح'); return null; } return { name: $('#wcName').value.trim() || phone, phone, role: '' }; }
  const role = $('#waRole').value, sel = $('#waPerson').value;
  if (sel === 'new') { const name = $('#waName').value.trim(), phone = normPhone($('#waPhone').value); if (!name || phone.length < 9) { toast('اكتب الاسم ورقم واتساب صحيحاً'); return null; } if ($('#waSave').checked && !S.contacts.some(c => c.phone === phone && c.role === role)) { S.contacts.push({ name, role, phone }); await window.api.setContacts(S.contacts); } return { name, phone, role }; }
  const c = S.contacts[+sel]; return { name: c.name, phone: c.phone, role };
}
async function wcSend(api) {
  const t = await wcTarget(); if (!t) return; const text = $('#waText').value.trim(); if (!text) return;
  let ok = false;
  if (api) { const r = await window.api.waApi(t.phone, text); ok = r.ok; if (!ok) { toast('فشل الإرسال عبر API: ' + (r.why || r.status)); return; } toast('أُرسلت الرسالة عبر API'); }
  else { const enc = encodeURIComponent(text); if (S.set.waMode !== 'web') ok = await window.api.openExternal(`whatsapp://send?phone=${t.phone}&text=${enc}`); if (!ok) ok = await window.api.openExternal(`https://wa.me/${t.phone}?text=${enc}`); if (!ok) return toast('تعذّر فتح واتساب'); toast('فُتح واتساب — اضغط إرسال لإتمامه', 3500); }
  closeModal(); if (S._wc && S._wc.onSent) S._wc.onSent(t);
}

/* ================= 1) مركز القرارات اليومية ================= */
function computeActions() {
  const D = S.D, P = Object.values(D.P), A = [], cov = +S.set.coverDays || 30, lead = +S.set.leadDays || 7;
  const out = P.filter(p => p.flags.includes('out') && p.price > 0).sort((a, b) => b.vel * unitProfit(b) - a.vel * unitProfit(a));
  if (out.length) { const imp = sum(out, p => p.vel * 7 * Math.max(0, unitProfit(p))); A.push({ id: 'reorder-out', cat: 'شراء', role: 'مدير المشتريات', type: 'reorder', impact: imp, title: `اطلب ${out.length} صنفاً نافداً عليه طلب`, detail: `أهمها: ${out.slice(0, 5).map(p => p.name).join('، ')}`, basis: 'ربح أسبوع ضائع تقريباً إذا بقيت نافدة', items: out.slice(0, 40).map(p => p.id), go: 'po' }); }
  const low = P.filter(p => p.flags.includes('low') && p.price > 0);
  if (low.length) A.push({ id: 'reorder-low', cat: 'شراء', role: 'مدير المشتريات', type: 'reorder', impact: sum(low, p => p.vel * 3 * Math.max(0, unitProfit(p))), title: `${low.length} صنفاً سينفد خلال أيام — أرسل الطلبية اليوم`, detail: low.slice(0, 5).map(p => `${p.name} (يكفي ${f2(p.cover)} يوم)`).join('، '), basis: 'ربح متوقع يُحمى بمنع النفاد', items: low.map(p => p.id), go: 'po' });
  const dead = P.filter(p => p.flags.includes('dead') && p.st > 0 && p.cost > 0).sort((a, b) => b.st * b.cost - a.st * a.cost).slice(0, 30);
  if (dead.length) A.push({ id: 'clear-dead', cat: 'مخزون', role: 'مدير المبيعات', type: 'clearance', impact: sum(dead, p => p.st * p.cost) * .6, title: `حرّر سيولة من ${dead.length} صنفاً راكداً`, detail: `قيمتها ${fm(sum(dead, p => p.st * p.cost))} ر.س بالتكلفة — عرض تصفية أو هدية مع نجم أو إرجاع للمورد`, basis: 'سيولة مستردة متوقعة (60% من القيمة)', items: dead.map(p => p.id), go: 'offers' });
  const below = P.filter(p => p.price > 0 && p.cost > 0 && exVat(p) < p.cost && (p.vel > 0 || p.st > 0));
  if (below.length) A.push({ id: 'fix-below', cat: 'تسعير', role: 'المالك', type: 'price', impact: sum(below, p => (p.cost - exVat(p)) * Math.max(p.vel * 30, 1)), title: `${below.length} صنفاً يُباع بأقل من التكلفة`, detail: below.slice(0, 5).map(p => `${p.name} (${f2(p.price)} مقابل تكلفة ${f2(p.cost)})`).join('، '), basis: 'خسارة شهرية تُمنع بتصحيح السعر', items: below.map(p => p.id), go: 'pricing' });
  const TM = (+S.set.targetMargin || 25) / 100;
  const horses = offerRows().filter(r => r.cls === 'horse' && r.p.vel > 0);
  if (horses.length) A.push({ id: 'raise-horse', cat: 'تسعير', role: 'المالك', type: 'price', impact: sum(horses, r => r.p.vel * 30 * exVat(r.p) * .03), title: `ارفع أسعار ${horses.length} صنفاً مطلوباً بهامش ضعيف 3%`, detail: horses.slice(0, 5).map(r => `${r.p.name} (${pc(r.m0)})`).join('، '), basis: 'ربح شهري إضافي تقريبي — راجع سعر الهيئة للأدوية أولاً', items: horses.map(r => r.p.id), go: 'pricing' });
  const mk = RPT.market(false).rows.filter(r => r.diff < -.1 && r.p.vel > 0);
  if (mk.length) A.push({ id: 'raise-market', cat: 'تسعير', role: 'المالك', type: 'price', impact: sum(mk, r => (r.mk - r.p.price) * r.p.vel * 30 / 1.15), title: `${mk.length} صنفاً أرخص من السوق بأكثر من 10%`, detail: mk.slice(0, 5).map(r => `${r.p.name}: ${f2(r.p.price)} والسوق ${f2(r.mk)}`).join('، '), basis: 'ربح شهري إضافي لو اقتربت من سعر السوق', items: mk.map(r => r.p.id), go: 'market' });
  const exp = D.B.filter(b => b.q > 0 && b.dl !== null && b.dl <= 90);
  if (exp.length) A.push({ id: 'expiry', cat: 'صلاحية', role: 'الصيدلي', type: 'expiry', impact: sum(exp, b => b.val), title: `${exp.length} تشغيلة تنتهي خلال 90 يوماً`, detail: exp.slice(0, 5).map(b => `${b.p.name} (${b.e})`).join('، '), basis: 'قيمة معرّضة للتلف بالتكلفة', items: exp.map(b => b.p.id), go: 'expiry' });
  const sv = S.sfdaViol || []; if (sv.length) A.push({ id: 'sfda', cat: 'التزام', role: 'المالك', type: 'price', impact: sum(sv, v => v.over * Math.max(v.p.vel * 30, 1)), title: `${sv.length} صنفاً سعره أعلى من سعر الهيئة`, detail: sv.slice(0, 5).map(v => `${v.p.name}: ${f2(v.p.price)} والمعتمد ${f2(v.sp)}`).join('، '), basis: 'مخالفة تسعير — صحّحها فوراً', items: sv.map(v => v.p.id), go: 'sfda', urgent: 1 });
  try { const st = salesStats(); if (st.cross < .5) A.push({ id: 'cross', cat: 'مبيعات', role: 'مدير المبيعات', type: 'training', impact: st.n * (30 / st.nd) * .1 * (st.asp || 0) * (st.gpm || .3), title: `البيع المكمّل ${pc(st.cross)} فقط — درّب الفريق على اقتراح صنف إضافي`, detail: 'هدف أول: 10% من الفواتير يضاف لها صنف واحد', basis: 'ربح شهري إضافي تقريبي', go: 'employees' }); } catch { /* */ }
  const au = auditSummary(); if (au.risky.length) A.push({ id: 'audit', cat: 'رقابة', role: 'المالك', type: 'audit', impact: sum(au.risky, r => r.val), title: `${au.risky.length} عملية حذف/تعديل تستحق المراجعة`, detail: au.risky.slice(0, 3).map(r => `${r.u}: ${r.what}`).join('، '), basis: 'قيمة العمليات المشبوهة', go: 'audit' });
  const due = (S.crmDue || []).length; if (due) A.push({ id: 'crm', cat: 'عملاء', role: 'الصيدلي', type: 'crm', impact: sum(S.crmDue, x => x.value || 0), title: `${due} مريضاً موعد إعادة صرفهم الآن`, detail: S.crmDue.slice(0, 5).map(x => x.name).join('، '), basis: 'مبيعات متوقعة من التذكير', go: 'crm' });
  const B = bundles()[0]; if (B) A.push({ id: 'bundle', cat: 'تسويق', role: 'مدير التسويق', type: 'promo', impact: B.v * (B.a.price + B.b.price) * .1 * 4, title: `أطلق باقة: ${B.a.name} + ${B.b.name}`, detail: `تكرر شراؤهما معاً ${B.v} مرة — باقة بخصم 10%`, basis: 'مبيعات شهرية إضافية تقديرية', go: 'offers' });
  return A.sort((a, b) => (b.urgent || 0) - (a.urgent || 0) || b.impact - a.impact);
}
function taskMeasure(t) {
  const P = S.D.P;
  if (t.type === 'reorder' && t.items) { const back = t.items.filter(id => P[id] && P[id].st > 0).length; return `${back} من ${t.items.length} صنف عاد متوفراً`; }
  if (t.type === 'clearance' && t.base) { const now = sum(t.items || [], id => P[id] ? Math.max(0, P[id].st) * P[id].cost : 0); return `المخزون الراكد ${fm(t.base.val)} ← ${fm(now)} ر.س (حُرّر ${fm(t.base.val - now)})`; }
  if (t.type === 'price' && t.items) { const fixed = t.items.filter(id => P[id] && P[id].cost && exVat(P[id]) >= P[id].cost).length; return `${fixed} من ${t.items.length} صنف سعره الآن فوق التكلفة`; }
  return '';
}
PAGES.today = {
  html() {
    const A = computeActions(), T = S.tasks || [], open = T.filter(t => t.status !== 'done'), done = T.filter(t => t.status === 'done');
    S._actions = A;
    const card1 = a => `<div class="act ${a.urgent ? 'urg' : ''}"><div class="act-h"><span class="tag t-info">${esc(a.cat)}</span><b>${esc(a.title)}</b><span class="imp">${fm(a.impact)} ر.س</span></div><div class="mut small">${esc(a.detail)}</div><div class="mut small">${esc(a.basis)} · المسؤول: ${esc(a.role)}</div><div class="act-b"><button class="sm pri" data-mk="${a.id}">تحويل لمهمة وإرسالها</button>${a.go ? `<button class="sm" data-page="${a.go}">التفاصيل</button>` : ''}</div></div>`;
    const trow = t => `<tr><td><span class="tag ${t.status === 'done' ? 't-ok' : t.status === 'doing' ? 't-warn' : 't-info'}">${t.status === 'done' ? 'تمت' : t.status === 'doing' ? 'قيد التنفيذ' : 'مفتوحة'}</span></td><td class="w">${esc(t.title)}</td><td>${esc(t.to || '—')}</td><td>${esc(t.created)}</td><td class="n">${fm(t.impact)}</td><td class="w small">${esc(t.status === 'done' ? (t.result || taskMeasure(t)) : taskMeasure(t))}</td><td><select data-tst="${t.id}" style="padding:2px 6px"><option value="open" ${t.status === 'open' ? 'selected' : ''}>مفتوحة</option><option value="doing" ${t.status === 'doing' ? 'selected' : ''}>قيد التنفيذ</option><option value="done" ${t.status === 'done' ? 'selected' : ''}>تمت</option></select> <button class="sm link" data-tdel="${t.id}">حذف</button></td></tr>`;
    return `<div class="kpis">${kpi('أثر القرارات المقترحة', fm(sum(A, a => a.impact)) + ' ر.س', 'hl', A.length + ' قرار مرتب حسب الأثر')}${kpi('مهام مفتوحة', fm(open.length), open.length > 10 ? 'warn' : '')}${kpi('مهام منجزة', fm(done.length))}${kpi('أثر المهام المنجزة (المتوقع)', fm(sum(done, t => t.impact || 0)) + ' ر.س')}</div>
    <div class="note" style="margin:0 0 12px">الأثر بالريال تقديري ومبني على بياناتك: سرعة البيع والتكلفة والهامش. حوّل أي قرار إلى مهمة وأرسلها للمسؤول، ثم تابع نتيجتها هنا — البرنامج يقيس الأثر تلقائياً بعد التحديث.</div>
    <h3 class="kgrp">قرارات اليوم مرتبة حسب الأثر</h3><div class="acts">${A.map(card1).join('') || '<div class="empty">لا توجد قرارات عاجلة اليوم 👌</div>'}</div>
    ${card('لوحة المهام ومتابعة الأثر', T.length ? `<div class="tw"><table><thead><tr><th>الحالة</th><th>المهمة</th><th>المسؤول</th><th>أُنشئت</th><th>الأثر المتوقع</th><th>النتيجة المقاسة</th><th></th></tr></thead><tbody>${[...open, ...done].map(trow).join('')}</tbody></table></div>` : '<div class="empty">لا توجد مهام بعد — حوّل أي قرار أعلاه إلى مهمة.</div>', `<button class="sm gold" id="morningRep">إرسال التقرير الصباحي للمالك</button>`)}`;
  }
};
async function makeTask(a) {
  const P = S.D.P, t = { id: uid(), aid: a.id, title: a.title, detail: a.detail, type: a.type, role: a.role, impact: Math.round(a.impact), items: a.items || null, created: TODAY, status: 'open', to: '' };
  if (a.type === 'clearance') t.base = { val: sum(a.items, id => P[id] ? P[id].st * P[id].cost : 0) };
  const text = `*مهمة من ${S.set.pharmacy || 'الصيدلية'}*\n${a.title}\n\nالتفاصيل: ${a.detail}\nالأثر المتوقع: ${fm(a.impact)} ر.س\nالتاريخ: ${TODAY}\n\nيرجى التنفيذ والرد بكلمة «تم» بعد الإنجاز.`;
  waCompose({ title: 'إرسال المهمة للمسؤول', text, role: ROLES.includes(a.role) ? a.role : 'المالك', onSent: async (to) => { t.to = to.name; S.tasks.unshift(t); await store.set('tasks', S.tasks); render(); } });
}
function morningText() {
  const y = addD(TODAY, -1); const st = inRange(y, y, salesStats); const P = Object.values(S.D.P);
  const top = inRange(y, y, () => C().items.slice(0, 3).map(o => o.p.name));
  return `*التقرير الصباحي — ${S.set.pharmacy || 'الصيدلية'}*\n${WD[pd(y).getDay()]} ${y} (${hijri(y)})\n\nصافي المبيعات الحقيقية: ${fm(st.net)} ر.س\nالفواتير: ${st.n} — متوسط الفاتورة ${f2(st.atv)} ر.س\nمجمل الربح: ${fm(st.gp)} ر.س (${pc(st.gpm)})\nالأعلى مبيعاً: ${top.join('، ') || '—'}\n\nأصناف نافدة عليها طلب: ${P.filter(p => p.flags.includes('out')).length}\nقريبة من النفاد: ${P.filter(p => p.flags.includes('low')).length}\nمهام مفتوحة: ${(S.tasks || []).filter(t => t.status !== 'done').length}\nأهم قرار اليوم: ${(computeActions()[0] || {}).title || '—'}`;
}

/* ================= 2) التنبؤ بالطلب ================= */
const DEF_FC = { groups: {}, events: [{ name: 'رمضان', from: '2027-02-08', to: '2027-03-09', factor: 1.25 }, { name: 'عيد الفطر', from: '2027-03-06', to: '2027-03-12', factor: 1.3 }, { name: 'موسم الشتاء', from: '2026-12-01', to: '2027-02-28', factor: 1.1 }, { name: 'الجمعة البيضاء', from: '2027-11-22', to: '2027-11-28', factor: 1.4 }] };
function demandIndex() {
  if (S.cache.dem) return S.cache.dem;
  const D = S.D, mx = D.maxD, d7 = addD(mx, -6), d14 = addD(mx, -13), d28 = addD(mx, -27), d30 = addD(mx, -29), q = {};
  const add = (p, k, v) => { const o = q[p] || (q[p] = { w1: 0, w2: 0, m: 0, last2: 0, prev2: 0 }); o[k] += v; };
  for (const h of D.SH) { if (h.d < d30) continue; for (const l of h.lines) { add(l.p, 'm', l.q); if (h.d >= d7) add(l.p, 'w1', l.q); if (h.d >= d14) add(l.p, 'last2', l.q); else if (h.d >= d28) add(l.p, 'prev2', l.q); } }
  const span = Math.min(30, days(D.minD, mx) + 1), s7 = Math.min(7, span);
  for (const id in q) { const o = q[id]; const base = .6 * (o.w1 / s7) + .4 * (o.m / span); const tr = o.prev2 > 0 ? Math.max(.6, Math.min(1.6, o.last2 / o.prev2)) : 1; o.daily = Math.max(0, base * (o.prev2 > 2 ? Math.sqrt(tr) : 1)); o.trend = tr; }
  return (S.cache.dem = q);
}
function seasonFactor(gname, from, horizon) {
  const fc = S.fc || DEF_FC; let f = 0;
  for (let i = 0; i < horizon; i++) { const d = addD(from, i); let m = 1; for (const e of fc.events) if (d >= e.from && d <= e.to) m = Math.max(m, +e.factor || 1); f += m; }
  return (f / horizon) * (+((fc.groups || {})[gname]) || 1);
}
function forecastItem(p, horizon = 30) { const dm = demandIndex()[p.id]; if (!dm) return { daily: 0, units: 0, trend: 1 }; const sf = seasonFactor(p.gname, TODAY, horizon); return { daily: dm.daily * sf, units: dm.daily * sf * horizon, trend: dm.trend, sf }; }
PAGES.forecast = {
  html() {
    const H = +(S.sub.fcH || 30), P = Object.values(S.D.P).filter(p => demandIndex()[p.id]);
    const rows = P.map(p => { const f = forecastItem(p, H); return { p, ...f, val: f.units * p.price, need: Math.max(0, Math.ceil(f.units - Math.max(0, p.st))) }; }).filter(r => r.units > 0.5);
    S._fcRows = rows; const fc = S.fc || DEF_FC;
    const groups = [...new Set(Object.values(S.D.P).map(p => p.gname))];
    return `<div class="note" style="margin:0 0 12px">التنبؤ = متوسط موزون لآخر 7 و30 يوماً (كل الخروج من المخزون بما فيه وصفتي) × اتجاه آخر أسبوعين × معاملات المواسم أدناه. بياناتك تبدأ من ${S.D.minD} — كلما طالت المدة زادت الدقة. أوامر الشراء الذكية تستخدم هذا التنبؤ.</div>
    <div class="tabs">${[7, 14, 30, 60, 90].map(h => `<button class="${H === h ? 'on' : ''}" data-sub="fcH" data-v="${h}">${h} يوم</button>`).join('')}</div>
    <div class="kpis">${kpi('المبيعات المتوقعة', fm(sum(rows, r => r.val)) + ' ر.س', 'hl', `خلال ${H} يوماً بأسعار البيع`)}${kpi('أصناف متوقع بيعها', fm(rows.length))}${kpi('أصناف لا يكفيها الرصيد', fm(rows.filter(r => r.need > 0).length), 'warn')}${kpi('تكلفة تغطية العجز', fm(sum(rows, r => r.need * r.p.cost)) + ' ر.س')}</div>
    <div class="grid g2">${card('المتوقع حسب القسم مقابل آخر 30 يوماً', cv('fcG', 'tall'))}${card('معاملات المواسم والأقسام', `<div class="tw" style="max-height:340px"><table><thead><tr><th>المناسبة</th><th>من</th><th>إلى</th><th>المعامل</th><th></th></tr></thead><tbody>${fc.events.map((e, i) => `<tr><td><input data-fce="${i}" data-k="name" value="${esc(e.name)}" style="width:130px"></td><td><input type="date" data-fce="${i}" data-k="from" value="${e.from}"></td><td><input type="date" data-fce="${i}" data-k="to" value="${e.to}"></td><td><input type="number" step="0.05" data-fce="${i}" data-k="factor" value="${e.factor}" style="width:80px"></td><td><button class="sm link" data-fcdel="${i}">حذف</button></td></tr>`).join('')}</tbody></table></div><button class="sm" id="fcAdd" style="margin-top:8px">إضافة مناسبة</button><h4>معامل كل قسم</h4><div class="form">${groups.map(g => `<label>${esc(g)}<input type="number" step="0.05" data-fcg="${esc(g)}" value="${(fc.groups || {})[g] || 1}"></label>`).join('')}</div><p class="mut small">مثال: 1.25 = توقع زيادة 25%. تُحفظ التغييرات فوراً.</p>`)}</div>
    ${card(`التنبؤ لكل صنف — ${H} يوماً`, table('tFc', { title: `التنبؤ بالطلب ${H} يوماً`, sheet: 'التنبؤ', rows, sort: { k: 'القيمة المتوقعة', dir: -1 }, cols: [...colItem, { h: 'المتوقع يومياً', k: 'daily', t: 'num' }, { h: 'الكمية المتوقعة', k: r => Math.round(r.units), t: 'int', sum: 1 }, { h: 'القيمة المتوقعة', k: 'val', t: 'money', sum: 1 }, { h: 'الاتجاه', k: 'trend', t: 'num', html: r => `<span class="${r.trend > 1.05 ? 'up' : r.trend < .95 ? 'down' : ''}">${r.trend > 1.05 ? '▲' : r.trend < .95 ? '▼' : '■'} ${f2(r.trend)}×</span>` }, { h: 'معامل الموسم', k: 'sf', t: 'num' }, { h: 'الرصيد', k: r => r.p.st, t: 'num' }, { h: 'العجز المتوقع', k: 'need', t: 'int', sum: 1 }] }))}`;
  },
  after() {
    const H = +(S.sub.fcH || 30), g = {}, a = {}; for (const r of S._fcRows) g[r.p.gname] = (g[r.p.gname] || 0) + r.val;
    const mx = S.D.maxD, d30 = addD(mx, -29); for (const h of S.D.SH) if (h.d >= d30) for (const l of h.lines) { const p = S.D.P[l.p]; if (p) a[p.gname] = (a[p.gname] || 0) + l.tot; }
    const G = Object.keys(g).sort((x, y) => g[y] - g[x]);
    chart('fcG', 'bar', { labels: G, datasets: [{ label: 'آخر 30 يوماً (فعلي)', data: G.map(k => a[k] || 0), backgroundColor: '#9aa8bf', borderRadius: 4 }, { label: `المتوقع ${H} يوماً`, data: G.map(k => g[k]), backgroundColor: NAVY, borderRadius: 4 }] });
  }
};

/* ================= 3) أوامر الشراء الذكية ================= */
function supplierCosts() {
  if (S.cache.supc) return S.cache.supc;
  const m = {}; // p -> sup -> {u, d, b}
  for (const h of S.D.PH) for (const l of h.lines) { if (!l.q) continue; const u = l.net / (l.q + (l.b || 0)); const o = ((m[l.p] ||= {})[h.sup] ||= { u, d: h.d, raw: l.net / l.q, bonus: l.b, dp: l.dp }); if (h.d >= o.d) Object.assign(o, { u, d: h.d, raw: l.net / l.q, bonus: l.b, dp: l.dp }); }
  return (S.cache.supc = m);
}
function buildPO() {
  const cov = +S.set.coverDays || 30, lead = +S.set.leadDays || 7, sc = supplierCosts(), lines = [];
  for (const p of Object.values(S.D.P)) {
    if (!(p.price > 0)) continue; const f = forecastItem(p, cov + lead); if (f.daily <= 0) continue;
    let need = Math.ceil(f.units - Math.max(0, p.st)); if (p.max > 0) need = Math.min(need, Math.ceil(p.max - Math.max(0, p.st)));
    if (p.min > 0 && p.st < p.min) need = Math.max(need, Math.ceil(p.min - p.st));
    if (need <= 0 || (p.st > 0 && p.st / f.daily > cov)) continue;
    const sups = Object.entries(sc[p.id] || {}).sort((a, b) => a[1].u - b[1].u), best = sups[0], last = sups.slice().sort((a, b) => a[1].d < b[1].d ? 1 : -1)[0];
    const ovr = (S.poOverride || {})[p.id] || {};
    const sup = ovr.sup || (best ? best[0] : 'بدون مورد سابق'), unit = best ? (sc[p.id][sup] || best[1]).raw : p.cost;
    lines.push({ p, sup, need: ovr.q ?? need, unit, cover: p.st > 0 ? p.st / f.daily : 0, daily: f.daily, alt: sups.length, save: best && last && last[0] !== best[0] ? (last[1].u - best[1].u) * need : 0, lastSup: last ? last[0] : '' });
  }
  const by = {}; for (const l of lines) (by[l.sup] ||= []).push(l);
  return Object.entries(by).map(([sup, L]) => ({ sup, L: L.sort((a, b) => a.cover - b.cover), tot: sum(L, l => l.need * l.unit), save: sum(L, l => l.save) })).sort((a, b) => b.tot - a.tot);
}
PAGES.po = {
  html() {
    const POs = buildPO(); S._po = POs; const hist = S.poHist || [];
    return `<div class="note" style="margin:0 0 12px">الكمية = التنبؤ لمدة (التغطية ${S.set.coverDays || 30} + التوريد ${S.set.leadDays || 7} يوماً) − الرصيد، مع احترام الحد الأدنى والأعلى في بطاقة الصنف. المورد المقترح = أقل تكلفة فعلية بعد البونص من آخر توريد لكل مورد. عدّل الكميات مباشرة قبل الإرسال.</div>
    <div class="kpis">${kpi('قيمة الطلبيات المقترحة', fm(sum(POs, o => o.tot)) + ' ر.س', 'hl')}${kpi('عدد الموردين', fm(POs.length))}${kpi('عدد الأصناف', fm(sum(POs, o => o.L.length)))}${kpi('توفير باختيار أفضل مورد', fm(sum(POs, o => o.save)) + ' ر.س', 'ok')}</div>
    ${POs.map((o, i) => card(`${esc(o.sup)} — ${o.L.length} صنف — ${fm(o.tot)} ر.س`, `<div class="tw" style="max-height:380px"><table><thead><tr><th>الصنف</th><th>الرصيد</th><th>يكفي (يوم)</th><th>البيع اليومي المتوقع</th><th>الكمية</th><th>تكلفة الوحدة</th><th>الإجمالي</th><th>المورد</th><th>ملاحظة</th></tr></thead><tbody>${o.L.map(l => `<tr><td class="w">${esc(l.p.name)}</td><td class="n">${f2(l.p.st)}</td><td class="n">${fm(l.cover)}</td><td class="n">${f2(l.daily)}</td><td><input type="number" min="0" data-poq="${l.p.id}" value="${l.need}" style="width:70px"></td><td class="n">${f2(l.unit)}</td><td class="n">${fm(l.need * l.unit)}</td><td><select data-pos="${l.p.id}" style="max-width:150px">${Object.keys(supplierCosts()[l.p.id] || { [o.sup]: 1 }).map(s => `<option ${s === o.sup ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></td><td class="small">${l.save >= 1 ? `<span class="up">توفير ${fm(l.save)} عن ${esc(l.lastSup)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`, `<button class="sm" data-poxl="${i}">Excel</button><button class="sm pri" data-powa="${i}">إرسال للمورد واتساب</button>`)).join('') || '<div class="empty">لا توجد أصناف تحتاج طلباً الآن.</div>'}
    ${hist.length ? card('سجل الطلبيات المرسلة', `<div class="tw"><table><thead><tr><th>التاريخ</th><th>المورد</th><th>أصناف</th><th>القيمة</th><th>أُرسلت إلى</th></tr></thead><tbody>${hist.slice(0, 50).map(h => `<tr><td>${h.d}</td><td>${esc(h.sup)}</td><td class="n">${h.n}</td><td class="n">${fm(h.tot)}</td><td>${esc(h.to)}</td></tr>`).join('')}</tbody></table></div>`) : ''}`;
  }
};
function poSheet(o) { return { name: 'طلبية ' + o.sup, title: 'أمر شراء — ' + o.sup, subtitle: `${S.set.pharmacy || ''} — ${TODAY}`, columns: [{ h: 'الباركود', t: 'text' }, { h: 'الصنف', t: 'text', w: 44 }, { h: 'الكمية', t: 'int', sum: 1 }, { h: 'تكلفة الوحدة', t: 'money' }, { h: 'الإجمالي', t: 'money', sum: 1 }, { h: 'الرصيد الحالي', t: 'num' }], rows: o.L.filter(l => l.need > 0).map(l => [l.p.code, l.p.name, l.need, +l.unit.toFixed(2), +(l.need * l.unit).toFixed(2), l.p.st]) }; }
function poText(o) { const L = o.L.filter(l => l.need > 0); return `*طلبية من ${S.set.pharmacy || 'الصيدلية'}*\nإلى: ${o.sup}\nالتاريخ: ${TODAY}\n\n` + L.map((l, i) => `${i + 1}) ${l.p.name}${l.p.code ? ' [' + l.p.code + ']' : ''} — الكمية: ${l.need}`).join('\n') + `\n\nإجمالي الأصناف: ${L.length}\nنرجو تأكيد التوفر والسعر والبونص.`; }

/* ================= 4) التدقيق ومنع الهدر ================= */
function auditSummary() {
  if (S.cache.audit) return S.cache.audit;
  const R = S.raw, D = S.D, acc = R.accounts || {}, HM = new Map(D.SH.map(h => [h.id, h])), risky = [];
  const del = (R.del || []).map(r => ({ h: r[0], p: r[1], q: r[2], pr: r[3], u: r[4], da: r[5], ta: r[6], dd: r[7], td: r[8] })).filter(x => x.dd && inP(x.dd) && x.u && x.u !== 'وصفتي' && !/A\.O\.B/.test(x.u));
  for (const x of del) { x.val = x.q * x.pr; x.mins = x.da === x.dd && x.ta >= 0 && x.td >= 0 ? x.td - x.ta : (x.da && x.dd && x.da < x.dd ? 9999 : 0); x.flags = []; if (x.mins >= 10) x.flags.push(x.mins >= 9999 ? 'حذف في يوم لاحق' : `بعد ${x.mins} دقيقة`); if (x.val >= 100) x.flags.push('قيمة كبيرة'); if (x.td >= 60 && x.td < 360) x.flags.push('بعد منتصف الليل'); const h = HM.get(x.h); if (h && h.tot === 0) x.flags.push('فاتورة صُفّرت'); x.risk = x.flags.length; if (x.risk >= 2 || (x.mins >= 9999)) risky.push({ u: x.u, what: `حذف ${pname(x.p)} (${fm(x.val)} ر.س) — ${x.flags.join('، ')}`, val: x.val, d: x.dd }); }
  const edh = (R.edh || []).map(r => ({ h: r[0], o: r[1], n: r[2], ao: r[3], an: r[4], u: r[5], da: r[6], ta: r[7], dd: r[8], td: r[9] })).filter(x => x.dd && inP(x.dd) && x.u !== 'وصفتي');
  for (const x of edh) { x.drop = x.n !== null && x.o > x.n ? x.o - x.n : 0; x.accCh = x.ao && x.an && x.ao !== x.an; x.flags = []; if (x.drop > 1) x.flags.push(`خُفّض الإجمالي ${fm(x.drop)} ر.س`); if (x.accCh) x.flags.push(`تغيير الحساب: ${acc[x.ao] || x.ao} ← ${acc[x.an] || x.an}`); if (x.da && x.dd && x.da < x.dd) x.flags.push('تعديل في يوم لاحق'); x.risk = x.flags.length; if (x.drop > 20 || (x.accCh && x.da < x.dd)) risky.push({ u: x.u, what: `فاتورة ${x.h}: ${x.flags.join('، ')}`, val: x.drop || x.o, d: x.dd }); }
  const edp = (R.edp || []).map(r => ({ h: r[0], p: r[1], o: r[2], n: r[3], u: r[4], dd: r[5], td: r[6] })).filter(x => x.dd && inP(x.dd) && x.u !== 'وصفتي' && x.n < x.o);
  const ovr = []; for (const h of D.SH) { if (!inP(h.d) || h.w) continue; for (const l of h.lines) { const p = D.P[l.p]; if (!p || !p.price || !l.q) continue; const up = l.tot / l.q; if (up < p.price * .93 && p.price - up > .5) ovr.push({ h: h.id, d: h.d, u: h.u, p, up, list: p.price, loss: (p.price - up) * l.q }); } }
  const zero = D.SH.filter(h => inP(h.d) && h.tot === 0 && !h.w && h.u !== 'وصفتي');
  const night = D.SH.filter(h => inP(h.d) && h.m >= 120 && h.m < 360 && h.tot > 0 && !h.w);
  const quickRet = []; for (const r of D.RH) { if (!inP(r.d) || r.w) continue; const o = HM.get(r.oh); if (o && o.d === r.d && o.u === r.u) quickRet.push({ r, o }); }
  const users = {}; const U = u => users[u] || (users[u] = { u, inv: 0, del: 0, delV: 0, delLate: 0, edits: 0, drop: 0, accCh: 0, qtyDown: 0, ovr: 0, ovrV: 0, zero: 0, night: 0, quickRet: 0, quickRetV: 0 });
  for (const h of D.SH) if (inP(h.d) && !h.w && h.u !== 'وصفتي') U(h.u).inv++;
  for (const x of del) { const o = U(x.u); o.del++; o.delV += x.val; if (x.mins >= 10) o.delLate++; }
  for (const x of edh) { const o = U(x.u); o.edits++; o.drop += x.drop; if (x.accCh) o.accCh++; }
  for (const x of edp) U(x.u).qtyDown++;
  for (const x of ovr) { const o = U(x.u); o.ovr++; o.ovrV += x.loss; }
  for (const h of zero) U(h.u).zero++; for (const h of night) U(h.u).night++;
  for (const x of quickRet) { const o = U(x.r.u); o.quickRet++; o.quickRetV += x.r.tot; }
  const UL = Object.values(users).filter(o => o.inv || o.del || o.edits);
  for (const o of UL) { const per = o.inv ? 100 / o.inv : 0; o.delRate = o.del * per; o.raw = o.delLate * per * 4 + o.delRate * .8 + (o.drop * per) / 20 + o.accCh * per * 6 + o.ovr * per * 1.5 + o.zero * per + o.quickRet * per * 5; o.score = Math.round(100 * (1 - Math.exp(-o.raw / 150))); }
  risky.sort((a, b) => b.val - a.val);
  return (S.cache.audit = { del, edh, edp, ovr, zero, night, quickRet, UL, risky });
}
PAGES.audit = {
  html() {
    const A = auditSummary(), sub = S.sub.audit || 'users';
    const tabs = [['users', 'ملخص الموظفين'], ['del', 'الأصناف المحذوفة'], ['edh', 'تعديل الفواتير'], ['edp', 'تخفيض الكميات'], ['ovr', 'بيع بأقل من السعر'], ['quick', 'مرتجعات سريعة'], ['risky', 'أعلى المخاطر']];
    const T = {
      users: { title: 'مؤشرات الرقابة لكل موظف', sheet: 'رقابة الموظفين', rows: A.UL, sort: { k: 'مؤشر المخاطرة', dir: -1 }, cols: [{ h: 'الموظف', k: 'u' }, { h: 'الفواتير', k: 'inv', t: 'int' }, { h: 'أصناف محذوفة', k: 'del', t: 'int', sum: 1 }, { h: 'قيمة المحذوف', k: 'delV', t: 'money', sum: 1 }, { h: 'حذف لكل 100 فاتورة', k: 'delRate', t: 'num' }, { h: 'حذف متأخر', k: 'delLate', t: 'int', sum: 1 }, { h: 'تعديلات فواتير', k: 'edits', t: 'int', sum: 1 }, { h: 'تخفيض الإجماليات', k: 'drop', t: 'money', sum: 1 }, { h: 'تغيير الحساب', k: 'accCh', t: 'int', sum: 1 }, { h: 'تخفيض كميات', k: 'qtyDown', t: 'int', sum: 1 }, { h: 'بيع بأقل من السعر', k: 'ovr', t: 'int', sum: 1 }, { h: 'قيمة الفرق', k: 'ovrV', t: 'money', sum: 1 }, { h: 'فواتير صفرية', k: 'zero', t: 'int', sum: 1 }, { h: 'فواتير بعد 2 فجراً', k: 'night', t: 'int', sum: 1 }, { h: 'مرتجعات بنفس اليوم', k: 'quickRet', t: 'int', sum: 1 }, { h: 'مؤشر المخاطرة', k: 'score', t: 'int', html: o => `<b style="color:${o.score >= 50 ? 'var(--bad)' : o.score >= 25 ? 'var(--warn)' : 'var(--ok)'}">${o.score}</b>` }] },
      del: { title: 'الأصناف المحذوفة من فواتير البيع', sheet: 'المحذوفات', rows: A.del, sort: { k: 'الخطورة', dir: -1 }, cols: [{ h: 'تاريخ الحذف', k: 'dd', t: 'date' }, { h: 'وقت الإضافة', k: x => hm(x.ta) }, { h: 'وقت الحذف', k: x => hm(x.td) }, { h: 'الموظف', k: 'u' }, { h: 'الفاتورة', k: 'h', t: 'int' }, { h: 'الصنف', k: x => pname(x.p), wrap: 1 }, { h: 'الكمية', k: 'q', t: 'num' }, { h: 'السعر', k: 'pr', t: 'money' }, { h: 'القيمة', k: 'val', t: 'money', sum: 1 }, { h: 'الخطورة', k: 'risk', t: 'int' }, { h: 'الملاحظات', k: x => x.flags.join('، '), wrap: 1 }] },
      edh: { title: 'تعديلات رؤوس الفواتير', sheet: 'تعديل الفواتير', rows: A.edh, sort: { k: 'الخطورة', dir: -1 }, cols: [{ h: 'تاريخ التعديل', k: 'dd', t: 'date' }, { h: 'تاريخ الفاتورة', k: 'da', t: 'date' }, { h: 'الموظف', k: 'u' }, { h: 'الفاتورة', k: 'h', t: 'int' }, { h: 'الإجمالي قبل', k: 'o', t: 'money' }, { h: 'الإجمالي بعد', k: 'n', t: 'money' }, { h: 'التخفيض', k: 'drop', t: 'money', sum: 1 }, { h: 'الخطورة', k: 'risk', t: 'int' }, { h: 'الملاحظات', k: x => x.flags.join('، '), wrap: 1 }] },
      edp: { title: 'تخفيض كميات الأصناف في الفواتير', sheet: 'تخفيض الكميات', rows: A.edp, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'التاريخ', k: 'dd', t: 'date' }, { h: 'الوقت', k: x => hm(x.td) }, { h: 'الموظف', k: 'u' }, { h: 'الفاتورة', k: 'h', t: 'int' }, { h: 'الصنف', k: x => pname(x.p), wrap: 1 }, { h: 'الكمية قبل', k: 'o', t: 'num' }, { h: 'الكمية بعد', k: 'n', t: 'num' }] },
      ovr: { title: 'أصناف بيعت بأقل من سعرها بأكثر من 7%', sheet: 'بيع بأقل من السعر', rows: A.ovr, sort: { k: 'الفرق', dir: -1 }, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'الموظف', k: 'u' }, { h: 'الفاتورة', k: 'h', t: 'int' }, { h: 'الصنف', k: x => x.p.name, wrap: 1 }, { h: 'سعر البطاقة', k: 'list', t: 'money' }, { h: 'سعر البيع', k: 'up', t: 'money' }, { h: 'الفرق', k: 'loss', t: 'money', sum: 1 }] },
      quick: { title: 'مرتجعات في نفس يوم البيع وبنفس الموظف', sheet: 'مرتجعات سريعة', rows: A.quickRet, cols: [{ h: 'التاريخ', k: x => x.r.d, t: 'date' }, { h: 'الموظف', k: x => x.r.u }, { h: 'فاتورة البيع', k: x => x.o.id, t: 'int' }, { h: 'قيمة البيع', k: x => x.o.tot, t: 'money' }, { h: 'قيمة المرتجع', k: x => x.r.tot, t: 'money', sum: 1 }] },
      risky: { title: 'أعلى العمليات خطورة', sheet: 'أعلى المخاطر', rows: A.risky, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'الموظف', k: 'u' }, { h: 'العملية', k: 'what', wrap: 1 }, { h: 'القيمة', k: 'val', t: 'money', sum: 1 }] }
    };
    return `<div class="note" style="margin:0 0 12px">هذه مؤشرات للمراجعة وليست اتهاماً — كثير من الحذف والتعديل طبيعي (خطأ إدخال، تغيير رأي العميل). ركّز على الأنماط المتكررة: حذف بعد دقائق طويلة، حذف في يوم لاحق، تخفيض إجمالي بعد الحفظ، تغيير الحساب بعد البيع، بيع بأقل من السعر. حساب «وصفتي» مستثنى.</div>
    <div class="kpis">${kpi('أصناف محذوفة', fm(A.del.length), 'hl', fm(sum(A.del, x => x.val)) + ' ر.س')}${kpi('حذف متأخر (+10 دقائق)', fm(A.del.filter(x => x.mins >= 10).length), A.del.some(x => x.mins >= 9999) ? 'bad' : 'warn')}${kpi('تخفيض إجماليات', fm(sum(A.edh, x => x.drop)) + ' ر.س', '', A.edh.filter(x => x.drop > 0).length + ' فاتورة')}${kpi('تغيير الحساب بعد البيع', fm(A.edh.filter(x => x.accCh).length))}${kpi('بيع بأقل من السعر', fm(sum(A.ovr, x => x.loss)) + ' ر.س', '', A.ovr.length + ' سطر')}${kpi('فواتير صفرية', fm(A.zero.length))}${kpi('مرتجعات بنفس اليوم', fm(A.quickRet.length))}${kpi('فواتير بين 2 و6 فجراً', fm(A.night.length))}</div>
    <div class="grid g2">${card('مؤشر المخاطرة لكل موظف', cv('auU'))}${card('توقيت الحذف خلال اليوم', cv('auH'))}</div>
    <div class="tabs">${tabs.map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="audit" data-v="${k}">${l}</button>`).join('')}</div>${card(T[sub].title, table('tAu', T[sub]))}`;
  },
  after() { const A = auditSummary(); chart('auU', 'bar', { labels: A.UL.map(o => o.u), datasets: [{ label: 'مؤشر المخاطرة', data: A.UL.map(o => o.score), backgroundColor: A.UL.map(o => o.score >= 50 ? '#c0392b' : o.score >= 25 ? '#e67e22' : '#12805a'), borderRadius: 5 }, { label: 'حذف لكل 100 فاتورة', data: A.UL.map(o => +o.delRate.toFixed(1)), backgroundColor: SKY, borderRadius: 5 }] });
    const h = Array(24).fill(0); for (const x of A.del) if (x.td >= 0) h[Math.floor(x.td / 60) % 24]++; const H = [...Array(24).keys()].filter(i => h[i]); chart('auH', 'bar', { labels: H.map(i => i + ':00'), datasets: [{ label: 'عمليات حذف', data: H.map(i => h[i]), backgroundColor: NAVY, borderRadius: 4 }] }, { plugins: { legend: { display: false } } }); }
};

/* ================= 5) التزام أسعار الهيئة ================= */
function sfdaCheck() {
  const L = S.sfda; if (!L || !L.items) { S.sfdaViol = []; return { viol: [], under: [], matched: 0 }; }
  const byCode = new Map(), byName = new Map(); for (const x of L.items) { if (x.c) byCode.set(String(x.c).replace(/^0+/, ''), x.p); if (x.n) byName.set(normName(x.n), x.p); }
  const viol = [], under = [], ok = []; let matched = 0;
  for (const p of Object.values(S.D.P)) { if (!(p.price > 0) || !(p.st > 0 || p.vel > 0)) continue; const sp = byCode.get(String(p.code || '').replace(/^0+/, '')) ?? byName.get(normName(p.name)); if (!fin(sp) || sp <= 0) continue; matched++; const r = { p, sp, over: p.price - sp, d: (p.price - sp) / sp }; if (r.over > .01) viol.push(r); else if (r.d < -.05) under.push(r); else ok.push(r); }
  S.sfdaViol = viol; return { viol, under, ok, matched };
}
PAGES.sfda = {
  html() {
    const r = sfdaCheck(), L = S.sfda, f = S.sub.sfda || 'viol';
    const T = (rows, title) => ({ title, sheet: title, rows, sort: { k: 'الفرق', dir: f === 'viol' ? -1 : 1 }, cols: [...colItem, { h: 'سعرنا', k: x => x.p.price, t: 'money' }, { h: 'سعر الهيئة', k: 'sp', t: 'money' }, { h: 'الفرق', k: 'over', t: 'money' }, { h: 'النسبة', k: 'd', t: 'pct' }, { h: 'البيع اليومي', k: x => x.p.vel, t: 'num' }] });
    return `<div class="note" style="margin:0 0 12px">استورد ملف أسعار الأدوية المعتمد من هيئة الغذاء والدواء (Excel). يطابق البرنامج بالباركود ثم بالاسم، وينبهك لأي صنف سعره أعلى من السعر المعتمد (مخالفة) أو أقل منه بأكثر من 5% (فرصة ربح ضائعة).</div>
    <div style="display:flex;gap:8px;margin-bottom:12px;align-items:center"><button class="pri" id="sfdaImp">استيراد ملف أسعار الهيئة</button><span class="mut small">${L && L.items ? `القائمة المحفوظة: ${fm(L.items.length)} صنف — استُوردت ${esc(L.at)}` : 'لم تُستورد قائمة بعد'}</span></div>
    <div class="kpis">${kpi('أصناف مطابقة', fm(r.matched), 'hl')}${kpi('مخالفات (أعلى من المعتمد)', fm(r.viol.length), r.viol.length ? 'bad' : '')}${kpi('أقل من المعتمد بأكثر من 5%', fm(r.under.length), r.under.length ? 'warn' : '')}${kpi('ربح شهري ضائع تقريبي', fm(sum(r.under, x => -x.over * x.p.vel * 30 / 1.0)) + ' ر.س')}</div>
    <div class="tabs"><button class="${f === 'viol' ? 'on' : ''}" data-sub="sfda" data-v="viol">المخالفات</button><button class="${f === 'under' ? 'on' : ''}" data-sub="sfda" data-v="under">أقل من المعتمد</button></div>
    ${L && L.items ? card(f === 'viol' ? 'أصناف سعرها أعلى من سعر الهيئة — صحّحها فوراً' : 'أصناف سعرها أقل من سعر الهيئة', table('tSf', T(f === 'viol' ? r.viol : r.under, f === 'viol' ? 'مخالفات سعر الهيئة' : 'أقل من سعر الهيئة'))) : ''}`;
  }
};
async function importSfda() {
  const r = await window.api.readExcel(); if (!r || !r.head) return;
  const H = r.head, n = s => normName(s), fi = re => H.findIndex(h => re.test(n(h)));
  const ic = [fi(/barcode|gtin|باركود/), fi(/^code$|الكود/)].find(i => i >= 0), iname = [fi(/trade ?name|الاسم التجاري|اسم/), fi(/name/)].find(i => i >= 0), ip = [fi(/public ?price|سعر الجمهور|السعر للجمهور/), fi(/price|سعر/)].find(i => i >= 0);
  if (ip === undefined || ip < 0) return toast('لم أجد عمود السعر في الملف');
  const items = []; for (const row of r.rows) { const p = parseFloat(String(row[H[ip]] ?? '').replace(/[^\d.]/g, '')); if (!fin(p) || p <= 0) continue; items.push({ c: ic >= 0 ? String(row[H[ic]] ?? '').trim() : '', n: iname >= 0 ? String(row[H[iname]] ?? '').trim() : '', p }); }
  S.sfda = { items, at: TODAY }; await store.set('sfda', S.sfda); S.cache = {}; toast(`استُورد ${items.length} سعراً`); render();
}

/* ================= 6) العملاء وتذكير إعادة الصرف ================= */
function crmDue() {
  const L = S.crm || [], out = [];
  for (const c of L) for (const m of c.meds || []) { if (!m.last || !m.days) continue; const next = addD(m.last, +m.days); const dl = days(TODAY, next); if (dl <= 3) { const p = Object.values(S.D ? S.D.P : {}).find(x => normName(x.name) === normName(m.name)); out.push({ c, m, next, dl, name: c.name, value: p ? p.price * (+m.qty || 1) : 0 }); } }
  S.crmDue = out.sort((a, b) => a.dl - b.dl); return S.crmDue;
}
PAGES.crm = {
  html() {
    const L = S.crm || [], due = crmDue();
    const meds = L.reduce((a, c) => a + (c.meds || []).length, 0);
    return `<div class="note" style="margin:0 0 12px">برنامج الكاشير لا يحفظ أرقام العملاء، لذلك هذا سجل عملاء خاص بالصيدلية: سجّل المرضى المزمنين وعملاء أيام القياس المجانية وأدويتهم المتكررة، ويحسب البرنامج موعد إعادة الصرف ويجهّز رسالة التذكير. أرسل فقط لمن وافق على التواصل (نظام حماية البيانات الشخصية).</div>
    <div class="kpis">${kpi('العملاء', fm(L.length), 'hl')}${kpi('أدوية متكررة مسجلة', fm(meds))}${kpi('مستحق الآن أو خلال 3 أيام', fm(due.length), due.length ? 'warn' : '')}${kpi('موافقون على التواصل', fm(L.filter(c => c.consent).length))}</div>
    ${card('مواعيد إعادة الصرف المستحقة', due.length ? `<div class="tw"><table><thead><tr><th>العميل</th><th>الجوال</th><th>الدواء</th><th>آخر صرف</th><th>الموعد</th><th>الحالة</th><th></th></tr></thead><tbody>${due.map((x, i) => `<tr><td><b>${esc(x.c.name)}</b></td><td class="n">${esc(x.c.phone)}</td><td>${esc(x.m.name)}</td><td>${x.m.last}</td><td>${x.next}</td><td><span class="tag ${x.dl < 0 ? 't-bad' : 't-warn'}">${x.dl < 0 ? 'متأخر ' + (-x.dl) + ' يوم' : x.dl === 0 ? 'اليوم' : 'بعد ' + x.dl + ' يوم'}</span></td><td><button class="sm pri" data-crmwa="${i}" ${x.c.consent ? '' : 'disabled title="العميل لم يوافق على التواصل"'}>تذكير واتساب</button> <button class="sm" data-crmdone="${i}">تم الصرف</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد مواعيد مستحقة.</div>')}
    ${card('إضافة عميل', `<div class="form"><label>الاسم<input id="cuName"></label><label>الجوال<input id="cuPhone" placeholder="05xxxxxxxx"></label><label>الدواء المتكرر<input id="cuMed" list="itemListPro"></label><label>كل كم يوم<input id="cuDays" type="number" value="30"></label><label>الكمية<input id="cuQty" type="number" value="1"></label><label>آخر صرف<input id="cuLast" type="date" value="${TODAY}"></label><label>ملاحظات<input id="cuNote"></label><label style="display:flex;gap:8px;align-items:center;margin-top:22px"><input type="checkbox" id="cuConsent" style="width:auto"> وافق على تلقي التذكيرات</label></div><datalist id="itemListPro">${S.D ? Object.values(S.D.P).filter(p => p.vel > 0).slice(0, 3000).map(p => `<option value="${esc(p.name)}">`).join('') : ''}</datalist><div style="display:flex;gap:8px;margin-top:10px"><button class="pri" id="cuAdd">إضافة</button><button id="cuImp">استيراد من Excel</button></div><p class="mut small">أعمدة الاستيراد: الاسم، الجوال، الدواء، الأيام، آخر صرف، موافقة (نعم/لا). إذا كان للعميل أكثر من دواء أضف سطراً لكل دواء بنفس الجوال.</p>`)}
    ${card('سجل العملاء', table('tCu', { title: 'سجل العملاء', sheet: 'العملاء', rows: L.flatMap(c => (c.meds && c.meds.length ? c.meds : [{}]).map(m => ({ c, m }))), cols: [{ h: 'العميل', k: x => x.c.name }, { h: 'الجوال', k: x => x.c.phone }, { h: 'الموافقة', k: x => x.c.consent ? 'نعم' : 'لا' }, { h: 'الدواء', k: x => x.m.name || '' }, { h: 'كل (يوم)', k: x => x.m.days || '', t: 'int' }, { h: 'آخر صرف', k: x => x.m.last || '', t: 'date' }, { h: 'الموعد القادم', k: x => x.m.last && x.m.days ? addD(x.m.last, +x.m.days) : '', t: 'date' }, { h: 'ملاحظات', k: x => x.c.note || '' }, { h: '', k: () => '', html: x => `<button class="sm link" data-cudel="${esc(x.c.id)}">حذف العميل</button>` }] }))}`;
  }
};
async function crmAdd(c) { const L = S.crm || (S.crm = []); let ex = L.find(x => x.phone === c.phone); if (!ex) { ex = { id: uid(), name: c.name, phone: c.phone, consent: c.consent, note: c.note || '', meds: [] }; L.push(ex); } else if (c.consent) ex.consent = true; if (c.med) ex.meds.push({ name: c.med, days: +c.days || 30, qty: +c.qty || 1, last: c.last || TODAY }); }

/* ================= 7) قياس عائد العروض ================= */
function promoEval(e) {
  const len = days(e.from, e.to) + 1, bf = addD(e.from, -len), bt = addD(e.from, -1), set = new Set(e.items.map(Number));
  const agg = (f, t) => { const o = { q: 0, s: 0, pr: 0, cat: 0 }; const cats = new Set(e.items.map(id => (S.D.P[id] || {}).gname)); for (const h of S.D.SH) { if (h.d < f || h.d > t || h.w) continue; for (const l of h.lines) { if (set.has(l.p)) { o.q += l.q; o.s += l.tot; o.pr += l.tot - l.tax - l.cost; } else if (cats.has((S.D.P[l.p] || {}).gname)) o.cat += l.tot; } } return o; };
  const b = agg(bf, bt), d = agg(e.from, e.to);
  return { b, d, len, upQ: b.q ? (d.q - b.q) / b.q : NaN, upS: b.s ? (d.s - b.s) / b.s : NaN, incPr: d.pr - b.pr, mB: b.s ? b.pr / b.s : NaN, mD: d.s ? d.pr / d.s : NaN, cann: b.cat ? (d.cat - b.cat) / b.cat : NaN, verdict: d.pr - b.pr > 0 ? (d.q > b.q * 1.2 ? ['ناجح — كرّره', 't-ok'] : ['ربح محدود', 't-info']) : ['خاسر — لا تكرره بنفس الشكل', 't-bad'] };
}
PAGES.promo = {
  html() {
    const L = S.promos || [];
    return `<div class="note" style="margin:0 0 12px">اختر الأصناف وفترة العرض، ويقارن البرنامج فترة العرض بفترة مساوية قبلها مباشرة: الكمية، المبيعات، الربح، الهامش، وأثره على بقية أصناف نفس القسم (هل سحب مبيعاتها؟). المبيعات الحقيقية فقط (بدون وصفتي).</div>
    ${card('عرض جديد للقياس', `<div class="form"><label>اسم العرض<input id="prName" placeholder="مثال: الحبة الثانية بنصف السعر — سيرافي"></label><label>من<input type="date" id="prFrom" value="${addD(TODAY, -7)}"></label><label>إلى<input type="date" id="prTo" value="${addD(TODAY, -1)}"></label><label>أضف صنفاً<input id="prItem" list="itemListPro2" placeholder="اكتب اسم الصنف واختره"></label></div><datalist id="itemListPro2">${Object.values(S.D.P).filter(p => p.price > 0).slice(0, 4000).map(p => `<option value="${esc(p.name)}">`).join('')}</datalist><div id="prChips" class="chips" style="margin:10px 0">${(S._prItems || []).map(id => `<span class="tag t-info">${esc(pname(id))} <a href="#" data-prx="${id}">×</a></span>`).join('')}</div><button class="pri" id="prSave">قياس وحفظ</button>`)}
    ${L.length ? card('العروض المقاسة', `<div class="tw"><table><thead><tr><th>العرض</th><th>الفترة</th><th>الأصناف</th><th>الكمية قبل → أثناء</th><th>نمو الكمية</th><th>نمو المبيعات</th><th>الربح الإضافي</th><th>الهامش قبل → أثناء</th><th>أثر على القسم</th><th>الحكم</th><th></th></tr></thead><tbody>${L.map((e, i) => { const r = promoEval(e); return `<tr><td><b>${esc(e.name)}</b></td><td class="small">${e.from} ← ${e.to}</td><td class="n">${e.items.length}</td><td class="n">${f2(r.b.q)} → ${f2(r.d.q)}</td><td class="n ${r.upQ >= 0 ? 'up' : 'down'}">${pc(r.upQ)}</td><td class="n">${pc(r.upS)}</td><td class="n ${r.incPr >= 0 ? 'up' : 'down'}">${fm(r.incPr)}</td><td class="n">${pc(r.mB)} → ${pc(r.mD)}</td><td class="n">${pc(r.cann)}</td><td><span class="tag ${r.verdict[1]}">${r.verdict[0]}</span></td><td><button class="sm link" data-prdel="${i}">حذف</button></td></tr>`; }).join('')}</tbody></table></div>`) : ''}`;
  }
};

/* ================= 8) الأرباح والمصروفات ================= */
const EXP_CATS = ['الإيجار', 'الرواتب', 'الكهرباء والماء', 'الاتصالات والإنترنت', 'التسويق', 'الصيانة', 'رسوم واشتراكات', 'أخرى'];
function pnl() {
  const m = {}, M = k => m[k] || (m[k] = { m: k, s: 0, t: 0, c: 0, r: 0, rt: 0, rc: 0, wc: 0, pur: 0 });
  for (const h of S.D.SH) { const o = M(h.d.slice(0, 7)); if (h.w) o.wc += h.cost; else { o.s += h.tot; o.t += h.tax; o.c += h.cost; } }
  for (const h of S.D.RH) { const o = M(h.d.slice(0, 7)); if (!h.w) { o.r += h.tot; o.rt += h.tax; o.rc += h.cost; } }
  for (const h of S.D.PH) M(h.d.slice(0, 7)).pur += h.tot;
  const E = S.expenses || {};
  return Object.values(m).sort((a, b) => a.m < b.m ? -1 : 1).map(o => { const ex = E[o.m] || {}; o.netEx = (o.s - o.t) - (o.r - o.rt); o.cogs = o.c - o.rc; o.gp = o.netEx - o.cogs; o.wIncome = +ex['مستحقات وصفتي'] || 0; o.exp = sum(EXP_CATS, k => +ex[k] || 0); o.np = o.gp - o.exp + o.wIncome - (ex.wcost ? o.wc : 0); o.gpm = o.netEx ? o.gp / o.netEx : NaN; o.be = o.gpm > 0 ? o.exp / o.gpm : NaN; return o; });
}
PAGES.finance = {
  html() {
    const R = pnl(), cur = R[R.length - 1] || {}, E = S.expenses || {}, mm = S.sub.finM || (cur.m || TODAY.slice(0, 7)), ex = E[mm] || {};
    return `<div class="note" style="margin:0 0 12px">الإيراد هنا من المبيعات الحقيقية فقط. تكلفة أصناف وصفتي تُعرض منفصلة، وأدخل «مستحقات وصفتي المحصّلة» يدوياً كإيراد عند تحصيلها. أدخل المصروفات الشهرية ليحسب البرنامج صافي الربح ونقطة التعادل.</div>
    <div class="kpis">${kpi('صافي المبيعات قبل الضريبة (هذا الشهر)', fm(cur.netEx) + ' ر.س', 'hl')}${kpi('مجمل الربح', fm(cur.gp) + ' ر.س', '', pc(cur.gpm))}${kpi('المصروفات', fm(cur.exp) + ' ر.س')}${kpi('صافي الربح', fm(cur.np) + ' ر.س', cur.np < 0 ? 'bad' : '')}${kpi('نقطة التعادل الشهرية', fm(cur.be) + ' ر.س', '', 'مبيعات تغطي المصروفات')}${kpi('تكلفة صرف وصفتي', fm(cur.wc) + ' ر.س')}</div>
    <div class="grid g2">${card('الربح والخسارة شهرياً', cv('fiPl', 'tall'))}${card('مصروفات الشهر', `<div class="form"><label>الشهر<input type="month" id="finM" value="${mm}"></label>${EXP_CATS.map(k => `<label>${k}<input type="number" data-exp="${k}" value="${ex[k] || ''}"></label>`).join('')}<label>مستحقات وصفتي المحصّلة<input type="number" data-exp="مستحقات وصفتي" value="${ex['مستحقات وصفتي'] || ''}"></label></div><p class="mut small">تُحفظ القيم فور الكتابة.</p>`)}</div>
    ${card('قائمة الدخل الشهرية', table('tPl', { title: 'قائمة الدخل الشهرية', sheet: 'قائمة الدخل', rows: R, cols: [{ h: 'الشهر', k: 'm' }, { h: 'صافي المبيعات قبل الضريبة', k: 'netEx', t: 'money', sum: 1 }, { h: 'تكلفة البضاعة المباعة', k: 'cogs', t: 'money', sum: 1 }, { h: 'مجمل الربح', k: 'gp', t: 'money', sum: 1 }, { h: 'الهامش', k: 'gpm', t: 'pct' }, { h: 'المصروفات', k: 'exp', t: 'money', sum: 1 }, { h: 'مستحقات وصفتي', k: 'wIncome', t: 'money', sum: 1 }, { h: 'صافي الربح', k: 'np', t: 'money', sum: 1 }, { h: 'نقطة التعادل', k: 'be', t: 'money' }, { h: 'تكلفة صرف وصفتي', k: 'wc', t: 'money', sum: 1 }, { h: 'المشتريات (نقد خارج)', k: 'pur', t: 'money', sum: 1 }] }))}`;
  },
  after() { const R = pnl(); chart('fiPl', 'bar', { labels: R.map(r => r.m), datasets: [{ label: 'صافي المبيعات', data: R.map(r => r.netEx), backgroundColor: NAVY, borderRadius: 4 }, { label: 'مجمل الربح', data: R.map(r => r.gp), backgroundColor: GOLD, borderRadius: 4 }, { label: 'المصروفات', data: R.map(r => r.exp), backgroundColor: '#e07a6e', borderRadius: 4 }, { type: 'line', label: 'صافي الربح', data: R.map(r => r.np), borderColor: '#12805a', tension: .3 }] }); }
};

/* ================= 9) تقييم الموردين ================= */
function supScore() {
  const sc = supplierCosts(), m = {};
  const M = s => m[s] || (m[s] = { s, n: 0, tot: 0, gross: 0, dis: 0, q: 0, b: 0, items: new Set(), best: 0, cmp: 0, ret: 0, last: '', dates: [] });
  for (const h of S.D.PH) { const o = M(h.sup); o.n++; o.tot += h.tot; o.gross += h.gross; o.dis += h.dis; o.last = h.d > o.last ? h.d : o.last; o.dates.push(h.d); for (const l of h.lines) { o.q += l.q; o.b += l.b; o.items.add(l.p); } }
  for (const h of S.D.PRH) M(h.sup).ret += h.tot;
  for (const p in sc) { const e = Object.entries(sc[p]); if (e.length < 2) continue; const min = Math.min(...e.map(x => x[1].u)); for (const [s, v] of e) { M(s).cmp++; if (v.u <= min * 1.001) M(s).best++; } }
  const L = Object.values(m).filter(o => o.n);
  for (const o of L) { o.disc = o.gross ? o.dis / o.gross : 0; o.bonus = o.q ? o.b / o.q : 0; o.compet = o.cmp ? o.best / o.cmp : NaN; o.retRate = o.tot ? o.ret / o.tot : 0; const d = [...new Set(o.dates)].sort(); o.freq = d.length > 1 ? days(d[0], d[d.length - 1]) / (d.length - 1) : NaN; o.nItems = o.items.size; }
  const mx = k => Math.max(...L.map(o => fin(o[k]) ? o[k] : 0), 1e-9);
  const mT = mx('tot'), mD = mx('disc'), mB = mx('bonus');
  for (const o of L) o.score = Math.round(100 * (.35 * (fin(o.compet) ? o.compet : .5) + .25 * o.disc / mD + .15 * o.bonus / mB + .15 * o.tot / mT + .1 * (1 - Math.min(1, o.retRate * 10))));
  return L.sort((a, b) => b.score - a.score);
}
PAGES.suppliers = {
  html() {
    const L = supScore(), sc = supplierCosts();
    const best = Object.entries(sc).filter(([, v]) => Object.keys(v).length > 1).map(([p, v]) => { const e = Object.entries(v).sort((a, b) => a[1].u - b[1].u); return { p: S.D.P[p], best: e[0][0], bu: e[0][1].u, worst: e[e.length - 1][0], wu: e[e.length - 1][1].u, n: e.length }; }).filter(x => x.p);
    return `<div class="kpis">${kpi('موردون نشطون', fm(L.length), 'hl')}${kpi('الأفضل تقييماً', esc((L[0] || {}).s || '—'), '', 'درجة ' + ((L[0] || {}).score || 0))}${kpi('أصناف لها أكثر من مورد', fm(best.length))}${kpi('فرق السعر الممكن توفيره', fm(sum(best, x => (x.wu - x.bu) * Math.max(1, (x.p.vel || 0) * 30))) + ' ر.س/شهر')}</div>
    <div class="grid g2">${card('درجة تقييم الموردين', cv('spS'))}${card('الخصم مقابل البونص لكل مورد', cv('spB'))}</div>
    ${card('بطاقة أداء الموردين', table('tSp', { title: 'تقييم الموردين', sheet: 'تقييم الموردين', rows: L, sort: { k: 'الدرجة', dir: -1 }, cols: [{ h: 'المورد', k: 's' }, { h: 'الدرجة', k: 'score', t: 'int', html: o => `<b style="color:${o.score >= 60 ? 'var(--ok)' : o.score >= 40 ? 'var(--warn)' : 'var(--bad)'}">${o.score}</b>` }, { h: 'الفواتير', k: 'n', t: 'int', sum: 1 }, { h: 'المشتريات', k: 'tot', t: 'money', sum: 1 }, { h: 'الأصناف', k: 'nItems', t: 'int' }, { h: 'متوسط الخصم', k: 'disc', t: 'pct' }, { h: 'نسبة البونص', k: 'bonus', t: 'pct' }, { h: 'الأرخص في الأصناف المشتركة', k: 'compet', t: 'pct' }, { h: 'المرتجعات', k: 'ret', t: 'money', sum: 1 }, { h: 'نسبة المرتجع', k: 'retRate', t: 'pct' }, { h: 'أيام بين الطلبيات', k: 'freq', t: 'num' }, { h: 'آخر توريد', k: 'last', t: 'date' }] }))}
    ${card('أفضل مورد لكل صنف', table('tSb', { title: 'أفضل مورد لكل صنف', sheet: 'أفضل مورد', rows: best, sort: { k: 'الفرق %', dir: -1 }, cols: [{ h: 'الصنف', k: x => x.p.name, wrap: 1 }, { h: 'الأفضل', k: 'best' }, { h: 'تكلفته', k: 'bu', t: 'money' }, { h: 'الأغلى', k: 'worst' }, { h: 'تكلفته', k: 'wu', t: 'money' }, { h: 'الفرق %', k: x => x.bu ? (x.wu - x.bu) / x.bu : NaN, t: 'pct' }, { h: 'عدد الموردين', k: 'n', t: 'int' }] }))}`;
  },
  after() { const L = supScore(); chart('spS', 'bar', { labels: L.map(o => short(o.s, 22)), datasets: [{ label: 'الدرجة', data: L.map(o => o.score), backgroundColor: L.map(o => o.score >= 60 ? '#12805a' : o.score >= 40 ? '#e67e22' : '#c0392b'), borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
    chart('spB', 'bar', { labels: L.map(o => short(o.s, 16)), datasets: [{ label: 'متوسط الخصم %', data: L.map(o => +(o.disc * 100).toFixed(1)), backgroundColor: NAVY, borderRadius: 4 }, { label: 'البونص %', data: L.map(o => +(o.bonus * 100).toFixed(1)), backgroundColor: GOLD, borderRadius: 4 }] }); }
};

/* ================= 10) الحوافز والعمولات + شاشة التلفاز ================= */
const DEF_COM = { gpRate: 2, dayBonus: 20, crossTarget: 40, crossBonus: 200, hiTarget: 50, hiBonus: 150 };
function commissions() { const c = { ...DEF_COM, ...(S.com || {}) }, { L } = empStats(); return L.map(o => { const a = o.gp * c.gpRate / 100, b = fin(o.daysHit) ? o.daysHit * c.dayBonus : 0, x = o.cross * 100 >= c.crossTarget ? +c.crossBonus : 0, y = o.hiShare * 100 >= c.hiTarget ? +c.hiBonus : 0; return { o, a, b, x, y, tot: a + b + x + y }; }); }
PAGES.incentives = {
  html() { const c = { ...DEF_COM, ...(S.com || {}) }, R = commissions();
    return `<div class="note" style="margin:0 0 12px">نظام حوافز مرتبط بالربح لا بالمبيعات فقط، حتى لا يبيع الموظف بأي سعر. عدّل النسب حسب سياستك — تُحفظ فوراً. أيام تحقيق الهدف تعتمد على «الهدف اليومي لكل موظف» في الإعدادات.</div>
    ${card('قواعد الحافز', `<div class="form"><label>نسبة من مجمل الربح %<input type="number" step="0.1" data-com="gpRate" value="${c.gpRate}"></label><label>مكافأة كل يوم يحقق فيه الهدف (ر.س)<input type="number" data-com="dayBonus" value="${c.dayBonus}"></label><label>هدف البيع المكمّل %<input type="number" data-com="crossTarget" value="${c.crossTarget}"></label><label>مكافأة تحقيقه (ر.س)<input type="number" data-com="crossBonus" value="${c.crossBonus}"></label><label>هدف بيع الأصناف عالية الهامش %<input type="number" data-com="hiTarget" value="${c.hiTarget}"></label><label>مكافأة تحقيقه (ر.س)<input type="number" data-com="hiBonus" value="${c.hiBonus}"></label></div>`, `<button class="sm gold" id="tvMode">شاشة التلفاز</button>`)}
    ${card('الحوافز المستحقة للفترة', table('tCom', { title: 'الحوافز والعمولات', sheet: 'الحوافز', rows: R, sort: { k: 'الإجمالي', dir: -1 }, cols: [{ h: 'الموظف', k: r => r.o.u }, { h: 'مجمل الربح', k: r => r.o.gp, t: 'money', sum: 1 }, { h: 'عمولة الربح', k: 'a', t: 'money', sum: 1 }, { h: 'أيام تحقيق الهدف', k: r => r.o.daysHit, t: 'int' }, { h: 'مكافأة الأيام', k: 'b', t: 'money', sum: 1 }, { h: 'البيع المكمّل', k: r => r.o.cross, t: 'pct' }, { h: 'مكافأة البيع المكمّل', k: 'x', t: 'money', sum: 1 }, { h: 'عالية الهامش', k: r => r.o.hiShare, t: 'pct' }, { h: 'مكافأتها', k: 'y', t: 'money', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }] }))}`; }
};
function tvMode() {
  const { L } = empStats(), st = salesStats(), today = inRange(TODAY, TODAY, () => empStats().L);
  const el = document.createElement('div'); el.id = 'tv';
  el.innerHTML = `<div class="tv-h"><b>${esc(S.set.pharmacy || 'الصيدلية')}</b><span>لوحة الفريق — ${hijri(TODAY)}</span><button id="tvX">إغلاق</button></div>
   <div class="tv-k"><div><span>مبيعات اليوم</span><b>${fm(sum(today, o => o.net))}</b></div><div><span>فواتير اليوم</span><b>${fm(sum(today, o => o.n))}</b></div><div><span>متوسط الفاتورة (الفترة)</span><b>${f2(st.atv)}</b></div><div><span>البيع المكمّل</span><b>${pc(st.cross)}</b></div></div>
   <div class="tv-l">${L.map((o, i) => `<div class="tv-r"><span class="tv-n">${i + 1}</span><b>${esc(o.u)}</b><span>${fm(o.net)} ر.س</span><span>ATV ${f2(o.atv)}</span><span>UPT ${f2(o.upt)}</span><span class="tv-s">${o.score}</span></div>`).join('')}</div>`;
  document.body.append(el); Promise.resolve().then(() => el.requestFullscreen && el.requestFullscreen()).catch(() => {});
  const close = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); el.remove(); document.removeEventListener('keydown', esc1); };
  const esc1 = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', esc1);
  el.querySelector('#tvX').onclick = close;
}

/* ================= 11) جودة البيانات ================= */
PAGES.quality = {
  html() {
    const P = Object.values(S.D.P), act = P.filter(p => p.st > 0 || p.vel > 0), seen = {}, dup = [];
    for (const p of act) { const k = normName(p.name); if (seen[k]) dup.push(p); else seen[k] = p; }
    const C = [
      ['بدون تكلفة (له رصيد أو مبيعات)', act.filter(p => !(p.cost > 0)), 'الربح والهامش غير دقيقين'],
      ['بدون سعر بيع', act.filter(p => !(p.price > 0)), 'لا يمكن حساب الهامش'],
      ['بدون قسم', act.filter(p => !p.g || p.gname === 'غير مصنف'), 'تحليل الأقسام ناقص'],
      ['بدون باركود', act.filter(p => !p.code), 'المطابقة مع الأسعار والموردين ضعيفة'],
      ['رصيد سالب', P.filter(p => p.st < 0), 'خطأ جرد أو بيع بدون استلام'],
      ['سعر البيع أقل من التكلفة', act.filter(p => p.price > 0 && p.cost > 0 && exVat(p) < p.cost), 'خسارة في كل بيع'],
      ['هامش أعلى من 80%', act.filter(p => p.price > 0 && p.cost > 0 && p.margin0 > .8), 'تكلفة مسجلة خطأً غالباً'],
      ['آخر تكلفة تختلف عن المتوسط بأكثر من 30%', act.filter(p => p.cost > 0 && p.lastCost > 0 && Math.abs(p.lastCost - p.cost) / p.cost > .3), 'راجع تكلفة الصنف'],
      ['أسماء مكررة', dup, 'دمج البطاقات المكررة'],
      ['بدون حد أدنى/أعلى للمخزون', act.filter(p => p.vel > 0 && !(p.min > 0) && !(p.max > 0)), 'أوامر الشراء تعتمد على التنبؤ فقط']
    ];
    const f = +(S.sub.q || 0), score = Math.round(100 * (1 - sum(C.slice(0, 7), c => c[1].length) / Math.max(1, act.length * 3)));
    return `<div class="kpis">${kpi('مؤشر جودة البيانات', Math.max(0, score) + '%', 'hl', 'كلما ارتفع زادت دقة القرارات')}${kpi('أصناف نشطة', fm(act.length))}${C.slice(0, 6).map(c => kpi(c[0], fm(c[1].length), c[1].length ? 'warn' : '')).join('')}</div>
    <div class="tabs">${C.map((c, i) => `<button class="${f === i ? 'on' : ''}" data-sub="q" data-v="${i}">${c[0]} (${c[1].length})</button>`).join('')}</div>
    ${card(C[f][0] + ' — ' + C[f][2], table('tQ', { title: C[f][0], sheet: 'جودة البيانات', rows: C[f][1], cols: [{ h: 'الباركود', k: 'code' }, { h: 'الصنف', k: 'name', wrap: 1 }, { h: 'القسم', k: 'gname' }, { h: 'سعر البيع', k: 'price', t: 'money' }, { h: 'متوسط التكلفة', k: 'cost', t: 'money' }, { h: 'آخر تكلفة', k: 'lastCost', t: 'money' }, { h: 'الرصيد', k: 'st', t: 'num' }, { h: 'البيع اليومي', k: 'vel', t: 'num' }] }))}<p class="mut small">صحّح هذه البيانات من برنامج الكاشير نفسه، ثم اضغط «تحديث البيانات».</p>`;
  }
};

/* ================= 12) المطابقة مع الكاشير ================= */
PAGES.recon = {
  html() {
    const m = {}; const M = d => m[d] || (m[d] = { d, cn: 0, cs: 0, wn: 0, ws: 0, on: 0, os: 0, z: 0, open: 0, rn: 0, rs: 0, tax: 0 });
    for (const h of S.D.SH) if (inP(h.d)) { const o = M(h.d); if (h.tot === 0) o.z++; if (!h.cl) o.open++; o.tax += h.tax; if (h.ty === 73) { o.cn++; o.cs += h.tot; } else if (h.w) { o.wn++; o.ws += h.tot; } else { o.on++; o.os += h.tot; } }
    for (const h of S.D.RH) if (inP(h.d)) { const o = M(h.d); o.rn++; o.rs += h.tot; }
    const rows = Object.values(m).sort((a, b) => a.d < b.d ? 1 : -1); rows.forEach(o => o.tot = o.cs + o.ws + o.os);
    return `<div class="note" style="margin:0 0 12px">قارن هذه الأرقام بتقرير اليومية في برنامج الكاشير لنفس اليوم. الفواتير «غير المغلقة» قد تكون مفتوحة في الوردية الحالية. أي اختلاف كبير يعني أن النسخة الاحتياطية لم تتحدث بعد أو أن هناك فواتير معلّقة.</div>
    <div class="kpis">${kpi('إجمالي الفترة', fm(sum(rows, r => r.tot), 2) + ' ر.س', 'hl')}${kpi('كاش', fm(sum(rows, r => r.cs), 2))}${kpi('وصفتي', fm(sum(rows, r => r.ws), 2))}${kpi('أنواع أخرى', fm(sum(rows, r => r.os), 2))}${kpi('فواتير صفرية', fm(sum(rows, r => r.z)))}${kpi('فواتير غير مغلقة', fm(sum(rows, r => r.open)))}${kpi('آخر فاتورة في النسخة', S.D.maxD)}</div>
    ${card('المطابقة اليومية', table('tRc', { title: 'المطابقة اليومية مع برنامج الكاشير', sheet: 'المطابقة', rows, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'التاريخ الهجري', k: r => hijri(r.d) }, { h: 'فواتير كاش', k: 'cn', t: 'int', sum: 1 }, { h: 'قيمة الكاش', k: 'cs', t: 'money', sum: 1 }, { h: 'فواتير وصفتي', k: 'wn', t: 'int', sum: 1 }, { h: 'قيمة وصفتي', k: 'ws', t: 'money', sum: 1 }, { h: 'أنواع أخرى', k: 'on', t: 'int', sum: 1 }, { h: 'قيمتها', k: 'os', t: 'money', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'المرتجعات', k: 'rs', t: 'money', sum: 1 }, { h: 'صفرية', k: 'z', t: 'int', sum: 1 }, { h: 'غير مغلقة', k: 'open', t: 'int', sum: 1 }] }))}`;
  }
};

/* ================= 13) تحليل الأسباب وماذا لو ================= */
PAGES.insights = {
  html() {
    const [pf, pt] = prevRange(), cur = salesStats(), prev = inRange(pf, pt, salesStats);
    const dN = cur.n - prev.n, traffic = dN * (prev.atv || 0), basket = (cur.atv - (prev.atv || 0)) * cur.n, dS = cur.c.sales - prev.c.sales;
    const ci = C().items, pi = inRange(pf, pt, () => C().items), pm = new Map(pi.map(o => [o.p.id, o.netS]));
    const ch = ci.map(o => ({ p: o.p, a: o.netS, b: pm.get(o.p.id) || 0 })); for (const o of pi) if (!ci.find(x => x.p.id === o.p.id)) ch.push({ p: o.p, a: 0, b: o.netS }); ch.forEach(x => x.d = x.a - x.b);
    const gC = {}; for (const x of ch) gC[x.p.gname] = (gC[x.p.gname] || 0) + x.d;
    const up = [...ch].sort((a, b) => b.d - a.d).slice(0, 8), dn = [...ch].sort((a, b) => a.d - b.d).slice(0, 8);
    const w = S.sub.wi || { price: 0, el: -1.2, traffic: 0, upt: 0, disc: 0 }; S._wi = w;
    const base = { s: cur.c.sales / cur.nd * 30, gp: cur.gp / cur.nd * 30, n: cur.n / cur.nd * 30 };
    const qf = (1 + w.price / 100) ** w.el, nf = 1 + w.traffic / 100, uf = 1 + w.upt / 100, pf2 = (1 + w.price / 100) * (1 - w.disc / 100);
    const ns = base.s * qf * nf * uf * pf2, gm0 = cur.gpm || .3, cogsR = 1 - gm0, ngp = ns / 1.05 - base.s / 1.05 * cogsR * qf * nf * uf;
    return `<div class="note" style="margin:0 0 12px">مقارنة ${S.from}→${S.to} بـ ${pf}→${pt} — ${MODE_N[S.mode]}.</div>
    <div class="kpis">${kpi('تغير المبيعات', (dS >= 0 ? '+' : '') + fm(dS) + ' ر.س', 'hl', pc(prev.c.sales ? dS / prev.c.sales : NaN))}${kpi('أثر عدد العملاء (الفواتير)', (traffic >= 0 ? '+' : '') + fm(traffic) + ' ر.س', traffic < 0 ? 'bad' : '', `${prev.n} ← ${cur.n} فاتورة`)}${kpi('أثر حجم الفاتورة', (basket >= 0 ? '+' : '') + fm(basket) + ' ر.س', basket < 0 ? 'bad' : '', `${f2(prev.atv)} ← ${f2(cur.atv)} ر.س`)}${kpi('تغير الهامش', pc(cur.gpm - prev.gpm), cur.gpm < prev.gpm ? 'warn' : '', `${pc(prev.gpm)} ← ${pc(cur.gpm)}`)}</div>
    <div class="card"><h3>التشخيص</h3><ul class="tips"><li>${Math.abs(traffic) > Math.abs(basket) ? `<b>السبب الرئيسي عدد العملاء</b> (${dN >= 0 ? 'زاد' : 'قلّ'} ${Math.abs(dN)} فاتورة) — ${dN < 0 ? 'ركّز على التسويق وجذب الزيارات والتذكير بإعادة الصرف.' : 'استمر في نفس قنوات الجذب.'}` : `<b>السبب الرئيسي حجم الفاتورة</b> (${f2(prev.atv)} ← ${f2(cur.atv)}) — ${basket < 0 ? 'ركّز على البيع المكمّل والباقات.' : 'البيع المكمّل يعمل جيداً.'}`}</li><li>أكثر قسم ${Object.entries(gC).sort((a, b) => a[1] - b[1])[0]?.[1] < 0 ? 'تراجعاً: <b>' + esc(Object.entries(gC).sort((a, b) => a[1] - b[1])[0][0]) + '</b>' : 'نمواً: <b>' + esc(Object.entries(gC).sort((a, b) => b[1] - a[1])[0]?.[0] || '') + '</b>'}.</li><li>الوحدات لكل فاتورة ${f2(prev.upt)} ← ${f2(cur.upt)}، والبيع المكمّل ${pc(prev.cross)} ← ${pc(cur.cross)}.</li></ul></div>
    <div class="grid g2">${card('مساهمة كل قسم في التغير', cv('inG'))}${card('أكثر الأصناف نمواً وتراجعاً', `<div class="grid" style="grid-template-columns:1fr 1fr"><div><b class="up">نمواً</b>${up.map(x => `<div class="small">${esc(short(x.p.name, 30))} <b class="up">+${fm(x.d)}</b></div>`).join('')}</div><div><b class="down">تراجعاً</b>${dn.map(x => `<div class="small">${esc(short(x.p.name, 30))} <b class="down">${fm(x.d)}</b></div>`).join('')}</div></div>`)}</div>
    ${card('محاكي «ماذا لو» — تقدير شهري', `<div class="form"><label>تغيير الأسعار %<input type="number" data-wi="price" value="${w.price}"></label><label>مرونة الطلب للسعر<input type="number" step="0.1" data-wi="el" value="${w.el}"></label><label>زيادة عدد العملاء % (تسويق)<input type="number" data-wi="traffic" value="${w.traffic}"></label><label>زيادة الوحدات لكل فاتورة % (بيع مكمّل)<input type="number" data-wi="upt" value="${w.upt}"></label><label>خصم عام %<input type="number" data-wi="disc" value="${w.disc}"></label></div>
      <div class="kpis" style="margin-top:14px">${kpi('المبيعات الشهرية الحالية', fm(base.s) + ' ر.س')}${kpi('المبيعات المتوقعة', fm(ns) + ' ر.س', 'hl', pc((ns - base.s) / base.s))}${kpi('مجمل الربح الحالي', fm(base.gp) + ' ر.س')}${kpi('مجمل الربح المتوقع', fm(ngp) + ' ر.س', ngp >= base.gp ? 'ok' : 'bad', pc((ngp - base.gp) / Math.abs(base.gp || 1)))}</div><p class="mut small">تقدير مبسّط: المرونة −1.2 تعني أن رفع السعر 10% يخفض الكمية حوالي 11%. منتجات العناية أكثر مرونة من الأدوية.</p>`)}`;
  },
  after() { const [pf, pt] = prevRange(), ci = C().items, pi = inRange(pf, pt, () => C().items), g = {}; for (const o of ci) g[o.p.gname] = (g[o.p.gname] || 0) + o.netS; for (const o of pi) g[o.p.gname] = (g[o.p.gname] || 0) - o.netS; const G = Object.keys(g).sort((a, b) => g[a] - g[b]); chart('inG', 'bar', { labels: G, datasets: [{ label: 'التغير ر.س', data: G.map(k => g[k]), backgroundColor: G.map(k => g[k] >= 0 ? '#12805a' : '#c0392b'), borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } }); }
};

/* ================= 14) المساعد الذكي ================= */
function aiContext() {
  if (!S.D) return 'لا توجد بيانات محملة.';
  const st = salesStats(), P = Object.values(S.D.P), g = RPT.groups().rows, emp = empStats().L, al = alertsList().slice(0, 15), top = C().items.slice(0, 20);
  return `الصيدلية: ${S.set.pharmacy}. الفترة ${S.from} إلى ${S.to} (${MODE_N[S.mode]}). بيانات النظام من ${S.D.minD} إلى ${S.D.maxD}.
المؤشرات: صافي المبيعات ${fm(st.net)}، مجمل الربح ${fm(st.gp)}، الهامش ${pc(st.gpm)}، الفواتير ${st.n}، متوسط الفاتورة ${f2(st.atv)}، UPT ${f2(st.upt)}، البيع المكمّل ${pc(st.cross)}، المرتجعات ${pc(st.retRate)}، دوران المخزون ${f2(st.turnover)}×، أيام التغطية ${fm(st.dos)}.
المخزون: قيمة ${fm(st.stCost)} ر.س، نافد ${P.filter(p => p.flags.includes('out')).length}، راكد ${P.filter(p => p.flags.includes('dead')).length} بقيمة ${fm(sum(P.filter(p => p.flags.includes('dead')), p => p.st * p.cost))}.
الأقسام: ${g.map(r => `${r.g}: ${fm(r.s)} ر.س هامش ${pc(r.mg)}`).join(' | ')}
الموظفون: ${emp.map(o => `${o.u}: ${fm(o.net)} ر.س، ATV ${f2(o.atv)}، UPT ${f2(o.upt)}، درجة ${o.score}`).join(' | ')}
أعلى الأصناف: ${top.map(o => `${o.p.name} (${fm(o.netS)} ر.س، هامش ${pc(o.margin)})`).join('، ')}
أهم التنبيهات: ${al.map(a => `${a.type}: ${a.item}`).join('، ')}
قرارات مقترحة: ${computeActions().slice(0, 8).map(a => `${a.title} (${fm(a.impact)} ر.س)`).join('، ')}`;
}
PAGES.ai = {
  html() { const H = S.aiChat || []; return `${S.set.aiKey ? '' : '<div class="note" style="margin:0 0 12px">لتفعيل المساعد الذكي أدخل مفتاح Claude API من الإعدادات (يُدفع حسب الاستخدام من console.anthropic.com). البيانات المرسلة ملخص أرقام الصيدلية فقط.</div>'}
    <div class="chips" style="margin-bottom:10px">${['ما أهم 3 قرارات أتخذها هذا الأسبوع لرفع الربح؟', 'لماذا تغيرت مبيعات هذه الفترة؟', 'كيف أرفع متوسط الفاتورة؟', 'ما الأصناف التي يجب أن أتوقف عن شرائها؟', 'اقترح عروض الخميس والجمعة', 'قيّم أداء الموظفين وأعطني خطة تدريب'].map(q => `<button data-aiq="${esc(q)}">${q}</button>`).join('')}</div>
    <div class="card"><div class="aichat">${H.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${m.role === 'user' ? esc(m.content) : mdLite(m.content)}</div>`).join('') || '<div class="mut">اسأل أي سؤال عن صيدليتك…</div>'}</div></div>
    <div style="display:flex;gap:8px"><textarea id="aiIn" style="flex:1;min-height:54px;border:1px solid var(--line);border-radius:10px;padding:8px;font:inherit" placeholder="اكتب سؤالك…"></textarea><button class="pri" id="aiSend">إرسال</button><button id="aiClr">مسح</button></div>`; }
};
function mdLite(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4}\s?(.+)$/gm, '<b>$1</b>').replace(/^[-•]\s(.+)$/gm, '• $1').replace(/\n/g, '<br>'); }
async function aiSend(q) {
  q = (q || $('#aiIn').value).trim(); if (!q) return; S.aiChat = S.aiChat || []; S.aiChat.push({ role: 'user', content: q }); render();
  const sys = 'أنت مستشار خبير في إدارة صيدليات التجزئة في السعودية (مبيعات، مشتريات، مخزون، تسعير، تسويق، موارد بشرية). ' + (S.set.lang === 'en' ? 'Answer in English, concisely' : 'أجب بالعربية بإيجاز') + ' وعملية وبأرقام من البيانات المرفقة فقط، ولا تخترع أرقاماً. التزم بأنظمة هيئة الغذاء والدواء (لا ترويج للأدوية الوصفية). لا تستخدم كلمة أخصائية.\n\nبيانات الصيدلية:\n' + aiContext();
  const r = await window.api.aiAsk(sys, S.aiChat.slice(-10));
  S.aiChat.push({ role: 'assistant', content: r.ok ? r.text : 'تعذّر الحصول على إجابة: ' + r.why }); render();
}

/* ================= 15) الفروع ================= */
PAGES.branches = {
  html() { const B = S.set.branches || [], sm = S.summaries || {};
    return `<div class="note" style="margin:0 0 12px">أضف لكل فرع مسار قاعدة بياناته (نسخة احتياطية أو حية على شبكة الفروع). اختر الفرع النشط ثم «تحديث البيانات». بعد تحميل كل فرع يُحفظ ملخصه وتظهر المقارنة أدناه.</div>
    ${card('الفروع', `<div class="tw"><table><thead><tr><th>نشط</th><th>اسم الفرع</th><th>المصدر</th><th>مسار النسخة الاحتياطية</th><th>مسار القاعدة الحية</th><th>الخادم</th><th>كلمة المرور</th><th></th></tr></thead><tbody>${B.map((b, i) => `<tr><td><input type="radio" name="brA" data-bra="${i}" ${(+S.set.branch || 0) === i ? 'checked' : ''}></td><td><input data-br="${i}" data-k="name" value="${esc(b.name)}"></td><td><select data-br="${i}" data-k="source"><option value="backup" ${b.source !== 'live' ? 'selected' : ''}>نسخة احتياطية</option><option value="live" ${b.source === 'live' ? 'selected' : ''}>حية</option></select></td><td><input data-br="${i}" data-k="backupPath" value="${esc(b.backupPath || '')}" style="min-width:220px"></td><td><input data-br="${i}" data-k="livePath" value="${esc(b.livePath || '')}" style="min-width:200px"></td><td><input data-br="${i}" data-k="host" value="${esc(b.host || '127.0.0.1')}" style="width:120px"></td><td><input type="password" data-br="${i}" data-k="password" value="${esc(b.password || '')}" style="width:110px"></td><td><button class="sm link" data-brdel="${i}">حذف</button></td></tr>`).join('')}</tbody></table></div><div style="display:flex;gap:8px;margin-top:10px"><button id="brAdd">إضافة فرع</button><button class="pri" id="brLoad">تحميل الفرع النشط</button></div>`)}
    ${Object.keys(sm).length ? card('مقارنة الفروع (آخر تحميل لكل فرع — الشهر الحالي)', `<div class="tw"><table><thead><tr><th>الفرع</th><th>آخر تحديث</th><th>صافي المبيعات</th><th>مجمل الربح</th><th>الهامش</th><th>الفواتير</th><th>متوسط الفاتورة</th><th>قيمة المخزون</th><th>الراكد</th><th>نافد</th></tr></thead><tbody>${Object.values(sm).map(x => `<tr><td><b>${esc(x.name)}</b></td><td class="small">${esc(fmtTime(x.at))}</td><td class="n">${fm(x.net)}</td><td class="n">${fm(x.gp)}</td><td class="n">${pc(x.gpm)}</td><td class="n">${fm(x.n)}</td><td class="n">${f2(x.atv)}</td><td class="n">${fm(x.stock)}</td><td class="n">${fm(x.dead)}</td><td class="n">${fm(x.out)}</td></tr>`).join('')}</tbody></table></div>${cv('brC')}`) : ''}`; },
  after() { const sm = Object.values(S.summaries || {}); if (sm.length) chart('brC', 'bar', { labels: sm.map(x => x.name), datasets: [{ label: 'صافي المبيعات', data: sm.map(x => x.net), backgroundColor: NAVY, borderRadius: 4 }, { label: 'مجمل الربح', data: sm.map(x => x.gp), backgroundColor: GOLD, borderRadius: 4 }] }); }
};
async function saveSummary() {
  try { const st = inRange(TODAY.slice(0, 8) + '01', TODAY, () => { const m = S.mode; S.mode = 'real'; try { return salesStats(); } finally { S.mode = m; } }); const P = Object.values(S.D.P); const B = S.set.branches || []; const name = B.length ? (B[+S.set.branch || 0] || {}).name || 'الفرع' : (S.set.pharmacy || 'الصيدلية');
    S.summaries = S.summaries || {}; S.summaries[name] = { name, at: new Date().toISOString(), net: st.net, gp: st.gp, gpm: st.gpm, n: st.n, atv: st.atv, stock: st.stCost, dead: sum(P.filter(p => p.flags.includes('dead')), p => p.st * p.cost), out: P.filter(p => p.flags.includes('out')).length }; await store.set('summaries', S.summaries); } catch (e) { window.api.log('summary ' + e.message); }
}

/* ================= 16) التحديثات والدعم ================= */
PAGES.support = {
  html() { const L = S.lic, b = L.seller || {}, u = S._upd;
    return card('التحديثات', `<p>الإصدار الحالي: <b>${esc(L.version || '')}</b></p><div style="display:flex;gap:8px;align-items:center"><button class="pri" id="updChk">البحث عن تحديث</button>${u && u.ok && u.changed.length ? `<button class="gold" id="updApply">تثبيت التحديث ${esc(u.version)} (${u.changed.length} ملف)</button>` : ''}<span class="mut small" id="updMsg">${u ? (u.ok ? (u.changed.length ? 'يتوفر تحديث: ' + esc(u.notes || '') : 'البرنامج محدّث') : esc(u.why)) : ''}</span></div><p class="mut small">التحديثات موقّعة رقمياً من البائع — لا يُثبَّت أي ملف لم يوقّعه.</p>`)
      + card('الدعم الفني', `<p>البائع: <b>${esc(b.seller || '')}</b> — واتساب: <b>${esc(b.sellerPhone || '')}</b></p><div style="display:flex;gap:8px"><button id="logSend">إرسال سجل الأخطاء للدعم</button><button id="logView">عرض سجل الأخطاء</button></div><pre id="logBox" style="display:none;max-height:300px;overflow:auto;background:var(--soft);padding:10px;border-radius:10px;direction:ltr;font-size:12px"></pre>`)
      + card('جولة تعريفية', `<p>اعرض شرحاً سريعاً لأهم صفحات البرنامج.</p><button id="tourGo">ابدأ الجولة</button>`)
      + card('وضع العرض (للتسويق)', `<p>يحمّل بيانات وهمية لعرض البرنامج على عملاء جدد دون كشف بيانات صيدليتك.</p><button id="demoGo">تشغيل وضع العرض</button>`); }
};

/* ================= 17) الجولة التعريفية ================= */
const TOUR = [['مركز القرارات اليومية', 'ابدأ يومك هنا: قرارات مرتبة حسب أثرها بالريال، حوّلها لمهام وأرسلها للمسؤول على واتساب وتابع نتيجتها.', 'today'], ['مؤشرات الأداء', 'أكثر من 50 مؤشراً للمبيعات والمشتريات مع مقارنة بالفترة السابقة ومستهدفات.', 'salesKpi'], ['أوامر الشراء الذكية', 'طلبيات جاهزة لكل مورد بالكمية المثالية وأرخص مورد، تُرسل بضغطة.', 'po'], ['التدقيق ومنع الهدر', 'كشف الحذف المتأخر وتعديل الفواتير والبيع بأقل من السعر لكل موظف.', 'audit'], ['العروض والعملاء', 'تقسيم تلقائي للأصناف وعروض مقترحة، وتذكير المرضى بموعد إعادة الصرف.', 'offers'], ['التصدير والتقارير', 'كل جدول يُصدَّر Excel منسقاً، وكل صفحة PDF، وتقرير جوال وتقرير صباحي على واتساب.', 'overview']];
function tour(i = 0) { if (i >= TOUR.length) { closeModal(); S.set.tourDone = true; window.api.setSettings(S.set); return; } const t = TOUR[i]; go(t[2]); modal(`<div class="mut small">${i + 1} / ${TOUR.length}</div><h2 style="margin:4px 0">${t[0]}</h2><p style="font-size:16px">${t[1]}</p><div style="display:flex;gap:8px"><button class="pri" data-tour="${i + 1}">${i + 1 < TOUR.length ? 'التالي' : 'إنهاء'}</button><button data-tour="99">تخطي</button></div>`); }

/* ================= 18) وضع العرض (بيانات وهمية) ================= */
function demoData() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const groups = { 1: 'أدوية / مكملات', 2: 'عناية وتجميل', 3: 'حفاضات / ورقيات', 4: 'مستلزمات طبية', 5: 'حليب أطفال' };
  const names = { 1: ['مسكن ألم', 'خافض حرارة', 'فيتامين د', 'أوميغا 3', 'زنك', 'مضاد حموضة', 'شراب كحة', 'بخاخ أنف', 'ملين', 'مغنيسيوم'], 2: ['غسول وجه', 'واقي شمس', 'مرطب جسم', 'سيروم', 'شامبو', 'بلسم', 'مزيل عرق', 'كريم يدين', 'مرطب شفاه', 'ماء ميسيلار'], 3: ['حفاض مقاس 3', 'حفاض مقاس 4', 'مناديل مبللة', 'فوط صحية', 'مناديل وجه'], 4: ['جهاز ضغط', 'شرائط سكر', 'ميزان حرارة', 'شاش', 'لاصق طبي'], 5: ['حليب رقم 1', 'حليب رقم 2', 'حليب رقم 3', 'سيريلاك'] };
  const prods = {}, stock = {}; let id = 1; const P = [];
  for (const g in names) for (const n of names[g]) for (let v = 1; v <= 6; v++) { const price = +(5 + rnd() * (g == 4 ? 150 : 90)).toFixed(2), cost = +(price * (g == 2 ? .5 + rnd() * .2 : .65 + rnd() * .2) / (g == 2 ? 1.15 : 1)).toFixed(2); prods[id] = [`${n} ${['', 'بلس', 'ماكس', 'لايت', 'برو', 'كيدز'][v - 1]} ${v * 10}`.replace(/\s+/g, ' ').trim(), '628' + String(1e9 + id), +g, price, cost, cost, 2, 20, g == 2 ? 15 : 0, '2026-01-01']; P.push({ id, price, cost, pop: rnd() ** 2.5, g: +g }); stock[id] = [Math.round(rnd() * 40), 0]; id++; }
  const sh = [], sd = [], ph = [], pd = [], users = ['د. أحمد', 'د. سارة', 'خالد'];
  let hid = 1; const end = pd_(TODAY), start = new Date(end); start.setDate(start.getDate() - 75);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) { const day = ds(d), nInv = 80 + Math.round(rnd() * 60) + ([4, 5].includes(d.getDay()) ? 40 : 0); for (let k = 0; k < nInv; k++) { const w = rnd() < .3 ? 1 : 0, hour = pick([9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 20, 21, 21, 22, 23]), n = 1 + Math.floor(rnd() * rnd() * 4); let tot = 0, cost = 0, tax = 0; for (let j = 0; j < n; j++) { let p = P[Math.floor(rnd() * P.length)]; if (rnd() > p.pop + .3) p = P[Math.floor(rnd() * 40)]; const q = 1 + (rnd() < .15 ? 1 : 0), t = p.price * q, tx = p.g === 2 ? t * .15 / 1.15 : 0; sd.push([hid, p.id, q, +t.toFixed(2), +(p.cost * q).toFixed(2), +tx.toFixed(2), '']); tot += t; cost += p.cost * q; tax += tx; } sh.push([hid, day, hour, +tot.toFixed(2), +cost.toFixed(2), +tax.toFixed(2), 0, w ? 'وصفتي' : pick(users), w ? 'عميل وصفتي' : 'عميل نقدي', w, w ? 4 : 73, 1, hour * 60 + Math.floor(rnd() * 60)]); hid++; } if (d.getDay() === 0 || d.getDay() === 3) { const sup = pick(['شركة الدواء الأولى', 'مؤسسة العناية', 'شركة الحليب']); const L = []; for (let j = 0; j < 25; j++) { const p = pick(P), q = 5 + Math.floor(rnd() * 20); L.push([ph.length + 1, p.id, q, rnd() < .2 ? 1 : 0, +(p.cost * q).toFixed(2), 0, +(p.cost * q).toFixed(2), p.price, 25, '2028-06-01', day]); } pd.push(...L); ph.push([ph.length + 1, day, sup, sum(L, l => l[7] * l[2]), sum(L, l => l[7] * l[2] - l[4]), sum(L, l => l[4]), 0, sum(L, l => l[4]), L.length, 'د. أحمد', 1]); } }
  return { v: 2, groups, prods, stock, sh, sd, rh: [], rd: [], ph, pd, prh: [], prd: [], batches: Object.keys(stock).map(i => [+i, stock[i][0], addD(TODAY, 30 + Math.floor(rnd() * 700)), 'تجريبي']), del: [], edh: [], edp: [], accounts: {}, meta: { loadedAt: new Date().toISOString(), source: 'demo', file: 'وضع العرض', fileTime: new Date().toISOString() } };
}
const pd_ = s => pd(s);

/* ================= 19) تقارير: PDF، الجوال، الصباحي ================= */
async function savePdf() { document.body.classList.add('printing'); try { const f = await window.api.savePdf(`${$('#pageTitle').textContent} ${S.from} إلى ${S.to}.pdf`); if (f) { toast('حُفظ PDF'); window.api.showFile(f); } } finally { document.body.classList.remove('printing'); } }
function mobileHtml() {
  const st = salesStats(), P = Object.values(S.D.P), A = computeActions().slice(0, 6), top = C().items.slice(0, 10), g = RPT.groups().rows, mx = Math.max(...g.map(r => r.s), 1), emp = empStats().L;
  const k = (l, v, s = '') => `<div class="k"><span>${l}</span><b>${v}</b>${s ? `<i>${s}</i>` : ''}</div>`;
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(S.set.pharmacy)} — تقرير ${S.from}</title><style>body{margin:0;font:15px/1.6 Tahoma,sans-serif;background:#f3f6fb;color:#13203d}header{background:${NAVY};color:#fff;padding:18px 16px}h1{margin:0;font-size:22px}header p{margin:4px 0 0;color:#bfe9f9;font-size:13px}main{padding:12px}.g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.k{background:#fff;border-radius:12px;padding:10px;border:1px solid #dde5f0}.k span{display:block;font-size:12px;color:#5b6b86}.k b{font-size:20px}.k i{display:block;font-size:11px;color:#5b6b86;font-style:normal}h2{font-size:16px;margin:18px 0 8px}.c{background:#fff;border-radius:12px;padding:10px 12px;border:1px solid #dde5f0}.r{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #eef2f7;font-size:14px}.r:last-child{border:0}.bar{height:8px;background:#e8f6fd;border-radius:4px;overflow:hidden;margin-top:3px}.bar i{display:block;height:100%;background:${SKY}}</style></head><body><header><h1>${esc(S.set.pharmacy || 'الصيدلية')}</h1><p>${S.from} → ${S.to} · ${hijri(S.to)} · ${MODE_N[S.mode]}</p></header><main>
  <div class="g">${k('صافي المبيعات', fm(st.net) + ' ر.س')}${k('مجمل الربح', fm(st.gp) + ' ر.س', pc(st.gpm))}${k('الفواتير', fm(st.n), 'متوسط ' + f2(st.atv))}${k('البيع المكمّل', pc(st.cross), 'UPT ' + f2(st.upt))}${k('المخزون', fm(st.stCost) + ' ر.س')}${k('نافد', fm(P.filter(p => p.flags.includes('out')).length), 'راكد ' + P.filter(p => p.flags.includes('dead')).length)}</div>
  <h2>أهم القرارات</h2><div class="c">${A.map(a => `<div class="r"><span>${esc(a.title)}</span><b>${fm(a.impact)}</b></div>`).join('')}</div>
  <h2>الأقسام</h2><div class="c">${g.map(r => `<div style="padding:5px 0"><div class="r" style="border:0;padding:0"><span>${esc(r.g)}</span><b>${fm(r.s)}</b></div><div class="bar"><i style="width:${(r.s / mx * 100).toFixed(1)}%"></i></div></div>`).join('')}</div>
  <h2>الأعلى مبيعاً</h2><div class="c">${top.map(o => `<div class="r"><span>${esc(o.p.name)}</span><b>${fm(o.netS)}</b></div>`).join('')}</div>
  <h2>الموظفون</h2><div class="c">${emp.map(o => `<div class="r"><span>${esc(o.u)}</span><b>${fm(o.net)} — ${o.score}</b></div>`).join('')}</div>
  <p style="font-size:11px;color:#5b6b86;text-align:center">أُنشئ ${new Date().toLocaleString('ar-SA-u-nu-latn')} — PharmaDash</p></main></body></html>`;
}

/* ================= الأحداث ================= */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mk],[data-tdel],[data-poxl],[data-powa],[data-crmwa],[data-crmdone],[data-cudel],[data-prx],[data-prdel],[data-aiq],[data-tour],[data-brdel],[data-fcdel],#wcSend,#wcApi,#morningRep,#sfdaImp,#cuAdd,#cuImp,#prSave,#tvMode,#aiSend,#aiClr,#brAdd,#brLoad,#updChk,#updApply,#logSend,#logView,#tourGo,#demoGo,#fcAdd,#btnPdf,#btnMobile,#btnMorning,#btnDark');
  if (!b) return; const d = b.dataset;
  if (d.mk) { const a = (S._actions || []).find(x => x.id === d.mk); if (a) makeTask(a); }
  else if (d.tdel) { S.tasks = S.tasks.filter(t => t.id !== d.tdel); await store.set('tasks', S.tasks); render(); }
  else if (d.poxl) { const o = S._po[+d.poxl]; exportSheets(`طلبية ${o.sup} ${TODAY}.xlsx`, [poSheet(o)]); }
  else if (d.powa) { const o = S._po[+d.powa], c = S.contacts.find(x => x.role === 'مورد' && normName(x.name) === normName(o.sup)); waCompose({ title: 'إرسال الطلبية للمورد: ' + o.sup, text: poText(o), phone: c ? c.phone : '0', name: o.sup, onSent: async t => { if (!c) { S.contacts.push({ name: o.sup, role: 'مورد', phone: t.phone }); await window.api.setContacts(S.contacts); } S.poHist = S.poHist || []; S.poHist.unshift({ d: TODAY, sup: o.sup, n: o.L.length, tot: o.tot, to: t.phone }); await store.set('po', { hist: S.poHist, ovr: S.poOverride || {} }); } }); if (!c) $('#wcPhone').value = ''; }
  else if (d.crmwa) { const x = S.crmDue[+d.crmwa]; waCompose({ title: 'تذكير بموعد إعادة الصرف', phone: x.c.phone, name: x.c.name, text: `مرحباً ${x.c.name} 🌿\nنذكّرك من ${S.set.pharmacy || 'الصيدلية'} بموعد إعادة صرف ${x.m.name} (${x.next}).\nيسعدنا تجهيزه لك${S.set.phone ? ' — للطلب أو التوصيل: ' + S.set.phone : ''}.\nدمت بصحة وعافية.` }); }
  else if (d.crmdone) { const x = S.crmDue[+d.crmdone]; x.m.last = TODAY; await store.set('crm', S.crm); toast('سُجّل الصرف'); render(); }
  else if (d.cudel) { S.crm = (S.crm || []).filter(c => c.id !== d.cudel); await store.set('crm', S.crm); render(); }
  else if (d.prx) { e.preventDefault(); S._prItems = (S._prItems || []).filter(id => String(id) !== d.prx); render(); }
  else if (d.prdel) { S.promos.splice(+d.prdel, 1); await store.set('promos', S.promos); render(); }
  else if (d.aiq) aiSend(d.aiq);
  else if (d.tour) { const i = +d.tour; if (i >= 99) { closeModal(); S.set.tourDone = true; window.api.setSettings(S.set); } else tour(i); }
  else if (d.brdel) { S.set.branches.splice(+d.brdel, 1); await window.api.setSettings(S.set); render(); }
  else if (d.fcdel) { S.fc.events.splice(+d.fcdel, 1); await store.set('forecast', S.fc); S.cache = {}; render(); }
  else if (b.id === 'wcSend') wcSend(false);
  else if (b.id === 'wcApi') wcSend(true);
  else if (b.id === 'morningRep' || b.id === 'btnMorning') { if (!S.D) return; waCompose({ title: 'التقرير الصباحي', text: morningText(), phone: S.set.ownerPhone || '', name: 'المالك', role: 'المالك' }); }
  else if (b.id === 'sfdaImp') importSfda();
  else if (b.id === 'cuAdd') { const name = $('#cuName').value.trim(), phone = normPhone($('#cuPhone').value); if (!name || phone.length < 9) return toast('الاسم والجوال مطلوبان'); await crmAdd({ name, phone, med: $('#cuMed').value.trim(), days: $('#cuDays').value, qty: $('#cuQty').value, last: $('#cuLast').value, note: $('#cuNote').value, consent: $('#cuConsent').checked }); await store.set('crm', S.crm); render(); }
  else if (b.id === 'cuImp') { const r = await window.api.readExcel(); if (!r || !r.head) return; const H = r.head, f = re => H.find(h => re.test(normName(h))); const kN = f(/اسم|name/), kP = f(/جوال|هاتف|phone|mobile/), kM = f(/دواء|صنف|med|item/), kD = f(/ايام|يوم|days/), kL = f(/اخر|last|date|تاريخ/), kC = f(/موافق|consent/); let n = 0; for (const row of r.rows) { const phone = normPhone(row[kP]); if (!row[kN] || phone.length < 9) continue; const lv = row[kL]; await crmAdd({ name: String(row[kN]).trim(), phone, med: kM ? String(row[kM] || '').trim() : '', days: kD ? row[kD] : 30, last: lv instanceof Date ? ds(lv) : String(lv || TODAY).slice(0, 10), consent: kC ? /نعم|yes|1|true/i.test(String(row[kC])) : false }); n++; } await store.set('crm', S.crm); toast(`استُورد ${n} سطر`); render(); }
  else if (b.id === 'prSave') { const items = S._prItems || []; if (!items.length) return toast('أضف صنفاً واحداً على الأقل'); S.promos = S.promos || []; S.promos.unshift({ name: $('#prName').value.trim() || 'عرض', from: $('#prFrom').value, to: $('#prTo').value, items }); S._prItems = []; await store.set('promos', S.promos); render(); }
  else if (b.id === 'tvMode') tvMode();
  else if (b.id === 'aiSend') aiSend();
  else if (b.id === 'aiClr') { S.aiChat = []; render(); }
  else if (b.id === 'brAdd') { S.set.branches = S.set.branches || []; S.set.branches.push({ name: 'فرع ' + (S.set.branches.length + 1), source: 'backup', backupPath: S.set.backupPath || '', livePath: S.set.livePath || '', host: S.set.host || '127.0.0.1', password: S.set.password }); await window.api.setSettings(S.set); render(); }
  else if (b.id === 'brLoad') { await window.api.setSettings(S.set); refresh(); }
  else if (b.id === 'updChk') { $('#updMsg').textContent = 'جارٍ البحث…'; S._upd = await window.api.updateCheck(); render(); }
  else if (b.id === 'updApply') { $('#updMsg').textContent = 'جارٍ التثبيت…'; const r = await window.api.updateApply(); if (r.ok) { modal(`<h3>تم تثبيت التحديث (${r.n} ملف)</h3><p>أعد تشغيل البرنامج لتفعيله.</p><button class="pri" id="rst">إعادة التشغيل الآن</button>`); $('#rst').onclick = () => window.api.restart(); } else $('#updMsg').textContent = r.why; }
  else if (b.id === 'logView') { const t = await window.api.getLog(); const el = $('#logBox'); el.style.display = 'block'; el.textContent = t || 'لا توجد أخطاء مسجلة'; }
  else if (b.id === 'logSend') { const t = await window.api.getLog(); const s = S.lic.seller || {}; waCompose({ title: 'إرسال سجل الأخطاء للدعم', phone: s.sellerPhone || '', name: s.seller || 'الدعم', text: `سجل أخطاء PharmaDash ${S.lic.version} — ${S.set.pharmacy}\nرمز الجهاز: ${S.lic.mid}\n\n${(t || 'لا توجد أخطاء').slice(-1500)}` }); }
  else if (b.id === 'tourGo') tour(0);
  else if (b.id === 'demoGo') { S.raw = demoData(); indexData(); setSrcInfo(); $('#note').hidden = false; $('#note').innerHTML = '<b>وضع العرض:</b> بيانات وهمية لأغراض العرض — اضغط «تحديث البيانات» للعودة لبياناتك.'; go('today'); }
  else if (b.id === 'fcAdd') { S.fc.events.push({ name: 'مناسبة', from: TODAY, to: addD(TODAY, 7), factor: 1.2 }); await store.set('forecast', S.fc); render(); }
  else if (b.id === 'btnPdf') savePdf();
  else if (b.id === 'btnMobile') { if (!S.D) return; const f = await window.api.saveHtml(`تقرير الجوال ${S.from} إلى ${S.to}.html`, mobileHtml()); if (f) { toast('حُفظ — أرسل الملف لجوالك عبر واتساب وافتحه'); window.api.showFile(f); } }
  else if (b.id === 'btnDark') { S.set.dark = !S.set.dark; document.documentElement.dataset.theme = S.set.dark ? 'dark' : ''; await window.api.setSettings(S.set); render(); }
}, true);
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.tst) { const k = S.tasks.find(x => x.id === d.tst); if (k) { k.status = t.value; if (t.value === 'done') { k.doneAt = TODAY; k.result = taskMeasure(k); } await store.set('tasks', S.tasks); render(); } }
  else if (d.poq || d.pos) { const id = d.poq || d.pos; S.poOverride = S.poOverride || {}; const o = S.poOverride[id] || (S.poOverride[id] = {}); if (d.poq) o.q = Math.max(0, +t.value || 0); else o.sup = t.value; await store.set('po', { hist: S.poHist || [], ovr: S.poOverride }); render(); }
  else if (d.exp) { const m = $('#finM').value; S.expenses = S.expenses || {}; (S.expenses[m] ||= {})[d.exp] = +t.value || 0; await store.set('expenses', S.expenses); }
  else if (t.id === 'finM') { S.sub.finM = t.value; render(); }
  else if (d.com) { S.com = { ...DEF_COM, ...(S.com || {}), [d.com]: +t.value || 0 }; await store.set('commission', S.com); render(); }
  else if (d.wi) { S.sub.wi = { ...(S._wi || {}), [d.wi]: +t.value || 0 }; render(); }
  else if (d.fce !== undefined) { const ev = S.fc.events[+d.fce]; ev[d.k] = d.k === 'factor' ? +t.value || 1 : t.value; await store.set('forecast', S.fc); S.cache = {}; }
  else if (d.fcg) { S.fc.groups = S.fc.groups || {}; S.fc.groups[d.fcg] = +t.value || 1; await store.set('forecast', S.fc); S.cache = {}; }
  else if (d.br !== undefined) { S.set.branches[+d.br][d.k] = t.value; await window.api.setSettings(S.set); }
  else if (d.bra !== undefined) { S.set.branch = +d.bra; await window.api.setSettings(S.set); }
  else if (t.id === 'prItem') { const p = Object.values(S.D.P).find(x => x.name === t.value); if (p) { S._prItems = [...new Set([...(S._prItems || []), p.id])]; t.value = ''; render(); } }
}, true);
document.addEventListener('keydown', e => { if (e.target.id === 'aiIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); aiSend(); } });

/* ================= ربط مع الأساس ================= */
// التفصيل بالضغط على الرسوم اليومية
const DRILL = { chDaily: 1, chSD: 1, kTrend: 1, chRW: 1 };
const _chart0 = chart;
chart = function (id, type, data, opts = {}) {
  if (DRILL[id]) opts = { ...opts, onClick: (ev, els, ch) => { if (!els.length) return; const lbl = ch.data.labels[els[0].index]; const d = (S.to.slice(0, 5) + lbl).length === 10 ? S.to.slice(0, 5) + lbl : lbl; drillDay(d.length === 5 ? S.from.slice(0, 5) + d : d); }, onHover: (ev, els) => { ev.native.target.style.cursor = els.length ? 'pointer' : 'default'; } };
  return _chart0(id, type, data, opts);
};
function drillDay(d) {
  const inv = S.D.SH.filter(h => h.d === d && inMode(h.w)).sort((a, b) => b.tot - a.tot);
  S.tables.tDr = { pg: 0, q: '', title: 'فواتير ' + d, sheet: 'فواتير ' + d, rows: inv, cols: RPT.salesInv().cols };
  modal(`<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">فواتير يوم ${d} (${hijri(d)}) — ${inv.length} فاتورة — ${fm(sum(inv, h => h.tot))} ر.س</h3><button class="sm" onclick="document.getElementById('modal').classList.remove('on')">إغلاق</button></div><div class="tbl-tools"><input placeholder="بحث…" data-tq="tDr"><span class="mut small" id="tDr-cnt"></span><span style="margin-inline-start:auto"></span><button class="sm" data-tx="tDr">تصدير Excel</button></div><div class="tw"><table id="tDr"></table></div><div class="pager" id="tDr-pg"></div>`);
  drawTable('tDr');
}
// التحميل الأولي للمخازن والأزرار العلوية
(async function proInit() {
  const bar = document.querySelector('.bar-ctl');
  bar.insertAdjacentHTML('beforeend', `<span class="mut small" id="hijri" style="min-width:140px"></span><button class="sm" id="btnPdf" title="حفظ الصفحة الحالية PDF">PDF</button><button class="sm" id="btnMobile" title="تقرير للجوال">تقرير الجوال</button><button class="sm" id="btnMorning" title="التقرير الصباحي على واتساب">التقرير الصباحي</button><button class="sm" id="btnDark" title="الوضع الليلي">◐</button>`);
  const [tasks, po, crm, promos, sfda, exps, com, sums, fc] = await Promise.all(['tasks', 'po', 'crm', 'promos', 'sfda', 'expenses', 'commission', 'summaries', 'forecast'].map(n => store.get(n, null)));
  S.tasks = tasks || []; S.poHist = (po || {}).hist || []; S.poOverride = (po || {}).ovr || {}; S.crm = crm || []; S.promos = promos || []; S.sfda = sfda; S.expenses = exps || {}; S.com = com; S.summaries = sums || {}; S.fc = fc || JSON.parse(JSON.stringify(DEF_FC));
  const s = await window.api.getSettings(); if (s.dark) document.documentElement.dataset.theme = 'dark';
  if (S.page === 'overview') S.page = 'today';
  renderNav(); if (S.D) { S.cache = {}; try { sfdaCheck(); crmDue(); } catch { /* */ } render(); }
})();
// بعد كل تحميل بيانات: الملخص، الالتزام، العملاء، وجولة أول مرة
const _index0 = indexData;
indexData = function () { _index0(); S.cache = {}; try { sfdaCheck(); crmDue(); } catch (e) { window.api.log('post ' + e.message); } if (S.raw && S.raw.meta && S.raw.meta.source !== 'demo') saveSummary(); if (!S.set.tourDone && S.set.pharmacy) setTimeout(() => tour(0), 800); };

