'use strict';
/* ================= المساعد الذكي للدعم — علامة أعلى الصفحة تفتح محادثة تبحث في دليل البرنامج ================= */
(() => {
  const KB = window.HELP_KB || []; if (!KB.length) return;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // تطبيع عربي للبحث
  const norm = s => String(s || '').toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064Aa-z0-9%]+/g, ' ').trim();
  const STOP = new Set('في من على عن الى اله ايش وش هل كيف كيفيه اين وين كم ماهو ماهي ما هو هي اريد ابي ابغى عايز عاوز طريقه شرح شلون ازاي اعمل افعل استخدم استخدام يعني ايه هذا هذه ذلك البرنامج عند لما اذا او ثم مع كل اي التي الذي اين'.split(/\s+/));
  const strip = h => h.replace(/<[^>]+>/g, ' ');
  KB.forEach(t => { t._t = norm(t.t); t._k = norm(t.k); t._a = norm(strip(t.a)); });
  const toks = s => norm(s).split(' ').filter(w => w.length >= 2 && !STOP.has(w));
  function search(q) {
    const ws = toks(q); if (!ws.length) return [];
    return KB.map(t => {
      let s = 0; for (const w of ws) { if (t._t.includes(w)) s += 6; else if (t._k.includes(w)) s += 4; else if (t._a.includes(w)) s += 1; }
      if (t._t.includes(norm(q))) s += 5;
      return { t, s };
    }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
  }
  const SUGGEST = ['refresh', 'daily', 'closing', 'sfda_update', 'print', 'market', 'credit', 'search'];
  const byId = id => KB.find(t => t.id === id);

  /* ---------- شخصية GHAZL.AI الروبوت العائمة (فوق زر الرئيسية) ---------- */
  const ROBOT_SVG = `<svg class="ghz-svg" viewBox="0 0 100 118" aria-hidden="true">
    <defs>
      <linearGradient id="ghzBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b7bff"/><stop offset=".55" stop-color="#5a7cf0"/><stop offset="1" stop-color="#22c6e0"/></linearGradient>
      <radialGradient id="ghzAura" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6aa8ff" stop-opacity=".55"/><stop offset="1" stop-color="#6aa8ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="ghzEye" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#d7fbff"/><stop offset="1" stop-color="#2ff0ff"/></radialGradient>
    </defs>
    <circle class="ghz-aura" cx="50" cy="56" r="46" fill="url(#ghzAura)"/>
    <ellipse class="ghz-sh" cx="50" cy="112" rx="25" ry="4"/>
    <g class="ghz-body">
      <line class="ghz-ant" x1="50" y1="21" x2="50" y2="9"/>
      <circle class="ghz-ball" cx="50" cy="6.5" r="4"/>
      <rect class="ghz-ear" x="19" y="40" width="5" height="14" rx="2.5"/><rect class="ghz-ear" x="76" y="40" width="5" height="14" rx="2.5"/>
      <g class="ghz-head">
        <rect class="ghz-shell" x="23" y="20" width="54" height="42" rx="15"/>
        <rect class="ghz-face" x="29" y="26" width="42" height="30" rx="11"/>
        <g class="ghz-eyes"><circle cx="41" cy="39" r="4.3" fill="url(#ghzEye)"/><circle cx="59" cy="39" r="4.3" fill="url(#ghzEye)"/></g>
        <path class="ghz-smile" d="M42 47.5q8 5.5 16 0"/>
      </g>
      <rect class="ghz-torso" x="29" y="64" width="42" height="36" rx="13"/>
      <circle class="ghz-core" cx="50" cy="82" r="5.2"/>
      <path class="ghz-arm ghz-armR" d="M30 72q-11 3-12 15"/>
      <path class="ghz-arm ghz-armL" d="M70 72q12 0 13-11"/>
    </g>
  </svg>`;
  function buildRobot() {
    if (document.getElementById('ghazlBot')) return;
    const g = document.createElement('button');
    g.id = 'ghazlBot'; g.type = 'button'; g.setAttribute('aria-label', 'GHAZL.AI — مساعدك الذكي');
    g.innerHTML = `<span class="ghz-tip">👋 اسألني — أو اسحبني لأي مكان</span>${ROBOT_SVG}<span class="ghz-name">GHAZL<i>.AI</i></span>`;
    document.body.appendChild(g);
    // استعادة الموضع المحفوظ
    const KEY = 'pd_ghazl_pos';
    const clamp = (x, y) => { const w = g.offsetWidth || 98, h = g.offsetHeight || 130; return [Math.max(4, Math.min(x, innerWidth - w - 4)), Math.max(4, Math.min(y, innerHeight - h - 4))]; };
    const placeAt = (x, y) => { const [cx, cy] = clamp(x, y); g.style.left = cx + 'px'; g.style.top = cy + 'px'; g.style.right = 'auto'; g.style.bottom = 'auto'; };
    try { const sp = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sp && typeof sp.x === 'number') placeAt(sp.x, sp.y); } catch { /* */ }
    addEventListener('resize', () => { if (g.style.left) { placeAt(parseFloat(g.style.left), parseFloat(g.style.top)); } });
    // سحب لتغيير المكان، أو ضغطة لفتح المحادثة
    g.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; const sx = e.clientX, sy = e.clientY, r = g.getBoundingClientRect(), ox = sx - r.left, oy = sy - r.top; let moved = false;
      try { g.setPointerCapture(e.pointerId); } catch { /* */ }
      const mv = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return; moved = true; g.classList.add('ghz-drag'); placeAt(ev.clientX - ox, ev.clientY - oy); };
      const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.classList.remove('ghz-drag'); if (moved) { const b = g.getBoundingClientRect(); try { localStorage.setItem(KEY, JSON.stringify({ x: b.left, y: b.top })); } catch { /* */ } } else open(); };
      g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up);
    });
    setTimeout(() => g.classList.add('in'), 400);
    // جذب الانتباه بين حين وآخر
    setInterval(() => { if (!panel || panel.hidden) { g.classList.add('wave'); setTimeout(() => g.classList.remove('wave'), 1600); } }, 11000);
    // إخفاء في وضع العرض/الطباعة
    setInterval(() => { const off = !!document.getElementById('tv') || !!document.fullscreenElement; g.classList.toggle('ghz-off', off); }, 800);
  }

  /* ---------- لوحة المحادثة ---------- */
  let panel, body, input, built = false;
  function build() {
    if (built) return; built = true;
    panel = document.createElement('div'); panel.id = 'hlpPanel'; panel.className = 'ai-panel'; panel.hidden = true;
    panel.innerHTML = `
      <div class="ai-head">
        <div class="ai-av"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="4"/><circle class="e" cx="9.2" cy="13" r="1.5"/><circle class="e" cx="14.8" cy="13" r="1.5"/><path d="M12 7V3.8" class="ant"/><circle cx="12" cy="3" r="1.3" class="ant"/></svg><span class="ai-dot"></span></div>
        <div class="ai-id"><b>GHAZL.AI</b><span>مساعدك الذكي • متصل الآن</span></div>
        <button class="ai-x" id="hlpClose" title="إغلاق">✕</button>
      </div>
      <div class="ai-body" id="hlpBody"></div>
      <div class="ai-foot">
        <input id="hlpInput" type="text" placeholder="اكتب سؤالك… مثال: كيف أقفل اليوم؟" autocomplete="off">
        <button id="hlpSend" title="إرسال"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l18-8-8 18-2-7-8-3z"/></svg></button>
      </div>`;
    document.body.appendChild(panel);
    body = panel.querySelector('#hlpBody'); input = panel.querySelector('#hlpInput');
    panel.querySelector('#hlpClose').onclick = close;
    panel.querySelector('#hlpSend').onclick = sendInput;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') sendInput(); });
    body.addEventListener('click', e => {
      const c = e.target.closest('[data-ask]'); if (c) { ask(c.dataset.ask); return; }
      const tp = e.target.closest('[data-topic]'); if (tp) { showTopic(byId(tp.dataset.topic), true); }
    });
    greet();
  }
  const scroll = () => { body.scrollTop = body.scrollHeight; };
  function add(html, who) { const d = document.createElement('div'); d.className = 'ai-msg ' + who; d.innerHTML = who === 'bot' ? `<span class="ai-mav"><svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="4"/><circle class="e" cx="9.2" cy="13" r="1.5"/><circle class="e" cx="14.8" cy="13" r="1.5"/><path d="M12 7V4" class="ant"/></svg></span><div class="ai-bub">${html}</div>` : `<div class="ai-bub">${html}</div>`; body.appendChild(d); scroll(); return d; }
  function chips(list) { return `<div class="ai-chips">${list.map(t => `<button data-topic="${t.id}">${esc(t.t)}</button>`).join('')}</div>`; }
  function typing() { const d = add('<span class="ai-typing"><i></i><i></i><i></i></span>', 'bot'); return d; }
  function botReply(html, delay = 650) { const t = typing(); return new Promise(r => setTimeout(() => { t.querySelector('.ai-bub').innerHTML = html; scroll(); r(); }, delay)); }

  function greet() {
    body.innerHTML = '';
    add(`مرحباً، أنا <b>GHAZL.AI</b> 🤖<br>اسألني عن أي شيء في البرنامج وسأرشدك فوراً. يمكنك البدء بأحد هذه المواضيع:${chips(SUGGEST.map(byId).filter(Boolean))}`, 'bot');
  }
  async function showTopic(t, viaChip) {
    if (!t) return;
    if (viaChip) add(esc(t.t), 'user');
    const rel = KB.filter(x => x.cat === t.cat && x.id !== t.id).slice(0, 3);
    await botReply(`<div class="ai-topic"><div class="ai-tt">${esc(t.t)}</div>${t.a}</div>${rel.length ? `<div class="ai-rel">مواضيع ذات صلة:${chips(rel)}</div>` : ''}`);
  }
  async function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    add(esc(q), 'user'); input.value = '';
    const res = search(q);
    if (!res.length || res[0].s < 4) {
      const picks = (res.slice(0, 2).map(r => r.t)).concat(SUGGEST.map(byId)).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 6);
      await botReply(`لم أجد موضوعاً مطابقاً تماماً لسؤالك 🤔<br>جرّب صياغة أخرى، أو اختر من المواضيع القريبة:${chips(picks)}`);
      return;
    }
    const best = res[0].t, rel = res.slice(1, 4).map(r => r.t);
    await botReply(`إليك ما وجدته 👇<div class="ai-topic"><div class="ai-tt">${esc(best.t)}</div>${best.a}</div>${rel.length ? `<div class="ai-rel">قد يفيدك أيضاً:${chips(rel)}</div>` : ''}`);
  }
  const sendInput = () => { const v = input.value.trim(); if (v) ask(v); };

  function open() { build(); panel.hidden = false; requestAnimationFrame(() => panel.classList.add('on')); setTimeout(() => input && input.focus(), 250); }
  function close() { if (!panel) return; panel.classList.remove('on'); setTimeout(() => panel.hidden = true, 220); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel && !panel.hidden) close(); });

  buildRobot();
})();
