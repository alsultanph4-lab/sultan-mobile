'use strict';
/* PharmaDash — البيع المكمّل (Cross-selling) والترقية (Upselling) داخل صفحة العروض */

/* ---------- تصنيفات مساعدة ---------- */
const XS_DRUG = /\b(TABS?|CAPS?|SYP|SYRUP|SUSP|INJ|AMP|VIAL|SUPP|INHAL\w*|NEBUL\w*|MG|MCG|IU|PEN|SACHET|DROPS?|OINT|EFF|IV|RESP|SOLN|INFUSION|SPRAY)\b|\d\s*(MG|MCG|IU)\b|\d+\s*(TAB|CAP)/i;
const XS_SUPP = /VITAMIN|VITA|MULTI|OMEGA|ZINC|COLLAGEN|BIOTIN|MAGNESIUM|CALCIUM|IRON|PROBIOTIC|GUMM|CENTRUM|REDOXON|Q10|GLUCOSAMINE|LOZENGE|فيتامين|اوميغا|أوميغا|كولاجين|مكمل|زنك|كالسيوم|حديد|بروبيوتيك/i;
const isRx = p => /\b(50|25|10)\s*,?000\b/.test(p.name) || XS_DRUG.test(p.name) && !XS_SUPP.test(p.name) && !/تجميل|اكسسوار|إكسسوار|حفا|ورق|حليب|سيريلاك/.test(p.gname || '');
const strength = p => (p.name.match(/\d+(?:\.\d+)?\s*(MG|MCG|IU|وحدة|ملغ)/gi) || []).map(x => x.replace(/\s+/g, '').toUpperCase()).sort().join(',');
const sameStrength = (a, b) => { const x = strength(a), y = strength(b); return !x || !y || x === y; };
const sellable = p => p && p.price > 0 && p.st > 0 && !isRx(p);
const up1 = p => Math.max(0, unitProfit(p));
const XS_ACC = .15; // نسبة قبول افتراضية للاقتراح

