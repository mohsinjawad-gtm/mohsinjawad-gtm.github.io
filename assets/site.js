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
    'pip-chat': ['Polly want a lead?', 'Got a tip from Pip the parrot', 50],
    'stack-built': ['Stack unlocked', 'Built a stack in the stack builder', 150],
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
          ctx.strokeStyle = `rgba(23,20,15,${(1 - d / LINK) * (.22 + near * .5)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduce && Math.random() < .0009 && packets.length < 14) packets.push({ a, b, t: 0 });
        }
      }
      for (const n of nodes) {
        const near = Math.max(0, 1 - Math.hypot(n.x - mouse.x, n.y - mouse.y) / 200);
        ctx.fillStyle = n.gold ? `rgba(229,57,43,${.75 + near * .25})` : `rgba(23,20,15,${.45 + near * .5})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + near * 2, 0, 7); ctx.fill();
      }
      packets = packets.filter(p => {
        p.t += .018; if (p.t >= 1) return false;
        const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        ctx.fillStyle = '#E5392B'; ctx.shadowColor = '#E5392B'; ctx.shadowBlur = 0;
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

  /* ---------- Demo: three workflow runs that slide in one after another ---------- */
  const runsEl = $('.runs');
  if (runsEl) {
    const RUNS = [
      { pick: 0, steps: [
        [0, 'New signal: Northside Dental, Austin (made-up sample)', '+100'],
        [1, 'Apify: found on Google Maps, 4.8 stars from 212 reviews, homepage read', '+100'],
        [2, 'Clay: 3 dentists listed, practice owner identified', '+100'],
        [3, 'Claude: fit 84/100, quoted "implants and same-day crowns"', '+84 FIT', 840],
        [4, 'Good fit? 84 is over 70, so it goes to a rep', '+100'],
        [5, 'Rep review: row added with a draft. Nothing was sent. The rep decides.', '+100'],
      ] },
      { pick: 0, steps: [
        [0, 'Every 15 min: checking your calendar (made-up sample)', '+100'],
        [1, 'Google Calendar: "Intro call" at 2:30 PM, 1 guest from outside your company', '+100'],
        [2, 'Outside only: teammates and personal emails skipped, so no brief for internal calls', '+100'],
        [3, 'Read site: homepage and /about page read, 2 sources', '+100'],
        [4, 'Claude: brief written, every fact tagged with its source, guesses marked as guesses', '+2 SOURCES', 620],
        [5, 'Slack DM: brief landed 58 minutes before the call. Nothing was sent to the prospect.', '+100'],
      ] },
      { pick: 0, steps: [
        [0, 'Gmail: new reply from Priya at Fernway Labs (made-up sample)', '+100'],
        [1, 'Claude: labelled "interested", 92% sure. She asks if it works with HubSpot', '+92% SURE', 920],
        [2, 'Sheet: logged with a summary and the next step', '+100'],
        [3, 'Hot? Interested and referral replies get a draft and a Slack ping', '+100'],
        [4, 'Gmail draft: answer saved in her thread. Nothing was sent. You read it and hit send.', '+100'],
      ] },
    ];
    const HOLD = 6000, SLIDE = 750;
    const view = $('.runs-view', runsEl), track = $('.runs-track', runsEl), slides = $$('.run', runsEl), dots = $$('.rdot', runsEl);
    const now = $('.runs-now', runsEl), pauseBtn = $('.pause', runsEl);
    const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    let cur = 0, token = 0, busy = false, userPaused = false, hovering = false, visible = false, started = false, timer = 0;
    runsEl.style.setProperty('--next', HOLD + 'ms');

    const parts = sl => {
      const flow = $('.flow', sl);
      return { nodes: $$('.node', flow), top: $$(':scope > .node', flow).length, wires: $$(':scope > .wire', flow), bwires: $$('.branch .wire', flow),
        log: $('.log', sl), score: $('.score', sl), btn: $('.play', sl), result: $('.result', sl), board: $('.board', sl) };
    };
    const pop = (board, el, txt) => { if (reduce) return; const p = document.createElement('span'); p.className = 'pop'; p.textContent = txt; const r = el.getBoundingClientRect(), b = board.getBoundingClientRect(); p.style.left = (r.left - b.left + r.width / 2 - 20) + 'px'; p.style.top = (r.top - b.top - 6) + 'px'; board.appendChild(p); setTimeout(() => p.remove(), 1200); };
    const reset = i => {
      const q = parts(slides[i]);
      q.nodes.forEach(n => n.classList.remove('active', 'done', 'skipped')); [...q.wires, ...q.bwires].forEach(w => w.classList.remove('on'));
      q.score.textContent = 'SCORE 0000'; q.result.classList.remove('fill'); q.result.classList.add('pending');
      q.btn.disabled = false; q.btn.textContent = 'Play'; q.log.innerHTML = 'Press <b>Play</b> to watch it run.';
    };
    const fit = () => { view.style.height = slides[cur].offsetHeight + 'px'; };
    const blocked = () => userPaused || hovering || !visible || document.hidden;

    async function run(i) {
      const my = ++token; busy = true; clearTimeout(timer); dots.forEach(d => d.classList.remove('timing'));
      reset(i); const q = parts(slides[i]), R = RUNS[i]; let pts = 0;
      q.btn.disabled = true; q.btn.textContent = 'Running…'; fit();
      for (const [n, text, label, add] of R.steps) {
        const node = q.nodes[n]; node.classList.add('active');
        const [h, ...rest] = text.split(':'); q.log.innerHTML = `<b>${h}:</b>${rest.join(':')}`;
        await wait(800); if (my !== token) return;
        node.classList.remove('active'); node.classList.add('done'); pts += add || 100; q.score.textContent = 'SCORE ' + String(pts).padStart(4, '0');
        pop(q.board, node, label);
        const w = n < q.top - 1 ? q.wires[n] : n === q.top - 1 ? q.bwires[R.pick] : null;
        if (w) { w.classList.add('on'); await wait(420); if (my !== token) return; }
      }
      q.nodes.slice(q.top).forEach((n, k) => { if (k !== R.pick) n.classList.add('skipped'); });
      q.result.classList.remove('pending'); q.result.classList.add('fill');
      q.btn.disabled = false; q.btn.textContent = 'Play again'; busy = false; fit();
      award('demo-run');
      if (!reduce) countdown(my);
    }
    // After a run, give people time to read the result, then slide to the next one.
    function countdown(my) {
      const d = dots[(cur + 1) % slides.length]; let left = HOLD, last = performance.now();
      d.classList.add('timing'); runsEl.classList.toggle('paused', blocked());
      const tick = () => {
        if (my !== token) return;
        const t = performance.now(), off = blocked(); runsEl.classList.toggle('paused', off);
        if (!off) left -= t - last; last = t;
        if (left <= 0) { go(cur + 1, true); return; }
        timer = setTimeout(tick, 100);
      };
      timer = setTimeout(tick, 100);
    }
    function go(n, andRun) {
      token++; clearTimeout(timer); busy = false;
      cur = (n + slides.length) % slides.length;
      track.style.transform = `translateX(${-100 * cur}%)`;
      slides.forEach((sl, k) => { const on = k === cur; if (on) { sl.removeAttribute('aria-hidden'); sl.inert = false; } else { sl.setAttribute('aria-hidden', 'true'); sl.inert = true; } });
      dots.forEach((d, k) => { d.setAttribute('aria-selected', k === cur ? 'true' : 'false'); d.classList.remove('timing'); });
      now.innerHTML = `<b>RUN ${cur + 1}/${slides.length}</b> <span>${$('.rdot[aria-selected="true"]', runsEl).getAttribute('aria-label').replace(/^Run \d+: /, '')}</span>`;
      reset(cur); fit();
      if (andRun) { const my = token; setTimeout(() => { if (my === token) run(cur); }, reduce ? 0 : SLIDE); }
    }

    slides.forEach((sl, k) => { $('.play', sl).addEventListener('click', () => { if (k === cur && !busy) run(k); }); if (k) sl.inert = true; });
    $('.prev', runsEl).addEventListener('click', () => go(cur - 1, true));
    $('.next', runsEl).addEventListener('click', () => go(cur + 1, true));
    dots.forEach((d, k) => d.addEventListener('click', () => { if (k !== cur) go(k, true); }));
    pauseBtn.addEventListener('click', () => { userPaused = !userPaused; pauseBtn.setAttribute('aria-pressed', userPaused); pauseBtn.textContent = userPaused ? 'Auto-play' : 'Pause'; });
    runsEl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovering = true; });
    runsEl.addEventListener('pointerleave', () => { hovering = false; });
    runsEl.addEventListener('focusin', () => { hovering = true; });
    runsEl.addEventListener('focusout', e => { if (!runsEl.contains(e.relatedTarget)) hovering = false; });
    let sx = null;
    view.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') sx = [e.clientX, e.clientY]; });
    view.addEventListener('pointerup', e => { if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1), true); });
    addEventListener('resize', fit);
    slides.forEach((_, k) => reset(k)); fit();
    if (reduce) { userPaused = true; pauseBtn.hidden = true; }
    new IntersectionObserver(es => {
      visible = es.some(e => e.isIntersecting);
      if (visible && !started) { started = true; setTimeout(() => run(cur), reduce ? 0 : 500); }
    }, { threshold: .1 }).observe(view);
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

