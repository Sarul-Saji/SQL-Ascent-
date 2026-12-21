/* Animated lesson diagrams. A scene is a set of row chips plus steps.
   Each step moves chips: { id: [x %, row, state, newCells] }. Unmentioned chips stay put.
   States: hit, dim, gone, gold (a space-separated mix also works). */
const chips = (p, rows, w, cls = '') => rows.map((c, i) => [p + i, [].concat(c), w, cls]);
const place = (p, n, x, y = 0, st = '') => Object.fromEntries(Array.from({ length: n }, (_, i) => [p + i, [x, y + i, st]]));
const set = (ids, x, y, st = '') => Object.fromEntries(ids.split(' ').map((id, i) => [id, [x, y + i, st]]));
const mark = (ids, st) => Object.fromEntries(ids.split(' ').map(id => [id, [null, null, st]]));

const PEOPLE = [['Maria', 'Germany', 350], ['John', 'USA', 900], ['Georg', 'UK', 750], ['Peter', 'USA', 120], ['Aisha', 'India', 820]];
const VIZ = [
  { title: 'What a table is made of', rows: 5, items: [['h', ['id', 'name', 'country'], 64, 'a'], ...chips('r', [[1, 'Maria', 'Germany'], [2, 'John', 'USA'], [3, 'Georg', 'UK']], 64), ['q', ['SELECT * FROM customers'], 64, 'b']], steps: [
    ['A table has named **columns** across the top.', { h: [18, 0, 'hit'], ...place('r', 3, 18, 1, 'gone'), q: [18, 4, 'gone'] }],
    ['Each **row** below is one record. Here, one customer.', { h: [18, 0, ''], ...place('r', 3, 18, 1, '') }],
    ['This row is John. Its **primary key**, 2, belongs to him alone.', { r1: [18, 2, 'hit'] }],
    ['You ask with a query...', { r1: [18, 2, ''], q: [18, 4, 'hit'] }],
    ['...and the database answers with rows.', { q: [18, 4, ''], ...mark('r0 r1 r2', 'gold') }]] },
  { title: 'How a query runs', rows: 5, items: chips('r', PEOPLE, 60), steps: [
    ['`FROM customers` loads every row.', place('r', 5, 20)],
    ['`WHERE score > 500` checks each row and drops the ones that fail.', mark('r0 r3', 'dim')],
    ['The survivors move on.', { ...mark('r0 r3', 'gone'), ...set('r1 r2 r4', 20, 0, 'hit') }],
    ['`ORDER BY score DESC` sorts them.', set('r1 r4 r2', 20, 0, 'hit')],
    ['`LIMIT 2` keeps the first two. That is your result.', { ...set('r1 r4', 20, 0, 'gold'), ...mark('r2', 'gone') }]] },
  { title: 'Insert, update, delete', rows: 4, items: [...chips('r', [[1, 'Miso', 'cat'], [2, 'Rex', 'dog'], [3, 'Kiwi', 'bird']], 56), ['n', [4, 'Bubbles', 'fish'], 56, '']], steps: [
    ['A table with three rows.', { ...place('r', 3, 22), n: [100, 3, 'gone'] }],
    ['`INSERT` adds a new row.', { n: [22, 3, 'gold'] }],
    ["`UPDATE ... WHERE id = 2` changes only the matching row.", { n: [22, 3, ''], r1: [22, 1, 'hit', [2, 'Max', 'dog']] }],
    ['`DELETE ... WHERE id = 3` removes that row and leaves the rest.', { r1: [22, 1, ''], r2: [-60, 2, 'gone'], n: [22, 2, ''] }]] },
  { title: 'AND, OR and brackets', rows: 5, items: chips('r', PEOPLE, 60), steps: [
    ["Goal: `(country = 'Germany' OR country = 'USA') AND score > 200`", place('r', 5, 20)],
    ['First the brackets: Germany **or** USA.', { ...mark('r0 r1 r3', 'hit'), ...mark('r2 r4', 'dim') }],
    ['Then `AND score > 200`. Peter has 120, so he fails.', { ...mark('r2 r4', 'gone'), r3: [null, null, 'dim'] }],
    ['Only rows that pass both parts remain.', { ...set('r0 r1', 20, 0, 'gold'), r3: [null, null, 'gone'] }]] },
  { title: 'A left join, row by row', rows: 5, items: [...chips('c', [[1, 'Maria'], [2, 'John'], [5, 'Peter']], 30, 'a'), ['c0b', [1, 'Maria'], 30, 'a'], ...chips('o', [[1, 'Lamp'], [2, 'Mouse'], [1, 'Speaker']], 30, 'b'), ['nul', ['NULL', 'NULL'], 30, 'null']], steps: [
    ['Customers on the left, orders on the right. The number is `customer_id`.', { ...place('c', 3, 4), c0b: [4, 0, 'gone'], ...place('o', 3, 66), nul: [66, 4, 'gone'] }],
    ['Maria (1) matches **two** orders.', { ...mark('c0 o0 o2', 'hit') }],
    ['So her row appears twice. This is how totals get doubled by accident.', { c0: [19, 0, 'hit'], o0: [51, 0, 'hit'], c0b: [19, 1, 'hit'], o2: [51, 1, 'hit'], c1: [4, 2, ''], o1: [66, 2, ''], c2: [4, 3, ''] }],
    ['John (2) matches one order.', { c1: [19, 2, 'hit'], o1: [51, 2, 'hit'] }],
    ['Peter has none. `LEFT JOIN` keeps him and fills the gap with NULL. `INNER JOIN` would drop him.', { c2: [19, 3, 'gold'], nul: [51, 3, 'gold'] }]] },
  { title: 'Finding what is missing', rows: 4, items: [...chips('c', [[1, 'Maria'], [2, 'John'], [5, 'Peter'], [11, 'Kenji']], 30, 'a'), ...chips('o', [[1, 'Lamp'], [2, 'Mouse']], 30, 'b'), ...chips('n', [['NULL', 'NULL'], ['NULL', 'NULL']], 30, 'null')], steps: [
    ['Who has never ordered?', { ...place('c', 4, 4), ...place('o', 2, 66), ...place('n', 2, 66, 2, 'gone') }],
    ['`LEFT JOIN orders` pairs everyone and fills the gaps with NULL.', { ...place('c', 4, 19), ...place('o', 2, 51), ...place('n', 2, 51, 2, '') }],
    ['`WHERE o.order_id IS NULL` keeps only the gaps.', { ...mark('c0 c1 o0 o1', 'dim'), ...mark('c2 c3 n0 n1', 'hit') }],
    ['Peter and Kenji: your customers without orders.', { ...mark('c0 c1 o0 o1 n0 n1', 'gone'), ...set('c2 c3', 35, 0, 'gold') }]] },
  { title: 'UNION versus UNION ALL', rows: 6, items: [...chips('a', ['Emma', 'Ravi', 'Maria'], 26, 'a'), ...chips('b', ['Emma', 'Ravi', 'Nora'], 26, 'b')], steps: [
    ['Two lists that share some names.', { ...place('a', 3, 12), ...place('b', 3, 62) }],
    ['`UNION ALL` stacks them. All 6 rows stay.', { ...place('a', 3, 37), ...place('b', 3, 37, 3) }],
    ['`UNION` then looks for duplicates.', mark('a0 a1 b0 b1', 'hit')],
    ['Each value appears once.', { ...set('a0 a1 a2', 37, 0, 'gold'), b0: [37, 0, 'gone'], b1: [37, 1, 'gone'], b2: [37, 3, 'gold'] }]] },
  { title: 'Cleaning text in layers', rows: 3, items: [['v', ["'  gEORG  '"], 60, 'b'], ['f', ['raw value'], 60, 'null']], steps: [
    ['A messy name with spaces and mixed case.', { v: [20, 1, ''], f: [20, 0, ''] }],
    ['`TRIM` removes the outer spaces.', { v: [null, null, 'hit', ["'gEORG'"]], f: [null, null, '', ['TRIM(name)']] }],
    ['`LOWER` makes everything lowercase.', { v: [null, null, 'hit', ["'georg'"]], f: [null, null, '', ['LOWER(TRIM(name))']] }],
    ['Capitalize the first letter and join the rest with `||`.', { v: [null, null, 'gold', ["'Georg'"]], f: [null, null, '', ["UPPER('g') || 'eorg'"]] }]] },
  { title: 'From dates to months', rows: 5, items: [...chips('d', [['2025-01-04', 70], ['2025-01-19', 50], ['2025-02-08', 85], ['2025-02-21', 15], ['2025-03-02', 60]], 40), ...chips('m', [['2025-01', 120], ['2025-02', 100], ['2025-03', 60]], 34, 'a')], steps: [
    ['Five orders on five different days.', { ...place('d', 5, 30), ...place('m', 3, 60, 0, 'gone') }],
    ["`strftime('%Y-%m', order_date)` cuts each date down to its month.", { d0: [30, 0, 'hit', ['2025-01', 70]], d1: [30, 1, 'hit', ['2025-01', 50]], d2: [30, 2, '', ['2025-02', 85]], d3: [30, 3, '', ['2025-02', 15]], d4: [30, 4, 'hit', ['2025-03', 60]] }],
    ['`GROUP BY` gathers rows that share a month.', { d0: [6, 0, ''], d1: [6, 1, ''], d2: [6, 2, ''], d3: [6, 3, ''], d4: [6, 4, ''], ...place('m', 3, 60, 0, 'gold') }]] },
  { title: 'NULL changes the average', rows: 4, items: [...chips('s', [['Maria', 10], ['Ravi', 'NULL'], ['Emma', 20]], 40), ['r', ['AVG(score)', '?'], 72, 'a']], steps: [
    ["Three customers. We don't know Ravi's score.", { ...place('s', 3, 30), s1: [30, 1, 'dim'], r: [14, 3, ''] }],
    ['`AVG(score)` skips him: 30 ÷ 2 people = 15.', { ...mark('s0 s2', 'hit'), r: [14, 3, 'gold', ['AVG(score)', 15]] }],
    ['`COALESCE(score, 0)` turns NULL into 0.', { s1: [30, 1, 'hit', ['Ravi', 0]], r: [14, 3, '', ['AVG(COALESCE(...))', '?']] }],
    ['Now it is 30 ÷ 3 = 10. Same data, different question.', { r: [14, 3, 'gold', ['AVG(COALESCE(...))', 10]] }]] },
  { title: 'First match wins', rows: 5, items: [...chips('h', ['> 400', '>= 150', 'ELSE'], 30, 'a'), ...chips('v', [480, 150, 60, 720], 18)], steps: [
    ['Each value tests the conditions from left to right.', { h0: [2, 0, ''], h1: [35, 0, ''], h2: [68, 0, ''], v0: [5, 4, ''], v1: [29, 4, ''], v2: [53, 4, ''], v3: [77, 4, ''] }],
    ['480 passes the first test: `High`. It never sees the others.', { v0: [8, 1, 'hit'] }],
    ['150 fails the first, passes the second: `Medium`.', { v1: [41, 1, 'hit'] }],
    ['60 fails both and lands in `ELSE`: `Low`.', { v2: [74, 1, 'hit'] }],
    ['Then `GROUP BY` can total each bucket.', { v3: [8, 2, 'hit'], h0: [2, 0, 'gold', ['High: 1200']], h1: [35, 0, 'gold', ['Med: 150']], h2: [68, 0, 'gold', ['Low: 60']] }]] },
  { title: 'Many rows, one answer', rows: 5, items: [...chips('r', [['Maria', 10], ['John', 30], ['Ravi', 'NULL'], ['Emma', 20]], 40), ['a', ['COUNT(*)', '?'], 60, 'a']], steps: [
    ['Four customers. We don\'t know Ravi\'s score.', { ...place('r', 4, 30), a: [20, 4, 'gone'] }],
    ['`COUNT(*)` counts rows, so it says 4.', { ...mark('r0 r1 r2 r3', 'hit'), a: [20, 4, 'gold', ['COUNT(*)', 4]] }],
    ['`COUNT(score)` skips the NULL: 3.', { r2: [30, 2, 'dim'], a: [20, 4, 'gold', ['COUNT(score)', 3]] }],
    ['`SUM(score)` adds what is there: 60.', { a: [20, 4, 'gold', ['SUM(score)', 60]] }],
    ['`MAX(score)` keeps the highest: 30.', { ...mark('r0 r3', 'dim'), a: [20, 4, 'gold', ['MAX(score)', 30]] }]] },
  { title: 'A running total', rows: 5, items: [...chips('r', [['Jan', 10], ['Feb', 20], ['Mar', 5], ['Apr', 15], ['May', 30]], 34), ...chips('t', [10, 30, 35, 50, 80], 20, 'a')], steps: [
    ['`SUM(sales) OVER (ORDER BY month)` keeps every row.', { ...place('r', 5, 18), ...place('t', 5, 60, 0, 'gone') }],
    ['For January, the window holds one row.', { r0: [18, 0, 'hit'], t0: [60, 0, 'gold'] }],
    ['For February, it grows: 10 + 20.', { r1: [18, 1, 'hit'], t1: [60, 1, 'gold'] }],
    ['March adds 5 more.', { r2: [18, 2, 'hit'], t2: [60, 2, 'gold'] }],
    ['With `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`, old rows would drop out: Mar, Apr and May make 50.', { r0: [18, 0, 'dim'], r1: [18, 1, 'dim'], r3: [18, 3, 'hit'], r4: [18, 4, 'hit'], t0: [60, 0, 'dim'], t1: [60, 1, 'dim'], t2: [60, 2, 'dim'], t3: [60, 3, 'gone'], t4: [60, 4, 'gold', [50]] }]] },
  { title: 'Best row per group', rows: 5, items: [...chips('r', [['Audio', 120], ['Home', 95], ['Audio', 300], ['Home', 40], ['Audio', 85]], 44), ...chips('n', [1, 2, 3, 1, 2], 14, 'a')], steps: [
    ['Goal: the biggest sale in each category.', { ...place('r', 5, 20), ...place('n', 5, 68, 0, 'gone') }],
    ['`PARTITION BY category` separates the groups.', { ...set('r0 r2 r4', 20, 0, 'hit'), ...set('r1 r3', 20, 3) }],
    ['`ORDER BY sales DESC` sorts inside each group.', { r2: [20, 0, 'hit'], r0: [20, 1, 'hit'] }],
    ['`ROW_NUMBER()` starts again at 1 in each group.', place('n', 5, 68, 0, 'gold')],
    ['Outside, `WHERE rn = 1` keeps the winners.', { ...mark('r0 r4 r3 n1 n2 n4', 'gone'), r2: [20, 0, 'gold'], r1: [20, 1, 'gold'], n3: [68, 1, 'gold'] }]] },
  { title: 'LAG shifts a column down', rows: 5, items: [...chips('c', [['Mon', 100], ['Tue', 104], ['Wed', 101], ['Thu', 110]], 32), ...chips('p', [100, 104, 101, 110], 18, 'a'), ['nul', ['NULL'], 18, 'null'], ...chips('d', ['+4', '-3', '+9'], 14, 'b')], steps: [
    ['Daily closing prices.', { ...place('c', 4, 8), ...place('p', 4, 46, 0, 'gone'), nul: [46, 0, 'gone'], ...place('d', 3, 72, 1, 'gone') }],
    ['`LAG(close)` starts as a copy of the column...', place('p', 4, 46, 0, '')],
    ['...moved down one row. Monday has nothing before it.', { ...place('p', 4, 46, 1, 'hit'), p3: [46, 4, 'gone'], nul: [46, 0, ''] }],
    ['Now today and yesterday share a row, so you can subtract.', place('d', 3, 72, 1, 'gold')]] },
  { title: 'The inner query runs first', rows: 5, items: [...chips('p', [['Mouse', 25], ['Lamp', 35], ['Speaker', 80], ['Monitor', 260]], 40), ['q', ['(SELECT AVG(price) ...)'], 64, 'b']], steps: [
    ['Which products cost more than average?', { ...place('p', 4, 30), q: [18, 4, ''] }],
    ['The subquery looks at all the prices first.', { ...mark('p0 p1 p2 p3', 'hit'), q: [18, 4, 'hit'] }],
    ['It becomes a single value: 100.', { ...mark('p0 p1 p2 p3', ''), q: [18, 4, 'gold', ['price > 100']] }],
    ['Now the outer query is a simple filter.', { ...mark('p0 p1 p2', 'dim'), p3: [30, 3, 'gold'] }]] },
  { title: 'Recursion, one lap at a time', rows: 5, items: [...chips('n', ['x = 1', 'x = 2', 'x = 3', 'x = 4'], 26, 'a'), ['s', ['SELECT 1'], 42, 'b']], steps: [
    ['The first part gives the starting row.', { n0: [62, 0, 'gold'], n1: [10, 0, 'gone'], n2: [10, 1, 'gone'], n3: [10, 2, 'gone'], s: [8, 0, ''] }],
    ['The second part takes the last result and adds 1.', { n0: [62, 0, ''], n1: [62, 1, 'gold'], s: [8, 1, '', ['x + 1  →  2']] }],
    ['Again, using the new row.', { n1: [62, 1, ''], n2: [62, 2, 'gold'], s: [8, 2, '', ['x + 1  →  3']] }],
    ['And again.', { n2: [62, 2, ''], n3: [62, 3, 'gold'], s: [8, 3, '', ['x + 1  →  4']] }],
    ['`WHERE x < 4` is now false, so it stops. Without it, this would never end.', { n3: [62, 3, ''], s: [8, 4, 'dim', ['4 < 4 is false']] }]] },
  { title: 'A view is live, a copy is not', rows: 4, items: [['o', ['orders', 3], 34, ''], ['v', ['VIEW', 3], 34, 'a'], ['t', ['TABLE AS', 3], 34, 'b']], steps: [
    ['`orders` has 3 rows.', { o: [33, 0, ''], v: [8, 2, 'gone'], t: [58, 2, 'gone'] }],
    ['Create a view and a table from the same query. Both show 3.', { v: [8, 2, ''], t: [58, 2, ''] }],
    ['A new order arrives.', { o: [33, 0, 'hit', ['orders', 4]] }],
    ['The view runs its query again: 4. The copied table still says 3.', { v: [8, 2, 'gold', ['VIEW', 4]], t: [58, 2, 'dim'] }]] },
  { title: 'One procedure, many answers', rows: 5, items: [['c', ["EXEC ... 'USA'"], 56, 'a'], ['p', ['WHERE country = @Country'], 72, 'b'], ...chips('r', [['Maria', 'Germany'], ['John', 'USA'], ['Peter', 'USA']], 44)], steps: [
    ['The procedure is stored with a gap in it: `@Country`.', { c: [22, 0, 'gone'], p: [14, 1, ''], ...place('r', 3, 28, 2, '') }],
    ["`EXEC GetCustomers 'USA'` sends a value.", { c: [22, 0, 'hit'] }],
    ['The value fills the gap and the query runs.', { p: [14, 1, 'hit', ["WHERE country = 'USA'"]], r0: [28, 2, 'dim'], ...mark('r1 r2', 'gold') }],
    ['Run it again with another value. Nothing to rewrite.', { c: [22, 0, 'hit', ["EXEC ... 'Germany'"]], p: [14, 1, 'hit', ["WHERE country = 'Germany'"]], r0: [28, 2, 'gold'], ...mark('r1 r2', 'dim') }]] },
  { title: 'Scan versus search', rows: 5, items: [...chips('s', ['PEAK', 'NOVA', 'ORBT', 'KITE', 'ACME'], 28), ...chips('i', ['ACME', 'KITE', 'NOVA', 'ORBT', 'PEAK'], 28, 'a')], steps: [
    ["Find `ticker = 'ACME'`. Left: no index. Right: a sorted index.", { ...place('s', 5, 12), ...place('i', 5, 60) }],
    ['Without an index, the database checks row 1...', { s0: [12, 0, 'hit'], i2: [60, 2, 'hit'] }],
    ['...then 2 and 3. The index starts in the middle: ACME comes before NOVA, so half is skipped.', { ...mark('s0 s1 s2', 'hit'), i2: [60, 2, 'dim'], i3: [60, 3, 'dim'], i4: [60, 4, 'dim'] }],
    ['Five checks against a couple. With 10 million rows, that is the difference between seconds and milliseconds.', { ...mark('s0 s1 s2 s3', 'dim'), s4: [12, 4, 'gold'], i1: [60, 1, 'dim'], i0: [60, 0, 'gold'] }]] },
  { title: 'Reading one partition', rows: 5, items: [...chips('h', ['2023', '2024', '2025'], 28, 'a'), ...chips('r', ['Mar 23', 'Jan 25', 'Jun 24', 'Aug 25', 'Oct 23', 'Feb 24'], 28)], steps: [
    ['One big table, all years mixed.', { h0: [2, 0, 'gone'], h1: [36, 0, 'gone'], h2: [70, 0, 'gone'], r0: [2, 1, ''], r1: [36, 1, ''], r2: [70, 1, ''], r3: [2, 2, ''], r4: [36, 2, ''], r5: [70, 2, ''] }],
    ['Partition it by year. Every row moves to its own piece.', { ...mark('h0 h1 h2', ''), r0: [2, 1, ''], r4: [2, 2, ''], r2: [36, 1, ''], r5: [36, 2, ''], r1: [70, 1, ''], r3: [70, 2, ''] }],
    ["Now ask for `order_date >= '2025-01-01'`.", { h2: [70, 0, 'hit'] }],
    ['The database skips the other two pieces completely.', { ...mark('h0 h1 r0 r4 r2 r5', 'dim'), ...mark('h2 r1 r3', 'gold') }]] },
  { title: 'It runs, but is it right?', rows: 5, items: [...chips('r', [['Maria', 3], ['John', 2], ['Kenji', 0]], 40), ['q', ['WHERE status = ...'], 56, 'b'], ['v', ['3 rows expected'], 56, 'a']], steps: [
    ['You want every customer and their number of orders, zeros included.', { ...place('r', 3, 30), q: [22, 3, 'gone'], v: [22, 4, 'gone'] }],
    ['The assistant filters with `WHERE` after a `LEFT JOIN`.', { q: [22, 3, 'hit'] }],
    ['Kenji disappears. No error, no warning.', { r2: [30, 2, 'gone'] }],
    ['So you check: 3 customers, but only 2 rows came back.', { v: [22, 4, 'gold', ['3 expected, 2 returned']] }],
    ['Move the condition into `ON`, and he is back with a 0.', { q: [22, 3, 'gold', ['ON ... AND status = ...']], r2: [30, 2, 'gold'], v: [22, 4, '', ['3 expected, 3 returned']] }]] },
  { title: 'Bronze, silver, gold', rows: 5, items: [['l', ['BRONZE'], 40, 'a'], ...chips('r', [[1, "'  maria'"], [1, "'Maria '"], [2, "'JOHN'"]], 56)], steps: [
    ['**Bronze** is the source, untouched. Maria is in there twice.', { l: [30, 0, ''], ...place('r', 3, 22, 1) }],
    ['On the way to **silver**, keep only the latest row per id.', { l: [30, 0, 'hit', ['SILVER']], r0: [-60, 1, 'gone'], r1: [22, 1, 'hit'], r2: [22, 2, ''] }],
    ['Then clean the text.', { r1: [22, 1, 'hit', [1, "'Maria'"]], r2: [22, 2, 'hit', [2, "'John'"]] }],
    ['**Gold** adds friendly names and its own keys, ready for reports.', { l: [30, 0, 'gold', ['GOLD']], r1: [22, 1, 'gold', ['key 1', 'Maria']], r2: [22, 2, 'gold', ['key 2', 'John']] }]] },
  { title: 'Gaps and islands', rows: 5, items: [...chips('d', ['May 1', 'May 2', 'May 3', 'May 6', 'May 7'], 24), ...chips('n', [1, 2, 3, 4, 5], 12, 'a'), ...chips('g', ['Apr 30', 'Apr 30', 'Apr 30', 'May 2', 'May 2'], 24, 'b')], steps: [
    ['Login days for one user. How long is the longest streak?', { ...place('d', 5, 10), ...place('n', 5, 42, 0, 'gone'), ...place('g', 5, 64, 0, 'gone') }],
    ['Number the rows with `ROW_NUMBER()`.', place('n', 5, 42, 0, '')],
    ['Subtract that number from the date.', place('g', 5, 64, 0, '')],
    ['Within a streak, the answer never changes. That is your group key.', { ...mark('d0 d1 d2 n0 n1 n2 g0 g1 g2', 'gold'), ...mark('d3 d4 n3 n4 g3 g4', 'hit') }]] }
];

