/* Game state, screens and events. */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plusDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
const byId = id => ALL.find(c => c.id === id);
const video = w => `https://www.youtube.com/watch?v=SSKVgrwhzus&t=${w.t}s`;

/* ---------- State ---------- */
const KEY = 'sql-ascent-v1', GOAL = 60, GAPS = [1, 3, 7, 16, 35];
const blank = () => ({ xp: 0, done: {}, review: {}, days: {}, quiz: {}, drafts: {}, badges: {}, daily: {}, unlockAll: false, name: '', reviews: 0, freezes: 0, frozen: {}, sound: true, pos: 0 });
function clean(o) {
  const s = blank();
  if (!o || typeof o !== 'object') return s;
  for (const k in s) if (typeof o[k] === typeof s[k] && o[k] !== null) s[k] = o[k];
  for (const k of ['done', 'review']) for (const id in s[k]) if (!byId(id)) delete s[k][id];
  return s;
}
let S;
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { S = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("Your browser is blocking storage, so progress won't be saved."); } };

const TITLES = ['Row Rookie', 'Column Scout', 'Filter Fighter', 'Join Journeyman', 'Set Specialist', 'Function Smith', 'Null Whisperer', 'Window Watcher', 'Rank Raider', 'CTE Architect', 'Index Alchemist', 'Query Master', 'Disgustingly Good'];
const need = l => 25 * l * (l - 1);
const level = () => { let l = 1; while (S.xp >= need(l + 1)) l++; return l; };
const title = () => TITLES[Math.min(level(), TITLES.length) - 1];
/* A frozen day keeps the streak alive but doesn't add to it. */
const FREEZE_EVERY = 7, FREEZE_MAX = 2, MILESTONES = [7, 30, 100];
const kept = i => S.days[plusDays(i)] || S.frozen[plusDays(i)];
function streak() {
  let n = 0, i = S.days[dayKey()] ? 0 : -1;
  for (; kept(i); i--) if (S.days[plusDays(i)]) n++;
  return n;
}
/* Covers missed days, but only when there are enough freezes to save the streak. */
function useFreezes() {
  let gap = 0;
  while (gap <= S.freezes && !kept(-1 - gap)) gap++;
  if (!gap || gap > S.freezes || !kept(-1 - gap)) return;
  for (let i = 1; i <= gap; i++) S.frozen[plusDays(-i)] = 1;
  S.freezes -= gap; save();
  toast(gap > 1 ? `${gap} streak freezes used` : 'Streak freeze used', `Your ${streak()}-day streak is safe`);
}
const worldDone = w => S.done[w.ch.at(-1).id];
/* Extra stops (Base Camp and later additions) can be skipped, so they never block the trail. */
const gateOf = w => WORLDS.slice(0, w.id - 1).findLast(x => !x.extra);
const unlocked = w => S.unlockAll || !gateOf(w) || WORLDS.slice(gateOf(w).id - 1, w.id - 1).some(worldDone) || w.ch.some(c => S.done[c.id]);
const due = () => ALL.filter(c => S.review[c.id] && S.review[c.id].due <= dayKey());
const solvedCount = () => Object.keys(S.done).length;
function dailyPick() {
  const today = dayKey();
  if (!S.daily[today]) {
    const pool = WORLDS.filter(unlocked).flatMap(w => w.ch.filter(c => !c.boss));
    const h = [...today].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    S.daily = { [today]: { id: pool[h % pool.length].id, done: false } }; save();
  }
  return S.daily[today];
}
const nextUp = () => WORLDS.filter(unlocked).flatMap(w => w.ch).find(c => !S.done[c.id]);