/* ---------- قواعد البيع المكمّل حسب الحالة ---------- */
const XS_C = {
  probio: ['بروبيوتيك', /PROBIO|FLORA|ENTEROGERM|BIOGAIA|LACTO|بروبيوتيك|فلورا/i],
  vitc: ['فيتامين C', /VITAMIN\s*C|REDOXON|فيتامين\s*(سي|C|ج)|VIT\.?\s*C/i],
  zinc: ['زنك', /ZINC|زنك/i],
  loz: ['أقراص استحلاب للحلق', /LOZENG|STREPSIL|استحلاب|حلق|STOPANGIN/i],
  saline: ['بخاخ ملحي للأنف', /SALINE|STERIMAR|PHYSIOMER|ملحي|بحري|MARIMER/i],
  tissue: ['مناديل وجه', /مناديل\s*(وجه|فاين|ناعم)|TISSUE|FINE|كلينكس|KLEENEX/i],
  mask: ['كمامات', /MASK|كمام/i],
  patch: ['لصقات/جل موضعي للألم', /PATCH|لصق[ةه]\s*(حرار|مسكن)|DEEP\s*HEAT|حرارية|EMULGEL|BEN\s*GAY|TIGER|جل\s*مسكن/i],
  support: ['رباط/دعامة', /رباط|دعام|SUPPORT|KNEE|ركب|BANDAGE|CREPE/i],
  joint: ['مكملات المفاصل', /GLUCOSAMINE|جلوكوزامين|CHONDRO|COLLAGEN|كولاجين/i],
  omega: ['أوميغا 3', /OMEGA|اوميغا|أوميغا|FISH OIL/i],
  strip: ['شرائط قياس السكر', /STRIP|شرائط/i],
  lancet: ['إبر الوخز (لانست)', /LANCET|لانست|وخز/i],
  meter: ['جهاز قياس السكر', /GLUCOMETER|ACCU|ONE\s*TOUCH|CONTOUR|جهاز\s*(قياس\s*)?سكر/i],
  needle: ['إبر القلم', /NEEDLE|ابر\s*قلم|إبر\s*قلم|NOVOFINE|BD\s*MICRO/i],
  foot: ['كريم القدمين', /FOOT|قدم|UREA|يوريا/i],
  bp: ['جهاز قياس الضغط', /جهاز\s*(قياس\s*)?ضغط|B\.?\s*PUMP|OMRON|BP\s*MONITOR|MAKIDA/i],
  q10: ['كيو 10', /Q\s*10|COQ|كيو/i],
  wipes: ['مناديل مبللة', /مناديل\s*مبلل|WIPES|WET/i],
  dcream: ['كريم الحفاض', /BEPANTHEN|SUDOCREM|DESITIN|كريم\s*(حفاض|تسلخ|الحفاض)|NAPPY|NEPPY|ZINC\s*OX/i],
  bshamp: ['شامبو أطفال', /(شامبو|SHAMPOO).*(اطفال|أطفال|BABY|KIDS)|(BABY|اطفال|أطفال).*(شامبو|SHAMPOO)|JOHNSON/i],
  bottle: ['رضاعات وملحقات', /رضاع|BOTTLE|حلم[ةه]|TEAT|AVENT|PIGEON/i],
  stretch: ['كريم التشققات', /تشقق|STRETCH|BIO-?OIL|MUSTELA/i],
  prenatal: ['فيتامينات الحمل', /PREGNA|PRENATAL|ELEVIT|FOLIC|فوليك|حمل/i],
  sun: ['واقي الشمس', /SPF|واقي\s*(من\s*)?(الشمس|شمس)|SUN\s*(SCREEN|BLOCK|CREAM)/i],
  moist: ['مرطب', /مرطب|MOISTUR|HYDRA|CERAVE|CETAPHIL\s*CREAM|LOTION/i],
  lip: ['مرطب شفاه', /شفاه|LIP\s*(BALM|CARE)|LABELLO|CARMEX/i],
  cond: ['بلسم الشعر', /بلسم|CONDITIONER/i],
  hoil: ['زيت/سيروم الشعر', /زيت\s*(شعر|الشعر)|HAIR\s*(OIL|SERUM)|سيروم\s*شعر|كريم\s*شعر/i],
  biotin: ['بيوتين/فيتامينات الشعر', /BIOTIN|بيوتين|HAIR.*NAIL|شعر.*اظافر/i],
  paste: ['معجون أسنان', /معجون|TOOTH\s*PASTE|SENSODYNE|COLGATE|SIGNAL/i],
  brush: ['فرشاة أسنان', /فرشا|TOOTH\s*BRUSH|BRUSH/i],
  floss: ['خيط أسنان', /خيط|FLOSS/i],
  mwash: ['غسول فم', /غسول\s*(فم|الفم)|MOUTH\s*WASH|LISTERINE|كورميسك/i],
  lsol: ['محلول العدسات', /محلول\s*(عدس|العدس)|LENS.*SOLUTION|RENU|OPTI\s*FREE|FASHION\s*CARE|MULTI.?PURPOSE/i],
  tears: ['قطرة ترطيب العين', /ترطيب|LUBRIC|TEARS|دموع|HYLO|SYSTANE|OPTIVE/i],
  ors: ['محلول تعويضي', /DIALYTE|بديالايت|ORS|تعويضي|REHYDR/i],
  calc: ['كالسيوم', /CALCIUM|كالسيوم/i],
  mag: ['مغنيسيوم', /MAGNES|مغنيسيوم/i],
  antis: ['مطهر جروح', /BETADINE|بيتادين|DETTOL|ديتول|ANTISEPTIC|مطهر|معقم/i],
  plaster: ['لاصق جروح وشاش', /PLASTER|بلاستر|لاصق|شاش|GAUZE|HANSAPLAST/i],
  heal: ['كريم التئام', /CICA|CICALFATE|BEPANTHEN|بيبانثين|HEAL/i],
};
const XS_RULES = [
  { k: 'abx', n: 'مضاد حيوي ← بروبيوتيك', a: /AUGMENT|AMOXI|AMOXIL|HYMOX|AZI(THRO)?|ZITHRO|CIPRO|CEFUR|ZINNAT|KLACID|CLARI|CEFIX|SUPRAX|FLAGYL|METRONID|DOXY|LEVOFL|CLAVO|مضاد\s*حيوي/i, c: ['probio', 'vitc'], s: 'اقترح بروبيوتيك مع المضاد الحيوي للمساعدة في الحفاظ على توازن الجهاز الهضمي، مع مراعاة فاصل زمني بينهما.' },
  { k: 'cold', n: 'البرد والكحة ← المناعة والحلق', a: /COLD|FLU|COUGH|كحة|سعال|برد|زكام|ACTIFED|SINE|PROSPAN|TUSS|MUCO|ADOL|PANADOL|فكس|VICKS/i, c: ['vitc', 'zinc', 'loz', 'saline', 'tissue'], s: 'اسأل العميل: هل تحتاج فيتامين C أو زنك لدعم المناعة، أو أقراص استحلاب وبخاخ ملحي لراحة الحلق والأنف؟' },
  { k: 'allergy', n: 'الحساسية ← الأنف والحماية', a: /LORAT|LORADIN|CETIRI|ZYRTEC|CLARIT|TELFAST|FEXO|DESLOR|AERIUS|حساسي/i, c: ['saline', 'tissue', 'mask'], s: 'بخاخ ملحي يساعد على تنظيف الأنف من مسببات الحساسية، والكمامة تقلل التعرض للغبار.' },
  { k: 'pain', n: 'الألم والمفاصل ← الموضعي والدعامات', a: /ROFENAC|VOLTAREN|DICLO|BRUFEN|IBUPRO|CELEBREX|ARCOXIA|RAPIDUS|NAPRO|مسكن|ميوفين|MYO/i, c: ['patch', 'support', 'joint', 'omega'], s: 'اقترح لصقات حرارية أو جل موضعي، ودعامة للمفصل عند الحاجة، ومكملات المفاصل للاستخدام طويل المدى.' },
  { k: 'dm', n: 'السكري ← أدوات القياس والعناية بالقدم', a: /METFOR|GLUCOPH|JANUMET|JANUVIA|JARDIANCE|DIAMICRON|AMARYL|GALVUS|OZEMPIC|TRULICITY|INSULIN|LANTUS|NOVORAPID|TOUJEO|XIGDUO|FORXIGA|سكر/i, c: ['strip', 'lancet', 'meter', 'needle', 'foot'], s: 'تأكد أن المريض لديه شرائط وإبر وخز كافية للقياس المنزلي، وإبر القلم لمن يستخدم الأقلام، وكريم للعناية بالقدمين.' },
  { k: 'bp', n: 'الضغط ← جهاز القياس والأوميغا', a: /AMLOD|NORVASC|CONCOR|BISOPRO|VALSAR|DIOVAN|EXFORGE|LOSART|COZAAR|TELMIS|MICARDIS|CAPTOP|ENALA|CO-?DIOVAN|ضغط/i, c: ['bp', 'omega'], s: 'اسأل: هل لديك جهاز لقياس الضغط في المنزل؟ القياس المنتظم يساعد طبيبك في ضبط العلاج.' },
  { k: 'chol', n: 'الكوليسترول ← أوميغا 3 وكيو 10', a: /LIPITOR|ATORVA|CRESTOR|ROSUVA|SIMVA|EZETROL|كوليسترول/i, c: ['omega', 'q10'], s: 'أوميغا 3 وكيو 10 مكملات شائعة مع أدوية الكوليسترول — اقترحها بعد التأكد من عدم وجود مانع.' },
  { k: 'milk', n: 'حليب الأطفال ← مستلزمات الطفل', a: /حليب|MILK|SIMILAC|APTAMIL|\bNAN\b|BEBELAC|NOVALAC|نوفالاك|سيريلاك|CERELAC|نيدو|NIDO/i, c: ['wipes', 'dcream', 'bshamp', 'bottle'], s: 'اقترح مناديل مبللة وكريم الحفاض وشامبو الأطفال — احتياجات يومية لأسرة الطفل.' },
  { k: 'diaper', n: 'الحفاضات ← المناديل وكريم الحفاض', a: /حفاض|DIAPER|PAMPERS|BABY\s*JOY|بيبي\s*جوي|MOLFIX|مولفكس|HUGGIES|هجيز/i, c: ['wipes', 'dcream'], s: 'المناديل المبللة وكريم الحفاض يكملان الحفاض — اعرضهما مع كل عبوة حفاضات.' },
  { k: 'preg', n: 'الحمل ← العناية بالأم', a: /PREGNA|PRENATAL|ELEVIT|FOLIC|FEROGLOBIN|حمل/i, c: ['stretch', 'prenatal'], s: 'كريم التشققات وفيتامينات الحمل من أهم احتياجات الأم الحامل.' },
  { k: 'skin', n: 'غسول وسيروم الوجه ← الواقي والمرطب', a: /غسول\s*(وجه|الوجه)|CLEANSER|FACE\s*WASH|SERUM|سيروم|ACNE|حب\s*الشباب|EFFACLAR|نياسيناميد|NIACINAMIDE|RETINOL/i, c: ['sun', 'moist'], s: 'روتين البشرة يكتمل بالمرطب وواقي الشمس صباحاً — خصوصاً مع السيروم والمنتجات المقشرة.' },
  { k: 'sun', n: 'واقي الشمس ← المرطب ومرطب الشفاه', a: /SPF|واقي\s*(من\s*)?(الشمس|شمس)|SUN\s*(SCREEN|BLOCK)/i, c: ['moist', 'lip'], s: 'مرطب الشفاه بحماية من الشمس ومرطب الجسم إضافة مناسبة مع الواقي.' },
  { k: 'hair', n: 'الشامبو ← البلسم والعناية بالشعر', a: /شامبو|SHAMPOO/i, c: ['cond', 'hoil', 'biotin'], s: 'البلسم وسيروم الشعر يكملان الشامبو، والبيوتين لمن يشكو من تساقط الشعر.' },
  { k: 'brush', n: 'فرشاة الأسنان ← المعجون والخيط والغسول', a: /فرشا|TOOTH\s*BRUSH/i, c: ['paste', 'floss', 'mwash'], s: 'اقترح المعجون المناسب وخيط الأسنان وغسول الفم لروتين فم متكامل.' },
  { k: 'paste', n: 'معجون الأسنان ← الفرشاة والغسول', a: /معجون|TOOTH\s*PASTE|SENSODYNE/i, c: ['brush', 'mwash', 'floss'], s: 'ذكّر العميل بتغيير الفرشاة كل 3 أشهر، واقترح غسول الفم.' },
  { k: 'lens', n: 'العدسات اللاصقة ← المحلول وقطرة الترطيب', a: /عدس|LENS/i, c: ['lsol', 'tears'], s: 'العدسات تحتاج محلول تنظيف، وقطرة الترطيب تخفف جفاف العين.' },
  { k: 'gi', n: 'الإسهال والمعدة ← المحلول التعويضي والبروبيوتيك', a: /IMODIUM|LOPERA|إسهال|اسهال|DIARR|ANTINAL|SMECTA/i, c: ['ors', 'probio'], s: 'المحلول التعويضي مهم لتعويض السوائل والأملاح، خصوصاً للأطفال وكبار السن.' },
  { k: 'vitd', n: 'فيتامين د ← الكالسيوم والمغنيسيوم', a: /VITAMIN\s*D|D3|فيتامين\s*(د|D)|DECAL|OSTEO/i, c: ['calc', 'mag', 'omega'], s: 'الكالسيوم والمغنيسيوم يعملان مع فيتامين د لصحة العظام.' },
  { k: 'wound', n: 'الجروح ← المطهر واللاصق وكريم الالتئام', a: /FUCIDIN|FUSID|BETADINE|MEBO|جرح|جروح|حروق|BURN/i, c: ['antis', 'plaster', 'heal'], s: 'اقترح مطهراً ولاصقاً أو شاشاً مناسباً وكريم التئام للعناية بالجرح.' },
];