const vizHtml = i => `<figure class="viz" data-viz="${i}"><figcaption><b>${esc(VIZ[i].title)}</b><span class="dots">${VIZ[i].steps.map((_, k) => `<button data-act="vizgo" data-k="${k}" aria-label="Step ${k + 1}"></button>`).join('')}</span></figcaption>
  <div class="stage" style="height:${VIZ[i].rows * 44 + 8}px" aria-hidden="true">${VIZ[i].items.map(([id, cells, w, cls]) => `<div class="chip ${cls}" data-id="${id}" style="width:${w}%"></div>`).join('')}</div>
  <p class="cap"></p><div class="row"><button class="btn" data-act="vizplay">Play</button><button class="btn quiet" data-act="vizstep" data-d="-1">Back</button><button class="btn quiet" data-act="vizstep" data-d="1">Next</button></div></figure>`;

/* Rebuilds the state from step 0, so jumping backwards always works. */
function vizShow(fig, k) {
  const v = VIZ[fig.dataset.viz], n = v.steps.length;
  k = Math.max(0, Math.min(n - 1, k)); fig.dataset.k = k;
  const st = {};
  v.items.forEach(([id, cells]) => st[id] = [0, 0, 'gone', cells]);
  for (let s = 0; s <= k; s++) for (const [id, p] of Object.entries(v.steps[s][1])) st[id] = st[id].map((old, j) => p[j] ?? old);
  for (const el of fig.querySelectorAll('.chip')) {
    const [x, y, state, cells] = st[el.dataset.id];
    el.style.setProperty('--x', x); el.style.setProperty('--y', y * 44 + 4); el.dataset.st = state;
    const html = cells.map(c => `<span>${esc(c)}</span>`).join('');
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  fig.querySelector('.cap').innerHTML = md(v.steps[k][0]);
  fig.querySelectorAll('.dots button').forEach((b, j) => b.toggleAttribute('aria-current', j === k));
  return k < n - 1;
}
let vizTimer = 0;
function vizStop() {
  clearInterval(vizTimer); vizTimer = 0;
  document.querySelectorAll('[data-act=vizplay]').forEach(b => b.textContent = 'Play');
}
function vizPlay(fig, from) {
  vizStop();
  fig.querySelector('[data-act=vizplay]').textContent = 'Pause';
  if (!vizShow(fig, from)) return vizStop();
  vizTimer = setInterval(() => { if (!fig.isConnected || !vizShow(fig, +fig.dataset.k + 1)) vizStop(); }, 3200);
}
function vizInit(root) {
  root.querySelectorAll('.viz').forEach(f => {
    vizShow(f, 0);
    if (calm()) return;
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); vizPlay(f, 0); } }, { threshold: .6 });
    io.observe(f);
  });
}