/* id, name, text, goal, progress so far */
const beaten = (...keys) => keys.filter(k => worldDone(WORLDS[at(k)])).length;
const BADGES = [
  ['first', 'First blood', 'Solve your first challenge', 1, solvedCount],
  ['ten', 'Double digits', 'Solve 10 challenges', 10, solvedCount],
  ['fifty', 'Half century', 'Solve 50 challenges', 50, solvedCount],
  ['all', 'Completionist', 'Solve every challenge', ALL.length, solvedCount],
  ['s3', 'Warmed up', '3-day streak', 3, streak],
  ['s7', 'Full week', '7-day streak', 7, streak],
  ['s30', 'Unstoppable', '30-day streak', 30, streak],
  ['join', 'Matchmaker', 'Beat both join bosses', 2, () => beaten(4, 5)],
  ['win', 'Window cleaner', 'Beat all 3 window function bosses', 3, () => beaten(11, 12, 13)],
  ['pure', 'No training wheels', 'Get 3 stars on 25 challenges', 25, () => Object.values(S.done).filter(d => d.stars === 3).length],
  ['rev', 'Long memory', 'Complete 20 reviews', 20, () => S.reviews],
  ['end', 'Summit', 'Beat the final boss', 1, () => beaten(18)]
];
const badgeBar = (n, goal) => `<span class="prog"><i style="transform:scaleX(${Math.min(1, n / goal)})"></i></span>`;
/* The unearned badge closest to done, once it has been started. */
function nextBadge() {
  return BADGES.filter(b => !S.badges[b[0]] && b[3] > 1).map(b => ({ name: b[1], goal: b[3], n: b[4]() })).filter(b => b.n).sort((a, b) => b.n / b.goal - a.n / a.goal)[0];
}