/* ---------- الأنواع (للترقية) ---------- */
const XS_TYPES = [
  ['شامبو', /شامبو|SHAMPOO/i], ['بلسم', /بلسم|CONDITIONER/i], ['زيت/سيروم شعر', XS_C.hoil[1]], ['واقي شمس', XS_C.sun[1]], ['مرطب', XS_C.moist[1]], ['غسول وجه', /غسول\s*(وجه|الوجه)|CLEANSER|FACE\s*WASH/i], ['سيروم بشرة', /سيروم|SERUM/i],
  ['معجون أسنان', XS_C.paste[1]], ['فرشاة أسنان', XS_C.brush[1]], ['غسول فم', XS_C.mwash[1]], ['مزيل عرق', /مزيل\s*عرق|DEODORANT|ROLL\s*ON/i], ['مناديل مبللة', XS_C.wipes[1]], ['فوط صحية', /فوط|PADS|KOTEX|ALWAYS/i],
  ['أوميغا 3', XS_C.omega[1]], ['فيتامين د', /VITAMIN\s*D|D3|فيتامين\s*(د|D)/i], ['فيتامين C', XS_C.vitc[1]], ['متعدد الفيتامينات', /MULTI|CENTRUM|ملتي|متعدد/i], ['زنك', XS_C.zinc[1]], ['حديد', /IRON|FERRO|حديد/i], ['كالسيوم', XS_C.calc[1]], ['مغنيسيوم', XS_C.mag[1]], ['كولاجين', /COLLAGEN|كولاجين/i], ['بيوتين', XS_C.biotin[1]], ['بروبيوتيك', XS_C.probio[1]],
  ['جهاز ضغط', XS_C.bp[1]], ['جهاز سكر', XS_C.meter[1]], ['ميزان حرارة', /حرار[ةه]\s*(رقمي|ميزان)|ميزان\s*حرار|THERMOMETER/i], ['لصقات وجل الألم', XS_C.patch[1]], ['مرطب شفاه', XS_C.lip[1]], ['كريم الحفاض', XS_C.dcream[1]], ['شامبو أطفال', XS_C.bshamp[1]], ['محلول عدسات', XS_C.lsol[1]], ['كريم التشققات', XS_C.stretch[1]],
];
const xsType = p => { if (p._xt !== undefined) return p._xt; let t = ''; for (const [n, re] of XS_TYPES) if (re.test(p.name)) { t = n; break; } const m = !t && p.name.match(/(حفاض|DIAPER|PAMPERS|BABY\s*JOY|بيبي\s*جوي|MOLFIX).*?(مقاس|SIZE|رقم|NO\.?)\s*(\d)/i); if (m) t = 'حفاض مقاس ' + m[3]; const k = !t && p.name.match(/(حليب|MILK|SIMILAC|APTAMIL|NAN|BEBELAC|NOVALAC|نوفالاك).*?(رقم|STAGE|NO\.?)\s*(\d)/i); if (k) t = 'حليب رقم ' + k[3]; return (p._xt = t); };