/* ---------- Pip the parrot: a guide with page-specific tips ---------- */
/* Header: FREE? loot box and current-page highlight */
(() => {
  const hud = document.querySelector('.hud'); if (!hud) return;
  const btn = hud.querySelector('.free-btn'), box = hud.querySelector('#freebox'), path = location.pathname;
  const story = hud.querySelector('.story-link');
  if (story && path.startsWith('/story/')) story.setAttribute('aria-current', 'page');
  if (btn && /^\/(tools|workflows|cheatsheets)\//.test(path)) btn.classList.add('here');
  if (!btn || !box) return;
  const set = open => { box.hidden = !open; btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(box.hidden); if (!box.hidden) window.mjAward && window.mjAward('quest-open'); });
  document.addEventListener('click', e => { if (!box.hidden && !box.contains(e.target)) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { set(false); btn.focus(); } });
})();
(() => {
  const OFF = 'mj-pip-off', SEEN = 'mj-pip-seen';
  // "Hide Pip" lasts for this visit only (sessionStorage). Clear the old permanent flag so earlier hides expire.
  try { localStorage.removeItem(OFF); } catch {}
  let off = false; try { off = !!sessionStorage.getItem(OFF); } catch {}
  document.querySelector('.ach-panel .reset')?.addEventListener('click', () => { try { sessionStorage.removeItem(OFF); } catch {} });
  if (off) return;
  const page = document.body.dataset.page || '', path = location.pathname;
  const TIPS = {
    home: ['Squawk! I\'m <b>Pip</b>. Click me any time for a tip while you look around.',
      'Double-click me and I\'ll fly a lap. Squawk!',
      'Want to talk to Mohsin? Press <b>✉ Email Mohsin</b> and I\'ll carry your message.',
      'Hit <b>Press start</b> on the demo to watch one lead go through a whole workflow.',
      'Everything here is free. No email gate. I checked.',
      'New: build your outbound stack in 4 questions with the <a href="/tools/stack-builder/">stack builder</a>.',
      'Planning cold email? The <a href="/tools/cold-email-planner/">launch planner</a> tells you how many inboxes you need.'],
    quest: ['First run? Set it to 5 rows, check the sheet, then go bigger.',
      'Every workflow here drafts. A human sends. That\'s the rule.',
      'Stuck on setup? The steps on the left are in order. Do them top to bottom.'],
    cheat: ['Copy a line, then swap the <span class="ph">{yellow bits}</span> for real details.',
      '<b>Save as PDF</b> keeps this on your desk for later.',
      'One specific line beats three clever ones. Squawk.'],
    hub: ['Pick the one that solves this week\'s problem. Skip the rest for now.',
      'Each page has a copy button or a download. Take what you need.'],
    planner: ['Send cold email from a separate domain. Keep your main one safe.',
      'Fewer emails per inbox beats a lot from one inbox.',
      'Changed a DNS record? It can take an hour to show here. Grab a coffee.'],
    stack: ['Answer honestly. A small stack you use beats a big one you don\'t.',
      'Free plans are great for testing. Pay when it\'s working.',
      'Tool names are links to their own sites. Prices change, so check there.'],
  };
  const key = path.includes('stack-builder') ? 'stack' : path.includes('cold-email-planner') ? 'planner' : (TIPS[page] ? page : 'hub');
  const tips = TIPS[key];

  const wrap = document.createElement('div');
  wrap.className = 'pip mini';
  wrap.innerHTML = `
<div class="pip-bubble" role="status" hidden><span class="pip-text"></span><div class="pip-stats"><span class="ps-l"></span><span class="ps-bar"><i></i></span><span class="ps-x"></span></div><div class="pip-actions"><button class="pip-mail" type="button">✉ EMAIL MOHSIN</button><button class="pip-next" type="button">NEXT TIP</button><button class="pip-next pip-flybtn" type="button">FLY!</button><button class="pip-achv" type="button">ACHIEVEMENTS</button><button class="pip-hide" type="button">Hide Pip</button></div><button class="pip-x" type="button" aria-label="Close tip">×</button></div>
<span class="pip-perchbar" aria-hidden="true"></span>
<button class="pip-bird" type="button" aria-label="Pip the parrot. Click for a tip.">
<svg viewBox="0 0 120 140" aria-hidden="true">
  <defs><pattern id="pipdots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#17140F" opacity=".35"/></pattern></defs>
  <g class="pip-body" stroke="#17140F" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <g class="pip-wing-back"><path d="M62 70 C60 44 72 24 94 14 C92 26 92 34 86 42 C94 42 98 46 96 52 C88 56 80 60 72 74 Z" fill="#0F6B3C"/></g>
    <g class="pip-tail">
      <path d="M76 98 C84 118 86 136 81 158 L90 158 C95 134 93 116 87 96 Z" fill="#2F6FE4"/>
      <path d="M85 95 C96 113 101 131 100 152 L108 150 C108 128 101 109 93 92 Z" fill="#E5392B"/>
      <path d="M78 104 C82 120 83 136 81 150 L84 150 C87 134 85 118 82 104 Z" fill="url(#pipdots)" stroke="none"/>
    </g>
    <path d="M40 70 C34 92 46 112 66 114 C86 114 96 98 92 80 C88 62 70 54 56 56 C48 58 42 63 40 70 Z" fill="#22A35A"/>
    <path d="M45 78 C44 96 53 107 63 109 C57 100 54 90 55 77 Z" fill="#8BD86E" stroke="none"/>
    <path class="pip-feet" d="M52 110 C52 116 56 119 61 118 M64 111 C64 117 68 120 73 119" fill="none" stroke="#5E574A" stroke-width="4.2"/>
    <g class="pip-wing">
      <path d="M64 64 C86 64 98 84 93 108 C83 103 72 93 64 79 Z" fill="#16804A"/>
      <path d="M64 64 C86 64 98 84 93 108 C83 103 72 93 64 79 Z" fill="url(#pipdots)" stroke="none"/>
      <path d="M72 80 C78 86 84 94 88 102 M70 72 C78 76 86 84 91 94" fill="none" stroke-width="1.8"/>
    </g>
    <g class="pip-wing-open">
      <path d="M64 70 C64 42 80 20 108 10 C104 24 104 32 96 42 C106 42 110 48 107 55 C97 58 88 62 80 76 Z" fill="#16804A"/>
      <path d="M64 70 C64 42 80 20 108 10 C104 24 104 32 96 42 C106 42 110 48 107 55 C97 58 88 62 80 76 Z" fill="url(#pipdots)" stroke="none"/>
      <path d="M74 56 C82 44 92 34 102 26 M78 64 C88 56 96 52 104 50" fill="none" stroke-width="1.8"/>
    </g>
    <g class="pip-head">
      <path d="M44 25 C44 14 49 8 55 8 C51 12 50 17 51 23 Z" fill="#E5392B"/>
      <path d="M48 26 C51 15 59 11 65 15 C59 17 55 21 55 27 Z" fill="#E5392B"/>
      <circle cx="43" cy="42" r="20" fill="#E5392B"/>
      <path d="M30 52 C36 60 50 62 58 56" fill="none" stroke="#17140F" stroke-width="1.6" opacity=".5"/>
      <ellipse cx="38" cy="38" rx="7" ry="7.5" fill="#FFF4D6"/>
      <g class="pip-pupil"><circle cx="37" cy="38.4" r="3.1" fill="#17140F" stroke="none"/><circle cx="35.9" cy="37.2" r="1" fill="#fff" stroke="none"/></g>
      <ellipse cx="46" cy="50" rx="4.5" ry="3" fill="#FF9BB0" stroke="none" opacity=".8"/>
      <ellipse class="pip-lid" cx="38" cy="38" rx="7" ry="7.5" fill="#E5392B"/>
      <g class="pip-jaw"><path d="M23 47 C16 48 14 53 18 56 C23 55 27 52 27 48 Z" fill="#D8CBA8"/></g>
      <path d="M25 35 C14 35 7 44 10 55 C12 50 16 47 23 47 C25 44 27 40 25 35 Z" fill="#FFF4D6"/>
      <g class="pip-letter" transform="rotate(-12 10 60)"><rect x="-4" y="52" width="24" height="16" fill="#fff"/><path d="M-4 53 L8 61 L20 53" fill="none" stroke-width="1.6"/><circle cx="8" cy="64" r="2" fill="#E5392B" stroke="none"/></g>
    </g>
  </g>
</svg></button>`;
  document.body.appendChild(wrap);

  const bubble = wrap.querySelector('.pip-bubble'), text = wrap.querySelector('.pip-text');
  let i = 0, hideTimer, talkTimer, chatted = false;
  function say(n, user) {
    i = (n + tips.length) % tips.length;
    text.innerHTML = tips[i];
    const q = sel => document.querySelector(sel);
    wrap.querySelector('.ps-l').textContent = `${(q('.xp-lvl')?.textContent || 'LVL 1').trim()} · ★ ${q('.trophy .count')?.textContent || '0/16'}`;
    wrap.querySelector('.ps-x').textContent = q('.xp-num')?.textContent || '';
    wrap.querySelector('.ps-bar i').style.width = q('.xp-fill')?.style.width || '0';
    bubble.hidden = false; if (typeof chirpEl !== 'undefined') chirpEl.hidden = true;
    bubble.style.translate = '0 0';
    const br = bubble.getBoundingClientRect();
    const shift = br.left < 8 ? 8 - br.left : br.right > innerWidth - 8 ? innerWidth - 8 - br.right : 0;
    if (shift) bubble.style.translate = `${shift}px 0`;
    bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = '';
    wrap.classList.add('talk', 'flap'); clearTimeout(talkTimer);
    talkTimer = setTimeout(() => wrap.classList.remove('talk', 'flap'), 1300);
    clearTimeout(hideTimer);
    if (!user) hideTimer = setTimeout(() => { if (!bubble.matches(':hover')) bubble.hidden = true; }, 9000);
    if (user && !chatted) { chatted = true; window.mjAward && window.mjAward('pip-chat'); }
  }
  wrap.querySelector('.pip-bird').addEventListener('click', () => bubble.hidden ? say(i, true) : say(i + 1, true));
  wrap.querySelector('.pip-next').addEventListener('click', () => say(i + 1, true));
  wrap.querySelector('.pip-achv').addEventListener('click', e => { e.stopPropagation(); document.querySelector('.trophy')?.click(); });
  wrap.querySelector('.pip-hide').addEventListener('click', () => { try { sessionStorage.setItem(OFF, '1'); } catch {} wrap.remove(); });
  wrap.querySelector('.pip-x').addEventListener('click', () => { bubble.hidden = true; clearTimeout(hideTimer); });

  /* ---------- Chirps: short sales advice and squawks ---------- */
  const SQUAWK = ['Squawk!', 'Quaak quaak!', 'Squawk! Nice scroll.', 'Quaak!'];
  const ADVICE = [
    'Quaak! Research first, pitch second.',
    'One email, one ask.',
    'Squawk! Lead with their problem, not your product.',
    'Short emails get read.',
    'Follow up. Silence isn\'t a no.',
    'Quaak! Write like you talk.',
    'Ask a question, then listen.',
    'Personalize the first line, not the whole email.',
    'Squawk! Clean data beats more data.',
    'Book the next step before you hang up.',
    'Warm up new inboxes before you send.',
    'Quaak quaak! Check SPF, DKIM and DMARC first.',
    'A person should read it before it\'s sent.',
    'Squawk! Pipeline is a daily habit.',
  ];
  const chirpEl = document.createElement('button');
  chirpEl.type = 'button'; chirpEl.className = 'pip-chirp'; chirpEl.hidden = true; chirpEl.tabIndex = -1; chirpEl.setAttribute('aria-hidden', 'true');
  wrap.appendChild(chirpEl);
  let chirpT, adv = Math.floor(Math.random() * ADVICE.length);
  function chirp(msg, ms = 4600) {
    if (!wrap.isConnected || !bubble.hidden || wrap.classList.contains('travel') || document.hidden) return;
    if (document.querySelector('#freebox:not([hidden])')) return;
    chirpEl.textContent = msg; chirpEl.hidden = false;
    chirpEl.style.animation = 'none'; void chirpEl.offsetWidth; chirpEl.style.animation = '';
    wrap.classList.add('talk'); clearTimeout(talkTimer); talkTimer = setTimeout(() => wrap.classList.remove('talk'), 1100);
    clearTimeout(chirpT); chirpT = setTimeout(() => { chirpEl.hidden = true; }, ms);
  }
  chirpEl.addEventListener('click', () => { chirpEl.hidden = true; say(i, true); });
  (function chatter(first) {
    setTimeout(() => { chirp(first ? 'Quaak quaak! Click me for tips.' : ADVICE[adv++ % ADVICE.length]); chatter(false); },
      first ? (innerWidth <= 760 ? 9000 : 5000) : (innerWidth <= 760 ? 34000 : 20000) + Math.random() * 12000);
  })(true);

  /* ---------- Flight, celebrations, eye tracking ---------- */
  const bird = wrap.querySelector('.pip-bird'), pupil = wrap.querySelector('.pip-pupil');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false;
  function puff() {
    const r = bird.getBoundingClientRect(), cols = ['#22A35A', '#E5392B', '#2F6FE4', '#FFD21F'];
    for (let k = 0; k < 5; k++) {
      const f = document.createElement('span'); f.className = 'pip-feather';
      f.style.left = (r.left + r.width * (.35 + Math.random() * .4)) + 'px'; f.style.top = (r.top + r.height * .5) + 'px';
      f.style.background = cols[k % 4]; f.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); f.style.setProperty('--rot', (Math.random() * 540 - 270) + 'deg');
      document.body.appendChild(f); setTimeout(() => f.remove(), 1300);
    }
  }
  function fly() {
    if (busy || still || !bird.animate) return; busy = true;
    bubble.hidden = true; wrap.classList.add('flying');
    const r0 = bird.getBoundingClientRect(), dir = r0.left > innerWidth / 2 ? -1 : 1, down = wrap.classList.contains('mini') ? 1 : -1;
    const dx = Math.min(innerWidth * .55, 720) * dir, dy = Math.min(innerHeight * .42, 360) * down;
    const out = dir > 0 ? -1 : 1;   // Pip faces left; flip to face the way he flies
    const t = (x, y, sx, r) => `translate(${x}px, ${y}px) scaleX(${sx}) rotate(${r}deg)`;
    const a = bird.animate([
      { transform: t(0, 0, 1, 0) },
      { transform: t(dx * .06, -40, out, -10), offset: .08 },
      { transform: t(dx * .5, dy * 1.05, out, -6), offset: .4 },
      { transform: t(dx, dy * .7, out, 4), offset: .52 },
      { transform: t(dx * 1.04, dy * .78, -out, -4), offset: .58 },
      { transform: t(dx * .45, dy * .95, -out, -6), offset: .8 },
      { transform: t(dx * .04, -36, -out, 6), offset: .94 },
      { transform: t(0, 0, 1, 0) },
    ], { duration: 4400, easing: 'cubic-bezier(.45,.05,.4,1)' });
    a.onfinish = () => { wrap.classList.remove('flying'); busy = false; puff(); wrap.classList.add('flap'); setTimeout(() => wrap.classList.remove('flap'), 700); };
  }
  function loop() {
    if (busy || still || !bird.animate) return; busy = true;
    wrap.classList.add('flying');
    const a = bird.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: 'translate(0,-70px) rotate(-120deg)', offset: .35 },
      { transform: 'translate(-30px,-110px) rotate(-240deg)', offset: .65 },
      { transform: 'translate(0,0) rotate(-360deg)' },
    ], { duration: 1300, easing: 'cubic-bezier(.5,0,.4,1)' });
    a.onfinish = () => { wrap.classList.remove('flying'); busy = false; puff(); };
  }
  const MAIL = 'mailto:mohsin.salespro@gmail.com?subject=Hi%20Mohsin%20(via%20Pip)';
  function openMail() { const l = document.createElement('a'); l.href = MAIL; document.body.appendChild(l); l.click(); l.remove(); }
  wrap.querySelector('.pip-mail').addEventListener('click', () => {
    window.mjAward && window.mjAward('contact');
    if (still || !bird.animate) { openMail(); return; }
    bird.getAnimations().forEach(x => x.cancel()); wrap.classList.remove('flying');
    busy = true; bubble.hidden = true; wrap.classList.add('mail', 'flying');
    const go = bird.animate([
      { transform: 'translate(0,0) scaleX(1)' },
      { transform: 'translate(20px,-40px) scaleX(-1) rotate(-12deg)', offset: .2 },
      { transform: `translate(${Math.min(innerWidth * .7, 900)}px, ${-innerHeight}px) scaleX(-1) rotate(-20deg)` },
    ], { duration: 1100, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
    go.onfinish = () => {
      openMail();
      setTimeout(() => {
        wrap.classList.remove('mail');
        const back = bird.animate([
          { transform: `translate(${-160}px, ${-innerHeight * .6}px) scaleX(-1) rotate(10deg)` },
          { transform: 'translate(0,-30px) scaleX(-1) rotate(4deg)', offset: .8 },
          { transform: 'translate(0,0) scaleX(1)' },
        ], { duration: 1300, easing: 'cubic-bezier(.2,.6,.3,1)' });
        go.cancel();
        back.onfinish = () => { wrap.classList.remove('flying'); busy = false; puff(); };
      }, 1400);
    };
  });
  bird.addEventListener('dblclick', e => { e.preventDefault(); fly(); });
  wrap.querySelector('.pip-flybtn').addEventListener('click', fly);
  // Celebrate every achievement toast with a loop-the-loop
  const toasts = document.querySelector('.toasts');
  if (toasts) new MutationObserver(m => { if (m.some(r => r.addedNodes.length)) setTimeout(loop, 250); }).observe(toasts, { childList: true });
  // Take a lap now and then, only when the page is visible and nothing is open
  (function idle() { setTimeout(() => { if (!document.hidden && bubble.hidden && !bird.matches(':hover')) fly(); idle(); }, 40000 + Math.random() * 35000); })();
  // The eye follows the pointer
  let raf = 0;
  addEventListener('pointermove', e => {
    if (raf || busy) return;
    raf = requestAnimationFrame(() => {
      raf = 0; const r = bird.getBoundingClientRect();
      const ex = r.left + r.width * .31, ey = r.top + r.height * .27, ang = Math.atan2(e.clientY - ey, e.clientX - ex);
      pupil.style.transform = `translate(${(Math.cos(ang) * 2.4).toFixed(2)}px, ${(Math.sin(ang) * 2.4).toFixed(2)}px)`;
    });
  }, { passive: true });

  /* ---------- Placement: two homes (a ledge or branch on the page, a nest on the header) and a real flight between them ---------- */
  const hud = document.querySelector('.hud'), hwrap = hud && hud.querySelector('.wrap');
  const nest = document.createElement('span'); nest.className = 'pip-nest'; nest.setAttribute('aria-hidden', 'true');
  if (hud) hud.appendChild(nest);
  /* A drawn branch: tapered, with bark, a knot, a twig and swaying leaves. len = px long, thick end on the right. */
  const leaf = (x, y, r, s = 1) => `<g class="pb-leaf" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0 C4 -7 13 -9 20 -6 C15 1 7 4 0 0 Z" fill="#2FAE5F"/><path d="M1 -0.5 C7 -3 12 -4 17 -5" fill="none" stroke-width="1.2" opacity=".55"/></g>`;
  function branchSVG(len, twig) {
    const L = Math.max(40, Math.round(len)), c = 36, b = (x, t) => (c - t).toFixed(1);
    let bark = '';
    for (let x = 26; x < L - 14; x += 34 + (x % 7)) bark += `<path d="M${x} ${c - 1} q6 -2 12 0" fill="none" stroke-width="1.3" opacity=".45"/>`;
    const tw = twig ? Math.min(L - 26, Math.max(L * .72, 120)) : 0;
    return `<svg class="pb" width="${L}" height="48" viewBox="0 0 ${L} 48" aria-hidden="true"><g stroke="#17140F" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">`
      + (tw ? `<path d="M${tw} ${c - 3} C${tw - 6} ${c - 10} ${tw - 12} ${c - 16} ${tw - 20} ${c - 22}" fill="none" stroke="#17140F" stroke-width="5.5"/><path d="M${tw} ${c - 3} C${tw - 6} ${c - 10} ${tw - 12} ${c - 16} ${tw - 20} ${c - 22}" fill="none" stroke="#8A5A32" stroke-width="2.4"/>` : '')
      + `<path d="M0 ${b(0, 2.6)} C${L * .3} ${c - 4} ${L * .7} ${c - 6} ${L} ${c - 7} L${L} ${c + 7} C${L * .7} ${c + 6} ${L * .3} ${c + 4} 0 ${c + 2.6} Z" fill="#8A5A32"/>`
      + `<path d="M4 ${c} C${L * .3} ${c - 1} ${L * .7} ${c - 2} ${L} ${c - 2}" fill="none" stroke="#B98A5A" stroke-width="2" opacity=".8"/>`
      + bark
      + (L > 90 ? `<ellipse cx="${Math.round(L * .78)}" cy="${c + 1}" rx="4" ry="2.6" fill="#5E3B1E" stroke-width="1.4"/>` : '')
      + (tw ? leaf(tw - 20, c - 22, -150) + leaf(tw - 21, c - 23, -70, .85) : leaf(Math.round(L * .6), c - 5, -40, .75))
      + leaf(3, c + 1, 160, .9)
      + (L > 120 ? leaf(Math.round(L * .86), c + 5, 70, .8) : '')
      + `</g></svg>`;
  }
  const perch = wrap.querySelector('.pip-perchbar');
  let perchLen = 0, nestLen = 0;
  function drawBranches() {
    const pl = Math.round(perch.getBoundingClientRect().width);
    if (pl > 10 && Math.abs(pl - perchLen) > 2) { perchLen = pl; perch.innerHTML = branchSVG(pl, true); }
    const nl = Math.round(nest.getBoundingClientRect().width);
    if (nl > 10 && Math.abs(nl - nestLen) > 2) { nestLen = nl; nest.innerHTML = branchSVG(nl, false); }
  }
  const boing = el => { el.classList.remove('boing'); void el.offsetWidth; el.classList.add('boing'); };
  const isBox = e => {
    if (e.matches('a, button, input, label, span, .btn, .tag, svg, svg *')) return false;
    const cs = getComputedStyle(e), bg = cs.backgroundColor;
    return parseFloat(cs.borderTopWidth) >= 1.5 || (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg));
  };
  let spot = null;   // where big Pip lives on this page: {el, kind: 'ledge' | 'branch'}
  function findSpot() {
    const small = innerWidth <= 760;
    const art = document.querySelector('.hero-art:not(.missing) .scene'); if (art && !small && art.getBoundingClientRect().height > 0) return { el: art, kind: 'ledge' };
    if (document.querySelector('.hero')) { const el = small ? document.querySelector('.hero .press') : document.querySelector('.hero h1'); return el ? { el, kind: 'branch' } : null; }
    if (small) return null;
    const start = document.querySelector('.page .answer') || document.querySelector('.page h1');
    if (!start) return null;
    const main = start.closest('main') || document.body, wrapW = Math.min(innerWidth, 1160) - 48, sb = start.getBoundingClientRect().bottom + scrollY;
    const tw = document.createTreeWalker(main, NodeFilter.SHOW_ELEMENT); tw.currentNode = start;
    let e = tw.nextSibling() || tw.nextNode();
    while (e) {
      const r = e.getBoundingClientRect(), top = r.top + scrollY;
      if (top > sb + 360) break;
      if (r.width >= wrapW * .5 && r.height >= 60 && !start.contains(e) && isBox(e)) {
        return top < innerHeight - 40 ? { el: e, kind: 'ledge' } : { el: start, kind: 'branch' };
      }
      e = tw.nextNode();
    }
    return { el: start, kind: 'branch' };
  }
  const size = (big, small) => big ? (small ? 96 : 150) : (small ? 40 : 52);
  function target(big, small) {
    const pw = size(big, small), ph = pw * 140 / 120, feet = ph * 116 / 140;
    if (big) {
      const r = spot.el.getBoundingClientRect(), cw = Math.min(innerWidth, 1160), right = (innerWidth + cw) / 2 - (small ? 12 : 24);
      if (spot.kind === 'ledge') return { x: r.right - pw - 28, y: r.top - feet + 2, pw, ph };
      const x = right - pw - (small ? 0 : 24);
      return { x, y: r.bottom - feet + 10, pw, ph, reach: innerWidth - (x + pw) };
    }
    const n = nest.getBoundingClientRect();
    const tip = innerWidth <= 620 ? n.left + 2 : n.left + 16;
    return { x: tip, y: n.top + 34 - feet, pw, ph };
  }
  let mode = '', placing = 0, flight = null;
  function apply(t, big) {
    wrap.classList.toggle('big', big); wrap.classList.toggle('mini', !big);
    wrap.classList.toggle('on-branch', big && spot.kind === 'branch');
    if (hud) hud.classList.toggle('pip-home', !big);
    if (t.reach != null) wrap.style.setProperty('--reach', Math.round(t.reach) + 'px');
    wrap.style.left = Math.round(t.x) + 'px'; wrap.style.top = Math.round(t.y) + 'px';
    drawBranches();
  }
  function flyTo(from, to, big) {
    bird.getAnimations().forEach(a => a.cancel()); busy = true; bubble.hidden = true;
    wrap.classList.remove('on-branch');
    wrap.classList.toggle('big', big); wrap.classList.toggle('mini', !big);
    wrap.classList.add('flying', 'travel'); wrap.classList.toggle('face-r', to.x > from.x + 20);
    const px = v => Math.round(v) + 'px', k = (x, y, w, h, o) => ({ left: px(x), top: px(y), width: px(w), height: px(h), offset: o });
    const mx = (from.x + to.x) / 2 - 90, my = (from.y + to.y) / 2 - 60, mw = (from.pw + to.pw) / 2, mh = (from.ph + to.ph) / 2;
    flight = wrap.animate([
      k(from.x, from.y, from.pw, from.ph, 0),
      k(from.x - 6, from.y - 18, from.pw, from.ph, .14),
      k(mx, my, mw, mh, .55),
      k(to.x, to.y - 14, to.pw, to.ph, .86),
      k(to.x, to.y, to.pw, to.ph, 1),
    ], { duration: 900, easing: 'cubic-bezier(.45,.05,.35,1)' });
    apply(to, big); wrap.classList.remove('on-branch');
    flight.onfinish = flight.oncancel = () => {
      flight = null; busy = false; wrap.classList.remove('flying', 'travel', 'face-r');
      wrap.classList.add('flap'); setTimeout(() => wrap.classList.remove('flap'), 500);
      place(); boing(big ? perch : nest);
      if (Math.random() < .6) setTimeout(() => chirp(SQUAWK[Math.floor(Math.random() * SQUAWK.length)], 1800), 250);
      if (bird.animate) bird.animate([{ transform: 'scaleY(.86) translateY(4px)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    };
  }
  function place() {
    placing = 0;
    if (flight) return;
    const small = innerWidth <= 760, hb = hud ? hud.getBoundingClientRect().bottom : 0;
    let big = false, t;
    if (spot && spot.el.isConnected) { t = target(true, small); big = t.y > hb + 6; }
    if (!big) t = target(false, small);
    const m = big ? 'big' : 'mini';
    if (mode && m !== mode && !still && wrap.animate) {
      const r = wrap.getBoundingClientRect();
      mode = m; flyTo({ x: r.left, y: r.top, pw: r.width, ph: r.height }, t, big); return;
    }
    if (m !== mode && !bubble.hidden) bubble.hidden = true;
    mode = m; apply(t, big); wrap.classList.add('ready');
  }
  const queue = () => { if (!placing) placing = requestAnimationFrame(place); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { spot = findSpot(); perchLen = nestLen = 0; queue(); });
  spot = findSpot();
  if (document.fonts) document.fonts.ready.then(() => { spot = findSpot(); queue(); });
  place();

  let seen = {}; try { seen = JSON.parse(sessionStorage.getItem(SEEN)) || {}; } catch {}
  if (!seen[key] && innerWidth > 760) {
    seen[key] = 1; try { sessionStorage.setItem(SEEN, JSON.stringify(seen)); } catch {}
    setTimeout(() => say(0, false), 1400);
  }
})();

// Hero pixel scene: blink, window lights, and a fallback if the image is missing.
(() => {
  const fig = document.querySelector('.hero-art'); if (!fig) return;
  const scene = fig.querySelector('.scene'), img = scene.querySelector('img'), box = scene.querySelector('.lights');
  const relayout = () => dispatchEvent(new Event('resize'));
  const fail = () => { fig.classList.add('missing'); relayout(); };
  if (img.complete && !img.naturalWidth) fail(); else img.addEventListener('error', fail);
  img.addEventListener('load', relayout);

  // Plant sway layers, boot-up on first paint, pause when off-screen.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.insertAdjacentHTML('beforeend', '<span class="leaf top" aria-hidden="true"></span><span class="leaf side" aria-hidden="true"></span>');
    scene.classList.add('boot'); setTimeout(() => scene.classList.remove('boot'), 1300);
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { scene.classList.toggle('paused', !e.isIntersecting); fig.classList.toggle('paused', !e.isIntersecting); }).observe(fig);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const L = [[90.64,28.59,1.85,1.38],[92.9,28.59,1.65,1.28],[92.7,31.24,0.51,0.53],[96.91,31.67,2.26,1.38],[92.08,33.16,0.41,0.53],[92.8,33.26,0.51,0.43],[92.8,35.18,0.51,0.53],[98.66,36.45,0.62,0.43],[92.9,37.09,0.41,0.53],[98.66,37.09,0.62,0.53],[92.08,38.47,0.41,0.43],[98.87,38.58,0.41,0.32],[93.0,40.38,0.31,0.53],[98.66,42.19,0.62,0.64],[87.65,42.83,0.82,0.74],[89.3,42.83,0.82,0.74],[98.05,44.31,0.51,0.43],[93.31,44.95,0.51,0.53],[87.76,45.06,0.72,0.64],[89.3,45.06,0.72,0.85],[92.08,46.23,0.51,0.53],[89.3,46.97,0.82,1.06],[87.65,47.18,0.82,0.85],[93.31,47.5,0.51,0.53],[95.99,47.5,0.62,0.53],[97.43,47.5,1.13,0.53],[87.65,49.42,0.82,0.53],[89.3,49.42,0.72,0.64],[88.37,50.16,0.21,1.06],[89.3,50.16,0.72,0.53],[93.31,52.07,1.34,1.81],[95.99,52.07,0.72,1.81],[97.33,52.07,0.72,1.81],[95.99,57.49,0.62,1.28],[90.74,57.6,1.13,1.7],[91.56,57.6,0.31,0.43],[96.71,57.6,0.62,1.06],[88.68,58.24,0.51,0.43],[95.06,61.32,0.82,0.53],[96.3,61.32,1.03,0.64],[95.06,62.49,0.72,0.64],[96.3,62.59,1.03,0.53],[96.71,65.78,0.62,0.64],[95.99,66.42,0.72,0.53],[95.37,67.06,0.62,0.64],[92.08,67.27,0.51,0.74],[97.33,67.59,0.62,0.43]];
  const els = L.map(([x, y, w, h]) => { const i = document.createElement('i'); i.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; box.appendChild(i); return i; });
  let visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(scene);
  setInterval(() => { if (!visible || document.hidden) return; els.forEach(i => { if (Math.random() < .1) i.classList.toggle('off'); }); }, 800);
  (function blink() {
    if (visible && !document.hidden) { scene.classList.add('blink'); setTimeout(() => scene.classList.remove('blink'), 130); }
    setTimeout(blink, 2600 + Math.random() * 3600);
  })();
})();