function award(xp, why) {
  useFreezes();
  const before = level(), firstToday = !S.days[dayKey()];
  S.xp += xp; S.days[dayKey()] = (S.days[dayKey()] || 0) + xp;
  if (xp) toast(`+${xp} XP`, why);
  if (level() > before) setTimeout(levelUp, 900, level());
  const st = streak();
  if (firstToday && st) {
    const earned = st % FREEZE_EVERY === 0 && S.freezes < FREEZE_MAX, big = MILESTONES.includes(st);
    if (earned) S.freezes++;
    if (big) setTimeout(streakUp, 900, st, earned);
    else if (earned) toast('Streak freeze earned', 'It covers one missed day');
  }
  for (const [id, name, text, goal, count] of BADGES) if (!S.badges[id] && count() >= goal) { S.badges[id] = dayKey(); toast(`Badge: ${name}`, text); }
  save(); renderTop();
}
function toast(a, b = '') {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<b>${esc(a)}</b> ${esc(b)}`;
  $('#toasts').append(t); setTimeout(() => t.remove(), 4200);
}

/* ---------- Shared pieces ---------- */
const starsHtml = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
function table(r, max = 200) {
  if (r?.msgs) return `<p class="muted small">${r.msgs.map(esc).join('<br>')}</p>` + table({ ...r, msgs: null }, max);
  if (!r) return '<p class="muted">Done. That statement returns no table.</p>';
  if (!r.rows.length) return `<p class="muted">0 rows. Columns: ${r.cols.map(esc).join(', ')}</p>`;
  const cell = v => v === null ? '<td class="null">NULL</td>' : `<td${typeof v === 'number' ? ' class="num"' : ''}>${esc(typeof v === 'number' ? +v.toFixed(6) : v)}</td>`;
  return `<div class="tablewrap" tabindex="0"><table><thead><tr>${r.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.slice(0, max).map(x => `<tr>${x.map(cell).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="muted small">${r.rows.length}${r.capped ? '+' : ''} row${r.rows.length === 1 ? '' : 's'}${r.rows.length > max ? `, first ${max} shown` : ''}</p>`;
}
const KW = /('(?:[^']|'')*'?)|(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|\b(\d+(?:\.\d+)?)\b|\b(SELECT|FROM|WHERE|GROUP|BY|HAVING|ORDER|LIMIT|TOP|DISTINCT|AS|ON|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|UNION|ALL|EXCEPT|INTERSECT|AND|OR|NOT|IN|IS|NULL|LIKE|BETWEEN|EXISTS|CASE|WHEN|THEN|ELSE|END|WITH|RECURSIVE|OVER|PARTITION|ROWS|RANGE|PRECEDING|FOLLOWING|CURRENT|ROW|UNBOUNDED|ASC|DESC|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|ALTER|DROP|ADD|COLUMN|TABLE|VIEW|TEMP|INDEX|TRIGGER|AFTER|BEFORE|BEGIN|EXPLAIN|QUERY|PLAN|PROCEDURE|PROC|EXEC|DECLARE|IF|PRINT|TRY|CATCH|ANY|PRIMARY|KEY|REPLACE(?=\s+VIEW)|GO)\b/gi;
function hl(s) {
  let out = '', i = 0;
  for (const m of s.matchAll(KW)) {
    out += esc(s.slice(i, m.index)) + `<span class="${m[1] ? 'str' : m[2] ? 'com' : m[3] ? 'n' : 'kw'}">${esc(m[0])}</span>`;
    i = m.index + m[0].length;
  }
  return out + esc(s.slice(i));
}
/* Breaks a one-line solution into readable lines. */
function pretty(sql) {
  let depth = 0, out = '';
  const words = sql.split(/(\(|\)|;\s*|(?<!\b(?:LEFT|FULL|CROSS))\s+(?=(?:FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|UNION|EXCEPT|INTERSECT|LEFT JOIN|FULL JOIN|CROSS JOIN|JOIN|SELECT|INSERT|DELETE|BEGIN|END$)\b))/);
  words.forEach((w, i) => {
    if (w === undefined) return;
    if (w === '(') depth++; if (w === ')') depth--;
    out += i % 2 && /^\s+$/.test(w) ? (depth ? ' ' : '\n') : /^;\s*$/.test(w) ? ';\n' : w;
  });
  return out.trim();
}
const editor = (id, value) => `<div class="editor"><pre aria-hidden="true"><code>${hl(value)}\n</code></pre><textarea id="${id}" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-label="SQL editor">${esc(value)}</textarea></div>`;

let SCHEMA = null;
function schema() {
  if (!SCHEMA) {
    const db = openDb();
    SCHEMA = exec(db, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite%'").rows.map(([n]) => ({ n, cols: exec(db, `SELECT name, type FROM pragma_table_info('${n}')`).rows, sample: exec(db, `SELECT * FROM ${n} LIMIT 5`) }));
    db.close();
  }
  return SCHEMA;
}
function schemaHtml(text = '') {
  return `<section class="schema"><h2>Tables</h2>${schema().map(t => `<details${new RegExp(`\\b${t.n}\\b`).test(text) ? ' open' : ''}><summary>${t.n}</summary><p class="cols">${t.cols.map(c => `<code>${c[0]}</code>`).join(' ')}</p>${table(t.sample).replace(/<p class="muted small">.*/, `<p class="muted small">First ${t.sample.rows.length} rows</p>`)}</details>`).join('')}</section>`;
}

/* ---------- Screens ---------- */




function viewReview() {
  const list = due(), up = ALL.filter(c => S.review[c.id] && S.review[c.id].due > dayKey()).sort((a, b) => S.review[a.id].due < S.review[b.id].due ? -1 : 1);
  return `<div class="narrow"><h1>Review</h1><p class="lead">Solved challenges come back after 1, 3, 7, 16 and 35 days. Solving them again from a blank editor is what makes them stick.</p>
  ${list.length ? `<ol class="chlist">${list.map(c => `<li><a href="#/c/${c.id}"><span>${esc(c.title)}</span><span class="muted">${esc(c.world.topic)}</span></a></li>`).join('')}</ol>` : '<p>Nothing is due right now.</p>'}
  ${up.length ? `<h2>Coming up</h2><ul class="plain">${up.slice(0, 10).map(c => `<li>${esc(c.title)} <span class="muted">${S.review[c.id].due}</span></li>`).join('')}</ul>` : ''}</div>`;
}

let boxDb = null;
function viewSandbox() {
  return `<article class="play"><div class="task"><h1>Sandbox</h1><p class="ask">Try anything. Changes to the tables last until you reset or reload.</p>${editor('ed', S.drafts.box || 'SELECT *\nFROM customers;')}
  <div class="row"><button class="btn primary" data-act="box">Run</button><button class="btn" data-act="boxreset">Reset tables</button><span class="muted small keys">Ctrl+Enter runs</span></div><div id="verdict" aria-live="polite"></div><div id="out"></div></div>${schemaHtml('customers')}</article>`;
}

const SITES = [
  ['HackerRank skill tests', 'https://www.hackerrank.com/skills-verification/sql_basic', 'Free, timed SQL tests at Basic, Intermediate and Advanced level. Good for LinkedIn because you earn a certificate.', `After stop ${at(6) + 1} for Basic, stop ${at(15) + 1} for Intermediate, stop ${at('tips') + 1} for Advanced`],
  ['LeetCode SQL 50', 'https://leetcode.com/studyplan/top-sql-50/', 'A 50-problem study plan. Well known to recruiters.', 'After stop 4'],
  ['DataLemur', 'https://datalemur.com/questions', 'Interview-style questions for data roles.', 'After stop 12'],
  ['StrataScratch', 'https://platform.stratascratch.com/coding', 'Interview questions aimed at analysts and data scientists.', 'After stop 12'],
  ['Codewars', 'https://www.codewars.com/kata/search/sql', 'Short SQL puzzles with ranks, honor points and leaderboards.', 'After stop 4'],
  ['W3Schools SQL challenges', 'https://www.w3schools.com/sql/sql_challenges.asp', 'Quick beginner challenges with XP, streaks and leagues.', 'From day one']
];
function viewCompete() {
  return `<div class="narrow"><h1>Compete</h1><p class="lead">This app has no public leaderboard, because your progress stays in your browser. Use it to learn, then test yourself against other people here.</p>
  <ul class="sites">${SITES.map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a><p>${s[2]}</p><p class="muted small">Best time to start: ${s[3].replace(/^A/, 'a').replace(/^F/, 'f')}</p></li>`).join('')}</ul>
  <h2>A daily routine that works</h2><ol><li>Clear your reviews here.</li><li>Watch one video section and finish its challenges.</li><li>Solve one outside problem.</li><li>Once a week, post what you learned with a query you're proud of.</li></ol></div>`;
}