/* ---------- المحرّك ---------- */
function xsData() {
  if (S.cache.xs) return S.cache.xs;
  const D = S.D, P = D.P, d30 = addD(D.maxD, -29), span = Math.min(30, days(D.minD, D.maxD) + 1), mf = 30 / span;
  const real = D.SH.filter(h => !h.w), N = real.length || 1;
  const cnt = new Map(), pairs = new Map(), m30 = new Map(), qty = new Map(), lines = new Map(), gCnt = new Map(), gPair = new Map();
  let multi = 0, items = 0;
  for (const h of real) { const ps = [...new Set(h.lines.map(l => l.p))]; items += ps.length; if (ps.length > 1) multi++;
    for (const l of h.lines) { qty.set(l.p, (qty.get(l.p) || 0) + l.q); lines.set(l.p, (lines.get(l.p) || 0) + 1); }
    if (ps.length > 15) continue; for (const a of ps) cnt.set(a, (cnt.get(a) || 0) + 1);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const k = ps[i] < ps[j] ? ps[i] + '-' + ps[j] : ps[j] + '-' + ps[i]; pairs.set(k, (pairs.get(k) || 0) + 1); }
    const gs = [...new Set(ps.map(p => (P[p] || {}).gname || '—'))]; for (const g of gs) gCnt.set(g, (gCnt.get(g) || 0) + 1);
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) { const k = [gs[i], gs[j]].sort().join('|'); gPair.set(k, (gPair.get(k) || 0) + 1); } }
  for (const h of D.SH) if (h.d >= d30) for (const p of new Set(h.lines.map(l => l.p))) m30.set(p, (m30.get(p) || 0) + 1);
  const inv30 = id => (m30.get(id) || 0) * mf;

  // 1) شراكات الشراء الفعلية
  const basket = [];
  for (const [k, v] of pairs) { if (v < 2) continue; const [a, b] = k.split('-').map(Number), pa = P[a], pb = P[b]; if (!pa || !pb) continue; const na = cnt.get(a), nb = cnt.get(b), lift = v * N / (na * nb);
    if (lift < 1.5) continue;
    for (const [x, y, nx] of [[pa, pb, na], [pb, pa, nb]]) { if (!sellable(y)) continue; const conf = v / nx; basket.push({ a: x, b: y, v, conf, lift, inv: inv30(x.id), pot: inv30(x.id) * Math.max(0, .25 - conf) * up1(y), score: conf * Math.log2(1 + lift) * Math.sqrt(v) }); } }
  basket.sort((p, q) => q.score - p.score);

  // 2) البيع المكمّل حسب الحالة
  const compOf = {}; for (const k in XS_C) compOf[k] = Object.values(P).filter(p => sellable(p) && XS_C[k][1].test(p.name)).sort((p, q) => (up1(q) * (1 + q.vel * 5)) - (up1(p) * (1 + p.vel * 5)));
  const clin = [], rules = [];
  for (const r of XS_RULES) {
    const anchors = Object.values(P).filter(p => r.a.test(p.name) && (p.vel > 0 || inv30(p.id) > 0) && !r.c.some(c => XS_C[c][1].test(p.name)));
    if (!anchors.length) continue; const aSet = new Set(anchors.map(p => p.id)), compRe = r.c.map(c => XS_C[c][1]);
    let aInv = 0, att = 0; for (const h of D.SH) { if (h.d < d30) continue; const ps = h.lines.map(l => P[l.p]).filter(Boolean); if (!ps.some(p => aSet.has(p.id))) continue; aInv++; if (ps.some(p => !aSet.has(p.id) && compRe.some(re => re.test(p.name)))) att++; }
    aInv *= mf; att *= mf; const ar = aInv ? att / aInv : 0;
    const picks = r.c.map(c => ({ k: c, label: XS_C[c][0], p: compOf[c].slice(0, 3) })).filter(x => x.p.length);
    const best = picks.map(x => x.p[0]), avgP = best.length ? sum(best, up1) / best.length : 0;
    const R = { ...r, anchors, aInv, att, ar, picks, pot: aInv * Math.max(0, .2 - ar) * avgP };
    rules.push(R);
    for (const a of anchors) clin.push({ rule: R, a, inv: inv30(a.id), sug: picks.map(x => x.p[0]), pot: inv30(a.id) * Math.max(0, .2 - ar) * avgP });
  }
  rules.sort((p, q) => q.pot - p.pot); clin.sort((p, q) => q.pot - p.pot);

  // 3) الترقية لمنتج أعلى
  const byT = {}; for (const p of Object.values(P)) { if (!(p.price > 0) || isRx(p)) continue; const t = xsType(p); if (t) (byT[t] ||= []).push(p); }
  const upg = [];
  for (const t in byT) { const L = byT[t].sort((p, q) => p.price - q.price); if (L.length < 2) continue; const t1 = L[Math.floor(L.length / 3)].price, t2 = L[Math.floor(L.length * 2 / 3)].price;
    for (const p of L) { if (!(p.vel > 0)) continue; const tier = p.price < t1 ? 'اقتصادي' : p.price < t2 ? 'متوسط' : 'ممتاز'; if (tier === 'ممتاز' && L.length > 2) continue;
      const alts = L.filter(q => q.id !== p.id && q.st > 0 && sameStrength(p, q) && q.price >= p.price * 1.15 && q.price <= p.price * 2.5 && up1(q) > up1(p)).sort((x, y) => (up1(y) * (1 + y.vel * 3)) - (up1(x) * (1 + x.vel * 3))).slice(0, 2);
      if (alts.length) upg.push({ t, p, tier, alts, q: alts[0], dP: alts[0].price - p.price, dG: up1(alts[0]) - up1(p), inv: inv30(p.id), pot: inv30(p.id) * XS_ACC * (up1(alts[0]) - up1(p)) }); } }
  upg.sort((a, b) => b.pot - a.pot);

  // 4) العبوة الأكبر
  const stem = p => normName(p.name).replace(/(رقم|مقاس|stage|size|no\.?)\s*(\d)/gi, (m, a, d) => a + '_' + 'abcdefghij'[d]).replace(/[\d.,×x*]+/g, ' ').replace(/\b(ml|مل|g|gm|جم|جرام|غ|kg|tab|tabs|cap|caps|pcs|قطع[هة]?|حب[هة]|كيس|s|mg)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  const sizeOf = p => { const m = p.name.match(/(\d+(?:\.\d+)?)\s*(ML|مل|G|GM|جم|جرام|غ|KG|TAB|CAP|PCS|قطع|حب|منديل|S\b)/i) || p.name.match(/(\d+(?:\.\d+)?)/g); if (!m) return 0; const v = Array.isArray(m) && m.index === undefined ? Math.max(...m.map(Number)) : +m[1]; return /KG/i.test(p.name) && v < 10 ? v * 1000 : v; };
  const byS = {}; for (const p of Object.values(P)) { if (!(p.price > 0) || isRx(p)) continue; const s = stem(p); if (s.length < 4) continue; const z = sizeOf({ name: p.name.replace(/(رقم|مقاس|STAGE|SIZE|NO\.?)\s*\d/gi, '') }); if (!(z > 0)) continue; (byS[(p.g || '') + '|' + s] ||= []).push({ p, z }); }
  const size = [];
  for (const k in byS) { const L = byS[k]; if (L.length < 2) continue; for (const a of L) { if (!(a.p.vel > 0)) continue; const big = L.filter(b => b.z > a.z * 1.3 && sameStrength(a.p, b.p) && b.p.st > 0 && b.p.price > a.p.price && b.p.price / b.z < a.p.price / a.z * .98).sort((x, y) => up1(y.p) - up1(x.p))[0]; if (!big) continue;
    if (!big) continue; const save = 1 - (big.p.price / big.z) / (a.p.price / a.z); size.push({ p: a.p, b: big.p, za: a.z, zb: big.z, save, dG: up1(big.p) - up1(a.p), inv: inv30(a.p.id), pot: inv30(a.p.id) * XS_ACC * Math.max(0, up1(big.p) - up1(a.p)) }); } }
  size.sort((a, b) => b.pot - a.pot);

  // 5) اشترِ أكثر (الحبة الثانية)
  const TM = .15, multiL = [];
  for (const p of Object.values(P)) { if (!sellable(p) || !(p.vel >= .15) || !(p.margin0 >= .25)) continue; const ln = lines.get(p.id) || 0; if (ln < 3) continue; const avgQ = (qty.get(p.id) || 0) / ln; if (avgQ > 1.3) continue;
    const pex = exVat(p), dMax = 2 - 2 * p.cost / ((1 - TM) * pex), d = Math.max(0, Math.min(.5, Math.floor(dMax * 20) / 20)); if (d < .1) continue;
    const pairPrice = p.price * (2 - d), pairProfit = (2 - d) * pex - 2 * p.cost; multiL.push({ p, avgQ, d, pairPrice, pairProfit, single: up1(p), inv: inv30(p.id), pot: inv30(p.id) * XS_ACC * (pairProfit - up1(p)) }); }
  multiL.sort((a, b) => b.pot - a.pot);

  // 6) الباقات
  const bund = [];
  for (const [k, v] of pairs) { if (v < 2) continue; const [a, b] = k.split('-').map(Number), pa = P[a], pb = P[b]; if (!sellable(pa) || !sellable(pb)) continue; const lift = v * N / (cnt.get(a) * cnt.get(b)); if (lift < 1.5) continue;
    const tot = pa.price + pb.price, cost = pa.cost + pb.cost, ex = exVat(pa) + exVat(pb); let d = .1; while (d > 0 && ((1 - d) * ex - cost) / ((1 - d) * ex) < .18) d -= .025; d = Math.max(0, +d.toFixed(3)); if (d <= 0) continue;
    bund.push({ a: pa, b: pb, v, lift, tot, d, price: +(tot * (1 - d)).toFixed(2), margin: ((1 - d) * ex - cost) / ((1 - d) * ex), pot: v * mf * .5 * ((1 - d) * ex - cost) }); }
  bund.sort((a, b) => b.v * b.lift - a.v * a.lift);

  // 7) الشراء السريع عند الكاشير
  const imp = Object.values(P).filter(p => sellable(p) && p.price <= 20 && (cnt.get(p.id) || 0) / N >= .002).map(p => ({ p, pen: (cnt.get(p.id) || 0) / N, inv: inv30(p.id), gp: up1(p), pot: N * mf * .02 * up1(p) })).sort((a, b) => b.pen * b.gp - a.pen * a.gp).slice(0, 60);

  // 8) ترابط الأقسام
  const gl = [...gCnt.keys()], cat = [];
  for (const [k, v] of gPair) { const [a, b] = k.split('|'); const lift = v * N / (gCnt.get(a) * gCnt.get(b)); cat.push({ a, b, v, lift, ca: v / gCnt.get(a), cb: v / gCnt.get(b) }); }
  cat.sort((a, b) => b.lift - a.lift);

  return (S.cache.xs = { N, multi, items, attach: multi / N, upt: items / N, basket, rules, clin, upg, size, multiL, bund, imp, cat, gl, gCnt, gPair, span });
}

