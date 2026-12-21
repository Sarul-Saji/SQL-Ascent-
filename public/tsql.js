/* Lets SQL Server syntax from the course run on SQLite.
   translate() rewrites single statements. runScript() handles variables, IF, TRY and stored procedures. */

const BASE_TABLES = ['customers', 'products', 'employees', 'orders', 'orders_archive', 'raw_customers', 'prices', 'logins'];
const TEXT_COLS = new Set('first_name last_name country product category name department email phone status ticker'.split(' '));
const TEXT_FUNCS = /^(upper|lower|trim|ltrim|rtrim|replace|substr|substring|concat|concat_ws|str_left|str_right|ms_format|ms_style|datename|printf|string_agg|group_concat)$/i;
const PASS_FUNCS = /^(coalesce|ifnull|isnull|nullif|iif|min|max|cast|)$/i;

/* Hides strings, quoted names and comments so the rewrites can't touch them. */
function mask(sql, kept = []) {
  const s = sql.replace(/\bN?('(?:[^']|'')*')|'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\/|"[^"]*"|\[[^\]\n]*\]/g, (m, n) => {
    if (m.startsWith('--') || m.startsWith('/*')) return ' ';
    const str = n || m, mark = str[0] === "'" ? '\u0001' : '\u0002';
    return `${mark}${kept.push(str) - 1}${mark}`;
  });
  return { s, kept };
}
const unmask = (s, kept) => s.replace(/[\u0001\u0002](\d+)[\u0001\u0002]/g, (_, i) => kept[i]);

/* Index of the bracket that closes the one at i. */
function closing(s, i) {
  for (let d = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && !--d) return i; }
  return -1;
}
function splitTop(s, sep = ',') {
  const out = ['']; let d = 0;
  for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === sep && !d) out.push(''); else out[out.length - 1] += c; }
  return out;
}
/* First match of re outside brackets, from index i. */
function findTop(s, re, i = 0) {
  const g = new RegExp(re.source, 'gi'); g.lastIndex = i;
  for (let m; (m = g.exec(s));) {
    let d = 0;
    for (let k = i; k < m.index; k++) { if (s[k] === '(') d++; if (s[k] === ')') d--; }
    if (!d) return m;
    if (!m[0]) g.lastIndex++;
  }
  return null;
}
/* Replaces each name(...) call, inner calls first. */
function calls(s, name, f) {
  for (const m of [...s.matchAll(new RegExp(`\\b${name}\\s*\\(`, 'gi'))].reverse()) {
    const open = m.index + m[0].length - 1, end = closing(s, open);
    if (end < 0) continue;
    const r = f(s.slice(open + 1, end), m[0]);
    if (r != null) s = s.slice(0, m.index) + r + s.slice(end + 1);
  }
  return s;
}

function convertTo(type, e, soft, style) {
  const [, t, a, b] = type.trim().match(/^(\w+)\s*(?:\(\s*(\w+)\s*(?:,\s*(\d+)\s*)?\))?/) || [], u = (t || '').toUpperCase();
  if (u === 'DATE') return `ms_date(${e}, ${soft})`;
  if (/^(DATETIME2?|SMALLDATETIME)$/.test(u)) return `ms_datetime(${e}, ${soft})`;
  if (/^(INT|INTEGER|BIGINT|SMALLINT|TINYINT)$/.test(u)) return `ms_int(${e}, ${soft})`;
  if (/^(FLOAT|REAL|MONEY)$/.test(u)) return `ms_real(${e}, ${soft})`;
  if (/^(DECIMAL|NUMERIC)$/.test(u)) return `ROUND(ms_real(${e}, ${soft}), ${b || 0})`;
  if (/CHAR$|^TEXT$/.test(u)) {
    const x = style ? `ms_style(${e}, ${style})` : `CAST(${e} AS TEXT)`;
    return /^\d+$/.test(a || '') ? `SUBSTR(${x}, 1, ${a})` : x;
  }
  return null;
}

