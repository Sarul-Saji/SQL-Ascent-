/* The illustrated screens: top bar, landing page, mountain map, lessons and fights. */
const FLAME = ['M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4 2-6 1 1 2 2 2 3 2-2 2.500-5 2-9z', 'M12 12c.5 2 3 3 3 5.500a3 3 0 0 1-6 0c0-2 2-3 3-5.500z'];
const ICON = {
  flake: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  flame: '<svg class="ico flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4 2-6 1 1 2 2 2 3 2-2 2.500-5 2-9z" fill="#f2703d"/><path d="M12 12c.5 2 3 3 3 5.500a3 3 0 0 1-6 0c0-2 2-3 3-5.500z" fill="#f6c12c"/></svg>',
  on: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9q2 3 0 6M18.500 6.500q4 5.500 0 11" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  off: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};
const TABS = {
  map: '<path d="M2 20 9 7l5 8 2-3 6 8z"/>',
  review: '<path d="M4 12a8 8 0 1 1 2.500 5.800M4 20v-5h5"/>',
  sandbox: '<path d="M5 7l5 5-5 5M12 18h7"/>',
  compete: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v5M8 20h8"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>'
};
const pageName = () => location.hash.split('/')[1] || (solvedCount() ? 'map' : 'welcome');

function renderTop() {
  const l = level(), pct = (S.xp - need(l)) / (need(l + 1) - need(l)) * 100, here = pageName(), st = streak();
  const link = (h, t) => `<a href="#/${h}"${here === h ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TABS[h]}</svg><span>${t}</span></a>`;
  $('#top').innerHTML = `<a class="brand" href="#/${solvedCount() ? 'map' : ''}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 28 13 8l7 11 3-5 7 14z" fill="var(--green)"/><path d="M13 8l4 6.300-3 2-2-2-2.700 1.400z" fill="var(--gold)"/></svg>SQL Ascent</a>
  <nav aria-label="Main">${link('map', 'Map')}${link('review', `Review${due().length ? ` <em>${due().length}</em>` : ''}`)}${link('sandbox', 'Sandbox')}${link('compete', 'Compete')}${link('profile', 'Profile')}</nav>
  <div class="stat"><span class="streak${S.days[dayKey()] ? ' lit' : ''}" title="${st}-day streak">${ICON.flame}<b>${st}</b><span class="sr">day streak</span></span>
  <span class="lvl"><span><b>Level ${l}</b> ${title()}</span><span class="bar" title="${S.xp} XP, next level at ${need(l + 1)}"><i style="transform:translateX(${pct - 100}%)"></i></span></span>
  <button class="iconbtn" data-act="sound" aria-label="Sound" aria-pressed="${S.sound}">${S.sound ? ICON.on : ICON.off}</button></div>`;
}

/* ---------- Landing page ---------- */
const DEMOS = [
  "SELECT first_name, score\nFROM customers\nWHERE score > 600\nORDER BY score DESC;",
  "SELECT p.category, SUM(o.sales) AS total\nFROM orders o\nJOIN products p ON p.product_id = o.product_id\nGROUP BY p.category;",
  "SELECT trade_date, close,\n  LAG(close) OVER (ORDER BY trade_date) AS prev\nFROM prices\nWHERE ticker = 'NOVA' LIMIT 4;"
];
function treeline() {
  const r = rng(4);
  return Array.from({ length: 90 }, (_, i) => tree(i * 18 + r() * 14, 150 + r() * 10, 1 + r() * 1.6, i % 2 ? '#0c2f2a' : '#103a32')).join('');
}
function viewWelcome() {
  return `<div class="landing"><section class="hero"><div class="sun"></div>
    <div class="ridge">${ridge(1600, 420, 5, 7, '#6a5a9c')}</div><div class="ridge r2">${ridge(1600, 380, 9, 6, '#3f4a86')}</div><div class="ridge r3">${ridge(1600, 300, 23, 8, '#1f3d57')}</div>
    <div class="ridge r4"><svg viewBox="0 0 1600 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${treeline()}<rect y="146" width="1600" height="20" fill="#0c2f2a"/></svg></div>
    <div class="herobody"><div><h1>Get disgustingly good at SQL</h1><p>Climb a mountain of ${ALL.length} real challenges, watch queries come alive, and beat ${WORLDS.length} ridiculous bosses. Free, with no account.</p>
      <div class="row"><a class="btn gold" href="#/w/1">Start climbing</a><a class="btn glass" href="#/map">See the map</a></div></div>
      <div class="demo" aria-hidden="true"><pre id="demoq"></pre><div id="demor"></div></div></div></section>
    <section class="band two"><div><h2>See what a query does to the rows</h2><p>Every topic opens with an animation you can play, pause and step through. Joins, windows and NULLs stop being abstract once you've watched them move.</p></div>${vizHtml(at(4))}</section>
    <section class="band"><h2>Every topic ends in a boss</h2><p>No hints and a ticking clock. Win, and the trail opens.</p><ul class="lineup">${[3, 4, 9, 13, 'ai', 18].map(at).map(i => `<li>${monster(i)}<b>${BOSSES[i][0]}</b><span>${esc(WORLDS[i].topic)}</span></li>`).join('')}</ul></section>
    <section class="band two even"><div>${figureHtml('settle')}<h2>Built so it sticks</h2><p>Solved challenges come back after 1, 3, 7, 16 and 35 days, from a blank editor. Your answer runs on a real database, against data you can see and data you can't.</p></div>
      <div>${figureHtml('padlock')}<h2>Yours, and private</h2><p>Your queries and progress stay in your browser. The path follows the chapters of the free 30-hour <a href="https://www.youtube.com/watch?v=SSKVgrwhzus" target="_blank" rel="noopener">SQL course by Data With Baraa</a>. SQL Ascent is an independent companion and isn't affiliated with it.</p></div></section>
    <section class="cta"><h2>The first step is SELECT</h2><a class="btn gold" href="#/w/1">Start climbing</a><p class="muted small">Interactive line figures by <a href="https://github.com/lucasmarkes/hairline" target="_blank" rel="noopener">Hairline</a></p></section></div>`;
}
let demoRun = 0;
async function demoLoop() {
  const run = ++demoRun, wait = ms => new Promise(r => setTimeout(r, ms)), alive = () => run === demoRun && $('#demoq');
  const show = sql => { const db = openDb(); try { return table(exec(db, sql)).replace(/<p class="muted small">[^]*/, ''); } finally { db.close(); } };
  if (calm()) { $('#demoq').innerHTML = hl(DEMOS[0]); $('#demor').innerHTML = show(DEMOS[0]); return; }
  for (let i = 0; i < DEMOS.length && alive(); i++) {
    const q = DEMOS[i]; $('#demor').innerHTML = '';
    for (let n = 1; n <= q.length; n++) {
      if (!alive()) return;
      $('#demoq').innerHTML = hl(q.slice(0, n)) + '<i class="caret"></i>';
      await wait(q[n - 1] === '\n' ? 170 : 26);
    }
    await wait(350); if (!alive()) return;
    $('#demoq').innerHTML = hl(q); $('#demor').innerHTML = show(q); await wait(4200);
  }
}

/* ---------- Map ---------- */
const CLOUDS = [[10, 260, 90, -20, .35], [27, 340, 120, -70, .55], [42, 240, 80, -10, .75], [55, 380, 140, -100, .6], [70, 260, 100, -50, .7]];
function viewMap() {
  const d = dailyPick(), dc = byId(d.id), n = nextUp(), xp = S.days[dayKey()] || 0, rev = due().length;
  const begun = n && n.world.ch.some(c => S.done[c.id]), nb = nextBadge(), p = Math.min(1, xp / GOAL);
  return `<div class="mapscene"><div id="mtn"></div>${CLOUDS.map(c => cloud(...c)).join('')}<div id="trail"></div>
  <aside class="today"><div class="goalring" style="--p:${p}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/>${p ? '<circle class="v" cx="40" cy="40" r="34" pathLength="1"/>' : ''}</svg><div><b>${xp}</b><span>of ${GOAL} XP</span></div></div>
    <h1>${solvedCount() ? (p >= 1 ? 'Goal reached' : 'Today') : 'Base camp'}</h1>
    ${n ? `<a class="btn primary" href="#/${begun ? 'c/' + n.id : 'w/' + n.world.id}">${begun ? 'Continue: ' + esc(n.title) : 'Begin: ' + esc(n.world.name)}</a>` : '<p>You solved everything. Keep your reviews alive.</p>'}
    <a class="btn" href="#/c/${dc.id}">${d.done ? 'Daily challenge done' : `Daily: ${esc(dc.title)} <small>+25 XP</small>`}</a>
    <a class="btn" href="#/review">${rev ? `${rev} to review` : 'No reviews due'}</a>
    ${nb ? `<p class="nextbadge"><span>Next badge: <b>${nb.name}</b></span><span>${nb.n} of ${nb.goal}</span>${badgeBar(nb.n, nb.goal)}</p>` : ''}</aside></div>`;
}
const STEP = 172, TIP = 250;
/* The first unbeaten stop, ignoring extra stops that were skipped. */
const campNow = () => { const i = WORLDS.findIndex((w, k) => !worldDone(w) && !(w.extra && WORLDS.slice(k).some(worldDone))); return i < 0 ? WORLDS.length - 1 : i; };
let mapSeen = false;
/* Positions are computed in pixels, so the trail and camps line up at any width. */
function drawMap() {
  const el = $('.mapscene'), W = el.clientWidth, small = W < 820, base = small ? 300 : 250, H = TIP + 210 + STEP * (WORLDS.length - 1) + base;
  el.style.height = H + 'px';
  const mx = small ? W / 2 : Math.max(W * .58, 610), f = y => (y - TIP) / (H - TIP);
  const pos = i => {
    const y = H - base - i * STEP, amp = small ? W * .05 : Math.min(250, W * .035 + W * .3 * f(y));
    return [(small ? W * .14 : mx) + Math.sin(i * 1.7 + .6) * amp, y];
  };
  $('#mtn').innerHTML = mountain(W, H, mx, TIP);
  const seg = i => { const [a, b] = pos(i), [c, d] = pos(i + 1); return `M${a} ${b}C${a} ${b - STEP * .55} ${c} ${d + STEP * .55} ${c} ${d}`; };
  const cur = campNow(), last = WORLDS.length - 1, top = pos(last);
  const end = small ? '' : `<path d="M${top[0]} ${top[1]}Q${top[0]} ${TIP + 90} ${mx} ${TIP + 10}" class="${worldDone(WORLDS[last]) ? 'walked' : ''}"/>`;
  $('#trail').innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${WORLDS.slice(0, last).map((w, i) => `<path id="seg${i}" d="${seg(i)}" class="${worldDone(w) ? 'walked' : ''}"/>`).join('')}${end}</svg>
  <ol>${WORLDS.map((w, i) => {
    const [x, y] = pos(i), open = unlocked(w), got = w.ch.filter(c => S.done[c.id]).length, left = !small && x > mx;
    const inner = `<span class="node">${worldDone(w) ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-12" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>' : i + 1}</span><span class="sign"><span class="wn"><b>${esc(w.name)}</b><span>${esc(w.topic)}</span><span class="pips" role="img" aria-label="${got} of ${w.ch.length} solved">${w.ch.map(c => `<i class="${S.done[c.id] ? 'on' : ''}${c.boss ? ' boss' : ''}"></i>`).join('')}</span></span>${monster(i)}</span>`;
    return `<li class="camp ${worldDone(w) ? 'done' : open ? 'open' : 'locked'}${left ? ' left' : ''}" style="left:${x}px;top:${y}px">${open ? `<a href="#/w/${w.id}">${inner}</a>` : `<div title="Beat the previous boss to unlock">${inner}<span class="sr">Locked</span></div>`}</li>`;
  }).join('')}</ol><div class="climber">${CLIMBER}</div>`;
  const man = $('.climber'), put = (x, y) => { man.style.transform = `translate(${x - 26}px, ${y - 92}px)`; };
  put(...pos(cur));
  // Walk up to a newly opened camp.
  if (S.pos < cur && !calm()) {
    const path = $('#seg' + (cur - 1)), len = path.getTotalLength(), t0 = performance.now() + 900;
    put(...pos(cur - 1));
    requestAnimationFrame(function walk(t) {
      if (!man.isConnected) return;
      const k = Math.max(0, Math.min(1, (t - t0) / 1800)), e = k * k * (3 - 2 * k), p = path.getPointAtLength(len * e);
      put(p.x, p.y - Math.abs(Math.sin(k * 25)) * 5);
      if (k < 1) requestAnimationFrame(walk);
    });
  }
  if (S.pos !== cur) { S.pos = cur; save(); }
  const y = el.getBoundingClientRect().top + scrollY + pos(cur)[1] - innerHeight * (small ? .5 : .58);
  if (!mapSeen && !calm()) { scrollTo(0, Math.max(0, y - 1100)); setTimeout(() => $('.mapscene') && scrollTo({ top: y, behavior: 'smooth' }), 350); }
  else scrollTo(0, y);
  mapSeen = true;
}

/* ---------- Lesson ---------- */
const SKY = { 1: 'dawn', 2: 'day', 3: 'dusk', 4: 'night' };
function viewWorld(id) {
  const w = WORLDS[id - 1];
  if (!w) return missing();
  if (!unlocked(w)) return `<div class="narrow"><h1>${esc(w.name)}</h1><p>Beat the boss of ${esc(gateOf(w).name)} to open this stop, or unlock everything in your <a href="#/profile">profile</a>.</p><p><a class="btn primary" href="#/map">Back to the map</a></p></div>`;
  const boss = w.ch.at(-1), beaten = worldDone(w);
  return `<article class="world"><header class="banner ${SKY[w.tier]}"><div class="ridge">${ridge(1600, 260, id * 7, 6, 'rgba(20,30,80,.35)')}</div><div class="ridge r2">${ridge(1600, 170, id * 13, 8, 'rgba(10,30,50,.6)')}</div>
    <div class="bannerbody"><p class="crumb"><a href="#/map">Map</a> / Stop ${w.id} of ${WORLDS.length}</p><h1>${esc(w.name)}</h1><p>${esc(w.topic)}</p><a class="btn glass" href="${video(w)}" target="_blank" rel="noopener">Watch this section at ${w.time}</a></div>${figureHtml(FIGURES[id - 1], 'onsky')}</header>
    <div class="cols2"><div class="lesson"><h2>The idea</h2><p>${md(w.intro[0])}</p>${vizHtml(id - 1)}${w.intro.slice(1).map(p => `<p>${md(p)}</p>`).join('')}
    <h2>Try it</h2>${w.examples.map(([cap, sql], i) => `<section class="ex"><h3>${esc(cap)}</h3>${editor('ex' + i, sql)}<button class="btn" data-act="runex" data-i="${i}">Run</button><div class="out" id="exout${i}"></div></section>`).join('')}
    <div class="note"><h3>In SQL Server and elsewhere</h3><p>${md(w.server)}</p></div>
    <section><h2>Quick check</h2>${w.quiz.map((q, i) => `<fieldset class="quiz" data-q="${i}"><legend>${md(q[0])}</legend>${q[1].map((o, j) => `<button data-act="quiz" data-q="${i}" data-a="${j}">${esc(o)}</button>`).join('')}<p class="why" aria-live="polite"></p></fieldset>`).join('')}</section></div>
    <aside><h2>Challenges</h2><ol class="chlist">${w.ch.slice(0, -1).map(c => `<li><a href="#/c/${c.id}"><span>${esc(c.title)}</span>${S.done[c.id] ? starsHtml(S.done[c.id].stars) : `<span class="muted">${c.xp} XP</span>`}</a></li>`).join('')}</ol>
    <a class="bosscard${beaten ? ' beaten' : ''}" href="#/c/${boss.id}">${monster(id - 1)}<span><b>${BOSSES[id - 1][0]}</b><span>${beaten ? 'Defeated' : esc(BOSSES[id - 1][1])}</span>${beaten ? starsHtml(S.done[boss.id].stars) : `<span>${boss.xp} XP</span>`}</span></a>
    <p class="muted small">Know this already? Go straight to the boss.</p></aside></div></article>`;
}

/* ---------- Challenge and boss fight ---------- */
/* The dotted trail: one mark per item, 'done', 'now' or ''. The last one is the boss or summit. */
const stepsHtml = (states, label) => `<ol class="steps${states.length > 10 ? " long" : ""}" role="img" aria-label="${label}">${states.map((s, i) => `<li class="${s}${i === states.length - 1 ? ' boss' : ''}"></li>`).join('')}</ol>`;
let play = null; // the attempt in progress
function viewChallenge(id) {
  const c = byId(id);
  if (!c) return missing();
  if (!unlocked(c.world)) return viewWorld(c.world.id);
  const d = dailyPick(), r = S.review[id], wi = c.world.id - 1;
  play = { c, fails: 0, help: 0, start: Date.now(), solved: false, review: !!(S.done[id] && r && r.due <= dayKey()), daily: d.id === id && !d.done };
  const kind = play.review ? 'Review' : play.daily ? 'Daily challenge' : c.boss ? 'Boss fight' : `Challenge ${c.world.ch.indexOf(c) + 1} of ${c.world.ch.length}`;
  const arena = c.boss ? `<div class="arena ${SKY[c.world.tier]}"><div class="ridge">${ridge(1600, 200, wi * 5 + 3, 7, 'rgba(10,20,60,.4)')}</div><div class="big-boss">${monster(wi)}</div>
    <div class="bossinfo"><h2>${BOSSES[wi][0]}</h2><p id="taunt">${esc(BOSSES[wi][1])}</p><div class="hp" role="img" aria-label="Boss health"><i></i></div><p class="small">${S.done[id] ? 'Rematch. No speed bonus this time.' : 'No hints. Win in <b id="clock">6:00</b> for 20 bonus XP.'}</p></div></div>` : '';
  return `<article class="play${c.boss ? ' bossfight' : ''}"><div class="task"><p class="crumb"><a href="#/w/${c.world.id}">${esc(c.world.name)}</a> / ${kind}</p>${stepsHtml(c.world.ch.map(x => x === c ? 'now' : S.done[x.id] ? 'done' : ''), `${c.world.ch.filter(x => S.done[x.id]).length} of ${c.world.ch.length} solved at this stop`)}${arena}
    <h1>${esc(c.title)}</h1><p class="ask">${md(c.ask)}</p>
    ${editor('ed', play.review ? '' : S.drafts[id] || '')}
    <div class="row"><button class="btn primary" data-act="submit">${c.boss ? 'Attack' : 'Check answer'}</button><button class="btn" data-act="try">Run</button>${c.boss ? '' : '<button class="btn quiet" data-act="hint">Hint</button>'}<button class="btn quiet" data-act="solution">Solution</button><span class="muted small keys"><kbd>Ctrl</kbd> <kbd>Enter</kbd> runs, add <kbd>Shift</kbd> to ${c.boss ? 'attack' : 'check'}</span></div>
    <div id="help"></div><div id="verdict" aria-live="polite"></div><div id="out"></div></div>${schemaHtml(c.ask + ' ' + c.sol)}</article>`;
}
let clock = 0;
function startClock() {
  clearInterval(clock);
  clock = setInterval(() => {
    const el = $('#clock');
    if (!el || !play || play.solved) return clearInterval(clock);
    const left = Math.max(0, 360 - Math.floor((Date.now() - play.start) / 1000));
    if (!left) { el.parentNode.textContent = 'No hints. The speed bonus is gone, but you can still win.'; return clearInterval(clock); }
    el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    el.classList.toggle('low', left < 60);
  }, 500);
}
const replayAnim = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const TAUNTS = ['"Is that all you\'ve got?"', '"My rows are untouched."', '"Try reading the error. I dare you."', '"So close. So very far."'];
function hitEffects(c) {
  const at = $('#ed').getBoundingClientRect();
  clearInterval(clock); sound(c.boss ? 'boss' : 'good');
  burst(at.x + at.width / 2, c.boss ? 260 : at.y + 60, c.boss ? 160 : 60);
  if (c.boss) { $('.arena').classList.add('won'); $('#taunt').textContent = '"Impossible!"'; $('.bossinfo .small').textContent = 'Beaten. The trail is open.'; $('.arena').scrollIntoView({ block: 'nearest' }); }
}
function missEffects(c, fails) {
  sound('bad'); replayAnim($('.task .editor'), 'shake');
  if (c.boss) { replayAnim($('.big-boss'), 'laugh'); $('#taunt').textContent = TAUNTS[(fails - 1) % TAUNTS.length]; }
}
/* Celebrations wait their turn, so a level and a streak on the same solve both get seen. */
const parties = [];
function party(cls, html, confetti) {
  const d = document.createElement('dialog'); d.className = cls; d.setAttribute('aria-labelledby', 'lvt'); d.innerHTML = html;
  const open = () => { document.body.append(d); d.showModal(); sound('level'); burst(innerWidth / 2, innerHeight * .4, confetti); };
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target === d || (b && !b.dataset.act)) d.close(); });
  d.addEventListener('close', () => { d.remove(); parties.shift(); if (parties[0]) parties[0](); });
  if (parties.push(open) === 1) open();
}
const STREAK_LINES = { 7: 'A full week of SQL. This is how habits start.', 30: 'Thirty days of SQL. The mountain knows your name now.', 100: 'One hundred days. Bad queries are scared of you.' };
function streakUp(n, earned) {
  party('levelup streakup', `<div class="rays"></div><div class="party"><svg class="bigflame" viewBox="0 0 24 24" aria-hidden="true"><path d="${FLAME[0]}" fill="#f2703d"/><path d="${FLAME[1]}" fill="#f6c12c"/></svg><h2 id="lvt"><b>${n}</b> days in a row</h2><p>${STREAK_LINES[n]}</p>${earned ? `<p class="earned">${ICON.flake}<span>You earned a streak freeze</span></p>` : ''}<div class="row"><button class="btn gold" autofocus>Keep climbing</button><button class="btn glass" data-act="streakcard" data-n="${n}">Share image</button></div></div>`, 220);
}
function levelUp(l) {
  party('levelup', `<div class="rays"></div><svg class="medal" viewBox="0 0 120 120" aria-hidden="true"><path d="M38 70l-14 46 20-8 12 14 8-42zM82 70l14 46-20-8-12 14-8-42z" fill="#e2573b"/><circle cx="60" cy="52" r="46" fill="#f6c12c"/><circle cx="60" cy="52" r="36" fill="#ffdb6e"/><text x="60" y="66" text-anchor="middle" font-size="40" font-weight="800" fill="#6b4a00">${l}</text></svg><h2 id="lvt">Level ${l}</h2><p>New title: <b>${title()}</b></p><button class="btn gold" autofocus>Keep climbing</button>`, 130);
}