function shareText() {
  const wins = WORLDS.filter(worldDone), n = solvedCount(), st = streak();
  const topics = wins.slice(-3).map(w => w.topic.toLowerCase()).join('; ');
  return `I'm teaching myself SQL in public.

So far: ${n} hands-on challenge${n === 1 ? '' : 's'} solved${wins.length ? ` and ${wins.length} of ${WORLDS.length} topics finished` : ''}${st > 1 ? `, on a ${st}-day streak` : ''}.
${topics ? `\nMost recently: ${topics}.\n` : ''}
One thing that clicked this week: [write yours here]

What SQL concept took you longest to get?

#SQL #DataAnalytics #LearningInPublic`;
}
function freezeHtml() {
  const left = FREEZE_EVERY - streak() % FREEZE_EVERY;
  return `<div class="freezes"><span class="flakes" role="img" aria-label="${S.freezes} of ${FREEZE_MAX} streak freezes ready">${Array.from({ length: FREEZE_MAX }, (_, i) => `<i class="${i < S.freezes ? 'on' : ''}">${ICON.flake}</i>`).join('')}</span>
  <p><b>${S.freezes} of ${FREEZE_MAX} streak freezes ready</b><span>A freeze covers a missed day automatically. ${S.freezes < FREEZE_MAX ? `${left} more day${left > 1 ? 's' : ''} in a row earns ${S.freezes ? 'another' : 'one'}.` : 'You have the most you can hold.'}</span></p></div>`;
}
function viewProfile() {
  const days = Array.from({ length: 84 }, (_, i) => plusDays(i - 83));
  return `<div class="narrow"><h1>Profile</h1>
  <p class="nums"><span><b>${S.xp}</b> XP</span><span><b>${solvedCount()}</b> of ${ALL.length} solved</span><span><b>${WORLDS.filter(worldDone).length}</b> of ${WORLDS.length} bosses</span><span><b>${streak()}</b> day streak</span></p>
  ${stepsHtml(WORLDS.map((w, i) => worldDone(w) ? 'done' : i === campNow() ? 'now' : ''), `Stop ${campNow() + 1} of ${WORLDS.length} on the trail`)}
  ${freezeHtml()}
  <h2>Last 12 weeks</h2><div class="heat" role="img" aria-label="Active on ${days.filter(d => S.days[d]).length} of the last 84 days">${days.map(d => { const x = S.days[d] || 0; return S.frozen[d] && !x ? `<i class="fz" title="${d}: streak freeze"></i>` : `<i class="h${x >= GOAL ? 3 : x >= 30 ? 2 : x ? 1 : 0}" title="${d}: ${x} XP"></i>`; }).join('')}</div>${days.some(d => S.frozen[d]) ? '<p class="muted small">Blue squares are days a freeze covered.</p>' : ''}
  <h2>Badges</h2><ul class="badges">${BADGES.map(([id, name, text, goal, count]) => { const got = S.badges[id], n = Math.min(count(), goal); return `<li class="${got ? 'got' : ''}"><b>${name}</b><span>${text}</span>${got || goal < 2 ? '' : `${badgeBar(n, goal)}<span class="count">${n} of ${goal}</span>`}</li>`; }).join('')}</ul>
  <h2>Share on LinkedIn</h2><p>Replace the bracketed line with something real before posting. You can attach the progress image too.</p>
  <label class="field">Name on the card <input id="name" maxlength="40" value="${esc(S.name)}"></label>
  <textarea id="share" rows="11" aria-label="LinkedIn post text">${esc(shareText())}</textarea>
  <div class="row"><button class="btn primary" data-act="copy">Copy text</button><button class="btn" data-act="card">Save image</button><a class="btn" href="https://www.linkedin.com/feed/" target="_blank" rel="noopener">Open LinkedIn</a></div>
  ${installHtml()}
  <h2>Settings</h2><label class="check"><input type="checkbox" data-act="unlock"${S.unlockAll ? ' checked' : ''}> Unlock every stop</label>
  <p>Progress stays in this browser. To move it to another phone or computer, save a backup here and load it there.</p>
  <div class="row"><button class="btn" data-act="export">Save backup</button><label class="btn">Load backup<input type="file" id="import" accept=".json" class="sr"></label><button class="btn quiet" data-act="wipe">Reset progress</button></div></div>`;
}
const missing = () => '<h1>Page not found</h1><p><a href="#/map">Back to the map</a></p>';