/* In SQL Server + also joins text. SQLite needs || for that. */
function plusToConcat(s, textVars) {
  if (!s.includes('+')) return s;
  const t = [...s.matchAll(/\u0001\d+\u0001|\u0002\d+\u0002|@?[A-Za-z_#][\w.#]*|\d+(?:\.\d+)?|\S/g)].map(m => ({ v: m[0], i: m.index }));
  const word = x => x && /^[@A-Za-z_]/.test(x.v);
  const isText = (a, b) => { // tokens a to b hold text?
    for (let k = a; k <= b; k++) {
      const x = t[k].v;
      if (x[0] === '\u0001') return true;
      if (word(t[k]) && t[k + 1]?.v === '(') { if (TEXT_FUNCS.test(x)) return true; continue; }
      if (textVars.has(x.toLowerCase()) || TEXT_COLS.has(x.split('.').pop().toLowerCase())) return true;
    }
    return false;
  };
  const group = (name, a, b) => TEXT_FUNCS.test(name) || (PASS_FUNCS.test(name) && isText(a, b));
  const left = k => {
    if (t[k]?.v !== ')') return t[k] && isText(k, k);
    let d = 0, j = k;
    for (; j >= 0; j--) { if (t[j].v === ')') d++; if (t[j].v === '(' && !--d) break; }
    return group(word(t[j - 1]) ? t[j - 1].v : '', j, k);
  };
  const right = k => {
    const call = word(t[k]) && t[k + 1]?.v === '(';
    if (!call && t[k]?.v !== '(') return t[k] && isText(k, k);
    let d = 0, j = call ? k + 1 : k; const from = j;
    for (; j < t.length; j++) { if (t[j].v === '(') d++; if (t[j].v === ')' && !--d) break; }
    return group(call ? t[k].v : '', from, Math.min(j, t.length - 1));
  };
  const hits = t.map((x, k) => x.v === '+' && (left(k - 1) || right(k + 1)) ? x.i : -1).filter(i => i >= 0);
  for (const i of hits.reverse()) s = s.slice(0, i) + '||' + s.slice(i + 1);
  return s;
}

function topToLimit(s) {
  const re = /\bSELECT\s+(DISTINCT\s+)?TOP\s*(?:\(\s*(\d+|@\w+)\s*\)|(\d+)\b)(?!\s*PERCENT)/gi, setOp = /\b(?:UNION|EXCEPT|INTERSECT)\b/i;
  for (const m of [...s.matchAll(re)].reverse()) {
    const from = m.index + m[0].length;
    let end = from;
    for (let d = 0; end < s.length; end++) { if (s[end] === '(') d++; else if (s[end] === ')' && --d < 0) break; else if (s[end] === ';' && !d) break; }
    const op = findTop(s.slice(0, end), setOp, from);
    if (op) end = op.index;
    const q = `SELECT ${m[1] || ''}${s.slice(from, end).trimEnd()}\nLIMIT ${m[2] || m[3]}`;
    const wrap = op || /\b(?:UNION(?:\s+ALL)?|EXCEPT|INTERSECT)\s*$/i.test(s.slice(0, m.index));
    s = s.slice(0, m.index) + (wrap ? `SELECT * FROM (${q})` : q) + ' ' + s.slice(end);
  }
  return s;
}

function anyAll(s) {
  for (const m of [...s.matchAll(/(<>|!=|>=|<=|=|>|<)\s*(ANY|SOME|ALL)\s*\(/gi)].reverse()) {
    const open = m.index + m[0].length - 1, end = closing(s, open), q = s.slice(open, end + 1), op = m[1], all = m[2].toUpperCase() === 'ALL';
    if (end < 0) continue;
    const pick = f => `${op} (WITH ms_list(v) AS ${q} SELECT ${f}(v) FROM ms_list)`;
    const r = op === '=' && !all ? `IN ${q}` : /<>|!=/.test(op) && all ? `NOT IN ${q}` : op[0] === '>' ? pick(all ? 'MAX' : 'MIN') : op[0] === '<' && op !== '<>' ? pick(all ? 'MIN' : 'MAX') : null;
    if (r) s = s.slice(0, m.index) + r + s.slice(end + 1);
  }
  return s;
}

function selectInto(part) {
  if (!/^\s*(SELECT|WITH)\b/i.test(part)) return part;
  const m = findTop(part, /\bINTO\s+("#?\w+"|\u0002\d+\u0002|[\w.]+)(\/\*temp\*\/)?/);
  if (!m || /\bINSERT\s*$/i.test(part.slice(0, m.index))) return part;
  return `CREATE ${m[2] ? 'TEMP ' : ''}TABLE ${m[1]} AS ${part.slice(0, m.index)}${part.slice(m.index + m[0].length)}`;
}

function translate(sql, textVars = new Set()) {
  let { s, kept } = mask(sql);
  if (/\bCOLUMNSTORE\b/i.test(s)) throw new Error('Columnstore indexes only exist in SQL Server, so try this one there');
  s = s.replace(/^\s*GO\s*$/gim, ';')
    .replace(/^\s*USE\s+\w+\s*(?=;|$)/gim, '')
    // Temp tables: #name
    .replace(/(CREATE\s+)TABLE(\s+)#/gi, '$1TEMP TABLE$2#')
    .replace(/#(\w+)/g, (_, n, i, all) => (BASE_TABLES.includes(n.toLowerCase()) ? `"#${n}"` : n) + (/\bINTO\s+$/i.test(all.slice(0, i)) ? '/*temp*/' : ''))
    // Tables and indexes
    .replace(/\bTRUNCATE\s+TABLE\b/gi, 'DELETE FROM')
    .replace(/\bINT(?:EGER)?\s+IDENTITY\s*(?:\([^)]*\))?(?:\s+NOT\s+NULL)?(?:\s+PRIMARY\s+KEY)?/gi, 'INTEGER PRIMARY KEY')
    .replace(/(\bALTER\s+TABLE\s+\S+\s+ADD\s+(?![^;]*\bDEFAULT\b)[^;]*?)\s+NOT\s+NULL/gi, '$1')
    .replace(/\bCREATE\s+(UNIQUE\s+)?(?:NON)?CLUSTERED\s+INDEX\b/gi, (_, u) => `CREATE ${u || ''}INDEX`)
    .replace(/(\bCREATE\s[^;]*?\bINDEX\b[^;]*?)\)\s*INCLUDE\s*\(([^)]*)\)/gi, '$1, $2)')
    .replace(/\b(DROP\s+INDEX\s+(?:IF\s+EXISTS\s+)?\w+)\s+ON\s+[\w.]+/gi, '$1')
    .replace(/\b(?:CREATE\s+OR\s+ALTER|ALTER)\s+VIEW\s+([\w.]+)/gi, 'DROP VIEW IF EXISTS $1; CREATE VIEW $1')
    // Functions
    .replace(/\bISNULL\s*\(/gi, 'IFNULL(')
    .replace(/\bFORMAT\s*\(/gi, 'ms_format(')
    .replace(/\bLEFT\s*\((?!\s*SELECT\b)/gi, 'str_left(')
    .replace(/\bRIGHT\s*\((?!\s*SELECT\b)/gi, 'str_right(')
    .replace(/\b(DATEADD|DATEDIFF|DATEPART|DATENAME|DATETRUNC)\s*\(\s*([a-z_]+)\s*,/gi, "$1('$2',")
    .replace(/\bOFFSET\s+(\d+)\s+ROWS?\s+FETCH\s+(?:NEXT|FIRST)\s+(\d+)\s+ROWS?\s+ONLY\b/gi, 'LIMIT $2 OFFSET $1');
  for (const [name, soft] of [['CAST', 0], ['TRY_CAST', 1]]) s = calls(s, name, inner => {
    let at = null;
    for (let m, i = 0; (m = findTop(inner, /\bAS\b/, i)); i = m.index + 2) at = m;
    return at && convertTo(inner.slice(at.index + 2), inner.slice(0, at.index).trim(), soft);
  });
  for (const [name, soft] of [['CONVERT', 0], ['TRY_CONVERT', 1]]) s = calls(s, name, inner => {
    const [type, e, style] = splitTop(inner);
    return e && convertTo(type, e.trim(), soft, style && style.trim());
  });
  s = topToLimit(anyAll(s));
  s = plusToConcat(s, textVars);
  s = s.split(';').map(selectInto).join(';').replace(/\/\*temp\*\//g, '');
  return unmask(s, kept);
}

/* ---------- Scripts: variables, IF, TRY, PRINT, procedures, SQL Server triggers ---------- */
const SCRIPT = /\b(?:CREATE|ALTER)\s+(?:PROC|PROCEDURE|TRIGGER)\b|\bEXEC(?:UTE)?\b|\bDECLARE\b|\bPRINT\b|\bBEGIN\s+TRY\b|^\s*IF\b/im;

function runScript(db, sql, env = { vars: {}, text: new Set() }, out = { last: null, msgs: [] }) {
  const kept = [], { s } = mask(sql, kept);
  const run = st => {
    const plain = unmask(st, kept);
    for (const [v] of st.matchAll(/@\w+/g)) if (!(v.toLowerCase() in env.vars)) throw new Error(`Must declare the variable ${v}`);
    if (/[/%]\s*0(?![.\d])/.test(st)) throw new Error('Divide by zero error encountered');
    // SQLite variable names are case sensitive, SQL Server's are not.
    const low = plain.replace(/'(?:[^']|'')*'|@\w+/g, m => m[0] === '@' ? m.toLowerCase() : m);
    return runAll(db, translate(low, env.text), env.vars);
  };
  const value = e => { const r = run(`SELECT ${e}`); return r.rows.length ? r.rows[0][0] : null; };
  const declare = (name, type, e) => {
    if (/CHAR|TEXT/i.test(type)) env.text.add(name.toLowerCase());
    env.vars[name.toLowerCase()] = e == null ? null : value(`CAST(${e} AS ${type})`);
    (env.types ||= {})[name.toLowerCase()] = type;
  };
  const assign = (name, v) => {
    const k = name.toLowerCase();
    if (!(k in env.vars)) throw new Error(`Must declare the variable ${name}`);
    env.vars[k] = v;
  };
  const NEXT = 'EXEC|EXECUTE|PRINT|DECLARE|IF|SET\\s+@';
  const stop = (p, simple) => {
    const m = findTop(s, new RegExp(`;|\\n\\s*(?=(?:${simple ? NEXT + '|SELECT|UPDATE|INSERT|DELETE|CREATE|DROP|BEGIN' : NEXT})\\b)`), p);
    return m ? m.index : s.length;
  };
  // From BEGIN to its END. CASE ... END pairs count too.
  const blockAt = p => {
    const re = /\b(BEGIN|CASE|END)\b(?:\s+(?:TRY|CATCH)\b)?/gi; re.lastIndex = p;
    let d = 0, from = p;
    for (let m; (m = re.exec(s));) {
      if (/^END/i.test(m[0])) { if (!--d) return { from, to: m.index, next: re.lastIndex }; }
      else if (!d++) from = re.lastIndex;
    }
    throw new Error('A BEGIN has no matching END');
  };
  const block = (from, to) => runScript(db, unmask(s.slice(from, to), kept), env, out);
  const skip = p => p + s.slice(p).match(/^[\s;]*/)[0].length;

  const one = (p, live) => {
    p = skip(p);
    const rest = s.slice(p); let m;
    if ((m = rest.match(/^GO\b[ \t]*(?=\n|$)/i))) return p + m[0].length;
    if ((m = rest.match(/^(?:CREATE(?:\s+OR\s+ALTER)?|ALTER)\s+PROC(?:EDURE)?\s+([\w.]+)/i))) {
      const as = findTop(s, /\bAS\b/, p + m[0].length);
      if (!as) throw new Error('A procedure needs AS before its body');
      const params = splitTop(s.slice(p + m[0].length, as.index).trim().replace(/^\(([\s\S]*)\)$/, '$1')).filter(x => x.trim()).map(x => {
        const q = x.trim().match(/^(@\w+)\s+(?:AS\s+)?(\w+(?:\s*\([^)]*\))?)\s*(?:=\s*([\s\S]+))?$/i);
        if (!q) throw new Error(`Can't read the parameter ${unmask(x.trim(), kept)}. Write it as @name type`);
        return { name: q[1], type: q[2], def: q[3] && unmask(q[3], kept) };
      });
      const start = skip(as.index + 2), b = /^BEGIN\b(?!\s+TRY)/i.test(s.slice(start)) ? blockAt(start) : null;
      const end = b ? b.next : (findTop(s, /\n\s*GO\s*(?=\n|$)/, start)?.index ?? s.length);
      if (live) (db.procs ||= {})[m[1].toLowerCase()] = { params, body: unmask(b ? s.slice(b.from, b.to) : s.slice(start, end), kept) };
      return end;
    }
    if ((m = rest.match(/^CREATE\s+TRIGGER\b/i))) {
      const at = findTop(s, /\bBEGIN\b/, p); if (!at) throw new Error('A trigger needs BEGIN ... END around its body');
      const b = blockAt(at.index);
      if (live) run(trigger(db, s.slice(p, at.index), s.slice(b.from, b.to)));
      return b.next;
    }
    if ((m = rest.match(/^BEGIN\s+TRY\b/i))) {
      const t = blockAt(p), c = skip(t.next);
      if (!/^BEGIN\s+CATCH\b/i.test(s.slice(c))) throw new Error('BEGIN TRY needs a BEGIN CATCH after END TRY');
      const k = blockAt(c);
      if (live) try { block(t.from, t.to); } catch (e) {
        const msg = `'${e.message.replace(/'/g, "''")}'`;
        runScript(db, unmask(s.slice(k.from, k.to), kept).replace(/\bERROR_MESSAGE\s*\(\s*\)/gi, () => msg).replace(/\bERROR_(?:NUMBER|LINE|SEVERITY|STATE|PROCEDURE)\s*\(\s*\)/gi, 'NULL'), env, out);
      }
      return k.next;
    }
    if (/^BEGIN\b/i.test(rest)) { const b = blockAt(p); if (live) block(b.from, b.to); return b.next; }
    if (/^IF\b/i.test(rest)) {
      const body = findTop(s, /\b(?:BEGIN|SELECT|PRINT|EXEC|EXECUTE|UPDATE|DELETE|INSERT|SET|DROP|CREATE|RETURN)\b/, p + 2);
      if (!body) throw new Error('IF needs something to run after its condition');
      const yes = live && value(`CASE WHEN ${s.slice(p + 2, body.index)} THEN 1 ELSE 0 END`) === 1;
      const next = one(body.index, yes), e = skip(next);
      return /^ELSE\b/i.test(s.slice(e)) ? one(e + 4, live && !yes) : next;
    }
    const simple = /^(?:EXEC|EXECUTE|PRINT|DECLARE|SET)\b/i.test(rest), end = stop(p + 1, simple), st = s.slice(p, end).trim();
    if (!live || !st || /^RETURN\b/i.test(st)) return end;
    if ((m = st.match(/^DECLARE\s+([\s\S]+)$/i))) {
      for (const x of splitTop(m[1])) {
        const q = x.trim().match(/^(@\w+)\s+(?:AS\s+)?(\w+(?:\s*\([^)]*\))?)\s*(?:=\s*([\s\S]+))?$/i);
        if (!q) throw new Error(`Can't read DECLARE ${unmask(x.trim(), kept)}. Write it as DECLARE @name type`);
        declare(q[1], q[2], q[3]);
      }
    } else if ((m = st.match(/^SET\s+(@\w+)\s*=\s*([\s\S]+)$/i))) assign(m[1], value(m[2]));
    else if ((m = st.match(/^PRINT\b\s*([\s\S]+)$/i))) { const v = value(m[1]); out.msgs.push(v === null ? '' : String(v)); }
    else if ((m = st.match(/^THROW\b(?:[^,]+,\s*([^,]+))?/i))) throw new Error(m[1] ? String(value(m[1])) : 'Error thrown');
    else if ((m = st.match(/^EXEC(?:UTE)?\s+([\w.]+)\s*([\s\S]*)$/i))) {
      const proc = (db.procs || {})[m[1].toLowerCase()];
      if (!proc) throw new Error(`Could not find stored procedure ${m[1]}`);
      const args = m[2].trim() ? splitTop(m[2]).map(x => x.trim().match(/^(?:(@\w+)\s*=\s*)?([\s\S]+)$/)) : [];
      const inner = { vars: {}, text: new Set() };
      for (const a of args) if (a[1] && !proc.params.some(q => q.name.toLowerCase() === a[1].toLowerCase())) throw new Error(`${a[1]} is not a parameter of ${m[1]}`);
      if (args.length > proc.params.length) throw new Error(`Procedure ${m[1]} has too many arguments`);
      proc.params.forEach((q, i) => {
        const a = args.find(x => x[1] && x[1].toLowerCase() === q.name.toLowerCase()) || (args[i] && !args[i][1] ? args[i] : null);
        if (!a && q.def == null) throw new Error(`Procedure ${m[1]} expects the parameter ${q.name}, which was not supplied`);
        const e = a ? a[2] : mask(q.def, kept).s.trim();
        if (/CHAR|TEXT/i.test(q.type)) inner.text.add(q.name.toLowerCase());
        inner.vars[q.name.toLowerCase()] = value(`CAST(${e} AS ${q.type})`);
      });
      runScript(db, proc.body, inner, out);
    } else if (/^SELECT\s+@\w+\s*=/i.test(st)) {
      const from = findTop(st, /\bFROM\b/), list = splitTop(st.slice(6, from ? from.index : st.length)).map(x => x.trim().match(/^(@\w+)\s*=\s*([\s\S]+)$/));
      if (list.some(x => !x)) throw new Error("A SELECT that sets variables can't also return columns");
      const r = run(`SELECT ${list.map(x => x[2]).join(', ')} ${from ? st.slice(from.index) : ''}`);
      if (r.rows.length) list.forEach((x, i) => assign(x[1], r.rows.at(-1)[i]));
    } else out.last = run(st) || out.last;
    return end;
  };
  for (let p = skip(0); p < s.length; p = skip(p)) p = one(p, true);
  if (!out.last && out.msgs.length) return { cols: ['messages'], rows: out.msgs.map(x => [x]), capped: false };
  if (out.last && out.msgs.length) out.last.msgs = out.msgs;
  return out.last;
}

/* CREATE TRIGGER name ON table AFTER INSERT AS BEGIN ... FROM INSERTED END */
function trigger(db, head, body) {
  const m = head.match(/^CREATE\s+TRIGGER\s+([\w.]+)\s+ON\s+([\w.]+)\s+(?:AFTER|FOR)\s+(INSERT|UPDATE|DELETE)\s+AS\s*$/i);
  if (m) {
    const cols = db.exec(`SELECT name FROM pragma_table_info('${m[2]}')`)[0]?.values.map(x => x[0]) || [];
    head = `CREATE TRIGGER ${m[1]} AFTER ${m[3]} ON ${m[2]} `;
    body = body.replace(/\b(FROM|JOIN)\s+(INSERTED|DELETED)\b(\s+(?:AS\s+)?(?!WHERE|JOIN|INNER|LEFT|ON|GROUP|ORDER|END|UNION)[A-Za-z_]\w*)?/gi, (_, f, t, alias) =>
      `${f} (SELECT ${cols.map(c => `${/^I/i.test(t) ? 'NEW' : 'OLD'}.${c} AS ${c}`).join(', ')})${alias || ' AS ' + t}`);
  }
  return `${head}BEGIN ${body.trim().replace(/;?$/, ';')} END`;
}

/* ---------- SQL Server functions ---------- */
function addFunctions(db) {
  const D = v => { const t = String(v).trim(), d = new Date(t.length > 10 ? t.replace(' ', 'T').replace(/Z?$/, 'Z') : t + 'T00:00:00Z'); if (isNaN(d) || !/^\d{4}-\d\d-\d\d/.test(t)) throw new Error(`Not a date: ${v}`); return d; };
  const iso = d => d.toISOString().slice(0, 10), full = d => d.toISOString().slice(0, 19).replace('T', ' ');
  const like = (v, d) => String(v).length > 10 ? full(d) : iso(d);
  const UNITS = { yy: 'year', yyyy: 'year', q: 'quarter', qq: 'quarter', mm: 'month', m: 'month', dy: 'dayofyear', y: 'dayofyear', dd: 'day', d: 'day', wk: 'week', ww: 'week', isowk: 'iso_week', isoww: 'iso_week', dw: 'weekday', hh: 'hour', mi: 'minute', n: 'minute', ss: 'second', s: 'second' };
  const unit = u => UNITS[u.toLowerCase()] || u.toLowerCase();
  const names = { month: 'January February March April May June July August September October November December'.split(' '), weekday: 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ') };
  const quarter = d => Math.floor(d.getUTCMonth() / 3) + 1, DAY = 864e5, MS = { week: 7 * DAY, day: DAY, hour: 36e5, minute: 6e4, second: 1e3 };
  const nope = u => { throw new Error(`Date part not supported here: ${u}`); };
  const part = (u, v) => {
    const d = D(v), jan1 = Date.UTC(d.getUTCFullYear(), 0, 1), doy = Math.floor((d - jan1) / DAY) + 1;
    switch (unit(u)) {
      case 'year': return d.getUTCFullYear();
      case 'quarter': return quarter(d);
      case 'month': return d.getUTCMonth() + 1;
      case 'day': return d.getUTCDate();
      case 'dayofyear': return doy;
      case 'weekday': return d.getUTCDay() + 1;
      case 'week': return Math.floor((doy - 1 + new Date(jan1).getUTCDay()) / 7) + 1;
      case 'iso_week': { const th = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 4 - (d.getUTCDay() || 7))); return Math.ceil(((th - Date.UTC(th.getUTCFullYear(), 0, 1)) / DAY + 1) / 7); }
      case 'hour': return d.getUTCHours();
      case 'minute': return d.getUTCMinutes();
      case 'second': return d.getUTCSeconds();
    }
    nope(u);
  };
  // A length of -1 tells SQLite the function takes any number of arguments.
  // SQLite only shows an error message when a plain string is thrown.
  const add = (name, f, any) => {
    const g = (...a) => { try { return f(...a); } catch (e) { throw e.message || String(e); } };
    Object.defineProperty(g, 'length', { value: any ? -1 : f.length });
    db.create_function(name, g);
  };
  const nn = f => v => v === null ? null : f(v);
  add('LEN', nn(s => String(s).replace(/ +$/, '').length));
  add('str_left', (s, n) => s === null ? null : String(s).slice(0, n));
  add('str_right', (s, n) => s === null ? null : n > 0 ? String(s).slice(-n) : '');
  add('CHARINDEX', (a, b) => a === null || b === null ? null : String(b).toLowerCase().indexOf(String(a).toLowerCase()) + 1);
  add('YEAR', nn(v => part('year', v)));
  add('MONTH', nn(v => part('month', v)));
  add('DAY', nn(v => part('day', v)));
  add('GETDATE', () => full(new Date()));
  add('SYSDATETIME', () => full(new Date()));
  add('EOMONTH', (v, n = 0) => { if (v === null) return null; const d = D(v); return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1 + (n || 0), 0))); }, true);
  add('ISDATE', v => { try { D(v); return 1; } catch { return 0; } });
  add('DATEPART', (u, v) => v === null ? null : part(u, v));
  add('DATENAME', (u, v) => { if (v === null) return null; const k = unit(u), p = part(u, v); return names[k] ? names[k][p - 1] : String(p); });
  add('DATETRUNC', (u, v) => {
    if (v === null) return null;
    const d = D(v), y = d.getUTCFullYear(), k = unit(u);
    if (k === 'day') return like(v, new Date(Math.floor(d / DAY) * DAY));
    if (k === 'week') return like(v, new Date((Math.floor(d / DAY) - d.getUTCDay()) * DAY));
    if (['hour', 'minute', 'second'].includes(k)) return like(v, new Date(Math.floor(d / MS[k]) * MS[k]));
    if (!['year', 'quarter', 'month'].includes(k)) nope(u);
    return like(v, new Date(Date.UTC(y, k === 'year' ? 0 : k === 'quarter' ? (quarter(d) - 1) * 3 : d.getUTCMonth(), 1)));
  });
  add('DATEADD', (u, n, v) => {
    if (v === null || n === null) return null;
    const k = unit(u), months = { year: 12, quarter: 3, month: 1 }[k];
    let d = D(v);
    if (MS[k]) d = new Date(+d + n * MS[k]);
    else if (months) {
      const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n * months);
      d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
    } else nope(u);
    return MS[k] < DAY ? full(d) : like(v, d);
  });
  add('DATEDIFF', (u, a, b) => {
    if (a === null || b === null) return null;
    const x = D(a), y = D(b), yr = y.getUTCFullYear() - x.getUTCFullYear(), k = unit(u);
    if (k === 'year') return yr;
    if (k === 'quarter') return yr * 4 + quarter(y) - quarter(x);
    if (k === 'month') return yr * 12 + y.getUTCMonth() - x.getUTCMonth();
    if (k === 'week') { const w = d => Math.floor((Math.floor(d / DAY) + 4) / 7); return w(y) - w(x); }
    if (!MS[k]) nope(u);
    return Math.floor(y / MS[k]) - Math.floor(x / MS[k]);
  });
  // Conversions. With soft = 1 (TRY_CAST) a failure gives NULL.
  const conv = (name, f) => add(name, (v, soft) => { if (v === null) return null; try { return f(v); } catch (e) { if (soft) return null; throw e; } });
  const num = v => { const n = Number(v); if (String(v).trim() === '' || isNaN(n)) throw new Error(`Conversion failed when converting '${v}' to a number`); return n; };
  conv('ms_date', v => iso(D(v)));
  conv('ms_datetime', v => full(D(v)));
  conv('ms_real', num);
  conv('ms_int', v => { if (typeof v === 'string' && v.includes('.')) throw new Error(`Conversion failed when converting '${v}' to INT`); return Math.trunc(num(v)); });
  const pad = (n, k = 2) => String(n).padStart(k, '0');
  const dateFmt = (v, f) => {
    const d = D(v), M = d.getUTCMonth(), w = d.getUTCDay(), H = d.getUTCHours(), h = H % 12 || 12;
    if (f === 'd') f = 'M/d/yyyy'; if (f === 'D') f = 'dddd, MMMM d, yyyy';
    if (f === 'Y' || f === 'y') f = 'MMMM yyyy'; if (f === 'M' || f === 'm') f = 'MMMM d';
    const T = { yyyy: d.getUTCFullYear(), yy: pad(d.getUTCFullYear() % 100), MMMM: names.month[M], MMM: names.month[M].slice(0, 3), MM: pad(M + 1), M: M + 1, dddd: names.weekday[w], ddd: names.weekday[w].slice(0, 3), dd: pad(d.getUTCDate()), d: d.getUTCDate(), HH: pad(H), H, hh: pad(h), h, mm: pad(d.getUTCMinutes()), m: d.getUTCMinutes(), ss: pad(d.getUTCSeconds()), s: d.getUTCSeconds(), tt: H < 12 ? 'AM' : 'PM' };
    return f.replace(/yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|tt/g, k => T[k]);
  };
  const numFmt = (v, f) => {
    const fix = (n, k) => n.toLocaleString('en-US', { minimumFractionDigits: k, maximumFractionDigits: k }), m = f.match(/^([NCPFDE])(\d*)$/i);
    if (m) {
      const k = m[2] === '' ? 2 : +m[2];
      switch (m[1].toUpperCase()) {
        case 'N': return fix(v, k);
        case 'C': return (v < 0 ? '-' : '') + '$' + fix(Math.abs(v), k);
        case 'P': return fix(v * 100, k) + '%';
        case 'F': return v.toFixed(k);
        case 'D': return pad(Math.trunc(v), +m[2] || 1);
        case 'E': return v.toExponential(m[2] === '' ? 6 : k).toUpperCase();
      }
    }
    const [whole, dec = ''] = f.split('.'), min = (whole.match(/0/g) || []).length, k = dec.replace(/[^0#]/g, '').length;
    return v.toLocaleString('en-US', { useGrouping: whole.includes(','), minimumIntegerDigits: Math.max(1, min), minimumFractionDigits: (dec.match(/0/g) || []).length, maximumFractionDigits: k });
  };
  add('ms_format', (v, f) => v === null || f === null ? null : typeof v === 'number' ? numFmt(v, f) : dateFmt(v, f), true);
  const STYLES = { 1: 'MM/dd/yy', 3: 'dd/MM/yy', 23: 'yyyy-MM-dd', 32: 'MM-dd-yyyy', 34: 'dd-MM-yyyy', 101: 'MM/dd/yyyy', 102: 'yyyy.MM.dd', 103: 'dd/MM/yyyy', 104: 'dd.MM.yyyy', 105: 'dd-MM-yyyy', 106: 'dd MMM yyyy', 107: 'MMM dd, yyyy', 108: 'HH:mm:ss', 110: 'MM-dd-yyyy', 111: 'yyyy/MM/dd', 112: 'yyyyMMdd', 120: 'yyyy-MM-dd HH:mm:ss' };
  add('ms_style', (v, n) => { if (v === null) return null; if (typeof v === 'number') return String(v); if (!STYLES[n]) throw new Error(`Date style ${n} isn't available here`); return dateFmt(v, STYLES[n]); });
}