/* ---------- القوائم (للعرض والتصدير) ---------- */
const nm = p => p ? p.name : '';
function xsLists() {
  const X = xsData(), G = S.sub.xsG || '', fg = p => !G || p.gname === G, sug = a => a.map(p => `${p.name} (${f2(p.price)})`).join(' / ');
  return {
    basket: { t: 'شراكات الشراء الفعلية', d: 'أصناف اشتراها عملاؤك معاً أكثر من المتوقع (الارتباط > 1.5). عند بيع الصنف الأول اقترح الثاني.', rows: X.basket.filter(r => fg(r.a)), cols: [{ h: 'عند بيع', k: r => nm(r.a), wrap: 1 }, { h: 'اقترح', k: r => nm(r.b), wrap: 1 }, { h: 'سعره', k: r => r.b.price, t: 'money' }, { h: 'تكررا معاً', k: 'v', t: 'int' }, { h: 'احتمال الشراء معاً', k: 'conf', t: 'pct' }, { h: 'قوة الارتباط', k: 'lift', t: 'num' }, { h: 'فواتير الصنف/شهر', k: 'inv', t: 'num' }, { h: 'ربح شهري محتمل', k: 'pot', t: 'money', sum: 1 }] },
    clinical: { t: 'مكمّلات حسب الحالة', d: 'قواعد صيدلانية: مع كل صنف أساسي، المكمّلات المتوفرة لديك ذات الربح الأعلى. المقترحات لا تشمل أدوية وصفية.', rows: X.clin.filter(r => fg(r.a)), cols: [{ h: 'الحالة', k: r => r.rule.n }, { h: 'الصنف الأساسي', k: r => nm(r.a), wrap: 1 }, { h: 'فواتيره/شهر', k: 'inv', t: 'num' }, { h: 'اقترح', k: r => sug(r.sug), wrap: 1 }, { h: 'نسبة الإرفاق الحالية', k: r => r.rule.ar, t: 'pct' }, { h: 'العبارة المقترحة', k: r => r.rule.s, wrap: 1 }, { h: 'ربح شهري محتمل', k: 'pot', t: 'money', sum: 1 }] },
    upgrade: { t: 'الترقية لمنتج أعلى', d: 'لكل صنف اقتصادي أو متوسط: بديل من نفس النوع بسعر أعلى وربح أكبر في الوحدة ومتوفر في المخزون (لا تشمل الأدوية).', rows: X.upg.filter(r => fg(r.p)), cols: [{ h: 'النوع', k: 't' }, { h: 'الصنف الحالي', k: r => nm(r.p), wrap: 1 }, { h: 'الفئة', k: 'tier' }, { h: 'سعره', k: r => r.p.price, t: 'money' }, { h: 'رقِّ إلى', k: r => r.alts.map(nm).join(' / '), wrap: 1 }, { h: 'سعر البديل', k: r => r.q.price, t: 'money' }, { h: 'فرق السعر', k: 'dP', t: 'money' }, { h: 'ربح إضافي/وحدة', k: 'dG', t: 'money' }, { h: 'فواتير/شهر', k: 'inv', t: 'num' }, { h: 'ربح شهري محتمل', k: 'pot', t: 'money', sum: 1 }] },
    size: { t: 'العبوة الأكبر', d: 'نفس المنتج بعبوة أكبر وسعر وحدة أقل للعميل وربح أكبر لك. اعرضها: «العبوة الأكبر أوفر لك».', rows: X.size.filter(r => fg(r.p)), cols: [{ h: 'الصنف المباع', k: r => nm(r.p), wrap: 1 }, { h: 'سعره', k: r => r.p.price, t: 'money' }, { h: 'العبوة الأكبر', k: r => nm(r.b), wrap: 1 }, { h: 'سعرها', k: r => r.b.price, t: 'money' }, { h: 'توفير العميل للوحدة', k: 'save', t: 'pct' }, { h: 'ربح إضافي/عملية', k: 'dG', t: 'money' }, { h: 'فواتير/شهر', k: 'inv', t: 'num' }, { h: 'ربح شهري محتمل', k: 'pot', t: 'money', sum: 1 }] },
    multi: { t: 'اشترِ أكثر (الحبة الثانية بخصم)', d: 'أصناف تُشترى غالباً حبة واحدة وهامشها يسمح بخصم على الحبة الثانية مع بقاء الهامش 15% على الأقل.', rows: X.multiL.filter(r => fg(r.p)), cols: [{ h: 'الصنف', k: r => nm(r.p), wrap: 1 }, { h: 'القسم', k: r => r.p.gname }, { h: 'السعر', k: r => r.p.price, t: 'money' }, { h: 'متوسط الكمية/فاتورة', k: 'avgQ', t: 'num' }, { h: 'خصم الحبة الثانية', k: 'd', t: 'pct' }, { h: 'سعر الحبتين', k: 'pairPrice', t: 'money' }, { h: 'ربح الحبتين', k: 'pairProfit', t: 'money' }, { h: 'ربح الحبة الواحدة', k: 'single', t: 'money' }, { h: 'ربح شهري محتمل', k: 'pot', t: 'money', sum: 1 }] },
    bundles: { t: 'الباقات المقترحة', d: 'أصناف تُشترى معاً فعلياً بسعر باقة يحافظ على هامش 18% على الأقل.', rows: X.bund.filter(r => fg(r.a) || fg(r.b)), cols: [{ h: 'الصنف الأول', k: r => nm(r.a), wrap: 1 }, { h: 'الصنف الثاني', k: r => nm(r.b), wrap: 1 }, { h: 'تكررا معاً', k: 'v', t: 'int' }, { h: 'قوة الارتباط', k: 'lift', t: 'num' }, { h: 'السعر منفصلين', k: 'tot', t: 'money' }, { h: 'خصم الباقة', k: 'd', t: 'pct' }, { h: 'سعر الباقة', k: 'price', t: 'money' }, { h: 'هامش الباقة', k: 'margin', t: 'pct' }] },
    impulse: { t: 'الشراء السريع عند الكاشير', d: 'أصناف رخيصة (حتى 20 ر.س) متكررة في السلال — ضعها بجانب الكاشير واقترحها مع كل فاتورة.', rows: X.imp.filter(r => fg(r.p)), cols: [{ h: 'الصنف', k: r => nm(r.p), wrap: 1 }, { h: 'القسم', k: r => r.p.gname }, { h: 'السعر', k: r => r.p.price, t: 'money' }, { h: 'نسبة الفواتير التي تحتويه', k: 'pen', t: 'pct' }, { h: 'فواتير/شهر', k: 'inv', t: 'num' }, { h: 'ربح الوحدة', k: 'gp', t: 'money' }, { h: 'الرصيد', k: r => r.p.st, t: 'num' }] },
    cat: { t: 'ترابط الأقسام', d: 'أي الأقسام تُشترى معاً — لترتيب الرفوف والعروض المشتركة.', rows: X.cat, cols: [{ h: 'القسم الأول', k: 'a' }, { h: 'القسم الثاني', k: 'b' }, { h: 'فواتير مشتركة', k: 'v', t: 'int' }, { h: 'قوة الارتباط', k: 'lift', t: 'num' }, { h: 'من فواتير الأول', k: 'ca', t: 'pct' }, { h: 'من فواتير الثاني', k: 'cb', t: 'pct' }] },
  };
}
const XS_TABS = [['ov', 'لوحة البيع المكمّل'], ['clinical', 'مكمّلات حسب الحالة'], ['basket', 'شراكات الشراء'], ['upgrade', 'الترقية'], ['size', 'العبوة الأكبر'], ['multi', 'اشترِ أكثر'], ['bundles', 'الباقات'], ['impulse', 'عند الكاشير'], ['cat', 'ترابط الأقسام']];

