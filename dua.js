'use strict';
/* ================= رفيق الذكر: شخصية عائمة تعرض فقاعات أذكار وأدعية قصيرة كل عدة دقائق =================
   - صغيرة وفي ركن منطقة المحتوى، قابلة للسحب، والفقاعة تختفي تلقائياً ولا تعترض النقر
   - تُخفى بزر ✕ وتبقى أيقونة صغيرة لإظهارها، والإعدادات (المدة/الإيقاف) من ⚙ */
(() => {
  const L = window.DUA_LIST || []; if (!L.length) return;
  const CAT = { q: ['📖', 'من القرآن'], n: ['🤲', 'دعاء نبوي'], t: ['✨', 'تسبيح'], h: ['💚', 'حمد'], l: ['☝️', 'توحيد'], k: ['🌙', 'تكبير'], s: ['💧', 'استغفار'], p: ['🌹', 'صلاة على النبي ﷺ'], a: ['🌟', 'بأسماء الله الحسنى'], d: ['🤍', 'دعاء'] };
  const KEY = 'pd_dua_v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const st = Object.assign({ hide: false, auto: true, every: 5, pos: null, deck: [], seen: 0 }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };

  const fig = document.createElement('div'); fig.id = 'duaBuddy';
  fig.innerHTML = `<div class="db-bub" id="dbBub" hidden></div>
  <div class="db-ctl"><button data-db="next" title="ذكر آخر">↻</button><button data-db="cfg" title="الإعدادات">⚙</button><button data-db="hide" title="إخفاء">✕</button></div>
  <div class="db-cfg" id="dbCfg" hidden></div>
  <div class="db-fig" title="اضغط لذكر جديد — اسحب لتغيير المكان">
   <span class="db-glow"></span>
   <svg viewBox="0 0 100 122" aria-hidden="true">
    <defs>
     <pattern id="dbShm" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#fff"/><rect width="2.2" height="2.2" fill="#d23b3b"/><rect x="2.5" y="2.5" width="1.6" height="1.6" fill="#e8a0a0"/></pattern>
     <linearGradient id="dbThobe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6f0"/></linearGradient>
     <radialGradient id="dbFace" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f8d7b4"/><stop offset="1" stop-color="#e2b285"/></radialGradient>
    </defs>
    <ellipse class="db-shadow" cx="50" cy="118" rx="26" ry="3.2"/>
    <g class="db-body">
     <path d="M30 52c-5 14-7 28-3 41l11-4c-2-12-2-25 0-36z" fill="url(#dbShm)" stroke="#c9d2de" stroke-width=".6"/>
     <path d="M70 52c5 14 7 28 3 41l-11-4c2-12 2-25 0-36z" fill="url(#dbShm)" stroke="#c9d2de" stroke-width=".6"/>
     <path d="M21 121c0-25 9-40 29-42 20 2 29 17 29 42z" fill="url(#dbThobe)" stroke="#c9d2de" stroke-width=".8"/>
     <path d="M50 80v18" stroke="#c9d2de" stroke-width="1"/><circle cx="50" cy="85" r=".9" fill="#b7c2d2"/><circle cx="50" cy="90" r=".9" fill="#b7c2d2"/>
     <g class="db-head">
      <circle cx="50" cy="52" r="15" fill="url(#dbFace)"/>
      <path d="M35.5 53c0 14 7.5 21 14.5 21s14.5-7 14.5-21c-3.5 5.5-8 7.5-14.5 7.5S39 58.5 35.5 53z" fill="#3a2a20"/>
      <path d="M43.5 60.5c2.2-1.6 4.3-1.8 6.5-.4 2.2-1.4 4.3-1.2 6.5.4-2.5.9-4.4.9-6.5.3-2.1.6-4 .6-6.5-.3z" fill="#2c1f17"/>
      <path class="db-mouth" d="M46 64.2c2.6 1.9 5.4 1.9 8 0" stroke="#f0c8a8" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <g class="db-eyes"><ellipse cx="44.3" cy="51" rx="1.5" ry="1.9" fill="#2a1d15"/><ellipse cx="55.7" cy="51" rx="1.5" ry="1.9" fill="#2a1d15"/></g>
      <path d="M41.5 47.3q2.8-1.6 5.4 0M53.1 47.3q2.8-1.6 5.4 0" stroke="#3a2a20" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      <circle cx="40.5" cy="56" r="1.8" fill="#f2a48a" opacity=".45"/><circle cx="59.5" cy="56" r="1.8" fill="#f2a48a" opacity=".45"/>
      <path d="M33 54c-1-14 6-24 17-24s18 10 17 24l-3.5-1c0-9-5.5-14.5-13.5-14.5S36.5 44 36.5 53z" fill="url(#dbShm)" stroke="#c9d2de" stroke-width=".6"/>
      <path d="M36 41.5q14-9 28 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".75"/>
      <ellipse cx="50" cy="36.6" rx="15.2" ry="3" fill="none" stroke="#1d1d22" stroke-width="2.3"/>
      <ellipse cx="50" cy="40.3" rx="15.8" ry="3.1" fill="none" stroke="#1d1d22" stroke-width="2.3"/>
     </g>
     <g class="db-hands">
      <path d="M27 96c3-5 8-8 13-8" stroke="#eef2f8" stroke-width="7.5" stroke-linecap="round" fill="none"/>
      <path d="M73 96c-3-5-8-8-13-8" stroke="#eef2f8" stroke-width="7.5" stroke-linecap="round" fill="none"/>
      <path d="M38.5 84.5c3.6-2.8 8.4-2.7 10.8.2 1 1.4.6 3.4-1.1 4.2-3.7 1.7-7.9 1.6-10.6-.4-1-.9-.8-3.1.9-4z" fill="url(#dbFace)"/>
      <path d="M61.5 84.5c-3.6-2.8-8.4-2.7-10.8.2-1 1.4-.6 3.4 1.1 4.2 3.7 1.7 7.9 1.6 10.6-.4 1-.9.8-3.1-.9-4z" fill="url(#dbFace)"/>
     </g>
     <g class="db-spark"><path d="M50 74l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/><path class="s2" d="M42 70l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/><path class="s3" d="M58 69l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/></g>
    </g>
   </svg>
  </div>
  <button class="db-pill" id="dbPill" title="إظهار رفيق الذكر">🤲</button>`;
  document.body.appendChild(fig);
  const $b = s => fig.querySelector(s), bub = $b('#dbBub'), cfg = $b('#dbCfg');

  /* ---------- الموضع: ركن منطقة المحتوى بجانب القائمة، أو حيث سحبه المستخدم ---------- */
  const place = () => {
    let r, b;
    if (st.pos) { r = st.pos.r; b = st.pos.b; }
    else { const m = document.getElementById('main'), mr = m ? m.getBoundingClientRect().right : innerWidth; r = Math.max(8, innerWidth - mr + 18); b = 12; }
    r = Math.min(Math.max(4, r), innerWidth - 90); b = Math.min(Math.max(4, b), innerHeight - 110);
    fig.style.right = r + 'px'; fig.style.bottom = b + 'px';
    fig.classList.toggle('bub-left', r > innerWidth / 2);
  };
  addEventListener('resize', place); place();

  /* ---------- اختيار الذكر بدون تكرار حتى تنتهي القائمة ---------- */
  const nextIdx = () => {
    if (!Array.isArray(st.deck) || !st.deck.length || st.deck.some(i => i >= L.length)) { st.deck = [...L.keys()]; for (let i = st.deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [st.deck[i], st.deck[j]] = [st.deck[j], st.deck[i]]; } }
    const i = st.deck.pop(); st.seen = (st.seen || 0) + 1; save(); return i;
  };
  let hideT = 0, nextAt = Date.now() + 25000;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(manual) {
    if (st.hide) return;
    const [c, t] = L[nextIdx()], cat = CAT[c] || CAT.d, words = t.split(' ');
    const dur = Math.min(16000, 6500 + words.length * 550);
    bub.innerHTML = `<div class="db-h"><span>${cat[0]} ${cat[1]}</span><button data-db="close" title="إغلاق">✕</button></div>
      <div class="db-t ${c === 'q' ? 'q' : ''}">${words.map((w, i) => `<span style="animation-delay:${(i * 70) + 150}ms">${esc(w)}</span>`).join(' ')}</div>
      <div class="db-bar"><i style="animation-duration:${dur}ms"></i></div>`;
    bub.hidden = false; bub.classList.remove('out'); void bub.offsetWidth; bub.classList.add('in');
    fig.classList.add('talk');
    clearTimeout(hideT); hideT = setTimeout(close, dur);
    nextAt = Date.now() + (+st.every || 5) * 60000;
    void manual;
  }
  function close() {
    clearTimeout(hideT); if (bub.hidden) return;
    bub.classList.remove('in'); bub.classList.add('out'); fig.classList.remove('talk');
    setTimeout(() => { if (bub.classList.contains('out')) { bub.hidden = true; bub.classList.remove('out'); } }, 450);
  }
  // إبقاء الفقاعة ظاهرة أثناء مرور الماوس عليها
  // (الفقاعة لا تعترض النقر على البيانات تحتها؛ مرور الماوس على الشخصية يُبقيها ظاهرة)
  fig.addEventListener('mouseenter', () => { if (!bub.hidden) { clearTimeout(hideT); bub.classList.add('hold'); } });
  fig.addEventListener('mouseleave', () => { if (bub.classList.contains('hold')) { bub.classList.remove('hold'); clearTimeout(hideT); hideT = setTimeout(close, 3000); } });

  /* ---------- الإعدادات ---------- */
  const drawCfg = () => {
    cfg.innerHTML = `<b>رفيق الذكر</b>
      <label class="db-sw"><input type="checkbox" id="dbAuto" ${st.auto ? 'checked' : ''}><span>إظهار الأذكار تلقائياً</span></label>
      <div class="db-lbl">كل</div><div class="db-chips">${[2, 3, 5, 10, 15, 30, 60].map(m => `<button data-every="${m}" class="${+st.every === m ? 'on' : ''}">${m} د</button>`).join('')}</div>
      <div class="db-row"><button data-db="reset">↺ المكان الافتراضي</button><button data-db="hide">إخفاء الشخصية</button></div>
      <div class="db-note">${L.length} ذكراً ودعاءً قصيراً — عُرض منها ${st.seen || 0}</div>`;
  };
  const apply = () => {
    fig.classList.toggle('hidden', !!st.hide);
    if (st.hide) { close(); cfg.hidden = true; }
  };

  fig.addEventListener('click', e => {
    const b = e.target.closest('[data-db],[data-every]'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.every) { st.every = +b.dataset.every; nextAt = Date.now() + st.every * 60000; save(); drawCfg(); return; }
    const a = b.dataset.db;
    if (a === 'next') show(true);
    else if (a === 'close') close();
    else if (a === 'cfg') { drawCfg(); cfg.hidden = !cfg.hidden; }
    else if (a === 'hide') { st.hide = true; save(); apply(); }
    else if (a === 'reset') { st.pos = null; save(); place(); }
  });
  fig.addEventListener('change', e => { if (e.target.id === 'dbAuto') { st.auto = e.target.checked; save(); if (st.auto) nextAt = Date.now() + (+st.every || 5) * 60000; } });
  $b('#dbPill').onclick = () => { st.hide = false; save(); apply(); setTimeout(() => show(true), 400); };
  document.addEventListener('click', e => { if (!cfg.hidden && !fig.contains(e.target)) cfg.hidden = true; });

  /* ---------- السحب أو الضغط ---------- */
  const fg = $b('.db-fig');
  fg.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const r0 = parseFloat(fig.style.right), b0 = parseFloat(fig.style.bottom), x0 = e.clientX, y0 = e.clientY; let moved = false;
    fg.setPointerCapture(e.pointerId);
    const mv = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; fig.classList.add('drag'); st.pos = { r: r0 - dx, b: b0 - dy }; place(); };
    const up = () => { fg.removeEventListener('pointermove', mv); fg.removeEventListener('pointerup', up); fig.classList.remove('drag'); if (moved) save(); else { fig.classList.remove('tap'); void fig.offsetWidth; fig.classList.add('tap'); show(true); } };
    fg.addEventListener('pointermove', mv); fg.addEventListener('pointerup', up);
  });

  /* ---------- المؤقت: لا يظهر فوق نافذة مفتوحة أو أثناء الكتابة ---------- */
  setInterval(() => {
    const busy = document.getElementById('modal')?.classList.contains('on') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || document.hidden;
    const off = !!document.getElementById('tv') || !!document.fullscreenElement;
    fig.classList.toggle('off', off);
    if (st.hide || !st.auto || off) return;
    if (Date.now() >= nextAt) { if (busy) { nextAt = Date.now() + 20000; return; } show(false); }
  }, 1000);
  setTimeout(() => fig.classList.add('ready'), 600);
  apply();
})();
