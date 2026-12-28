'use strict';
/* بوابة الجوال لصيدلية السلطان:
   - رمز دخول (PIN) يفكّ تشفير البيانات الخام الكاملة (AES-GCM + PBKDF2، مضغوطة gzip)
   - طبقة توافق window.api تعوّض عن Electron فيعمل كود المكتبي كما هو على الجوال */
window.__MOBILE = true; // علامة الجوال: يوقف رصد تغييرات الأصناف (يتم على المكتبي فقط)
(function () {
  const NOOP = () => { };
  const toastMsg = m => { try { window.toast && window.toast(m); } catch (e) { } };
  const NA = label => { toastMsg((label || 'هذه الميزة') + ' غير متاحة على الجوال'); return null; };

  let _resolve; const UNLOCKED = new Promise(r => { _resolve = r; }); let PAYLOAD = null;

  /* ---------- كود الصيدلية (متعدّد الصيدليات) ----------
     الرابط ?p=كود يحدّد الصيدلية، ويُحفظ في الجهاز ليعمل التطبيق المثبّت لاحقاً بلا باراميتر.
     بلا كود: يُحمّل data.json (صيدلية السلطان الافتراضية) حفاظاً على التوافق. */
  function phCode() {
    try {
      let u = new URLSearchParams(location.search).get('p');
      if (u) { u = u.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''); if (u) { try { localStorage.setItem('sl_ph', u); } catch (e) { } return u; } }
      const s = localStorage.getItem('sl_ph'); if (s) return s;
    } catch (e) { }
    return '';
  }
  function dataURL() { const c = phCode(); return c ? ('data/' + c + '.json') : 'data.json'; }
  window.__phCode = phCode;

  /* ---------- فك التشفير ---------- */
  const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function deriveKey(pin, salt) {
    const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function gunzip(bytes) { if (typeof DecompressionStream === 'undefined') return bytes; const ds = new DecompressionStream('gzip'); const ab = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer(); return new Uint8Array(ab); }
  // توحيد الأرقام: يقبل الرمز سواء كُتب بأرقام إنجليزية (1234) أو عربية (١٢٣٤) أو فارسية (۱۲۳۴)
  const toAscii = s => s.replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x0660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x06F0);
  const toArabic = s => s.replace(/[0-9]/g, d => String.fromCharCode(0x0660 + +d));
  function pinVariants(pin) {
    const t = (pin || '').trim();
    const set = new Set([t, toAscii(t), toArabic(t), toAscii(t).replace(/\s+/g, '')]);
    return [...set].filter(Boolean);
  }
  async function decOne(pin, enc) {
    const key = await deriveKey(pin, b64d(enc.salt));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(enc.iv) }, key, b64d(enc.ct));
    let bytes = new Uint8Array(pt); if (enc.gz) bytes = await gunzip(bytes);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function decrypt(pin, enc) {
    let lastErr;
    for (const cand of pinVariants(pin)) { try { return await decOne(cand, enc); } catch (e) { lastErr = e; } }
    throw lastErr || new Error('decrypt');
  }

  /* ---------- شاشة رمز الدخول ---------- */
  function showPin(err) {
    let ov = document.getElementById('pinOverlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'pinOverlay'; (document.body || document.documentElement).appendChild(ov); }
    ov.innerHTML = `<div class="pin-box"><div class="pin-logo">س</div><h2>صيدلية السلطان</h2><p>أدخل رمز الدخول لعرض بيانات لوحة التحكم</p>
      <input id="pinIn" type="password" inputmode="numeric" autocomplete="off" placeholder="رمز الدخول">
      <button id="pinGo">دخول</button>${err ? `<div class="pin-err">${err}</div>` : ''}
      <div class="pin-foot">البيانات مشفّرة ولا تُفتح إلا برمزك${phCode() ? ` · كود الصيدلية: <b>${phCode()}</b>` : ''}</div></div>`;
    const inp = document.getElementById('pinIn'), go = document.getElementById('pinGo');
    setTimeout(() => inp && inp.focus(), 150);
    const submit = async () => {
      const pin = (inp.value || '').trim(); if (!pin) return; go.disabled = true; go.textContent = 'جارٍ الفتح…';
      try {
        const r = await fetch(dataURL() + '?t=' + Date.now(), { cache: 'no-store' });
        if (r.status === 404) throw { noData: 1 };
        if (!r.ok) throw new Error('fetch');
        const enc = await r.json();
        const p = await decrypt(pin, enc);
        PAYLOAD = p; try { ov.remove(); } catch (e) { } _resolve(p);
      } catch (e) { go.disabled = false; go.textContent = 'دخول'; showPin(e && e.noData ? 'لا توجد بيانات لهذه الصيدلية بعد. تواصل مع المزوّد.' : 'رمز غير صحيح أو تعذّر فتح البيانات'); }
    };
    go.onclick = submit; inp.onkeydown = e => { if (e.key === 'Enter') submit(); };
  }
  const startPin = () => showPin();
  if (document.readyState !== 'loading') startPin(); else document.addEventListener('DOMContentLoaded', startPin);

  /* ---------- طبقة التوافق ---------- */
  const P = async () => PAYLOAD || (await UNLOCKED);
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('st_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('st_' + k, JSON.stringify(v)); } catch (e) { } return true; }
  };
  window.api = {
    getSettings: async () => (await P()).set || {},
    getMarket: async () => (await P()).market || {},
    getLicense: async () => (await P()).lic || { active: true, mode: 'licensed' },
    getContacts: async () => (await P()).contacts || [],
    getSent: async () => (await P()).sent || {},
    getCache: async () => (await P()).raw || null,
    load: async () => { await P(); return { unchanged: true }; },
    storeGet: async (n, d) => { const p = await P(); const S = p.store || {}; const local = LS.get(n, undefined); if (local !== undefined) return local; return Object.prototype.hasOwnProperty.call(S, n) ? S[n] : (d ?? null); },
    storeSet: (n, v) => LS.set(n, v),
    setSettings: v => LS.set('__settings', v), setMarket: v => LS.set('__market', v), setContacts: v => LS.set('__contacts', v), setSent: v => LS.set('__sent', v),
    printHtml: () => NA('الطباعة'), pdfHtml: () => NA('حفظ PDF'), savePdf: () => NA('حفظ PDF'), pdfPaper: () => NA('الطباعة'),
    saveExcel: () => NA('تصدير Excel'), saveHtml: () => NA('الحفظ'), saveImageData: () => NA('حفظ الصورة'), readExcel: () => NA('قراءة Excel'),
    printers: async () => [], wasfatyImport: () => NA('استيراد وصفتي'),
    bkState: async () => ({}), bkNow: () => NA('النسخ الاحتياطي'), bkOpen: NOOP, bkPick: () => NA('النسخ الاحتياطي'), bkRestore: () => NA('الاستعادة'),
    ghUpload: async () => ({ ok: false, error: 'غير متاح على الجوال' }), ghCheck: async () => ({ ok: false, error: 'غير متاح على الجوال' }),
    notify: NOOP, setFullScreen: NOOP, setZoom: NOOP, showFile: NOOP, openFile: NOOP, pickFile: () => NA('اختيار ملف'), pickLogo: () => NA('اختيار شعار'),
    openExternal: u => { try { window.open(u, '_blank'); } catch (e) { } },
    log: NOOP, getLog: async () => '', onGoPage: NOOP, onProgress: NOOP,
    activate: async () => ({ ok: true, state: { active: true, mode: 'licensed' } }), restart: NOOP, updateCheck: async () => ({}), updateApply: NOOP,
    sfdaFetch: () => NA('تحديث أسعار الهيئة'), sfdaDone: NOOP, importMarket: () => NA('استيراد الأسعار'),
    aiAsk: async () => ({ text: 'المساعد الذكي متاح في النسخة المكتبية فقط.' }), waApi: NOOP
  };

  /* ---------- قائمة جانبية منزلقة للجوال + Service Worker ---------- */
  function mobileNav() {
    if (document.getElementById('navToggle')) return;
    const bar = document.getElementById('bar'); if (!bar) return;
    const btn = document.createElement('button'); btn.id = 'navToggle'; btn.setAttribute('aria-label', 'القائمة'); btn.innerHTML = '☰';
    bar.insertBefore(btn, bar.firstChild);
    const app = document.getElementById('app');
    const ov = document.createElement('div'); ov.id = 'navBackdrop'; document.body.appendChild(ov);
    const close = () => app && app.classList.remove('nav-open');
    btn.onclick = () => app && app.classList.toggle('nav-open');
    ov.onclick = close;
    const side = document.getElementById('side'); if (side) side.addEventListener('click', e => { if (e.target.closest('a[data-page],a[data-hub]')) close(); });
  }
  document.addEventListener('DOMContentLoaded', () => { mobileNav(); setTimeout(mobileNav, 1500); });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();