/* ---------- Actions ---------- */
function runSafe(fn, out, verdict) {
  try { const r = fn(); out.innerHTML = table(r); if (verdict) verdict.innerHTML = ''; }
  catch (e) { out.innerHTML = ''; (verdict || out).innerHTML = `<p class="bad">${esc(explain(e.message))}</p>`; }
}
function setHelp(html) { $('#help').innerHTML = html; }

function win(c) {
  const p = play, stars = p.help === 0 ? 3 : p.help === 1 ? 2 : 1, first = !S.done[c.id];
  const secs = Math.round((Date.now() - p.start) / 1000);
  let xp = 0; const why = [];
  if (first) { xp += p.help === 2 ? Math.round(c.xp / 2) : c.xp; why.push('challenge'); }
  if (first && c.boss && p.help === 0 && secs <= 360) { xp += 20; why.push('speed bonus'); }
  if (p.review) { xp += 10; why.push('review'); S.reviews++; }
  if (p.daily) { xp += 25; why.push('daily bonus'); S.daily[dayKey()].done = true; }
  if (first || S.done[c.id].stars < stars) S.done[c.id] = { stars, at: dayKey() };
  if (first || p.review) {
    const box = p.help === 2 ? 0 : first ? 0 : p.help ? 0 : Math.min(S.review[c.id].box + 1, GAPS.length - 1);
    S.review[c.id] = { box, due: plusDays(GAPS[box]) };
  }
  p.solved = true; hitEffects(c); p.review = p.daily = false;
  if (xp) award(xp, why.join(' + ')); else save();
  const nx = c.boss ? WORLDS[c.world.id] : null, sib = c.world.ch[c.world.ch.indexOf(c) + 1];
  const go = c.boss ? (nx ? `<a class="btn primary" href="#/w/${nx.id}">Next stop: ${esc(nx.name)}</a>` : '<a class="btn primary" href="#/profile">You reached the summit. Share it</a>') : `<a class="btn primary" href="#/c/${sib.id}">Next: ${esc(sib.title)}</a>`;
  $('#verdict').innerHTML = `<div class="good"><p><b>${c.boss ? BOSSES[c.world.id - 1][0] + ' is defeated.' : 'Correct.'}</b> ${starsHtml(stars)} ${xp ? `+${xp} XP` : ''}</p>
    ${p.help < 2 ? `<details><summary>Compare with our solution</summary><pre class="sol">${hl(pretty(c.sol))}</pre></details>` : ''}<div class="row">${go}<a class="btn" href="#/w/${c.world.id}">Back to stop</a></div></div>`;
}

