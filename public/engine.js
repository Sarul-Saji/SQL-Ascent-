/* Runs SQL in the browser (SQLite) and grades answers. */
let SQL = null;
const ROW_CAP = 5000;

function openDb(seed = 1) {
  const db = new SQL.Database();
  db.exec(buildData(seed));
  addFunctions(db);
  return db;
}

/* Runs every statement and returns the last result table. */
function exec(db, sql) {
  return SCRIPT.test(mask(sql).s) ? runScript(db, sql) : runAll(db, translate(sql));
}
function runAll(db, sql, vars) {
  let last = null;
  for (const st of db.iterateStatements(sql)) {
    if (vars) st.bind(vars);
    const cols = st.getColumnNames(), rows = [];
    let capped = false;
    while (st.step()) {
      if (rows.length >= ROW_CAP) { capped = true; break; }
      rows.push(st.get());
    }
    if (cols.length) last = { cols, rows, capped };
  }
  return last;
}

/* ---------- Grading ---------- */
function norm(v) {
  if (v === null) return null;
  if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v)) v = Number(v);
  return typeof v === 'number' ? Math.round(v * 1e4) / 1e4 + 0 : v;
}

function compare(got, want, ordered) {
  if (!got) return "Your query didn't return a result table. Did you write a SELECT?";
  if (got.capped) return `Your query returned more than ${ROW_CAP} rows. Check the join or the stopping condition.`;
  const w = want.cols.length, g = got.cols.length;
  if (g !== w) return `Expected ${w} column${w > 1 ? 's' : ''}, but you returned ${g}.`;
  if (got.rows.length !== want.rows.length) return `Expected ${want.rows.length} row${want.rows.length === 1 ? '' : 's'}, but you returned ${got.rows.length}.`;
  const key = r => JSON.stringify(r.map(norm));
  const a = got.rows.map(key), b = want.rows.map(key);
  const as = [...a].sort(), bs = [...b].sort();
  if (as.every((x, i) => x === bs[i])) {
    if (!ordered || a.every((x, i) => x === b[i])) return null;
    return 'Right rows, wrong order. Check the sorting in the task.';
  }
  const pool = new Set(b), i = a.findIndex(x => !pool.has(x));
  const bad = i < 0 ? '' : ` Row ${i + 1} doesn't belong: ${got.rows[i].map(v => v === null ? 'NULL' : v).join(' | ')}.`;
  return `The size is right, but some values differ.${bad} Check the column order, calculations and rounding.`;
}

function grade(c, sql) {
  const bare = sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '');
  if (!bare.trim()) return { ok: false, msg: 'Write a query first.' };
  let shown = null;
  for (const seed of [1, 2]) {
    const mine = openDb(seed), ref = openDb(seed);
    try {
      if (c.setup) { mine.exec(c.setup); ref.exec(c.setup); }
      let got = exec(mine, sql);
      if (seed === 1) shown = got;
      let want = exec(ref, c.sol);
      if (c.check) {
        if (c.post) { mine.exec(c.post); ref.exec(c.post); }
        for (const q of [].concat(c.check)) {
          got = exec(mine, q); want = exec(ref, q);
          if (seed === 1) shown = got;
          const msg = Array.isArray(c.check) && compare(got, want, c.order);
          if (msg) return { ok: false, shown, msg: `We ran ${q} to check. ${msg}` };
        }
      }
      if (!(c.plan && c.plan.sql)) {
        const msg = compare(got, want, c.order);
        if (msg) return { ok: false, shown, msg: seed === 1 ? msg : `This matches the data you can see, but fails on a second hidden dataset. Look for a hard-coded value or a missed case. (${msg})` };
      }
      if (c.plan) {
        const plan = exec(mine, 'EXPLAIN QUERY PLAN ' + (c.plan.sql || sql)).rows.map(r => r[3]).join('\n');
        if (!c.plan.yes.test(plan) || (c.plan.no && c.plan.no.test(plan))) return { ok: false, shown, msg: `Not fast enough yet. The current plan is: ${plan.replace(/\n/g, ', then ')}.` };
        if (c.plan.sql) shown = { cols: ['query plan'], rows: plan.split('\n').map(x => [x]) };
      }
    } catch (e) {
      return { ok: false, shown, error: true, msg: explain(e.message) };
    } finally { mine.close(); ref.close(); }
  }
  if (c.must && !c.must[0].test(bare)) return { ok: false, shown, msg: `Right result! ${c.must[1]}` };
  if (c.mustNot && c.mustNot[0].test(bare)) return { ok: false, shown, msg: `Right result! ${c.mustNot[1]}` };
  return { ok: true, shown };
}

/* Adds a plain-language tip to common database errors. */
function explain(m) {
  const tips = [
    [/no such column: (.+)/, x => `There is no column called ${x[1]} here. Check the spelling, the table it belongs to, and that text values are in 'single quotes'.`],
    [/no such table: (.+)/, x => `There is no table called ${x[1]}. Check the table list.`],
    [/ambiguous column name: (.+)/, x => `${x[1]} exists in more than one table. Add the table alias in front, like o.${x[1]}.`],
    [/misuse of aggregate/, () => "An aggregate like SUM can't be used there. To filter on it, use HAVING."],
    [/misuse of window function/, () => 'Window functions are not allowed there. Wrap the query in a CTE or subquery, then filter outside.'],
    [/near "(.+?)": syntax error/, x => `The problem is at or just before "${x[1]}". Look for a missing comma, a missing bracket or a clause in the wrong order.`],
    [/incomplete input/, () => 'The query ends too early. Look for an unclosed bracket or quote.'],
    [/same number of result columns/, () => 'Both queries around a set operator need the same number of columns.'],
    [/no such function: (.+)/, x => `${x[1]} isn't available here. See the lesson for the version that works.`]
  ];
  for (const [re, f] of tips) { const x = m.match(re); if (x) return `${m}. ${f(x)}`; }
  return m;
}

/* Test every reference solution. Run selfTest() in the browser console. */
function selfTest() {
  const bad = [];
  for (const c of ALL) {
    const r = grade(c, c.sol);
    if (!r.ok) bad.push(`${c.id} ${c.title}: ${r.msg}`);
    else if (!r.shown || !r.shown.rows.length) bad.push(`${c.id} ${c.title}: empty result`);
    if (!c.boss && !c.hint) bad.push(`${c.id}: no hint`);
  }
  for (const w of WORLDS) {
    for (const [cap, sql] of w.examples) {
      const db = openDb();
      try { const r = exec(db, sql); if (!r || !r.rows.length) bad.push(`world ${w.id} example "${cap}": empty`); }
      catch (e) { bad.push(`world ${w.id} example "${cap}": ${e.message}`); }
      db.close();
    }
    w.quiz.forEach((q, i) => { if (!q[1][q[2]]) bad.push(`world ${w.id} quiz ${i + 1}: bad answer index`); });
  }
  return { challenges: ALL.length, problems: bad };
}
