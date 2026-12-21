/* Runs SQL in the browser (SQLite) and grades answers. */
let SQL = null;
const ROW_CAP = 5000;

/* ---------- SQL Server syntax used in the course, translated to SQLite ---------- */
function translate(sql) {
  // Hide strings and comments so the rewrites can't touch them.
  const kept = [];
  let s = sql.replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\/|"[^"]*"/g, m => `\u0001${kept.push(m) - 1}\u0001`);
  s = s.replace(/^\s*GO\s*$/gim, ';')
    .replace(/\bTRUNCATE\s+TABLE\b/gi, 'DELETE FROM')
    .replace(/\bISNULL\s*\(/gi, 'IFNULL(')
    .replace(/\bLEFT\s*\((?!\s*SELECT\b)/gi, 'str_left(')
    .replace(/\bRIGHT\s*\((?!\s*SELECT\b)/gi, 'str_right(')
    .replace(/\b(DATEADD|DATEDIFF|DATEPART|DATENAME|DATETRUNC)\s*\(\s*([a-z]+)\s*,/gi, "$1('$2',");
  s = s.split(';').map(part => {
    const m = part.match(/^((?:\s|\u0001\d+\u0001)*SELECT\s+(?:DISTINCT\s+)?)TOP\s*(?:\(\s*(\d+)\s*\)|(\d+))\s+/i);
    return m ? m[1] + part.slice(m[0].length) + `\nLIMIT ${m[2] || m[3]}` : part;
  }).join(';');
  return s.replace(/\u0001(\d+)\u0001/g, (_, i) => kept[i]);
}

function addFunctions(db) {
  const D = v => { const d = new Date(String(v).length > 10 ? String(v).replace(' ', 'T') + 'Z' : v + 'T00:00:00Z'); if (isNaN(d)) throw new Error(`Not a date: ${v}`); return d; };
  const iso = d => d.toISOString().slice(0, 10);
  const unit = u => ({ yy: 'year', yyyy: 'year', q: 'quarter', qq: 'quarter', mm: 'month', m: 'month', dd: 'day', d: 'day', wk: 'week', ww: 'week', dw: 'weekday' }[u.toLowerCase()] || u.toLowerCase());
  const names = { month: 'January February March April May June July August September October November December'.split(' '), weekday: 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ') };
  const quarter = d => Math.floor(d.getUTCMonth() / 3) + 1;
  const part = (u, v) => {
    const d = D(v);
    switch (unit(u)) {
      case 'year': return d.getUTCFullYear();
      case 'quarter': return quarter(d);
      case 'month': return d.getUTCMonth() + 1;
      case 'day': return d.getUTCDate();
      case 'weekday': return d.getUTCDay() + 1;
    }
    throw new Error(`Date part not supported here: ${u}`);
  };
  const add = (name, f) => db.create_function(name, f);
  add('LEN', s => s === null ? null : String(s).replace(/ +$/, '').length);
  add('str_left', (s, n) => s === null ? null : String(s).slice(0, n));
  add('str_right', (s, n) => s === null ? null : n > 0 ? String(s).slice(-n) : '');
  add('YEAR', v => v === null ? null : part('year', v));
  add('MONTH', v => v === null ? null : part('month', v));
  add('DAY', v => v === null ? null : part('day', v));
  add('GETDATE', () => new Date().toISOString().slice(0, 19).replace('T', ' '));
  add('EOMONTH', v => { if (v === null) return null; const d = D(v); return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); });
  add('DATEPART', (u, v) => v === null ? null : part(u, v));
  add('DATENAME', (u, v) => { if (v === null) return null; const k = unit(u), p = part(u, v); return names[k] ? names[k][p - 1] : String(p); });
  add('DATETRUNC', (u, v) => {
    if (v === null) return null;
    const d = D(v), y = d.getUTCFullYear(), k = unit(u);
    if (k === 'day') return iso(d);
    if (!['year', 'quarter', 'month'].includes(k)) throw new Error(`Date part not supported here: ${u}`);
    return iso(new Date(Date.UTC(y, k === 'year' ? 0 : k === 'quarter' ? (quarter(d) - 1) * 3 : d.getUTCMonth(), 1)));
  });
  add('DATEADD', (u, n, v) => {
    if (v === null || n === null) return null;
    const d = D(v), k = unit(u), months = { year: 12, quarter: 3, month: 1 }[k], days = { week: 7, day: 1 }[k];
    if (days) d.setUTCDate(d.getUTCDate() + n * days);
    else if (months) {
      const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n * months);
      d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
    } else throw new Error(`Date part not supported here: ${u}`);
    return iso(d);
  });
  add('DATEDIFF', (u, a, b) => {
    if (a === null || b === null) return null;
    const x = D(a), y = D(b), yr = y.getUTCFullYear() - x.getUTCFullYear();
    switch (unit(u)) {
      case 'year': return yr;
      case 'quarter': return yr * 4 + quarter(y) - quarter(x);
      case 'month': return yr * 12 + y.getUTCMonth() - x.getUTCMonth();
      case 'day': return Math.floor(y / 864e5) - Math.floor(x / 864e5);
    }
    throw new Error(`Date part not supported here: ${u}`);
  });
}

function openDb(seed = 1) {
  const db = new SQL.Database();
  db.exec(buildData(seed));
  addFunctions(db);
  return db;
}

/* Runs every statement and returns the last result table. */
function exec(db, sql) {
  let last = null;
  for (const st of db.iterateStatements(translate(sql))) {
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
        got = exec(mine, c.check); want = exec(ref, c.check);
        if (seed === 1) shown = got;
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