function xsPage() {
  const X = xsData(), L = xsLists(), t = S.sub.xsT || 'ov', groups = [...new Set(Object.values(S.D.P).map(p => p.gname))].filter(Boolean);
  const bar = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><label class="mut">القسم <select id="xsG"><option value="">كل الأقسام</option>${groups.map(g => `<option ${S.sub.xsG === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label><span style="margin-inline-start:auto"></span><button class="gold" id="xsPdfAll">PDF كل القوائم</button><button id="xsXlAll">Excel كل القوائم</button></div>
   <div class="tabs">${XS_TABS.map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-sub="xsT" data-v="${k}">${l}${L[k] ? ` <span class="mut small">(${L[k].rows.length})</span>` : ''}</button>`).join('')}</div>`;
  if (t === 'ov') {
    const pot = { 'مكمّلات حسب الحالة': sum(X.rules, r => r.pot), 'شراكات الشراء': sum(X.basket.slice(0, 50), r => r.pot), 'الترقية': sum(X.upg, r => r.pot), 'العبوة الأكبر': sum(X.size, r => r.pot), 'اشترِ أكثر': sum(X.multiL, r => r.pot) }; S._xsPot = pot;
    return `<div class="note" style="margin:0 0 12px"><b>البيع المكمّل (Cross-selling)</b>: اقتراح صنف إضافي يكمّل ما اشتراه العميل. <b>الترقية (Upselling)</b>: اقتراح بديل أعلى قيمة أو عبوة أكبر. الاقتراحات مبنية على فواتيرك الحقيقية (بدون وصفتي) وعلى قواعد صيدلانية، ولا تشمل أدوية وصفية. الربح المحتمل يفترض قبول ${pc(XS_ACC)} من العملاء للاقتراح.</div>`
      + bar + `<div class="kpis">${kpi('فواتير بأكثر من صنف', pc(X.attach), X.attach < .4 ? 'warn' : 'ok', 'الهدف 45% فأكثر')}${kpi('متوسط الأصناف في الفاتورة', f2(X.upt), '', 'الهدف 2.0 فأكثر')}${kpi('ربح شهري محتمل', fm(sum(Object.values(pot))) + ' ر.س', 'hl', 'من كل القوائم')}${kpi('قواعد مكمّلات فعّالة', fm(X.rules.length))}${kpi('فرص ترقية', fm(X.upg.length + X.size.length))}${kpi('باقات مقترحة', fm(X.bund.length))}</div>
      <div class="grid g2">${card('الربح الشهري المحتمل حسب نوع الاقتراح', cv('xsPot'))}${card('نسبة الإرفاق الحالية لكل حالة (الهدف 20%)', cv('xsAr'))}</div>
      <div class="grid g2">${card('عدد الأصناف في الفاتورة', cv('xsSz'))}${card('أقوى ترابط بين الأقسام', cv('xsCat'))}</div>
      ${card('بطاقات الصيدلي — ماذا تقترح مع كل حالة', `<div class="acts">${X.rules.slice(0, 12).map(r => `<div class="act"><div class="act-h"><span class="tag t-info">${esc(r.n)}</span><b></b><span class="imp">${fm(r.pot)} ر.س/شهر</span></div><div class="small"><b>اقترح:</b> ${r.picks.map(x => `${esc(x.label)}: ${esc(x.p[0].name)} (${f2(x.p[0].price)})`).join(' — ')}</div><div class="mut small" style="margin-top:4px">«${esc(r.s)}»</div><div class="mut small">${fm(r.aInv)} فاتورة/شهر فيها أصناف الحالة — الإرفاق الحالي ${pc(r.ar)}</div></div>`).join('')}</div>`)}`;
  }
  const S_ = L[t]; S._xsCur = t;
  return bar + `<div class="note" style="margin:0 0 12px">${esc(S_.d)}</div>${t === 'clinical' ? card('ملخص الحالات', `<div class="tw"><table><thead><tr><th>الحالة</th><th>أصناف أساسية</th><th>فواتير/شهر</th><th>الإرفاق الحالي</th><th>المقترحات المتوفرة</th><th>ربح شهري محتمل</th></tr></thead><tbody>${X.rules.map(r => `<tr><td><b>${esc(r.n)}</b></td><td class="n">${r.anchors.length}</td><td class="n">${fm(r.aInv)}</td><td class="n">${pc(r.ar)}</td><td class="w small">${r.picks.map(x => esc(x.label) + ': ' + x.p.map(p => esc(p.name)).join('، ')).join('<br>')}</td><td class="n">${fm(r.pot)}</td></tr>`).join('')}</tbody></table></div>`) : ''}
    ${card(S_.t, `<div style="display:flex;gap:8px;margin-bottom:6px"><button class="sm gold" data-xspdf="${t}">PDF هذه القائمة</button></div>` + table('tXs_' + t, { title: S_.t, sheet: S_.t.slice(0, 28), rows: S_.rows, sort: S_.cols.some(c => c.h === 'ربح شهري محتمل') ? { k: 'ربح شهري محتمل', dir: -1 } : null, cols: S_.cols }))}`;
}
function xsAfter() {
  if ((S.sub.xsT || 'ov') !== 'ov') return; const X = xsData(), pot = S._xsPot, K = Object.keys(pot);
  chart('xsPot', 'bar', { labels: K, datasets: [{ label: 'ر.س/شهر', data: K.map(k => Math.round(pot[k])), backgroundColor: [NAVY, SKY, GOLD, '#12805a', '#6b46c1'], borderRadius: 6 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
  const R = X.rules.slice(0, 14); chart('xsAr', 'bar', { labels: R.map(r => r.n.split('←')[0].trim()), datasets: [{ label: 'الإرفاق الحالي %', data: R.map(r => +(r.ar * 100).toFixed(1)), backgroundColor: R.map(r => r.ar >= .2 ? '#12805a' : r.ar >= .1 ? '#e6a23c' : '#c0392b'), borderRadius: 4, minBarLength: 3 }] }, { plugins: { legend: { display: false } }, scales: { y: { suggestedMax: 25, ticks: { stepSize: 5, callback: v => v + '%' } }, x: { ticks: { autoSkip: false, maxRotation: 55, minRotation: 35 } } } });
  const sz = [0, 0, 0, 0, 0]; for (const h of S.D.SH) if (!h.w) { const n = new Set(h.lines.map(l => l.p)).size; sz[Math.min(4, Math.max(0, n - 1))]++; }
  chart('xsSz', 'doughnut', { labels: ['صنف واحد', 'صنفان', '3 أصناف', '4 أصناف', '5 فأكثر'], datasets: [{ data: sz, backgroundColor: ['#c0392b', GOLD, SKY, NAVY, '#12805a'] }] }, { plugins: { legend: { position: 'bottom' } } });
  const C = X.cat.filter(c => c.v >= 3).slice(0, 10); chart('xsCat', 'bar', { labels: C.map(c => `${c.a} + ${c.b}`), datasets: [{ label: 'قوة الارتباط', data: C.map(c => +c.lift.toFixed(2)), backgroundColor: SKY, borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
}

/* ---------- التصدير ---------- */
const xsVal = (c, r) => typeof c.k === 'function' ? c.k(r) : r[c.k];
const xsFmt = (c, v) => c.t === 'money' ? fm(v, 2) : c.t === 'int' ? fm(v) : c.t === 'num' ? f2(v) : c.t === 'pct' ? pc(v) : esc(v ?? '');
function xsSheets(keys) { const L = xsLists(); return keys.map(k => { const s = L[k], rows = s.rows; return { name: s.t.slice(0, 28), title: s.t, subtitle: s.d, columns: s.cols.map(c => ({ h: c.h, t: c.t || 'text', sum: !!c.sum, w: c.wrap ? 40 : undefined })), rows: rows.map(r => s.cols.map(c => { const v = xsVal(c, r); return typeof v === 'number' && c.t !== 'pct' ? +v.toFixed(2) : v; })) }; }); }
function xsPdfHtml(keys, max = 60) {
  const L = xsLists(), X = xsData(), s = S.set, P = s.primary || NAVY, G = s.gold || GOLD;
  const hdr = t => `<div class="hd">${s.logo ? `<img src="${esc(s.logo)}">` : ''}<div><h1>${esc(s.pharmacy || 'الصيدلية')}</h1><div class="sub">${esc(t)}</div><div class="sub2">بيانات من ${S.D.minD} إلى ${S.D.maxD}${S.sub.xsG ? ' — القسم: ' + esc(S.sub.xsG) : ''} — أُنشئ ${TODAY}</div></div></div>`;
  let html = '';
  if (keys.includes('clinical') || keys.length > 1) html += `<section>${hdr('دليل الصيدلي للبيع المكمّل')}<div class="kg"><div class="kb"><span>فواتير بأكثر من صنف</span><b>${pc(X.attach)}</b></div><div class="kb"><span>متوسط الأصناف/فاتورة</span><b>${f2(X.upt)}</b></div><div class="kb"><span>قواعد فعّالة</span><b>${X.rules.length}</b></div></div>
    <table><thead><tr><th style="width:22%">الحالة</th><th>اقترح (متوفر لديك)</th><th style="width:30%">العبارة المقترحة</th></tr></thead><tbody>${X.rules.map(r => `<tr><td><b>${esc(r.n)}</b><br><small>${fm(r.aInv)} فاتورة/شهر — إرفاق ${pc(r.ar)}</small></td><td>${r.picks.map(x => `<b>${esc(x.label)}:</b> ${x.p.slice(0, 2).map(p => esc(p.name) + ' (' + f2(p.price) + ')').join('، ')}`).join('<br>')}</td><td>${esc(r.s)}</td></tr>`).join('')}</tbody></table></section>`;
  for (const k of keys) { const s_ = L[k]; if (k === 'clinical' && keys.length > 1) continue; const rows = s_.rows.slice(0, max);
    html += `<section class="${html ? 'pg' : ''}">${hdr(s_.t)}<div class="rules">${esc(s_.d)}${s_.rows.length > max ? ` — يعرض أعلى ${max} من ${s_.rows.length} (القائمة الكاملة في ملف Excel)` : ''}</div><table><thead><tr>${s_.cols.map(c => `<th>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${s_.cols.map(c => `<td class="${c.t && c.t !== 'text' ? 'n' : ''}">${xsFmt(c, xsVal(c, r))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${s_.cols.length}">لا توجد اقتراحات</td></tr>`}</tbody></table></section>`; }
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="%BASE%"><style>
  @font-face{font-family:Cairo;font-weight:400;src:url(vendor/fonts/cairo-arabic-400-normal.woff2)}@font-face{font-family:Cairo;font-weight:700;src:url(vendor/fonts/cairo-arabic-700-normal.woff2)}@font-face{font-family:Cairo;font-weight:900;src:url(vendor/fonts/cairo-arabic-900-normal.woff2)}@font-face{font-family:CairoL;font-weight:400;src:url(vendor/fonts/cairo-latin-400-normal.woff2)}@font-face{font-family:CairoL;font-weight:700;src:url(vendor/fonts/cairo-latin-700-normal.woff2)}
  *{box-sizing:border-box}body{margin:0;font:10.5px/1.5 Cairo,CairoL,Tahoma,sans-serif;color:#13203d;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg{page-break-before:always}
  .hd{display:flex;gap:14px;align-items:center;border-bottom:3px solid ${P};padding-bottom:8px;margin-bottom:8px}.hd img{height:52px;border-radius:8px}h1{margin:0;font-size:19px;color:${P};font-weight:900}.sub{font-weight:900;font-size:14px;color:${G}}.sub2{color:#5b6b86;font-size:10px}
  .rules{background:#fbf6e6;border:1px solid #efe1ae;border-radius:8px;padding:5px 10px;margin-bottom:8px}.kg{display:flex;gap:8px;margin:8px 0}.kb{flex:1;border:1px solid #dde5f0;border-radius:10px;padding:6px 10px}.kb span{display:block;color:#5b6b86;font-size:9.5px}.kb b{font-size:15px;color:${P};font-weight:900}
  table{width:100%;border-collapse:collapse}th{background:${P};color:#fff;padding:5px;font-weight:700;text-align:right;font-size:10px}td{padding:4px 5px;border-bottom:1px solid #e6ecf4;vertical-align:top}td.n{white-space:nowrap}tbody tr:nth-child(even) td{background:#f6f9fc}thead{display:table-header-group}tr{page-break-inside:avoid}small{color:#5b6b86}
  </style></head><body>${html}</body></html>`;
}
async function xsPdf(keys) { if (!window.api.pdfHtml) return toast('حدّث البرنامج لتفعيل تقارير PDF'); toast('جارٍ تجهيز التقرير…', 1500); const L = xsLists(); const f = await window.api.pdfHtml(`${keys.length > 1 ? 'البيع المكمّل والترقية - كل القوائم' : L[keys[0]].t} ${TODAY}.pdf`, xsPdfHtml(keys), true); if (f) { toast('حُفظ التقرير'); window.api.showFile(f); } }

/* ---------- الربط مع صفحة العروض ---------- */
const _offHtml = PAGES.offers.html, _offAfter = PAGES.offers.after;
PAGES.offers.html = function () { const m = S.sub.offMain || 'off'; const tabs = `<div class="tabs" style="margin-bottom:14px"><button class="${m === 'off' ? 'on' : ''}" data-sub="offMain" data-v="off">العروض والتقسيم التلقائي</button><button class="${m === 'cs' ? 'on' : ''}" data-sub="offMain" data-v="cs">البيع المكمّل والترقية (Cross-selling / Upselling)</button></div>`; return tabs + (m === 'cs' ? xsPage() : _offHtml.call(this)); };
PAGES.offers.after = function () { if ((S.sub.offMain || 'off') === 'cs') xsAfter(); else if (_offAfter) _offAfter.call(this); };
document.addEventListener('click', e => { const b = e.target.closest('#xsPdfAll,#xsXlAll,[data-xspdf]'); if (!b) return;
  const all = XS_TABS.map(x => x[0]).filter(k => k !== 'ov');
  if (b.id === 'xsPdfAll') xsPdf(all); else if (b.id === 'xsXlAll') exportSheets(`البيع المكمّل والترقية ${TODAY}.xlsx`, xsSheets(all)); else xsPdf([b.dataset.xspdf]); }, true);
document.addEventListener('change', e => { if (e.target.id === 'xsG') { S.sub.xsG = e.target.value; render(); } }, true);

/* ================= تقسيم أصناف العروض: مبيعات حقيقية / وصفتي ← ثم حسب القسم ================= */
const OFF_CATS = [['', 'كل الأقسام', '🗂'], ['med', 'الأدوية', '💊'], ['cos', 'التجميل والإكسسوار', '💄'], ['sup', 'المستلزمات الطبية', '🩺'], ['milk', 'الحليب والسيريلاك', '🍼'], ['dia', 'الحفايض والورقيات', '🧻'], ['oth', 'غير مصنف', '❔']];
const OFF_DAYS = 90;
function offSales() {
  if (S.cache.offSales) return S.cache.offSales;
  const from = addD(S.D.maxD, -(OFF_DAYS - 1)), m = {};
  const add = (id, w, q, v, pr) => { const o = m[id] ||= { rq: 0, rv: 0, rp: 0, wq: 0, wv: 0, wp: 0, rn: 0, wn: 0 }; if (w) { o.wq += q; o.wv += v; o.wp += pr; o.wn++; } else { o.rq += q; o.rv += v; o.rp += pr; o.rn++; } };
  for (const h of S.D.SH) if (h.d >= from) for (const l of h.lines) add(l.p, h.w, l.q, l.tot, l.tot - l.tax - l.cost);
  for (const h of S.D.RH) if (h.d >= from) for (const l of h.lines) add(l.p, h.w, -l.q, -l.tot, -(l.tot - l.tax - l.cost));
  return S.cache.offSales = m;
}
const offCat = r => (typeof dyCat === 'function' ? dyCat(r.p.gname) : 'oth');
// الصنف ضمن «الحقيقية» إذا بيع خارج وصفتي أو له رصيد ولم يُصرف إلا عبر وصفتي؟ لا — الراكد بدون أي بيع يُعتبر حقيقياً
const offInType = (r, t) => { const s = offSales()[r.p.id] || {}; return t === 'was' ? (s.wq || 0) > 0 : (s.rq || 0) > 0 || !((s.wq || 0) > 0); };
const offT = () => S.sub.offT || 'real', offC = () => S.sub.offC || '';
function offBar(all) {
  const t = offT(), c = offC(), inT = all.filter(r => offInType(r, t)), S9 = offSales();
  const cnt = k => inT.filter(r => !k || offCat(r) === k).length;
  const val = k => sum(inT.filter(r => !k || offCat(r) === k), r => { const s = S9[r.p.id] || {}; return t === 'was' ? s.wv || 0 : s.rv || 0; });
  const nT = k => all.filter(r => offInType(r, k)).length;
  return `<div class="off-bar">
    <div class="off-t">${[['real', '🧾 أصناف المبيعات الحقيقية', 'تُباع للعملاء مباشرة'], ['was', '💊 أصناف مبيعات وصفتي', 'تُصرف عبر برنامج وصفتي']].map(([k, n, d]) => `<button data-sub="offT" data-v="${k}" class="${t === k ? 'on' : ''}"><b>${n}</b><span>${fm(nT(k))} صنف — ${d}</span></button>`).join('')}</div>
    <div class="off-c">${OFF_CATS.map(([k, n, ic]) => `<button data-sub="offC" data-v="${k}" class="${c === k ? 'on' : ''}"><i>${ic}</i><span>${n}</span><em>${fm(cnt(k))}</em><small>${fm(val(k), 0)} ر.س</small></button>`).join('')}</div>
    <div class="mut small">الكميات والقيم في الأعمدة الجديدة = آخر ${OFF_DAYS} يوماً من ${t === 'was' ? 'صرف وصفتي' : 'المبيعات الحقيقية (بدون وصفتي)'} بعد خصم المرتجع. ${t === 'was' ? 'أصناف وصفتي تُصرف بوصفة — لا يُروَّج لها للجمهور، والتقسيم هنا للمتابعة والتوفير.' : ''}</div>
  </div>`;
}
(function () {
  const _h = PAGES.offers.html;
  PAGES.offers.html = function () {
    if ((S.sub.offMain || 'off') !== 'off') return _h.call(this);
    const all = offerRows(), t = offT(), c = offC();
    const V = all.filter(r => offInType(r, t) && (!c || offCat(r) === c));
    S.cache.offers = V; let html;
    try { html = _h.call(this); } finally { S.cache.offers = all; }
    const bar = offBar(all), i = html.indexOf('<div class="kpis">');
    return i >= 0 ? html.slice(0, i) + bar + html.slice(i) : bar + html;
  };
  const _ro = RPT.offers;
  RPT.offers = function (cls) {
    const spec = _ro(cls), t = offT(), L = t === 'was' ? 'وصفتي' : 'الحقيقية', k = t === 'was' ? 'w' : 'r';
    const S9 = () => offSales();
    spec.sheet = (spec.sheet || 'العروض') + (t === 'was' ? ' - وصفتي' : ' - حقيقية');
    spec.title = `${spec.title} — ${t === 'was' ? 'أصناف مبيعات وصفتي' : 'أصناف المبيعات الحقيقية'}${offC() ? ' — ' + OFF_CATS.find(x => x[0] === offC())[1] : ''}`;
    const at = spec.cols.findIndex(x => x.h === 'الفئة');
    spec.cols.splice(at + 1, 0, { h: 'التصنيف', k: r => OFF_CATS.find(x => x[0] === offCat(r))[1] },
      { h: `كمية ${L} (${OFF_DAYS} يوم)`, k: r => (S9()[r.p.id] || {})[k + 'q'] || 0, t: 'num' },
      { h: `مبيعات ${L} (${OFF_DAYS} يوم)`, k: r => (S9()[r.p.id] || {})[k + 'v'] || 0, t: 'money' },
      { h: `ربح ${L} بدون ضريبة`, k: r => (S9()[r.p.id] || {})[k + 'p'] || 0, t: 'money' });
    return spec;
  };
})();
