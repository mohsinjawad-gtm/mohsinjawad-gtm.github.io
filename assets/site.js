/* Mohsin Jawad site: XP game layer, hero network, demo run, card glow. No trackers, no network calls. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Storage (per browser; may be unavailable) ---------- */
  const KEY = 'mj-xp-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  let state = Object.assign({ xp: 0, got: [] }, load());

  /* ---------- Levels & achievements ---------- */
  const LEVELS = [[0, 'VISITOR'], [200, 'EXPLORER'], [500, 'BUILDER'], [900, 'GTM PRO']];
  const ACH = {
    'sec-demo': ['Watched the machine', 'Reached the live demo', 100],
    'sec-quests': ['Quest board', 'Found the free workflows', 100],
    'sec-story': ['Backstory', 'Read the level path', 100],
    'sec-work': ['Choose a mode', 'Checked how to work together', 100],
    'sec-faq': ['Curious', 'Opened the questions', 100],
    'sec-end': ['Final screen', 'Made it to the end', 100],
    'demo-run': ['Ran the workflow', 'Watched a lead go through', 150],
    'quest-open': ['Quest accepted', 'Opened a workflow page', 100],
    'contact': ['Player two', 'Clicked a way to get in touch', 100],
    'konami': ['Secret level', 'Typed the classic code', 200],
    'cheat-open': ['Power-up found', 'Opened a cheat sheet', 100],
    'cheat-copy': ['Copy that', 'Copied a line from a cheat sheet', 50],
    'cheat-pdf': ['Saved for later', 'Saved a cheat sheet as PDF', 50],
    'tool-use': ['Mission control', 'Used the cold email launch planner', 100],
  };
  const levelOf = xp => { let i = 0; LEVELS.forEach(([t], j) => { if (xp >= t) i = j; }); return i; };

  /* ---------- HUD ---------- */
  const hudLvl = $('.xp-lvl'), hudFill = $('.xp-fill'), hudNum = $('.xp-num'), trophyCount = $('.trophy .count');
  function renderHud() {
    const i = levelOf(state.xp);
    const [t0] = LEVELS[i], next = LEVELS[i + 1];
    const pct = next ? ((state.xp - t0) / (next[0] - t0)) * 100 : 100;
    if (hudLvl) hudLvl.innerHTML = `LVL ${i + 1} <span class="lname">${LEVELS[i][1]}</span>`;
    if (hudFill) hudFill.style.width = Math.max(4, Math.min(100, pct)) + '%';
    if (hudNum) hudNum.textContent = `${state.xp} XP`;
    if (trophyCount) trophyCount.textContent = `${state.got.length}/${Object.keys(ACH).length}`;
    renderPanel();
  }
  const toasts = $('.toasts');
  function toast(html, ms = 2600) {
    if (!toasts) return;
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html;
    toasts.appendChild(t);
    while (toasts.children.length > 3) toasts.firstElementChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms);
  }
  function levelUp(name) {
    if (reduce) { toast(`<b>LEVEL UP</b> ${name}`); return; }
    const d = document.createElement('div'); d.className = 'lvlup'; d.innerHTML = `<span>LEVEL UP · ${name}</span>`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
  }
  function award(id) {
    if (!ACH[id] || state.got.includes(id)) return;
    const before = levelOf(state.xp);
    state.got.push(id); state.xp += ACH[id][2]; save(state);
    toast(`<b>+${ACH[id][2]} XP</b> ${ACH[id][0]}`);
    const after = levelOf(state.xp);
    if (after > before) setTimeout(() => levelUp(LEVELS[after][1]), 500);
    renderHud();
  }
  window.mjAward = award;

  /* ---------- Achievements panel ---------- */
  const panel = $('.ach-panel'), trophy = $('.trophy');
  function renderPanel() {
    if (!panel) return;
    const ul = $('ul', panel);
    ul.innerHTML = Object.entries(ACH).map(([id, [name, how, xp]]) => {
      const got = state.got.includes(id);
      return `<li class="${got ? 'got' : ''}"><span class="ico">${got ? '★' : '·'}</span><span><b>${name}</b><br>${how} · ${xp} XP</span></li>`;
    }).join('');
  }
  trophy?.addEventListener('click', () => { const o = panel.classList.toggle('open'); trophy.setAttribute('aria-expanded', o); });
  document.addEventListener('click', e => { if (panel?.classList.contains('open') && !panel.contains(e.target) && !trophy.contains(e.target)) { panel.classList.remove('open'); trophy.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') panel?.classList.remove('open'); });
  $('.ach-panel .reset')?.addEventListener('click', () => { state = { xp: 0, got: [] }; save(state); renderHud(); toast('<b>NEW GAME</b> progress reset'); });

  /* ---------- Section XP + level unlocks ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.dataset.xp; if (id) award(id);
    if (e.target.classList.contains('level')) e.target.classList.add('unlocked');
    io.unobserve(e.target);
  }), { threshold: 0.35 });
  $$('[data-xp], .level').forEach(el => io.observe(el));
  $$('a[href^="mailto:"], a[href*="linkedin.com"]').forEach(a => a.addEventListener('click', () => award('contact')));
  if (document.body.dataset.page === 'quest') setTimeout(() => award('quest-open'), 900);

  /* ---------- Konami ---------- */
  const code = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a']; let k = 0;
  document.addEventListener('keydown', e => { k = (e.key === code[k] || e.key.toLowerCase() === code[k]) ? k + 1 : (e.key === code[0] ? 1 : 0); if (k === code.length) { k = 0; award('konami'); } });

  /* ---------- Card glow follows cursor ---------- */
  document.addEventListener('pointermove', e => {
    const c = e.target.closest?.('.card'); if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- Hero network canvas ---------- */
  const cv = $('#net');
  if (cv) {
    const ctx = cv.getContext('2d');
    let W, H, dpr, nodes = [], packets = [], mouse = { x: -9999, y: -9999 }, running = true, raf;
    const small = matchMedia('(max-width: 760px)').matches;
    const N = small ? 26 : 64, LINK = small ? 120 : 160;
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function init() {
      nodes = Array.from({ length: N }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() < .15 ? 3 : 1.6, gold: Math.random() < .08 }));
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      for (const n of nodes) {
        if (!reduce) { n.x += n.vx; n.y += n.vy; if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1; }
      }
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
        if (d < LINK) {
          const mx = (a.x + b.x) / 2 - mouse.x, my = (a.y + b.y) / 2 - mouse.y, near = Math.max(0, 1 - Math.hypot(mx, my) / 220);
          ctx.strokeStyle = `rgba(91,124,255,${(1 - d / LINK) * (.28 + near * .6)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduce && Math.random() < .0009 && packets.length < 14) packets.push({ a, b, t: 0 });
        }
      }
      for (const n of nodes) {
        const near = Math.max(0, 1 - Math.hypot(n.x - mouse.x, n.y - mouse.y) / 200);
        ctx.fillStyle = n.gold ? `rgba(255,201,74,${.6 + near * .4})` : `rgba(190,202,255,${.5 + near * .5})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + near * 2, 0, 7); ctx.fill();
      }
      packets = packets.filter(p => {
        p.t += .018; if (p.t >= 1) return false;
        const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        ctx.fillStyle = '#FFC94A'; ctx.shadowColor = '#FFC94A'; ctx.shadowBlur = 10;
        ctx.fillRect(x - 2, y - 2, 4, 4); ctx.shadowBlur = 0; return true;
      });
      if (running && !reduce) raf = requestAnimationFrame(frame);
    }
    size(); init(); frame();
    addEventListener('resize', () => { size(); init(); if (reduce) frame(); });
    cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (reduce) frame(); }, { passive: true });
    cv.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    const vis = new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting && !document.hidden; if (running && !was && !reduce) raf = requestAnimationFrame(frame); });
    vis.observe(cv);
    document.addEventListener('visibilitychange', () => { const was = running; running = !document.hidden; if (running && !was && !reduce) raf = requestAnimationFrame(frame); });
  }

  /* ---------- Demo ---------- */
  const btn = $('#run');
  if (btn) {
    const steps = [
      'New signal: Northside Dental, Austin (made-up sample)',
      'Apify: found on Google Maps, 4.8 stars from 212 reviews, homepage read',
      'Clay: 3 dentists listed, practice owner identified',
      'Claude: fit 84/100, quoted "implants and same-day crowns"',
      'Good fit? 84 is over 70, so it goes to a rep',
      'Rep review: row added with a draft. Nothing was sent. The rep decides.',
    ];
    const row = ['Northside Dental', '84', 'Same-day crowns usually mean a packed chair schedule. How are new patients booking?', '"implants and same-day crowns"', 'waiting for rep'];
    const nodes = $$('.flow .node'), wires = $$('.flow > .wire'), yes = $('.branch .row:first-child .wire');
    const log = $('#log'), tr = $('#row'), score = $('#score');
    const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    let running = false, pts = 0;
    const pop = (el, txt) => { if (reduce) return; const p = document.createElement('span'); p.className = 'pop'; p.textContent = txt; const r = el.getBoundingClientRect(), b = $('.board').getBoundingClientRect(); p.style.left = (r.left - b.left + r.width / 2 - 20) + 'px'; p.style.top = (r.top - b.top - 6) + 'px'; $('.board').appendChild(p); setTimeout(() => p.remove(), 1200); };
    async function run() {
      if (running) return; running = true; btn.disabled = true; btn.textContent = 'Running…'; pts = 0; score.textContent = 'SCORE 0000';
      nodes.forEach(n => n.classList.remove('active', 'done', 'skipped')); [...wires, yes].forEach(w => w.classList.remove('on'));
      tr.className = 'empty'; tr.innerHTML = '<td>…</td><td>…</td><td>The row fills in when the run finishes.</td><td>…</td><td>…</td>';
      for (let i = 0; i < steps.length; i++) {
        const n = nodes[i]; n.classList.add('active');
        const [h, ...rest] = steps[i].split(':'); log.innerHTML = `<b>${h}:</b>${rest.join(':')}`;
        await wait(800);
        n.classList.remove('active'); n.classList.add('done'); pts += i === 3 ? 840 : 100; score.textContent = 'SCORE ' + String(pts).padStart(4, '0');
        pop(n, i === 3 ? '+84 FIT' : '+100');
        const w = i < 4 ? wires[i] : i === 4 ? yes : null; if (w) { w.classList.add('on'); await wait(420); }
      }
      nodes[6].classList.add('skipped');
      tr.className = 'fill'; tr.innerHTML = row.map((v, i) => `<td${i === 1 ? ' class="fit"' : ''}>${v}</td>`).join('');
      btn.disabled = false; btn.textContent = 'Play again'; running = false;
      award('demo-run');
    }
    btn.addEventListener('click', run);
    const auto = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { auto.disconnect(); setTimeout(run, reduce ? 0 : 500); } }, { threshold: .5 });
    auto.observe($('.board'));
  }

  renderHud();
})();

/* ---------- Cheat sheets: copy + print ---------- */
(() => {
  document.addEventListener('click', async e => {
    const b = e.target.closest('.copy'); if (b) {
      const box = b.parentElement, el = box.querySelector('pre, p');
      try { await navigator.clipboard.writeText(el.innerText); } catch { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); }
      b.textContent = 'COPIED ✓'; b.classList.add('ok'); setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('ok'); }, 1400);
      window.mjAward && window.mjAward('cheat-copy');
    }
    if (e.target.closest('.print')) { window.mjAward && window.mjAward('cheat-pdf'); setTimeout(() => print(), 150); }
  });
  if (document.body.dataset.page === 'cheat') setTimeout(() => window.mjAward && window.mjAward('cheat-open'), 900);
})();