const ACTS = {
  sound() { S.sound = !S.sound; save(); renderTop(); sound('tick'); $('[data-act=sound]').focus(); },
  vizplay(b) {
    const f = b.closest('.viz'), k = +f.dataset.k;
    if (b.textContent === 'Pause') return vizStop();
    vizPlay(f, k >= VIZ[f.dataset.viz].steps.length - 1 ? 0 : k ? k + 1 : 0);
  },
  vizstep(b) { const f = b.closest('.viz'); vizStop(); vizShow(f, +f.dataset.k + +b.dataset.d); },
  vizgo(b) { vizStop(); vizShow(b.closest('.viz'), +b.dataset.k); },
  runex(b) { const i = b.dataset.i; runSafe(() => { const db = openDb(); try { return exec(db, $('#ex' + i).value); } finally { db.close(); } }, $('#exout' + i)); },
  quiz(b) {
    const w = WORLDS[location.hash.split('/')[2] - 1], q = w.quiz[b.dataset.q], box = b.closest('fieldset');
    if (box.dataset.done) return;
    const ok = +b.dataset.a === q[2];
    box.dataset.done = ok ? 'y' : 'n';
    box.querySelectorAll('button').forEach((x, j) => { x.setAttribute('aria-disabled', 'true'); if (j === q[2]) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    sound(ok ? 'good' : 'bad');
    box.querySelector('.why').innerHTML = `<b>${ok ? 'Right.' : 'Not quite.'}</b> ${md(q[3])}`;
    const all = [...document.querySelectorAll('.quiz')];
    if (all.every(x => x.dataset.done === 'y') && !S.quiz[w.key]) { S.quiz[w.key] = 1; award(15, 'perfect quick check'); }
  },
  try() {
    const c = play.c, sql = $('#ed').value;
    runSafe(() => { const db = openDb(); try { if (c.setup) db.exec(c.setup); return exec(db, sql); } finally { db.close(); } }, $('#out'), $('#verdict'));
  },
  submit() {
    const p = play, r = grade(p.c, $('#ed').value);
    $('#out').innerHTML = r.shown ? table(r.shown) : '';
    if (r.ok) return win(p.c);
    p.fails++; missEffects(p.c, p.fails);
    $('#verdict').innerHTML = `<p class="bad">${esc(r.msg)}</p>`;
  },
  hint() { play.help = Math.max(play.help, 1); setHelp(`<p class="hint"><b>Hint.</b> ${md(play.c.hint)}</p>`); },
  solution() {
    const wait = play.solved ? 0 : (play.c.boss ? 3 : 2) - play.fails;
    if (wait > 0) return setHelp(`<p class="hint">Try first: the solution opens after ${wait} more checked attempt${wait > 1 ? 's' : ''}.</p>`);
    if (!play.solved) play.help = 2;
    setHelp(`<div class="hint"><b>Solution.</b> Read it, clear your editor, then type it from memory.<pre class="sol">${hl(pretty(play.c.sol))}</pre></div>`);
  },
  box() { runSafe(() => exec(boxDb ||= openDb(), $('#ed').value), $('#out'), $('#verdict')); },
  boxreset() { if (boxDb) boxDb.close(); boxDb = null; $('#out').innerHTML = '<p class="muted">Tables are back to their original state.</p>'; },
  async copy() {
    const t = $('#share');
    try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); }
    toast('Copied', 'Paste it into LinkedIn');
  },
  card: saveCard,
  streakcard(b) { shareImage(drawStreakCard(+b.dataset.n), `sql-streak-${b.dataset.n}-days.png`); },
  unlock(b) { S.unlockAll = b.checked; save(); },
  export() { download(new Blob([JSON.stringify(S)], { type: 'application/json' }), `sql-ascent-${dayKey()}.json`); },
  wipe() { if (confirm('Erase all XP, stars and streaks? This cannot be undone.')) { S = blank(); save(); route(); } }
};
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function drawCard() {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 627;
  const x = c.getContext('2d'), font = (s, w = 600) => x.font = `${w} ${s}px Bahnschrift, "Segoe UI", sans-serif`;
  x.fillStyle = '#0b3d2e'; x.fillRect(0, 0, 1200, 627);
  // One bar per stop, rising left to right; filled when its boss is beaten.
  WORLDS.forEach((w, i) => { x.fillStyle = worldDone(w) ? '#f6c12c' : '#17543f'; const h = 60 + i * 14; x.fillRect(640 + i * 22, 627 - h, 16, h); });
  x.fillStyle = '#f4f7f2'; font(34); x.fillText(S.name || 'My SQL progress', 70, 100);
  font(150, 700); x.fillText(String(solvedCount()), 64, 300);
  font(36, 400); x.fillText(`SQL challenge${solvedCount() === 1 ? '' : 's'} solved`, 70, 355);
  x.fillStyle = '#f6c12c'; font(36); x.fillText(`Level ${level()}: ${title()}`, 70, 450);
  x.fillStyle = '#c6d8cd'; font(28, 400); x.fillText(`${WORLDS.filter(worldDone).length} of ${WORLDS.length} topics finished, ${streak()}-day streak`, 70, 500);
  x.fillText('SQL Ascent', 70, 565);
  return c;
}
function drawStreakCard(n) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 627;
  const x = c.getContext('2d'), font = (s, w = 600) => x.font = `${w} ${s}px "Barlow Semi Condensed", Bahnschrift, "Segoe UI", sans-serif`;
  const g = x.createLinearGradient(0, 0, 0, 627); g.addColorStop(0, '#0d1033'); g.addColorStop(1, '#35408c');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 627);
  const hill = (color, ...p) => { x.fillStyle = color; x.beginPath(); x.moveTo(0, 627); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.lineTo(1200, 627); x.fill(); };
  hill('#2a3478', 0, 520, 260, 400, 480, 520, 760, 330, 1000, 480, 1200, 390); hill('#141b4a', 0, 590, 340, 520, 640, 600, 930, 490, 1200, 570);
  x.save(); x.translate(720, 60); x.scale(18, 18);
  x.fillStyle = '#f2703d'; x.fill(new Path2D(FLAME[0])); x.fillStyle = '#f6c12c'; x.fill(new Path2D(FLAME[1])); x.restore();
  x.fillStyle = '#fff'; font(40); x.fillText(S.name || 'Learning SQL', 70, 105);
  font(250, 700); x.fillText(String(n), 60, 345);
  font(56); x.fillText('days of SQL in a row', 70, 420);
  x.fillStyle = '#f6c12c'; font(34); x.fillText(`${solvedCount()} challenges solved, ${WORLDS.filter(worldDone).length} of ${WORLDS.length} bosses beaten`, 70, 480);
  x.fillStyle = '#dfe5f1'; font(28); x.fillText('SQL Ascent', 70, 590);
  return c;
}
/* Opens the phone's share sheet where there is one, otherwise saves the file. */
function shareImage(canvas, name) {
  canvas.toBlob(async b => {
    const files = [new File([b], name, { type: 'image/png' })];
    if (touch() && navigator.canShare && navigator.canShare({ files })) {
      try { return await navigator.share({ files }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    download(b, name);
  });
}
function saveCard() { drawCard().toBlob(b => download(b, `sql-progress-${dayKey()}.png`)); }

/* ---------- Events and routing ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) ACTS[b.dataset.act](b);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.closest('.editor')) {
    t.previousElementSibling.firstChild.innerHTML = hl(t.value) + '\n';
    if (t.id === 'ed') { S.drafts[location.hash.startsWith('#/c/') ? play.c.id : 'box'] = t.value; save(); }
  } else if (t.id === 'name') { S.name = t.value; save(); }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'import' || !e.target.files[0]) return;
  try {
    const o = JSON.parse(await e.target.files[0].text());
    if (typeof o.xp !== 'number' || !o.done) throw 0;
    S = clean(o); save(); route(); toast('Backup loaded');
  } catch { toast("That file isn't a SQL Ascent backup."); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || !e.target.closest('.editor')) return;
  e.preventDefault();
  if (e.target.id !== 'ed') e.target.closest('.ex').querySelector('[data-act]').click();
  else if ($('[data-act=box]')) ACTS.box();
  else e.shiftKey ? ACTS.submit() : ACTS.try();
});
function route() {
  const [, hash, arg] = location.hash.split('/'), page = hash || pageName();
  const views = { welcome: viewWelcome, map: viewMap, w: () => viewWorld(+arg), c: () => viewChallenge(arg), review: viewReview, sandbox: viewSandbox, compete: viewCompete, profile: viewProfile };
  const draw = () => {
    play = null; vizStop(); figuresStop(); demoRun++;
    document.body.dataset.page = page; document.body.dataset.day = dayKey();
    $('#app').innerHTML = (views[page] || missing)();
    renderTop(); scrollTo(0, 0); vizInit($('#app')); figuresInit($('#app'));
    if (page === 'map') drawMap();
    if (page === 'welcome') demoLoop();
    if (page === 'c' && $('#ed')) { if (!touch()) $('#ed').focus({ preventScroll: true }); startClock(); }
    const h = $('#app h1');
    document.title = page === 'welcome' || !h ? 'SQL Ascent: get disgustingly good at SQL' : `${h.textContent} | SQL Ascent`;
  };
  if (document.startViewTransition && !calm() && !document.hidden) document.startViewTransition(draw).finished.catch(() => {});
  else draw();
}
let sized = innerWidth;
addEventListener('resize', () => { if (innerWidth !== sized && $('.mapscene')) { sized = innerWidth; drawMap(); } });
addEventListener('hashchange', route);
/* The installed app can stay open overnight, so check the streak again when it comes back. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !SQL) return;
  useFreezes(); renderTop();
  if (['map', 'profile'].includes(document.body.dataset.page) && document.body.dataset.day !== dayKey()) route();
});

/* Hosted version only: installable, and works offline after the first visit. */
if (location.protocol.startsWith('http')) {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

(async () => {
  try {
    if (typeof initSqlJs === 'undefined') throw new Error('offline');
    SQL = await initSqlJs();
    useFreezes();
    route();
  } catch (e) {
    $('#app').innerHTML = '<h1>The database engine didn\'t load</h1><p>SQL Ascent fetches it from the internet when it starts. Check your connection, then reload this page.</p>';
    console.error(e);
  }
})();
