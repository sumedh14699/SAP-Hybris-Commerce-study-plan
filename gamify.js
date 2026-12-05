/* Gamification layer (XP, levels, streaks, daily goal, badges, confetti) + flashcards (Leitner spaced repetition).
   Loaded before the main script; functions read the app's globals (S, M, X, allQA, ansHTML, esc, save, render, view) at call time. */
(function () {
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DAY = 864e5, INTERVALS = [0, 0, 1, 3, 7, 16], NEW_PER_DAY = 20, GOAL = 100;
  const dkey = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() };
  const ensure = () => { S.fc = S.fc || {}; S.fcStats = S.fcStats || { reviews: 0, correct: 0 }; S.days = S.days || {}; S.fcNew = S.fcNew || {} };
  const TITLES = ["Intern", "Trainee", "Junior Developer", "Developer", "Senior Developer", "Tech Lead", "Commerce Specialist", "Solution Architect", "Senior Architect", "Enterprise Architect", "Principal Architect", "Commerce Guru"];
  const xpFor = l => 50 * l * (l - 1);                       // L2 100, L3 300, L4 600, L5 1000 ...
  const levelOf = xp => { let l = 1; while (xp >= xpFor(l + 1)) l++; return l };
  const titleOf = l => TITLES[Math.min(l - 1, TITLES.length - 1)];

  /* ---------- derived numbers ---------- */
  function stats() {
    ensure(); let tasks = 0, done = 0, modsDone = 0;
    M.forEach(m => { const a = tasks_(m), d = a.filter(t => S.st[t.id] === "done").length; tasks += a.length; done += d; if (a.length && d === a.length) modsDone++ });
    const planDays = Object.values(S.plan || {}).filter(Boolean).length;
    const notes = S.notes.filter(n => n.html && n.html.replace(/<[^>]+>/g, "").trim().length > 20).length;
    const mastered = Object.values(S.fc).filter(c => c.b >= 5).length;
    const xp = done * 10 + planDays * 30 + modsDone * 50 + notes * 15 + S.fcStats.reviews * 2 + S.fcStats.correct * 3;
    return { tasks, done, modsDone, planDays, notes, mastered, reviews: S.fcStats.reviews, correct: S.fcStats.correct, xp };
  }
  const tasks_ = m => m.t.concat((S.extra || {})[m.id] || []);
  function streak() {
    ensure(); let n = 0, d = new Date(); if (!(S.days[dkey(d)] > 0)) d.setDate(d.getDate() - 1);
    while (S.days[dkey(d)] > 0) { n++; d.setDate(d.getDate() - 1) } return n;
  }
  const BADGES = [
    ["first", "🌱", "First step", "Complete your first task", s => s.done >= 1],
    ["t50", "🧱", "Builder", "50 tasks done", s => s.done >= 50],
    ["t200", "🏗️", "Constructor", "200 tasks done", s => s.done >= 200],
    ["mod1", "📦", "Module cleared", "Finish every task in a module", s => s.modsDone >= 1],
    ["mod10", "🗂️", "Collector", "Finish 10 modules", s => s.modsDone >= 10],
    ["plan7", "📅", "Week one", "7 plan days done", s => s.planDays >= 7],
    ["plan60", "🗓️", "Committed", "60 plan days done", s => s.planDays >= 60],
    ["plan150", "🏁", "Finisher", "All 150 plan days", s => s.planDays >= 150],
    ["fc50", "🃏", "Card shark", "50 flashcard reviews", s => s.reviews >= 50],
    ["fc500", "🎴", "Flash master", "500 flashcard reviews", s => s.reviews >= 500],
    ["mast25", "🧠", "Memory palace", "25 cards mastered (box 5)", s => s.mastered >= 25],
    ["mast150", "🏛️", "Encyclopedia", "150 cards mastered", s => s.mastered >= 150],
    ["notes5", "✍️", "Note taker", "5 written notes", s => s.notes >= 5],
    ["streak3", "🔥", "On fire", "3-day streak", s => s.streak >= 3],
    ["streak7", "⚡", "Unstoppable", "7-day streak", s => s.streak >= 7],
    ["streak30", "🌋", "Habit formed", "30-day streak", s => s.streak >= 30],
    ["lvl5", "🎖️", "Tech Lead", "Reach level 6", s => levelOf(s.xp) >= 6],
    ["lvl8", "👑", "Architect", "Reach level 8", s => levelOf(s.xp) >= 8]
  ];

  /* ---------- check after every render: XP gain, daily log, level-ups, badges ---------- */
  let lastPt = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener("pointerdown", e => { lastPt = { x: e.clientX, y: e.clientY } }, true);
  window.gmCheck = function () {
    if (!window.GM_READY) return; ensure();
    const s = stats(); s.streak = streak(); const today = dkey();
    if (S.gmMax === undefined) { S.gmMax = s.xp; S.gmLevel = levelOf(s.xp); S.seenBadges = BADGES.filter(b => b[4](s)).map(b => b[0]); save(); return }
    let changed = false, party = false;
    if (s.xp > S.gmMax) { const g = s.xp - S.gmMax; S.days[today] = (S.days[today] || 0) + g; S.gmMax = s.xp; changed = true; pop("+" + g + " XP"); s.streak = streak() }
    const lv = levelOf(s.xp);
    if (lv > (S.gmLevel || 1)) { S.gmLevel = lv; changed = true; toast("🎉 Level " + lv + " — " + titleOf(lv), "level"); party = true }
    S.seenBadges = S.seenBadges || [];
    BADGES.forEach(b => { if (b[4](s) && !S.seenBadges.includes(b[0])) { S.seenBadges.push(b[0]); changed = true; toast(b[1] + " Badge unlocked: " + b[2], "badge"); party = true } });
    if (party) confetti();
    if ((S.days[today] || 0) >= GOAL && S.goalHit !== today) { S.goalHit = today; changed = true; toast("🎯 Daily goal reached! Streak " + streak() + " day(s)", "goal") }
    if (changed) { save(); const h = document.getElementById("gmhead"); if (h) h.outerHTML = gmHeader() }
  };

  /* ---------- UI pieces ---------- */
  window.gmHeader = function () {
    if (typeof S === "undefined") return ""; ensure(); const s = stats(), l = levelOf(s.xp), a = xpFor(l), b = xpFor(l + 1), p = Math.round((s.xp - a) / (b - a) * 100), st = streak();
    return '<div id="gmhead" class="gm-head" data-go="dash"><div class="gm-lv">' + l + '</div><div class="gm-hb"><b>' + esc(titleOf(l)) + '</b><div class="gm-xpbar"><i style="width:' + p + '%"></i></div><small>' + s.xp + ' XP · ' + (st ? '🔥 ' + st + ' day' + (st > 1 ? 's' : '') : 'start a streak today') + '</small></div></div>';
  };
  const ring = (pct, size, stroke, cls, inner) => { const r = (size - stroke) / 2, c = 2 * Math.PI * r; return '<svg class="gm-ring ' + cls + '" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" class="gm-rbg"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" class="gm-rfg" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" data-off="' + (c * (1 - Math.min(1, pct))) + '"/></svg><div class="gm-rin">' + inner + '</div>' };
  window.gmDash = function () {
    ensure(); const s = stats(), l = levelOf(s.xp), a = xpFor(l), b = xpFor(l + 1), st = streak(), td = S.days[dkey()] || 0, due = fcDueCount(), s2 = Object.assign({ streak: st }, s);
    let h = '<div class="card gm-card"><div class="gm-top">';
    h += '<div class="gm-rw">' + ring((s.xp - a) / (b - a), 120, 10, "lv", '<b>' + l + '</b><small>level</small>') + '</div>';
    h += '<div class="gm-mid"><div class="gm-title">' + esc(titleOf(l)) + '</div><div class="mu">' + s.xp + ' XP · ' + (b - s.xp) + ' XP to level ' + (l + 1) + '</div><div class="gm-chips"><span class="gm-chip fl' + (st ? ' on' : '') + '">🔥 ' + st + '-day streak</span><span class="gm-chip">🧠 ' + s.mastered + ' mastered</span><span class="gm-chip">🃏 ' + s.reviews + ' reviews</span><span class="gm-chip">📦 ' + s.modsDone + ' modules cleared</span></div>';
    h += '<div class="row" style="margin-top:12px"><button class="btn pri gm-go" data-go="fc">🃏 Flashcards' + (due ? ' · ' + due + ' due' : '') + '</button><button class="btn" data-go="qa">🎯 Quiz</button><button class="btn" data-go="plan">📅 Today\'s plan</button></div></div>';
    h += '<div class="gm-rw sm">' + ring(td / GOAL, 96, 9, "goal", '<b>' + Math.min(td, 999) + '</b><small>/' + GOAL + ' today</small>') + '</div></div>';
    h += '<div class="gm-bt">Badges · ' + BADGES.filter(x => x[4](s2)).length + '/' + BADGES.length + '</div><div class="gm-badges">' + BADGES.map(x => { const ok = x[4](s2); return '<div class="gm-badge' + (ok ? ' ok' : '') + '" title="' + esc(x[3]) + '"><span>' + x[1] + '</span><b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small></div>' }).join("") + '</div>';
    h += '<p class="mu gm-how">How XP works: task done +10 · plan day +30 · module cleared +50 · written note +15 · flashcard review +2 (+3 more when you knew it). Earn ' + GOAL + ' XP a day to keep your streak glowing.</p></div>';
    return h;
  };
  window.gmAnimate = function () { requestAnimationFrame(() => document.querySelectorAll(".gm-rfg").forEach(c => { c.style.strokeDashoffset = c.dataset.off })) };

  /* ---------- toasts, XP pops, confetti ---------- */
  function toast(msg, kind) {
    let box = document.getElementById("gmtoasts"); if (!box) { box = document.createElement("div"); box.id = "gmtoasts"; document.body.appendChild(box) }
    const t = document.createElement("div"); t.className = "gm-toast " + (kind || ""); t.textContent = msg; box.appendChild(t);
    setTimeout(() => t.classList.add("out"), 3600); setTimeout(() => t.remove(), 4200);
  }
  function pop(text, x, y) {
    const p = document.createElement("div"); p.className = "gm-pop"; p.textContent = text;
    p.style.left = (x ?? lastPt.x) + "px"; p.style.top = (y ?? lastPt.y) + "px"; document.body.appendChild(p); setTimeout(() => p.remove(), 1300);
  }
  window.gmToast = toast;
  function confetti(n) {
    if (REDUCED) return; n = n || 160;
    const c = document.createElement("canvas"); c.className = "gm-confetti"; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const g = c.getContext("2d"), cols = ["#6b93ff", "#8a5cff", "#3ec98a", "#f0a73a", "#ff6b8b", "#14a3b8"];
    const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight / 3, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.floor(Math.random() * cols.length)] }));
    const t0 = performance.now();
    (function f(t) { const el = t - t0; g.clearRect(0, 0, c.width, c.height);
      ps.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - el / 2600); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore() });
      if (el < 2600) requestAnimationFrame(f); else c.remove() })(t0);
  }
  window.gmConfetti = confetti;

  /* ================= Flashcards ================= */
  const FC = window.FCS = { mode: "due", part: "", mod: "", queue: null, i: 0, flipped: false, done: 0, good: 0, combo: 0, best: 0, again: [] };
  const cardsAll = () => allQA().map(o => ({ id: o.m.id + "::" + o.q, q: o.q, a: o.a, m: o.m }));
  const isNew = c => !S.fc[c.id];
  const isDue = c => S.fc[c.id] && S.fc[c.id].d <= Date.now();
  function newLeft() { ensure(); return Math.max(0, NEW_PER_DAY - (S.fcNew[dkey()] || 0)) }
  function fcDueCount() { ensure(); return cardsAll().filter(isDue).length + Math.min(newLeft(), cardsAll().filter(isNew).length) }
  window.fcDueCount = fcDueCount;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
  function buildQueue() {
    ensure(); let c = cardsAll().filter(x => (!FC.part || x.m.p === FC.part) && (!FC.mod || x.m.id === FC.mod));
    if (FC.mode === "due") c = shuffle(c.filter(isDue)).concat(shuffle(c.filter(isNew)).slice(0, newLeft()));
    else if (FC.mode === "new") c = shuffle(c.filter(isNew)).slice(0, Math.max(newLeft(), 0) || 0);
    else c = shuffle(c).slice(0, 30);
    Object.assign(FC, { queue: c, i: 0, flipped: false, done: 0, good: 0, combo: 0, best: 0 });
  }
  window.fcStart = function (opts) { Object.assign(FC, opts || {}, { busy: false }); buildQueue() };
  function boxDots(id) { const b = (S.fc[id] || {}).b || 0; let h = '<span class="fc-dots" title="Leitner box ' + b + ' of 5">'; for (let i = 1; i <= 5; i++) h += '<i class="' + (i <= b ? "on" : "") + '"></i>'; return h + '</span>' }
  window.fc = function () {
    ensure(); if (!FC.queue) buildQueue();
    const parts = [...new Set(M.map(m => m.p))].filter(p => M.some(m => m.p === p && X[m.id] && (X[m.id].q || X[m.id].b)));
    const all = cardsAll(), dueN = all.filter(isDue).length, newN = all.filter(isNew).length, mast = Object.values(S.fc).filter(c => c.b >= 5).length;
    let h = '<div class="row"><button class="btn" id="menu">☰</button><h2>🃏 Flashcards</h2></div><p class="mu">Spaced repetition (Leitner boxes): cards you know come back after 1, 3, 7 and 16 days; cards you miss come back today. ' + NEW_PER_DAY + ' new cards a day keeps it light.</p>';
    h += '<div class="card"><div class="fc-stats"><div><b>' + dueN + '</b><small>due</small></div><div><b>' + Math.min(newLeft(), newN) + '</b><small>new today</small></div><div><b>' + mast + '</b><small>mastered</small></div><div><b>' + all.length + '</b><small>cards</small></div></div>';
    h += '<div class="row" style="margin-top:10px"><select class="in" id="fcmode" style="width:auto">' + [["due", "Due + new (recommended)"], ["new", "New cards only"], ["all", "Random 30 (cram)"]].map(([v, l]) => '<option value="' + v + '"' + (FC.mode === v ? " selected" : "") + '>' + l + '</option>').join("") + '</select><select class="in" id="fcpart" style="width:auto;flex:1;min-width:150px"><option value="">All parts</option>' + parts.map(p => '<option value="' + p + '"' + (FC.part === p ? " selected" : "") + '>' + esc(PARTS[p]) + '</option>').join("") + '</select>' + (FC.mod ? '<button class="btn" id="fcclrmod">Module: ' + esc((M.find(m => m.id === FC.mod) || {}).n || FC.mod) + ' ✕</button>' : '') + '<button class="btn" id="fcrestart">↻ New session</button></div></div>';
    const q = FC.queue;
    if (!q.length) { h += '<div class="card fc-empty"><div class="fc-big">🎉</div><h3>Nothing due right now</h3><p class="mu">Come back tomorrow, switch to "Random 30 (cram)", or pick another part.</p></div>'; $("#main").innerHTML = h; return }
    if (FC.i >= q.length) {
      const pct = FC.done ? Math.round(FC.good / FC.done * 100) : 0, stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
      h += '<div class="card fc-end"><div class="fc-stars">' + [1, 2, 3].map(i => '<span class="' + (i <= stars ? "on" : "") + '" style="animation-delay:' + (i * .18) + 's">★</span>').join("") + '</div><h3>Session complete</h3><p>' + FC.done + ' cards · ' + pct + '% known · best combo ' + FC.best + '</p><div class="row" style="justify-content:center"><button class="btn pri" id="fcrestart">Next session</button><button class="btn" data-go="dash">Dashboard</button></div></div>';
      $("#main").innerHTML = h; if (stars >= 2 && !FC.celebrated) { FC.celebrated = 1; confetti() } return;
    }
    FC.celebrated = 0; const c = q[FC.i];
    h += '<div class="fc-prog"><i style="width:' + Math.round(FC.i / q.length * 100) + '%"></i></div><div class="fc-meta"><span>' + (FC.i + 1) + ' / ' + q.length + '</span>' + (FC.combo >= 2 ? '<span class="fc-combo">🔥 combo ×' + FC.combo + '</span>' : '<span></span>') + boxDots(c.id) + '</div>';
    h += '<div class="fc-scene"><div class="fc-card' + (FC.flipped ? " flip" : "") + '" id="fccard" tabindex="0" role="button" aria-label="Flashcard, press space to flip"><div class="fc-face fc-front"><div class="fc-tag">' + esc(c.m.n) + (isNew(c) ? ' · NEW' : '') + '</div><div class="fc-q">' + esc(c.q) + '</div><div class="fc-hint">Answer aloud, then tap or press Space to flip</div></div><div class="fc-face fc-back"><div class="fc-tag">Answer</div><div class="fc-ans">' + ansHTML(c.q, c.a) + '</div></div></div></div>';
    h += '<div class="fc-grade' + (FC.flipped ? " show" : "") + '"><button class="fc-b again" data-fg="1">✗ Again<small>1 · today</small></button><button class="fc-b good" data-fg="2">✓ Good<small>2 · next box</small></button><button class="fc-b easy" data-fg="3">⚡ Easy<small>3 · skip a box</small></button></div><p class="mu fc-keys">Keys: Space flip · 1 Again · 2 Good · 3 Easy · swipe right = Good, left = Again</p>';
    $("#main").innerHTML = h;
  };
  function flip() { FC.flipped = !FC.flipped; const el = document.getElementById("fccard"); if (el) el.classList.toggle("flip", FC.flipped); const g = document.querySelector(".fc-grade"); if (g) g.classList.toggle("show", FC.flipped) }
  function grade(gv) {
    if (FC.busy) return; if (!FC.flipped) { flip(); return } ensure(); const c = FC.queue[FC.i]; if (!c) return; FC.busy = true;
    const cur = S.fc[c.id] || { b: 0, s: 0 }; if (!S.fc[c.id]) S.fcNew[dkey()] = (S.fcNew[dkey()] || 0) + 1;
    let b = gv === 1 ? 1 : Math.min(5, Math.max(1, cur.b) + (gv === 3 ? 2 : 1)); if (gv !== 1 && cur.b === 0) b = gv === 3 ? 3 : 2;
    S.fc[c.id] = { b, s: (cur.s || 0) + 1, d: gv === 1 ? Date.now() + 10 * 60e3 : startOfDay() + INTERVALS[b] * DAY + 4 * 36e5 };
    S.fcStats.reviews++; if (gv > 1) { S.fcStats.correct++; FC.good++; FC.combo++; FC.best = Math.max(FC.best, FC.combo) } else { FC.combo = 0; FC.queue.push(c) }
    FC.done++; save();
    const el = document.getElementById("fccard"), r = el ? el.getBoundingClientRect() : null;
    if (FC.combo && FC.combo % 5 === 0) toast("🔥 " + FC.combo + " in a row!", "combo");
    const next = () => { FC.i++; FC.flipped = false; FC.busy = false; render() };
    if (el && !REDUCED) { el.classList.add(gv === 1 ? "out-l" : "out-r"); setTimeout(next, 280) } else next();
  }

  /* ---------- events (own listeners; main click handler ignores these elements) ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-fg],#fccard,#fcrestart,#fcclrmod,[data-fcmod]"); if (!t) return;
    if (t.dataset.fg) { grade(+t.dataset.fg); return }
    if (t.id === "fccard") { if (e.target.closest("a,summary,details")) return; flip(); return }
    if (t.id === "fcrestart") { buildQueue(); render(); return }
    if (t.id === "fcclrmod") { FC.mod = ""; buildQueue(); render(); return }
    if (t.dataset.fcmod) { e.stopPropagation(); FC.mod = t.dataset.fcmod; FC.part = ""; FC.mode = "all"; buildQueue(); view = { k: "fc" }; render(); scrollTo(0, 0) }
  });
  document.addEventListener("change", e => {
    if (e.target.id === "fcmode") { FC.mode = e.target.value; buildQueue(); render() }
    if (e.target.id === "fcpart") { FC.part = e.target.value; buildQueue(); render() }
  });
  document.addEventListener("keydown", e => {
    if (e.repeat || typeof view === "undefined" || view.k !== "fc") return;
    const tg = e.target; if (tg.closest && tg.closest("input,textarea,select,[contenteditable=true]")) return;
    if (e.key === " " || e.key === "Enter") { if (!document.getElementById("fccard")) return; e.preventDefault(); flip() }
    else if (e.key === "1" || e.key === "2" || e.key === "3") { if (FC.flipped) grade(+e.key) }
  });
  let tx = null, ty = null;
  document.addEventListener("touchstart", e => { if (e.target.closest("#fccard")) { tx = e.touches[0].clientX; ty = e.touches[0].clientY } }, { passive: true });
  document.addEventListener("touchend", e => {
    if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && FC.flipped) grade(dx > 0 ? 2 : 1);
  }, { passive: true });
})();
