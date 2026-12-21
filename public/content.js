/* Course content: datasets, lessons, quizzes and challenges.
   Text supports `code` and **bold**. Every challenge is graded by running
   its `sol` and the learner's query on two different datasets. */

/* ---------- Data ---------- */
function rng(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildData(seed) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)];
  const q = v => v === null ? 'NULL' : typeof v === 'number' ? v : "'" + v.replace(/'/g, "''") + "'";
  const ins = (t, rows) => `INSERT INTO ${t} VALUES ${rows.map(x => '(' + x.map(q).join(',') + ')').join(',')};`;
  const day = (base, n) => new Date(Date.parse(base) + n * 864e5).toISOString().slice(0, 10);
  const shift = seed === 1 ? 0 : 35;

  const customers = [
    [1, 'Maria', 'Keller', 'Germany', 350, '2024-01-15'], [2, 'John', null, 'USA', 900, '2024-02-03'],
    [3, 'Georg', 'Pipps', 'UK', 750, '2024-02-20'], [4, 'Martin', 'Braun', 'Germany', 500, '2024-03-11'],
    [5, 'Peter', 'Moss', 'USA', 120, '2024-04-02'], [6, 'Aisha', 'Khan', 'India', 820, '2024-05-19'],
    [7, 'Ravi', null, 'India', null, '2024-06-07'], [8, 'Sofia', 'Rossi', 'Italy', 640, '2024-07-23'],
    [9, 'Liam', 'Byrne', null, 0, '2024-08-14'], [10, 'Clara', 'Vogt', 'Germany', 710, '2024-09-30'],
    [11, 'Kenji', 'Mori', 'Japan', null, '2024-11-05'], [12, 'Emma', 'Clark', 'UK', 430, '2024-12-12']
  ].map(c => (c[4] ? c[4] += shift : 0, c));
  // The hidden dataset has different facts, so memorized ids don't pass.
  if (seed !== 1) { customers[7][4] = null; customers[7][3] = 'Germany'; customers[2][3] = 'USA'; customers[11][1] = 'Marta'; }

  const products = [
    [1, 'Desk Lamp', 'Home', 35], [2, 'Headphones', 'Audio', 120], [3, 'Speaker', 'Audio', 85],
    [4, 'Keyboard', 'Computing', 70], [5, 'Monitor', 'Computing', 240], [6, 'Mouse', 'Computing', 25],
    [7, 'Coffee Maker', 'Home', 95], [8, 'Microphone', 'Audio', 150], [9, 'Backpack', 'Travel', 60],
    [10, 'Standing Desk', 'Furniture', 480]
  ];
  const employees = [
    [1, 'Nora', 'Management', 9500, null, '2018-03-01'], [2, 'Victor', 'Sales', 7200, 1, '2019-06-15'],
    [3, 'Emma', 'Sales', 4800, 2, '2021-01-10'], [4, 'Omar', 'Sales', 5100, 2, '2020-09-01'],
    [5, 'Lucy', 'Sales', 4800, 2, '2022-04-18'], [6, 'Ravi', 'Sales', 4300, 4, '2023-08-07'],
    [7, 'Hana', 'Data', 7800, 1, '2019-11-20'], [8, 'Peter', 'Data', 6100, 7, '2021-07-05'],
    [9, 'Ines', 'Data', 5900, 7, '2022-10-12'], [10, 'Tom', 'Support', 3900, 1, '2023-02-27']
  ];
  const buyers = seed === 1 ? [1, 2, 3, 4, 6, 7, 8, 9, 10, 12] : [1, 2, 3, 4, 5, 6, 7, 8, 10, 11];
  const orders = [];
  for (let i = 0; i < 60; i++) {
    const p = products[Math.floor(r() * 9)], qty = 1 + Math.floor(r() * 5);
    const date = day('2025-01-02', Math.floor(i * 5.9 + r() * 4));
    const status = r() < .15 ? 'Cancelled' : r() < .25 ? 'Shipped' : 'Delivered';
    orders.push([i + 1, i === 20 || i === 43 ? 99 : pick(buyers), p[0], 3 + Math.floor(r() * 4), date,
      status === 'Cancelled' ? null : day(date, 1 + Math.floor(r() * 8)), qty, qty * p[3], status]);
  }
  const archive = orders.slice(0, 6).map(o => [o[0], o[1], o[2], o[4], o[7]]);
  [[901, 1, 2, '2024-10-04', 120], [902, 3, 5, '2024-10-29', 480], [903, 6, 4, '2024-11-17', 140], [904, 2, 9, '2024-12-08', 180]].forEach(a => archive.push(a));

  const raw = [
    [1, '  maria', 'Maria.K@Mail.com', '49-170-555-01', '2025-01-01'], [1, 'Maria ', 'maria.k@mail.com', '49-170-555-01', '2025-03-01'],
    [2, 'JOHN', 'john@Example.org', '1 202 555 02', '2025-01-01'], [3, 'georg ', 'GEORG@mail.com', '44-20 555-03', '2025-01-01'],
    [3, 'Georg', 'georg@mail.com', '44-20 555-03', '2025-02-10'], [3, 'geORG', 'georg.p@mail.com', '44-20 555-33', '2025-04-22'],
    [4, 'Martin', 'martin@Shop.de', '49 151 555 04', '2025-01-01'], [6, ' aisha ', 'Aisha@example.org', '91-98-555-06', '2025-01-01']
  ];
  const prices = [];
  [['NOVA', 100, .035], ['ORBT', 42, .05], ['PEAK', 250, .02]].forEach(([t, p, v]) => {
    for (let d = 0, n = 0; n < 40; d++) {
      const dt = day('2025-01-06', d), w = new Date(dt).getUTCDay();
      if (w === 0 || w === 6) continue;
      prices.push([t, dt, Math.round(p * 100) / 100, 1000 * (10 + Math.floor(r() * 90))]);
      p *= 1 + (r() - .48) * 2 * v; n++;
    }
  });
  const logins = [];
  for (let u = 1; u <= 4; u++) for (let d = 0; d < 24; d++) if (r() < .68) logins.push([u, day('2025-05-01', d)]);

  return `
CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, first_name TEXT, last_name TEXT, country TEXT, score INTEGER, signup_date TEXT);
CREATE TABLE products (product_id INTEGER PRIMARY KEY, product TEXT, category TEXT, price INTEGER);
CREATE TABLE employees (employee_id INTEGER PRIMARY KEY, name TEXT, department TEXT, salary INTEGER, manager_id INTEGER, hire_date TEXT);
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER, product_id INTEGER, employee_id INTEGER, order_date TEXT, ship_date TEXT, quantity INTEGER, sales INTEGER, status TEXT);
CREATE TABLE orders_archive (order_id INTEGER, customer_id INTEGER, product_id INTEGER, order_date TEXT, sales INTEGER);
CREATE TABLE raw_customers (id INTEGER, name TEXT, email TEXT, phone TEXT, load_date TEXT);
CREATE TABLE prices (ticker TEXT, trade_date TEXT, close REAL, volume INTEGER);
CREATE TABLE logins (user_id INTEGER, login_date TEXT);
` + [['customers', customers], ['products', products], ['employees', employees], ['orders', orders], ['orders_archive', archive],
     ['raw_customers', raw], ['prices', prices], ['logins', logins]].map(x => ins(...x)).join('\n');
}

/* ---------- Challenge helper ----------
   opts: order (row order matters), must [regex, message], mustNot, check (query run
   after a script), setup, post, plan {sql?, yes, no} */
const C = (title, ask, sol, hint, opts = {}) => ({ title, ask, sol, hint, ...opts });

const WORLDS = [
{ key: 'base', extra: 1, name: 'Base Camp', topic: 'What SQL is, and getting set up', time: '0:00', t: 0, tier: 1,
  intro: [
    "A **database** is an organized place to keep data. SQL is the language you use to ask it questions. The program that stores the data and answers you is the **DBMS** (database management system). The course uses SQL Server, and others are PostgreSQL, MySQL and SQLite.",
    "In a **relational** database, data lives in **tables**. A **column** is one kind of information, such as a name. A **row** is one record, such as one customer. A **cell** is a single value. The **primary key** is the column that identifies each row, so it is never empty and never repeats.",
    "SQL commands come in families. **DQL** asks questions (`SELECT`). **DML** changes rows (`INSERT`, `UPDATE`, `DELETE`). **DDL** changes structure (`CREATE`, `ALTER`, `DROP`). You'll spend most of your time on `SELECT`, which only reads and can't break anything.",
    "In your first query, `SELECT` says which columns you want and `FROM` says which table. `*` means every column. End with a semicolon, and use `--` for notes that the database ignores."
  ],
  examples: [["Your first query", "-- Show me the whole table\nSELECT * FROM products;"], ["Only one column", "SELECT product FROM products;"]],
  server: "You don't need to install anything to use this app. For the course, install SQL Server Express and SSMS during the setup chapter at 22:33, both are free. On a Mac, SQL Server runs in Docker. Baraa's setup guide and course files are at datawithbaraa.com/wiki/sql.",
  quiz: [
    ["What is one record in a table called?", ["A column", "A row", "A schema"], 1, "One customer, one order, one product: each is a row."],
    ["What does a primary key do?", ["Identifies each row", "Encrypts the table", "Sorts the table by name"], 0, "Its value is unique and never empty, so it always points at exactly one row."],
    ["Which command can't change your data?", ["UPDATE", "DROP", "SELECT"], 2, "SELECT only reads, so you can experiment freely."],
    ["What is SQL Server?", ["A language", "A program that stores data and answers SQL", "A single table"], 1, "SQL is the language. SQL Server is one of the programs that understand it."]
  ],
  ch: [
    C("Say hello", "Make the database return the text `Hello, SQL`. You don't need a table for this.", "SELECT 'Hello, SQL'", "SELECT 'your text'. Text goes in single quotes."),
    C("Open the drawer", "Show every column and every row of the `products` table.", "SELECT * FROM products", "SELECT * FROM table_name."),
    C("One column", "Show only the `product` column from `products`.", "SELECT product FROM products", "Put the column's name where the * was."),
    C("Meet the team", "Show everything in the `employees` table. While you're there, find its primary key.", "SELECT * FROM employees", "Same query as before, with another table. The primary key is employee_id."),
    C("The blank page", "From `employees`, show two columns: `name` and `department`, in that order.", "SELECT name, department FROM employees", "")
  ]},

{ name: 'SELECT Station', topic: 'Querying data', time: '34:01', t: 2041, tier: 1,
  intro: [
    "A query describes the result you want, not the steps to get it. `SELECT` picks columns, `FROM` picks the table, `WHERE` keeps rows, `GROUP BY` squashes rows into groups, `HAVING` keeps groups, and `ORDER BY` sorts what's left.",
    "The order you **write** clauses is not the order they **run**. They run as `FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT`. This is why `WHERE` can't filter on `SUM(...)`: the groups don't exist yet."
  ],
  examples: [["Pick, filter, sort", "SELECT first_name, score\nFROM customers\nWHERE score > 500\nORDER BY score DESC;"], ["Group, then filter the groups", "SELECT customer_id, COUNT(*) AS orders\nFROM orders\nGROUP BY customer_id\nHAVING COUNT(*) >= 6;"]],
  server: "The course writes `SELECT TOP 3 ...`. Here you can use either `TOP 3` or the more widely used `LIMIT 3` at the end.",
  quiz: [
    ["Which clause filters groups after aggregation?", ["WHERE", "HAVING", "ORDER BY"], 1, "WHERE runs before grouping, HAVING runs after it."],
    ["Which clause runs first?", ["SELECT", "WHERE", "FROM"], 2, "The database has to find the table before it can filter or pick columns."],
    ["You SELECT country and SUM(score). What must GROUP BY contain?", ["country", "score", "Nothing"], 0, "Every selected column that isn't aggregated belongs in GROUP BY."]
  ],
  ch: [
    C("Hello, table", "Show every column and every row from `customers`.", "SELECT * FROM customers", "`*` means all columns."),
    C("Only what you need", "Show `first_name`, `country` and `score` for all customers, in that order.", "SELECT first_name, country, score FROM customers", "List the columns after SELECT, separated by commas."),
    C("One of each", "List each distinct `country` in `customers` once.", "SELECT DISTINCT country FROM customers", "There is a keyword that goes right after SELECT and removes duplicates."),
    C("Willkommen", "Show all columns for customers from Germany.", "SELECT * FROM customers WHERE country = 'Germany'", "Text values go in single quotes."),
    C("Priciest three", "Show `product` and `price` for the 3 most expensive products, most expensive first.", "SELECT product, price FROM products ORDER BY price DESC LIMIT 3", "Sort descending, then keep 3 rows.", { order: 1 }),
    C("Status count", "For each order `status`, show the status and how many orders have it.", "SELECT status, COUNT(*) FROM orders GROUP BY status", "Group by the column you want one row per."),
    C("Big spenders", "Ignoring cancelled orders, show each `customer_id` and their total `sales`. Keep only totals above 500. Sort by total descending, then `customer_id`.", "SELECT customer_id, SUM(sales) AS total FROM orders WHERE status <> 'Cancelled' GROUP BY customer_id HAVING SUM(sales) > 500 ORDER BY total DESC, customer_id", "", { order: 1 })
  ]},

{ name: 'Builder Yard', topic: 'DDL and DML', time: '1:32:31', t: 5551, tier: 1,
  intro: [
    "DDL changes structure: `CREATE`, `ALTER`, `DROP`. DML changes rows: `INSERT`, `UPDATE`, `DELETE`.",
    "`UPDATE` and `DELETE` without a `WHERE` hit **every row**. Build the habit now: write the `WHERE` as a `SELECT` first, look at the rows, then turn it into the change. The tables here reset each time you run, so break things freely.",
    "When you create a table, give it a **primary key** and mark columns that must be filled as `NOT NULL`: `CREATE TABLE persons (id INT NOT NULL PRIMARY KEY, person_name VARCHAR(50) NOT NULL)`. Later, `ALTER TABLE ... DROP COLUMN` removes a column, and `DROP TABLE` removes the whole table with its data."
  ],
  examples: [["Create, fill, read", "CREATE TABLE pets (id INTEGER, name TEXT);\nINSERT INTO pets (id, name) VALUES (1, 'Miso'), (2, 'Rex');\nSELECT * FROM pets;"], ["Change one row safely", "UPDATE customers SET country = 'Ireland' WHERE customer_id = 9;\nSELECT * FROM customers WHERE customer_id = 9;"]],
  server: "The course uses types such as `INT` and `VARCHAR(50)`, which work here too. `TRUNCATE TABLE x` is accepted and runs as `DELETE FROM x`.",
  quiz: [
    ["What does DELETE FROM orders; do?", ["Removes the table", "Raises an error", "Removes every row but keeps the table"], 2, "DROP TABLE removes the table itself. DELETE only removes rows."],
    ["Which command adds a column to a table?", ["ALTER TABLE", "UPDATE", "INSERT"], 0, "Columns are structure, so it's a DDL command."],
    ["What is safest before running an UPDATE?", ["Run it twice", "Run a SELECT with the same WHERE", "Drop the table"], 1, "The SELECT shows exactly which rows you're about to change."]
  ],
  ch: [
    C("Lay the foundation", "Create a table `persons` with columns `id`, `person_name`, `birth_date` and `phone`, in that order. Choose sensible types.", "CREATE TABLE persons (id INTEGER, person_name TEXT, birth_date TEXT, phone TEXT)", "CREATE TABLE name (column type, column type, ...)", { check: "SELECT name FROM pragma_table_info('persons')" }),
    C("Add a column", "Add an `email` column to the `customers` table.", "ALTER TABLE customers ADD COLUMN email TEXT", "ALTER TABLE ... ADD ...", { check: "SELECT name FROM pragma_table_info('customers')" }),
    C("New arrival", "Insert a customer with `customer_id` 13, `first_name` Ana and `country` Brazil. Leave everything else empty.", "INSERT INTO customers (customer_id, first_name, country) VALUES (13, 'Ana', 'Brazil')", "Name only the columns you're filling in.", { check: "SELECT * FROM customers" }),
    C("Fill the blanks", "Set `score` to 0 for every customer whose score is missing.", "UPDATE customers SET score = 0 WHERE score IS NULL", "Missing values are tested with IS NULL, never = NULL.", { check: "SELECT * FROM customers" }),
    C("Clean sweep", "Delete all cancelled orders.", "DELETE FROM orders WHERE status = 'Cancelled'", "Don't forget the WHERE.", { check: "SELECT * FROM orders" }),
    C("VIP list", "Create a table `vip` with columns `customer_id` and `first_name`. Fill it from `customers` with everyone scoring above 700. Then remove anyone from India from `customers` (not from `vip`).", "CREATE TABLE vip (customer_id INTEGER, first_name TEXT); INSERT INTO vip SELECT customer_id, first_name FROM customers WHERE score > 700; DELETE FROM customers WHERE country = 'India'", "", { check: "SELECT 'vip' AS tbl, customer_id, first_name FROM vip UNION ALL SELECT 'customers', customer_id, first_name FROM customers" })
  ]},

{ name: 'Filter Falls', topic: 'Filtering data', time: '2:08:03', t: 7683, tier: 1,
  intro: [
    "`WHERE` keeps rows whose condition is true. Combine conditions with `AND`, `OR`, `NOT`, and use the shortcuts `BETWEEN`, `IN` and `LIKE`.",
    "`AND` binds tighter than `OR`, so `a OR b AND c` means `a OR (b AND c)`. Add parentheses whenever you mix them. In `LIKE`, `%` matches any number of characters and `_` matches exactly one."
  ],
  examples: [["Range and list", "SELECT * FROM products\nWHERE price BETWEEN 50 AND 100\n  AND category IN ('Home', 'Audio');"], ["Pattern", "SELECT first_name FROM customers\nWHERE first_name LIKE 'M%';"]],
  server: "`BETWEEN` includes both ends in every database. `LIKE` ignores upper and lower case here and in most SQL Server setups, but not in PostgreSQL.",
  quiz: [
    ["Which name matches LIKE '_a%'?", ["Aisha", "Anna", "Martin"], 2, "One character, then an a, then anything: M-a-rtin."],
    ["Does country <> 'USA' return rows where country is NULL?", ["No", "Yes", "Only in SQL Server"], 0, "Comparing with NULL gives unknown, and WHERE only keeps true."],
    ["Does BETWEEN 10 AND 20 include 20?", ["No", "Yes"], 1, "Both boundaries are included."]
  ],
  ch: [
    C("Anywhere but", "Show `first_name` and `country` of customers who are not from Germany. Rows with no country can stay out.", "SELECT first_name, country FROM customers WHERE country <> 'Germany'", "Use <> or !=."),
    C("Mind the brackets", "Show all columns for customers from Germany or the USA whose score is above 400.", "SELECT * FROM customers WHERE (country = 'Germany' OR country = 'USA') AND score > 400", "Put the OR part in parentheses."),
    C("In the zone", "Show `order_id` and `sales` for orders with sales from 100 to 300, both included.", "SELECT order_id, sales FROM orders WHERE sales BETWEEN 100 AND 300", "BETWEEN low AND high."),
    C("On the list", "Show all products in the categories Audio, Home or Travel. Use a list instead of several ORs.", "SELECT * FROM products WHERE category IN ('Audio', 'Home', 'Travel')", "IN takes a list in parentheses.", { must: [/\bin\s*\(/i, "Use IN for this one."] }),
    C("Contains an R", "Show the `first_name` of customers whose first name contains the letter r anywhere.", "SELECT first_name FROM customers WHERE first_name LIKE '%r%'", "Wildcards can go on both sides."),
    C("Busy season", "From March through June 2025, find orders that were not cancelled and had either a quantity of at least 3 or sales above 400. Show `order_id`, `order_date`, `quantity` and `sales`.", "SELECT order_id, order_date, quantity, sales FROM orders WHERE order_date >= '2025-03-01' AND order_date < '2025-07-01' AND status <> 'Cancelled' AND (quantity >= 3 OR sales > 400)", "")
  ]},

{ name: 'Join Junction', topic: 'Joins, the basics', time: '2:47:57', t: 10077, tier: 2,
  intro: [
    "A join lines up rows from two tables using a condition. `INNER JOIN` keeps only matches. `LEFT JOIN` keeps everything from the left table and fills the gaps with NULL. `FULL JOIN` keeps everything from both sides.",
    "Before you run a join, ask: **can one row match several?** One customer with 6 orders turns into 6 rows. Most wrong totals in real reports come from missing this.",
    "`RIGHT JOIN` is a `LEFT JOIN` seen from the other side: it keeps everything from the right table. Most people swap the tables and write `LEFT JOIN` instead. When you count after a join, `COUNT(DISTINCT x)` counts different values, so a customer with six orders counts once."
  ],
  examples: [["Only matches", "SELECT c.first_name, o.order_id, o.sales\nFROM customers AS c\nJOIN orders AS o ON o.customer_id = c.customer_id\nLIMIT 10;"], ["Keep every customer", "SELECT c.first_name, COUNT(o.order_id) AS orders\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.customer_id\nGROUP BY c.customer_id, c.first_name;"]],
  server: "Joins work the same way in SQL Server, PostgreSQL and here.",
  quiz: [
    ["Customers has 12 rows and 2 never ordered. Which join still shows all 12?", ["INNER JOIN", "customers LEFT JOIN orders", "orders LEFT JOIN customers"], 1, "The table on the left of a LEFT JOIN is kept in full."],
    ["After a LEFT JOIN, what does COUNT(*) give for a customer with no orders?", ["1", "0", "NULL"], 0, "The row still exists, filled with NULLs. Use COUNT(o.order_id) to get 0."],
    ["Why use table aliases?", ["They speed up the query", "They are required", "They make column origins clear and shorten the query"], 2, "They also become necessary when both tables share a column name."]
  ],
  ch: [
    C("First contact", "Show `first_name`, `order_id` and `sales` for every customer that has orders.", "SELECT c.first_name, o.order_id, o.sales FROM customers c JOIN orders o ON o.customer_id = c.customer_id", "Join on customer_id."),
    C("Nobody left behind", "Show `first_name` and `order_id` for all customers, including those without any orders.", "SELECT c.first_name, o.order_id FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id", "Start FROM customers and use LEFT JOIN."),
    C("What did they buy?", "For each order show `order_id`, the `product` name, its `category` and the `quantity`.", "SELECT o.order_id, p.product, p.category, o.quantity FROM orders o JOIN products p ON p.product_id = o.product_id", "The key shared by both tables is product_id."),
    C("Everything, everywhere", "Show `first_name` and `order_id` for all customers and all orders, even when either side has no match.", "SELECT c.first_name, o.order_id FROM customers c FULL JOIN orders o ON o.customer_id = c.customer_id", "One join type keeps both sides."),
    C("From the other side", "Show `first_name` and `order_id` for every order, even when its customer is unknown. Start `FROM customers` and use a `RIGHT JOIN`.", "SELECT c.first_name, o.order_id FROM customers c RIGHT JOIN orders o ON o.customer_id = c.customer_id", "The table after RIGHT JOIN is the one kept in full.", { key: 'x1', must: [/\bright\s+(outer\s+)?join\b/i, "Now write it as a RIGHT JOIN."] }),
    C("Category scoreboard", "For every category in `products`, show the category, the number of orders, and the number of different customers who bought from it. Categories with no orders must show 0.", "SELECT p.category, COUNT(o.order_id), COUNT(DISTINCT o.customer_id) FROM products p LEFT JOIN orders o ON o.product_id = p.product_id GROUP BY p.category", "")
  ]},

{ name: 'Anti-Join Alley', topic: 'Joins, advanced', time: '3:27:29', t: 12449, tier: 2,
  intro: [
    "Sometimes the interesting rows are the ones **without** a match: customers who never bought, orders pointing at nobody. Do a `LEFT JOIN`, then keep rows where the right side's key `IS NULL`. That's an anti join.",
    "`CROSS JOIN` pairs every row with every row. A **self join** joins a table to itself, which is how you connect an employee to their manager."
  ],
  examples: [["Products nobody ordered", "SELECT p.product\nFROM products AS p\nLEFT JOIN orders AS o ON o.product_id = p.product_id\nWHERE o.order_id IS NULL;"], ["Table joined to itself", "SELECT e.name, m.name AS manager\nFROM employees AS e\nJOIN employees AS m ON m.employee_id = e.manager_id;"]],
  server: "Putting a right-table filter in `WHERE` quietly turns a `LEFT JOIN` into an `INNER JOIN`. Put it in `ON` if you want to keep the unmatched rows.",
  quiz: [
    ["10 rows CROSS JOIN 12 rows gives", ["22 rows", "120 rows", "12 rows"], 1, "Every combination: 10 × 12."],
    ["In a LEFT ANTI JOIN, which column should you test for NULL?", ["The right table's key", "Any left column", "The left table's key"], 0, "A real right-side key is never NULL, so NULL proves there was no match."],
    ["LEFT JOIN orders o ... WHERE o.status = 'Shipped' will", ["Keep all left rows", "Raise an error", "Drop left rows with no order"], 2, "NULL = 'Shipped' isn't true, so WHERE removes those rows."]
  ],
  ch: [
    C("Window shoppers", "Show `customer_id` and `first_name` of customers who have never placed an order.", "SELECT c.customer_id, c.first_name FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL", "LEFT JOIN, then keep the rows where order_id is NULL."),
    C("Ghost orders", "Show `order_id` and `customer_id` of orders whose customer doesn't exist in `customers`.", "SELECT o.order_id, o.customer_id FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id WHERE c.customer_id IS NULL", "Same trick, starting from orders."),
    C("Misfits on both sides", "In one result, show `first_name` and `order_id` for customers without orders and orders without customers.", "SELECT c.first_name, o.order_id FROM customers c FULL JOIN orders o ON o.customer_id = c.customer_id WHERE c.customer_id IS NULL OR o.customer_id IS NULL", "FULL JOIN, then either key IS NULL."),
    C("Every pairing", "Show every combination of customer `first_name` and `product`.", "SELECT c.first_name, p.product FROM customers c CROSS JOIN products p", "This join has no ON condition."),
    C("Who's the boss?", "Show each employee's `name` and their manager's name. Include the employee who has no manager.", "SELECT e.name, m.name FROM employees e LEFT JOIN employees m ON m.employee_id = e.manager_id", "Join employees to itself with two aliases."),
    C("Full sales sheet", "For every order show `order_id`, customer `first_name`, `product`, the salesperson's `name` and `sales`. Keep orders whose customer is unknown.", "SELECT o.order_id, c.first_name, p.product, e.name, o.sales FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id LEFT JOIN products p ON p.product_id = o.product_id LEFT JOIN employees e ON e.employee_id = o.employee_id", "")
  ]},

{ name: 'Set Circle', topic: 'Set operators', time: '4:02:09', t: 14529, tier: 2,
  intro: [
    "Joins add columns side by side. Set operators stack rows. `UNION` removes duplicates, `UNION ALL` keeps them, `EXCEPT` returns rows only in the first query, and `INTERSECT` returns rows in both.",
    "Both queries need the same number of columns in the same order. Use `UNION ALL` unless you truly need duplicates removed: it's faster and it never hides data."
  ],
  examples: [["Stack two tables", "SELECT order_id, sales FROM orders WHERE order_id <= 3\nUNION ALL\nSELECT order_id, sales FROM orders_archive;"], ["In one but not the other", "SELECT first_name FROM customers\nEXCEPT\nSELECT name FROM employees;"]],
  server: "Set operators work the same way in SQL Server. Oracle has traditionally called `EXCEPT` by the name `MINUS`.",
  quiz: [
    ["Which one keeps duplicates?", ["UNION", "INTERSECT", "UNION ALL"], 2, "ALL means every row, duplicates included."],
    ["Where does ORDER BY go when you combine queries?", ["Once, at the very end", "After each query", "Before UNION"], 0, "It sorts the combined result."],
    ["Column names in the result come from", ["The last query", "The first query", "Both, merged"], 1, "The first query sets the names."]
  ],
  ch: [
    C("One name list", "Make one list of all first names from `customers` and names from `employees`, without duplicates.", "SELECT first_name FROM customers UNION SELECT name FROM employees", "The operator that removes duplicates."),
    C("Stack them all", "Show `order_id` and `order_date` from `orders` and `orders_archive` together. Keep every row, even repeats.", "SELECT order_id, order_date FROM orders UNION ALL SELECT order_id, order_date FROM orders_archive", "Keep the duplicates with ALL."),
    C("Lost in the archive", "Which `order_id` values exist in `orders_archive` but not in `orders`?", "SELECT order_id FROM orders_archive EXCEPT SELECT order_id FROM orders", "The order of the two queries matters."),
    C("Common ground", "Which names appear both as a customer first name and an employee name?", "SELECT first_name FROM customers INTERSECT SELECT name FROM employees", "Rows found in both queries."),
    C("Merge the archive", "Build one clean list with `order_id`, `order_date`, `sales` and a text column that says `orders` or `archive`. Include all of `orders`, and only the archive rows whose `order_id` isn't already in `orders`.", "SELECT order_id, order_date, sales, 'orders' FROM orders UNION ALL SELECT a.order_id, a.order_date, a.sales, 'archive' FROM orders_archive a LEFT JOIN orders o ON o.order_id = a.order_id WHERE o.order_id IS NULL", "")
  ]},

{ name: 'String Theory', topic: 'Text and number functions', time: '4:52:58', t: 17578, tier: 2,
  intro: [
    "Real text is messy: stray spaces, mixed case, dashes in phone numbers. The everyday tools are `TRIM`, `UPPER`, `LOWER`, `REPLACE`, `SUBSTR`, `LENGTH` and `INSTR`. Join text with `||`.",
    "Functions nest, and the innermost runs first. `UPPER(TRIM(name))` trims, then capitalizes.",
    "For numbers, `ROUND(x, 2)` rounds to 2 decimals and `ABS(x)` drops the minus sign, which gives you the distance between two values."
  ],
  examples: [["Nested cleaning", "SELECT name, LENGTH(name) AS before, LENGTH(TRIM(name)) AS after\nFROM raw_customers;"], ["Cut out a piece", "SELECT product, SUBSTR(product, 1, 3) AS code, ROUND(price * 1.19, 1) AS with_tax\nFROM products;"]],
  server: "The course joins text with `+` and `CONCAT`. Both work here, and so does the standard `||`. With `+`, one NULL makes the whole result NULL, while `CONCAT` treats it as empty text. `LEN`, `LEFT`, `RIGHT` and `SUBSTRING` work too.",
  quiz: [
    ["What does REPLACE('a-b-c', '-', '') return?", ["abc", "ab-c", "a b c"], 0, "It replaces every occurrence, not just the first."],
    ["How do you find names with stray outer spaces?", ["WHERE name = ' '", "WHERE name <> TRIM(name)", "WHERE LENGTH(name) > 10"], 1, "If trimming changes the value, there were spaces."],
    ["SUBSTR('Monitor', 1, 3) returns", ["oni", "Mo", "Mon"], 2, "SQL positions start at 1, not 0."]
  ],
  ch: [
    C("Loud names", "Show each customer's `first_name` in capitals and its number of characters.", "SELECT UPPER(first_name), LENGTH(first_name) FROM customers", "UPPER and LENGTH."),
    C("Space invaders", "Show `id` and `name` of rows in `raw_customers` whose name has leading or trailing spaces.", "SELECT id, name FROM raw_customers WHERE name <> TRIM(name)", "Compare the name with its trimmed version."),
    C("You've got mail", "For each row in `raw_customers`, show `email` and its domain (everything after the @) in lowercase.", "SELECT email, LOWER(SUBSTR(email, INSTR(email, '@') + 1)) FROM raw_customers", "INSTR finds the position of @. Start one character later."),
    C("Digits only", "Show `id` and the `phone` with all dashes and spaces removed, for every row in `raw_customers`.", "SELECT id, REPLACE(REPLACE(phone, '-', ''), ' ', '') FROM raw_customers", "Put one REPLACE inside another."),
    C("Round it off", "Show each product `category` and its average price rounded to 1 decimal.", "SELECT category, ROUND(AVG(price), 1) FROM products GROUP BY category", "ROUND(value, decimals)."),
    C("How far from 100?", "Show each `product`, its `price`, and how far that price is from 100, as a positive number.", "SELECT product, price, ABS(price - 100) FROM products", "ABS removes the minus sign.", { key: 'x1' }),
    C("The cleaning crew", "Clean `raw_customers`: show `id`, the name trimmed with only its first letter capitalized, and the email trimmed and lowercased.", "SELECT id, UPPER(SUBSTR(TRIM(name),1,1)) || LOWER(SUBSTR(TRIM(name),2)), LOWER(TRIM(email)) FROM raw_customers", "")
  ]},

{ name: 'Time Tower', topic: 'Date and time functions', time: '5:22:48', t: 19368, tier: 2,
  intro: [
    "Almost every business question has a date in it. You need three moves: pull out a part (year, month), shift a date (plus 7 days), and measure a gap (days between).",
    "To filter a period, use a half-open range: `order_date >= '2025-03-01' AND order_date < '2025-04-01'`. It works for every month length and for timestamps too.",
    "SQL Server gives you readable helpers. `DATENAME(month, d)` returns the name, `DATEPART(week, d)` a number, and `DATETRUNC(month, d)` moves the date back to the first of its month, which is ideal for grouping.",
    "To change a type, use `CAST(x AS DATE)` or SQL Server's `CONVERT(DATE, x)`. To choose how a date or number looks, use `FORMAT(d, 'MMM yyyy')`. Capital `MM` is the month and small `mm` is minutes. `FORMAT` returns text, so do it last: text sorts alphabetically, and April comes before January. `ISDATE(x)` checks whether text is a valid date."
  ],
  examples: [["Pull out parts", "SELECT order_date, strftime('%Y-%m', order_date) AS month, strftime('%w', order_date) AS weekday\nFROM orders LIMIT 5;"], ["Shift and measure", "SELECT order_date, date(order_date, '+7 days') AS due,\n       julianday(ship_date) - julianday(order_date) AS days_to_ship\nFROM orders LIMIT 5;"], ["The SQL Server way","SELECT order_date,\n  DATENAME(weekday, order_date) AS day_name,\n  DATETRUNC(month, order_date) AS month_start,\n  FORMAT(order_date, 'dd MMM yyyy') AS pretty,\n  CONVERT(VARCHAR, order_date, 104) AS german_style\nFROM orders LIMIT 5;"]],
  server: "`strftime('%Y-%m', d)` is SQLite's way. In SQL Server, write `FORMAT(d, 'yyyy-MM')`, which works here too, like every date function in the course: `YEAR`, `MONTH`, `DAY`, `DATEADD`, `DATEDIFF`, `DATEPART`, `DATENAME`, `DATETRUNC`, `EOMONTH`, `GETDATE` and `ISDATE`. In `strftime('%w')`, Sunday is 0 and Saturday is 6.",
  quiz: [
    ["Best filter for all of March 2025?", [">= '2025-03-01' AND < '2025-04-01'", "BETWEEN '2025-03-01' AND '2025-03-30'", "LIKE '%03%'"], 0, "Half-open ranges avoid month length and time-of-day mistakes."],
    ["DATEDIFF(day, '2025-01-01', '2025-01-10') returns", ["10", "-9", "9"], 2, "It counts day boundaries crossed, end minus start."],
    ["Why group by year and month, not just month?", ["It's faster", "Otherwise January 2024 and 2025 are mixed", "SQL requires it"], 1, "A month number alone repeats every year."],
    ["Which gives 'Aug 2025'?",["FORMAT(d, 'mm yyyy')","FORMAT(d, 'MMM yyyy')","CAST(d AS DATE)"],1,"MMM is the short month name. Small mm means minutes."]
  ],
  ch: [
    C("Break it down", "For each order show `order_id`, the year and the month number of `order_date`.", "SELECT order_id, YEAR(order_date), MONTH(order_date) FROM orders", "YEAR(d) and MONTH(d) work here, and so does strftime('%m', d)."),
    C("Monthly pulse", "Show each month as `YYYY-MM` with its number of orders, in date order.", "SELECT strftime('%Y-%m', order_date) AS m, COUNT(*) FROM orders GROUP BY m ORDER BY m", "strftime('%Y-%m', order_date).", { order: 1 }),
    C("Delivery speed", "For orders that have a `ship_date`, show `order_id` and the number of days between order and shipping.", "SELECT order_id, DATEDIFF(day, order_date, ship_date) FROM orders WHERE ship_date IS NOT NULL", "DATEDIFF(day, start, end), or subtract two julianday values."),
    C("Payment due", "Payment is due 14 days after the order. Show `order_id`, `order_date` and the due date as `YYYY-MM-DD`.", "SELECT order_id, order_date, date(order_date, '+14 days') FROM orders", "date(d, '+14 days') or DATEADD(day, 14, d)."),
    C("Shipping trend", "For each order month (`YYYY-MM`), show the average days to ship, rounded to 1 decimal. Ignore orders that haven't shipped. Sort by month.", "SELECT strftime('%Y-%m', order_date) AS m, ROUND(AVG(julianday(ship_date) - julianday(order_date)), 1) FROM orders WHERE ship_date IS NOT NULL GROUP BY m ORDER BY m", "Average the day difference inside each month.", { order: 1 }),
    C("Say the day", "For each order, show `order_id` and the name of the weekday it was placed on, such as `Monday`.", "SELECT order_id, DATENAME(weekday, order_date) FROM orders", "DATENAME(weekday, order_date), or FORMAT with 'dddd'.", { key: 'x1' }),
    C("First of the month", "Show each month as the date of its first day (like `2025-03-01`) and its total sales. Sort by month.", "SELECT DATETRUNC(month, order_date) AS m, SUM(sales) FROM orders GROUP BY DATETRUNC(month, order_date) ORDER BY m", "DATETRUNC(month, order_date), in both SELECT and GROUP BY.", { key: 'x2', order: 1 }),
    C("Dressed for the report", "For each order show one text column like `Order 7: 04 Jan 2025`, built from `order_id` and `order_date`.", "SELECT 'Order ' + CAST(order_id AS VARCHAR) + ': ' + FORMAT(order_date, 'dd MMM yyyy') FROM orders", "CAST the number to VARCHAR, FORMAT the date with 'dd MMM yyyy', and join the pieces with +.", { key: 'x3' }),
    C("Weekend warriors", "Find orders placed on a Saturday or Sunday. Show the month (`YYYY-MM`), how many weekend orders it had, and their total sales. Sort by month.", "SELECT strftime('%Y-%m', order_date) AS m, COUNT(*), SUM(sales) FROM orders WHERE strftime('%w', order_date) IN ('0','6') GROUP BY m ORDER BY m", "", { order: 1 })
  ]},

{ name: 'The Null Void', topic: 'NULL handling', time: '6:59:06', t: 25146, tier: 2,
  intro: [
    "NULL means unknown. It isn't zero and it isn't an empty string. `NULL = NULL` is unknown rather than true, so you test with `IS NULL`.",
    "Arithmetic with NULL gives NULL, while aggregates skip it. So `AVG(score)` and `AVG(COALESCE(score, 0))` answer **different questions**. `COALESCE` swaps NULL for a value, and `NULLIF(a, b)` turns a value into NULL, which is handy against dividing by zero."
  ],
  examples: [["Replace a missing value", "SELECT first_name, score, COALESCE(score, 0) AS safe_score\nFROM customers;"], ["COUNT treats them differently", "SELECT COUNT(*) AS all_rows, COUNT(score) AS with_score\nFROM customers;"]],
  server: "The course's `ISNULL(a, b)` works here, but prefer `COALESCE`. It's standard SQL and takes more than two values.",
  quiz: [
    ["5 + NULL is", ["5", "NULL", "0"], 1, "Unknown plus anything is unknown."],
    ["WHERE score = NULL returns", ["No rows", "Rows with no score", "All rows"], 0, "The comparison is never true. Use IS NULL."],
    ["COUNT(score) counts", ["All rows", "Distinct scores", "Rows where score isn't NULL"], 2, "COUNT(*) counts all rows, COUNT(column) skips NULLs."]
  ],
  ch: [
    C("Find the void", "Show `customer_id` and `first_name` of customers with no score.", "SELECT customer_id, first_name FROM customers WHERE score IS NULL", "IS NULL."),
    C("Name unknown", "Show `first_name` and `last_name`, with the text `Unknown` where the last name is missing.", "SELECT first_name, COALESCE(last_name, 'Unknown') FROM customers", "COALESCE(value, fallback)."),
    C("Two averages", "In one row, show the average `score` ignoring missing scores, and the average counting missing scores as 0. Round both to 2 decimals.", "SELECT ROUND(AVG(score), 2), ROUND(AVG(COALESCE(score, 0)), 2) FROM customers", "AVG already skips NULL. The second one needs COALESCE inside."),
    C("Divide without fear", "Show `first_name` and `1000.0 / score` rounded to 2 decimals. Use `NULLIF` so a score of 0 is safe.", "SELECT first_name, ROUND(1000.0 / NULLIF(score, 0), 2) FROM customers", "NULLIF(score, 0) becomes NULL when score is 0.", { must: [/nullif/i, "Use NULLIF here. SQLite forgives division by zero, but SQL Server and PostgreSQL raise an error."] }),
    C("Unknowns go last", "Show `first_name` and `score` sorted from lowest to highest score, with missing scores at the bottom. Break ties by `customer_id`.", "SELECT first_name, score FROM customers ORDER BY score IS NULL, score, customer_id", "Sort first by a flag that is 1 when the score is NULL.", { order: 1 }),
    C("Bulletproof report", "Show each customer's full name (first and last separated by one space, or just the first name with no trailing space), and their score plus 10 bonus points, counting missing scores as 0. Highest new score first, ties by `customer_id`.", "SELECT first_name || COALESCE(' ' || last_name, ''), COALESCE(score, 0) + 10 AS s FROM customers ORDER BY s DESC, customer_id", "", { order: 1 })
  ]},

{ name: 'CASE Files', topic: 'CASE statements', time: '8:07:50', t: 29270, tier: 2,
  intro: [
    "`CASE` is if/else for SQL. Conditions are checked top to bottom and the **first match wins**, so order matters. With no match and no `ELSE`, you get NULL.",
    "Its real power appears inside aggregates. `SUM(CASE WHEN status = 'Shipped' THEN sales ELSE 0 END)` totals only some rows, which lets you turn row values into columns."
  ],
  examples: [["Label rows", "SELECT product, price,\n  CASE WHEN price >= 150 THEN 'Premium'\n       WHEN price >= 60 THEN 'Standard'\n       ELSE 'Budget' END AS tier\nFROM products;"], ["Count only some rows", "SELECT product_id,\n  SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled\nFROM orders GROUP BY product_id;"]],
  server: "`CASE` is identical in every major database.",
  quiz: [
    ["Two WHEN conditions are both true. Which result do you get?", ["The last one", "Both", "The first one"], 2, "CASE stops at the first match."],
    ["No WHEN matches and there's no ELSE. You get", ["NULL", "An error", "0"], 0, "Missing ELSE means ELSE NULL."],
    ["How do you count only delivered orders per customer?", ["COUNT(status = 'Delivered')", "SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END)", "SUM(status)"], 1, "The first option counts every non-NULL comparison, true or false."]
  ],
  ch: [
    C("Size matters", "Show `order_id`, `sales` and a label: `High` for sales above 400, `Medium` for 150 to 400, otherwise `Low`.", "SELECT order_id, sales, CASE WHEN sales > 400 THEN 'High' WHEN sales >= 150 THEN 'Medium' ELSE 'Low' END FROM orders", "Check the highest band first."),
    C("Totals by label", "Using the same High, Medium and Low bands, show each label and its total sales, largest total first.", "SELECT CASE WHEN sales > 400 THEN 'High' WHEN sales >= 150 THEN 'Medium' ELSE 'Low' END AS size, SUM(sales) AS total FROM orders GROUP BY size ORDER BY total DESC", "Group by the CASE expression or its alias.", { order: 1 }),
    C("Country codes", "Show `first_name` and a code: `DE` for Germany, `US` for USA, and `n/a` for everything else.", "SELECT first_name, CASE country WHEN 'Germany' THEN 'DE' WHEN 'USA' THEN 'US' ELSE 'n/a' END FROM customers", "CASE column WHEN value THEN result."),
    C("Count the big ones", "For each `customer_id` in `orders`, show how many of their orders had sales of 300 or more. Show 0 where there are none.", "SELECT customer_id, SUM(CASE WHEN sales >= 300 THEN 1 ELSE 0 END) FROM orders GROUP BY customer_id", "Sum a CASE that gives 1 or 0. A WHERE would lose the zeros."),
    C("Pivot master", "Build a pivot: one row per month (`YYYY-MM`) with three columns for total sales of Delivered, Shipped and Cancelled orders, in that order. Use 0 when there are none. Sort by month.", "SELECT strftime('%Y-%m', order_date) AS m, SUM(CASE WHEN status='Delivered' THEN sales ELSE 0 END), SUM(CASE WHEN status='Shipped' THEN sales ELSE 0 END), SUM(CASE WHEN status='Cancelled' THEN sales ELSE 0 END) FROM orders GROUP BY m ORDER BY m", "", { order: 1 })
  ]},

{ key: 'agg', extra: 1, name: 'Tally Hall', topic: 'Aggregate functions', time: '8:43:36', t: 31416, tier: 2,
  intro: [
    "An aggregate turns many rows into one value. There are five you'll use every day: `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`. With no `GROUP BY`, the whole table becomes a single row.",
    "`COUNT(*)` counts rows. `COUNT(column)` counts rows where that column isn't NULL. `COUNT(DISTINCT column)` counts different values. The other four skip NULLs as well.",
    "Add `GROUP BY` to get one row per group. You can group by several columns, and then you get one row for each combination that exists."
  ],
  examples: [["The whole table in one row", "SELECT COUNT(*) AS orders, SUM(sales) AS total,\n  AVG(sales) AS average, MIN(sales) AS lowest, MAX(sales) AS highest\nFROM orders;"], ["One row per combination", "SELECT product_id, status, COUNT(*) AS orders\nFROM orders\nGROUP BY product_id, status;"]],
  server: "One difference to remember: in SQL Server, `AVG` of a whole-number column gives a whole number, so `AVG(score)` drops the decimals. Write `AVG(CAST(score AS FLOAT))` there to keep them.",
  quiz: [
    ["10 rows, 3 of them with a NULL score. COUNT(score) returns", ["10", "3", "7"], 2, "COUNT(column) skips NULLs. COUNT(*) would return 10."],
    ["How many rows does SELECT SUM(sales) FROM orders return?", ["One", "One per order", "One per customer"], 0, "Without GROUP BY, the whole table is a single group."],
    ["What does COUNT(DISTINCT country) count?", ["Rows with a country", "Different countries", "Repeated countries"], 1, "Each value is counted once."]
  ],
  ch: [
    C("Roll call", "How many customers are there?", "SELECT COUNT(*) FROM customers", "COUNT(*) counts rows."),
    C("Cash register", "In one row, show the total `sales` of all orders and the average `sales` rounded to 2 decimals.", "SELECT SUM(sales), ROUND(AVG(sales), 2) FROM orders", "SUM for the first column, ROUND(AVG(...), 2) for the second."),
    C("Highs and lows", "In one row, show the highest and then the lowest `price` in `products`.", "SELECT MAX(price), MIN(price) FROM products", "MAX and MIN."),
    C("Different countries", "How many different countries do our customers come from? Don't count missing countries.", "SELECT COUNT(DISTINCT country) FROM customers", "COUNT(DISTINCT ...) skips NULL by itself."),
    C("Two-way tally", "For every combination of `product_id` and `status` in `orders`, show both columns and the number of orders.", "SELECT product_id, status, COUNT(*) FROM orders GROUP BY product_id, status", "Put both columns in GROUP BY."),
    C("Customer scorecard", "For each `customer_id` in `orders`, show the number of orders, total sales, average sales (2 decimals), biggest sale and smallest sale. Keep only customers with at least 5 orders. Sort by total sales, highest first, then by `customer_id`.", "SELECT customer_id, COUNT(*), SUM(sales) AS total, ROUND(AVG(sales), 2), MAX(sales), MIN(sales) FROM orders GROUP BY customer_id HAVING COUNT(*) >= 5 ORDER BY total DESC, customer_id", "", { order: 1 })
  ]},

{ name: 'Window Heights', topic: 'Window basics and aggregates', time: '8:50:11', t: 31811, tier: 3,
  intro: [
    "`GROUP BY` squashes rows. A window function calculates across rows and **keeps every row**. That's how you show a sale next to the total it belongs to.",
    "`OVER (PARTITION BY x ORDER BY y)` reads as: within each x, in order of y. Adding `ORDER BY` turns a sum into a running total. A frame such as `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` gives you a moving window. This is the single most valuable topic for interviews."
  ],
  examples: [["Detail and total together", "SELECT order_id, product_id, sales,\n  SUM(sales) OVER (PARTITION BY product_id) AS product_total\nFROM orders;"], ["Moving average on prices", "SELECT trade_date, close,\n  ROUND(AVG(close) OVER (ORDER BY trade_date ROWS BETWEEN 4 PRECEDING AND CURRENT ROW), 2) AS ma5\nFROM prices WHERE ticker = 'NOVA';"]],
  server: "Same syntax in SQL Server and PostgreSQL. With `ORDER BY` and no frame, the default is `RANGE`, which lumps ties together. Write `ROWS` to be explicit.",
  quiz: [
    ["60 orders, SUM(sales) OVER (). How many rows come back?", ["60", "1", "0"], 0, "Windows never reduce the row count."],
    ["What makes SUM() OVER a running total?", ["PARTITION BY", "GROUP BY", "ORDER BY inside OVER"], 2, "Ordering makes the default window end at the current row."],
    ["Can you use a window function in WHERE?", ["Yes", "No, wrap it in a subquery or CTE"], 1, "WHERE runs before windows are calculated."]
  ],
  ch: [
    C("The whole picture", "Show `order_id`, `sales` and the total sales of all orders on every row.", "SELECT order_id, sales, SUM(sales) OVER () FROM orders", "An empty OVER () covers all rows."),
    C("Partition power", "Show `order_id`, `product_id`, `sales` and the average sales for that product, rounded to 2 decimals.", "SELECT order_id, product_id, sales, ROUND(AVG(sales) OVER (PARTITION BY product_id), 2) FROM orders", "PARTITION BY product_id.", { must: [/\bover\b/i, "Solve this one with a window function."] }),
    C("Slice of the pie", "Show `order_id`, `sales` and each order's percentage of total sales, rounded to 2 decimals.", "SELECT order_id, sales, ROUND(100.0 * sales / SUM(sales) OVER (), 2) FROM orders", "Multiply by 100.0 so you don't get integer division."),
    C("Running total", "Show `order_date`, `sales` and the running total of sales by date, oldest first.", "SELECT order_date, sales, SUM(sales) OVER (ORDER BY order_date) FROM orders ORDER BY order_date", "ORDER BY inside OVER.", { order: 1 }),
    C("Smooth operator", "Show `order_date`, `sales` and a moving average over the current and two previous orders, rounded to 2 decimals. Oldest first.", "SELECT order_date, sales, ROUND(AVG(sales) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) FROM orders ORDER BY order_date", "ROWS BETWEEN 2 PRECEDING AND CURRENT ROW.", { order: 1 }),
    C("Customer ledger", "For each order show `customer_id`, `order_date`, `sales`, that customer's running total by date, and the order's percentage of that customer's overall total (2 decimals). Sort by `customer_id`, then `order_date`.", "SELECT customer_id, order_date, sales, SUM(sales) OVER (PARTITION BY customer_id ORDER BY order_date), ROUND(100.0 * sales / SUM(sales) OVER (PARTITION BY customer_id), 2) FROM orders ORDER BY customer_id, order_date", "", { order: 1 })
  ]},

{ name: 'Rank Arena', topic: 'Window ranking', time: '10:53:09', t: 39189, tier: 3,
  intro: [
    "`ROW_NUMBER` gives 1, 2, 3, 4 with no ties. `RANK` gives 1, 2, 2, 4 and leaves a gap. `DENSE_RANK` gives 1, 2, 2, 3. `NTILE(n)` splits rows into n buckets.",
    "Learn this pattern until you can type it half asleep: number the rows in a subquery, then keep `rn = 1` outside. It solves top N per group, latest record per customer and deduplication.",
    "`CUME_DIST()` tells you how far down the list a row is, from just above 0 up to 1. A value of 0.2 means this row and everything before it make up 20% of the rows, so `<= 0.2` finds the top 20%."
  ],
  examples: [["Three ways to rank", "SELECT name, salary,\n  ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn,\n  RANK() OVER (ORDER BY salary DESC) AS rnk,\n  DENSE_RANK() OVER (ORDER BY salary DESC) AS dense\nFROM employees;"], ["Best paid per department", "SELECT * FROM (\n  SELECT name, department, salary,\n    ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS rn\n  FROM employees\n) AS t WHERE rn = 1;"]],
  server: "The ranking functions are identical in SQL Server. It requires an alias on the subquery (`AS t`), so always write one.",
  quiz: [
    ["Scores 90, 80, 80, 70. DENSE_RANK of 70?", ["4", "3", "2"], 1, "DENSE_RANK leaves no gaps. RANK would give 4."],
    ["To keep exactly one row per duplicate, use", ["RANK", "DENSE_RANK", "ROW_NUMBER"], 2, "The others can give two tied rows the same number 1."],
    ["Top 3 per category needs", ["PARTITION BY category", "LIMIT 3", "GROUP BY category"], 0, "LIMIT cuts the whole result, not each group."]
  ],
  ch: [
    C("Leaderboard", "Rank all orders by `sales`, highest first, using unique numbers. Break ties by lower `order_id`. Show `order_id`, `sales` and the row number.", "SELECT order_id, sales, ROW_NUMBER() OVER (ORDER BY sales DESC, order_id) FROM orders", "Put both sort columns inside OVER."),
    C("Gap or no gap", "Show employee `name`, `salary`, and both the `RANK` and `DENSE_RANK` by salary, highest first.", "SELECT name, salary, RANK() OVER (ORDER BY salary DESC), DENSE_RANK() OVER (ORDER BY salary DESC) FROM employees", "Two window functions with the same OVER."),
    C("Personal best", "Show each customer's biggest order: `customer_id`, `order_id`, `sales`. If tied, pick the lower `order_id`.", "SELECT customer_id, order_id, sales FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY sales DESC, order_id) AS rn FROM orders) t WHERE rn = 1", "Number rows per customer in a subquery, then keep number 1."),
    C("Dedupe", "`raw_customers` has duplicates. Keep only the latest row per `id` based on `load_date`. Show `id`, `name` and `email`.", "SELECT id, name, email FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY id ORDER BY load_date DESC) AS rn FROM raw_customers) t WHERE rn = 1", "Same pattern, ordered by load_date descending."),
    C("Four buckets", "Split products into 4 price buckets, most expensive in bucket 1. Show `product`, `price` and the bucket.", "SELECT product, price, NTILE(4) OVER (ORDER BY price DESC) FROM products", "NTILE(4)."),
    C("The top 40%", "Show `product` and `price` of the products in the most expensive 40%, using `CUME_DIST`.", "SELECT product, price FROM (SELECT product, price, CUME_DIST() OVER (ORDER BY price DESC) AS cd FROM products) t WHERE cd <= 0.4", "Calculate CUME_DIST() OVER (ORDER BY price DESC) in a subquery, then keep values up to 0.4.", { key: 'x1', must: [/cume_dist/i, "Use CUME_DIST for this one."] }),
    C("Podium by category", "For each category, find the top 2 products by total sales. Show `category`, `product`, total sales and position (1 or 2). Break ties by lower `product_id`. Leave out products that were never ordered. Sort by category, then position.", "SELECT category, product, total, rn FROM (SELECT p.category, p.product, SUM(o.sales) AS total, ROW_NUMBER() OVER (PARTITION BY p.category ORDER BY SUM(o.sales) DESC, p.product_id) AS rn FROM products p JOIN orders o ON o.product_id = p.product_id GROUP BY p.product_id, p.category, p.product) t WHERE rn <= 2 ORDER BY category, rn", "", { order: 1 })
  ]},

{ name: 'Lag & Lead Lagoon', topic: 'Window value functions', time: '11:56:05', t: 42965, tier: 3,
  intro: [
    "`LAG` looks at an earlier row and `LEAD` at a later one. With them, growth rates, daily returns and time between purchases become one-liners.",
    "`FIRST_VALUE` and `LAST_VALUE` fetch the ends of a window. `LAST_VALUE` surprises people: its default window stops at the current row, so extend it with `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`."
  ],
  examples: [["Compare with yesterday", "SELECT trade_date, close,\n  LAG(close) OVER (ORDER BY trade_date) AS prev_close\nFROM prices WHERE ticker = 'PEAK';"], ["Distance from the start", "SELECT ticker, trade_date, close,\n  FIRST_VALUE(close) OVER (PARTITION BY ticker ORDER BY trade_date) AS first_close\nFROM prices;"]],
  server: "Same in SQL Server. The first row has nothing before it, so `LAG` returns NULL unless you give a default: `LAG(x, 1, 0)`.",
  quiz: [
    ["LAG(x) on the first row returns", ["0", "x", "NULL"], 2, "There is no earlier row."],
    ["Forgetting PARTITION BY ticker in LAG(close) would", ["Compare one ticker with another at the seams", "Raise an error", "Change nothing"], 0, "It's a silent bug, which makes it worse than an error."],
    ["Growth % from prev to cur is", ["(prev - cur) / cur", "(cur - prev) / prev", "cur / prev"], 1, "Divide the change by the starting value."]
  ],
  ch: [
    C("Yesterday's close", "For ticker NOVA, show `trade_date`, `close` and the previous day's close. Sort by date.", "SELECT trade_date, close, LAG(close) OVER (ORDER BY trade_date) FROM prices WHERE ticker = 'NOVA' ORDER BY trade_date", "LAG(close) OVER (ORDER BY trade_date).", { order: 1 }),
    C("Month versus month", "Show each month (`YYYY-MM`), its total sales and the previous month's total. Sort by month.", "SELECT m, total, LAG(total) OVER (ORDER BY m) FROM (SELECT strftime('%Y-%m', order_date) AS m, SUM(sales) AS total FROM orders GROUP BY m) t ORDER BY m", "First total by month in a subquery, then LAG outside it.", { order: 1 }),
    C("Growth rate", "Show each month (`YYYY-MM`), total sales and the percentage change from the previous month, rounded to 1 decimal. Sort by month.", "SELECT m, total, ROUND(100.0 * (total - LAG(total) OVER (ORDER BY m)) / LAG(total) OVER (ORDER BY m), 1) FROM (SELECT strftime('%Y-%m', order_date) AS m, SUM(sales) AS total FROM orders GROUP BY m) t ORDER BY m", "(current - previous) / previous, times 100.0.", { order: 1 }),
    C("Time between buys", "For each order show `customer_id`, `order_date` and the days since that customer's previous order (empty for their first). Sort by `customer_id`, then `order_date`.", "SELECT customer_id, order_date, julianday(order_date) - julianday(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) FROM orders ORDER BY customer_id, order_date", "LAG the date per customer, then take the difference.", { order: 1 }),
    C("Since day one", "For every row in `prices`, show `ticker`, `trade_date` and the difference between `close` and that ticker's first close, rounded to 2 decimals.", "SELECT ticker, trade_date, ROUND(close - FIRST_VALUE(close) OVER (PARTITION BY ticker ORDER BY trade_date), 2) FROM prices", "FIRST_VALUE per ticker."),
    C("Best trading days", "Calculate each ticker's daily return in percent versus its previous close, rounded to 4 decimals. Show the 5 best days overall: `ticker`, `trade_date`, return. Best first, ties by ticker then date.", "SELECT ticker, trade_date, ret FROM (SELECT ticker, trade_date, ROUND(100.0 * (close - LAG(close) OVER (PARTITION BY ticker ORDER BY trade_date)) / LAG(close) OVER (PARTITION BY ticker ORDER BY trade_date), 4) AS ret FROM prices) t ORDER BY ret DESC, ticker, trade_date LIMIT 5", "", { order: 1 })
  ]},

{ name: 'Nested Caverns', topic: 'Subqueries', time: '12:58:04', t: 46684, tier: 3,
  intro: [
    "A subquery is a query inside a query. It can return one value (usable like a number), a list (for `IN`), or a table (in `FROM`).",
    "A **correlated** subquery mentions the outer row and is evaluated for each one. `EXISTS` just asks whether any row matches. Avoid `NOT IN` when the list can contain NULL: it returns nothing at all. `NOT EXISTS` has no such trap.",
    "`ANY` and `ALL` compare one value with a whole list. `salary > ANY (...)` means more than at least one of them, so more than the lowest. `salary > ALL (...)` means more than every one, so more than the highest."
  ],
  examples: [["One value", "SELECT name, salary FROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees);"], ["Correlated", "SELECT p.product,\n  (SELECT COUNT(*) FROM orders o WHERE o.product_id = p.product_id) AS orders\nFROM products p;"]],
  server: "Same in SQL Server, where a subquery in `FROM` must have an alias.",
  quiz: [
    ["x NOT IN (1, 2, NULL) for x = 5 is", ["Unknown, so the row is dropped", "True", "False"], 0, "5 <> NULL is unknown, so the whole test can't be true."],
    ["A correlated subquery", ["Runs once", "Refers to the outer query's row", "Must use IN"], 1, "That reference is what makes it correlated."],
    ["= (SELECT ...) needs a subquery returning", ["Any rows", "One column, many rows", "A single value"], 2, "For many values use IN."]
  ],
  ch: [
    C("Above average", "Show `product` and `price` for products priced above the average price.", "SELECT product, price FROM products WHERE price > (SELECT AVG(price) FROM products)", "Compare with a subquery that returns the average."),
    C("German orders", "Show `order_id` and `sales` for orders placed by customers from Germany. Use a subquery instead of a join.", "SELECT order_id, sales FROM orders WHERE customer_id IN (SELECT customer_id FROM customers WHERE country = 'Germany')", "customer_id IN (SELECT ...).", { mustNot: [/\bjoin\b/i, "Try it without a join this time."] }),
    C("Does it exist?", "Using `NOT EXISTS`, show the `first_name` of customers with no orders.", "SELECT first_name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)", "The inner WHERE must refer to the outer customer.", { must: [/not\s+exists/i, "Use NOT EXISTS here."] }),
    C("Average of totals", "What is the average total sales per customer? Total each `customer_id` in `orders` first, then average the totals. Round to 2 decimals.", "SELECT ROUND(AVG(total), 2) FROM (SELECT SUM(sales) AS total FROM orders GROUP BY customer_id) t", "Aggregate in a FROM subquery, then again outside."),
    C("Count on the side", "Show every customer's `first_name` and their number of orders (0 if none), using a subquery in the SELECT list.", "SELECT first_name, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.customer_id) FROM customers c", "A correlated COUNT(*) never returns NULL."),
    C("More than any of them", "Show `name` and `salary` of employees **outside** the Data department who earn more than at least one person in Data.", "SELECT name, salary FROM employees WHERE department <> 'Data' AND salary > ANY (SELECT salary FROM employees WHERE department = 'Data')", "salary > ANY (SELECT salary ...), plus a condition that leaves out Data.", { key: 'x1' }),
    C("Beat the average", "Find customers whose total sales are above the average customer total. Show `customer_id` and total, highest first. Calculate from `orders`, and break ties by `customer_id`.", "SELECT customer_id, SUM(sales) AS total FROM orders GROUP BY customer_id HAVING SUM(sales) > (SELECT AVG(t) FROM (SELECT SUM(sales) AS t FROM orders GROUP BY customer_id) x) ORDER BY total DESC, customer_id", "", { order: 1 })
  ]},

{ name: 'CTE Citadel', topic: 'Common table expressions', time: '14:18:08', t: 51488, tier: 3,
  intro: [
    "A CTE names a query step: `WITH totals AS (...) SELECT ... FROM totals`. Instead of nesting inside out, you read top to bottom. Chain as many as you need, one idea per step.",
    "A **recursive** CTE refers to itself: a starting row, then `UNION ALL`, then a step that builds on the last result. Use it for hierarchies and for generating missing dates. Always include a stopping condition."
  ],
  examples: [["Chained steps", "WITH totals AS (\n  SELECT customer_id, SUM(sales) AS total FROM orders GROUP BY customer_id\n), ranked AS (\n  SELECT *, RANK() OVER (ORDER BY total DESC) AS rnk FROM totals\n)\nSELECT * FROM ranked WHERE rnk <= 3;"], ["Count to five", "WITH RECURSIVE n AS (\n  SELECT 1 AS x\n  UNION ALL\n  SELECT x + 1 FROM n WHERE x < 5\n)\nSELECT x FROM n;"]],
  server: "SQL Server writes plain `WITH`, without the word `RECURSIVE`. Both work here. PostgreSQL requires `RECURSIVE`. SQL Server stops after 100 rounds unless you add `OPTION (MAXRECURSION n)`.",
  quiz: [
    ["What stops a recursive CTE?", ["It stops at 100 rows everywhere", "The step returns no new rows", "ORDER BY"], 1, "That's why the step needs a WHERE."],
    ["Second CTE in the same query starts with", ["A comma, not WITH", "Another WITH", "UNION"], 0, "WITH appears once, and commas separate the CTEs."],
    ["How long does a CTE live?", ["Until you drop it", "The whole session", "One statement"], 2, "For longer, use a view or a temp table."]
  ],
  ch: [
    C("Name your step", "Use a CTE to total `sales` per `customer_id`, then show the customers with a total above 800: `customer_id` and total.", "WITH t AS (SELECT customer_id, SUM(sales) AS total FROM orders GROUP BY customer_id) SELECT customer_id, total FROM t WHERE total > 800", "WITH t AS (...) SELECT ... FROM t WHERE ...", { must: [/\bwith\b/i, "Use a CTE (WITH ...)."] }),
    C("Two-step profile", "Show every customer's `first_name`, total sales (0 if none) and last order date (empty if none). Build it with CTEs.", "WITH t AS (SELECT customer_id, SUM(sales) AS total FROM orders GROUP BY customer_id), l AS (SELECT customer_id, MAX(order_date) AS last_order FROM orders GROUP BY customer_id) SELECT c.first_name, COALESCE(t.total, 0), l.last_order FROM customers c LEFT JOIN t ON t.customer_id = c.customer_id LEFT JOIN l ON l.customer_id = c.customer_id", "LEFT JOIN the CTEs to customers.", { must: [/\bwith\b/i, "Use a CTE (WITH ...)."] }),
    C("Number machine", "Generate the numbers 1 to 20 with a recursive CTE.", "WITH RECURSIVE n AS (SELECT 1 AS x UNION ALL SELECT x + 1 FROM n WHERE x < 20) SELECT x FROM n", "Start at 1, add 1 while x < 20.", { must: [/\bunion\s+all\b/i, "Use a recursive CTE."] }),
    C("Org chart", "Show each employee's `name` and level. The top boss is level 1, their direct reports are level 2, and so on.", "WITH RECURSIVE h AS (SELECT employee_id, name, 1 AS lvl FROM employees WHERE manager_id IS NULL UNION ALL SELECT e.employee_id, e.name, h.lvl + 1 FROM employees e JOIN h ON e.manager_id = h.employee_id) SELECT name, lvl FROM h", "Start with the employee without a manager, then join employees to the CTE."),
    C("Mind the gaps", "Show all 12 months of 2025 as `YYYY-MM` with the total sales of the Travel category, using 0 for months without any. Sort by month.", "WITH RECURSIVE m AS (SELECT '2025-01-01' AS d UNION ALL SELECT date(d, '+1 month') FROM m WHERE d < '2025-12-01'), s AS (SELECT strftime('%Y-%m', o.order_date) AS mo, SUM(o.sales) AS total FROM orders o JOIN products p ON p.product_id = o.product_id WHERE p.category = 'Travel' GROUP BY mo) SELECT strftime('%Y-%m', m.d), COALESCE(s.total, 0) FROM m LEFT JOIN s ON s.mo = strftime('%Y-%m', m.d) ORDER BY 1", "", { order: 1 })
  ]},

{ name: 'View Point', topic: 'Views, CTAS, temp tables, triggers', time: '15:35:02', t: 56102, tier: 3,
  intro: [
    "A **view** stores a query, so it always shows current data. `CREATE TABLE AS` stores the **result**, which is fast to read but goes stale. A **temp table** is the same but disappears when your session ends.",
    "A **trigger** runs automatically when rows change. It's useful for audit logs, and easy to overuse because the logic is hidden.",
    "**Which one when?** A subquery or CTE lives for one query, and a CTE is easier to read and reuse within it. A temp table lives for your session, good for several steps on the same data. A view is permanent, always fresh and shareable. A CTAS table is permanent and fast, but you must rebuild it to refresh it."
  ],
  examples: [["Save a query as a view", "CREATE VIEW v_big_orders AS\nSELECT order_id, sales FROM orders WHERE sales > 400;\n\nSELECT * FROM v_big_orders;"], ["Save the result as a table", "CREATE TABLE category_prices AS\nSELECT category, AVG(price) AS avg_price FROM products GROUP BY category;\n\nSELECT * FROM category_prices;"]],
  server: "SQL Server writes `SELECT ... INTO new_table FROM ...` instead of `CREATE TABLE AS`, and names temp tables `#name`. Both work here. So does its trigger style: `CREATE TRIGGER t ON employees AFTER INSERT AS BEGIN ... FROM INSERTED; END`. Stored procedures come next, at the Procedure Plant.",
  quiz: [
    ["The base table changes. What does a view show?", ["Old data", "The new data", "An error"], 1, "A view re-runs its query every time."],
    ["When is CTAS better than a view?", ["When data must always be live", "Never", "When a slow query is read many times"], 2, "You trade freshness for speed."],
    ["A temp table is removed", ["When the session ends", "After one query", "Never"], 0, "It outlives one query, unlike a CTE."],
    ["Five reports need the same logic, always up to date. Use",["A CTE in each report","A temp table","A view"],2,"It's permanent, shared and always current. A CTE would have to be copied five times."]
  ],
  ch: [
    C("Room with a view", "Create a view `v_monthly_sales` with columns `month` (`YYYY-MM`) and `total_sales`, from `orders`.", "CREATE VIEW v_monthly_sales AS SELECT strftime('%Y-%m', order_date) AS month, SUM(sales) AS total_sales FROM orders GROUP BY month", "CREATE VIEW name AS SELECT ...", { check: "SELECT month, total_sales FROM v_monthly_sales", must: [/create\s+view/i, "Create a view."] }),
    C("Freeze frame", "Create a table `delivered_orders` holding all columns of the orders with status Delivered.", "CREATE TABLE delivered_orders AS SELECT * FROM orders WHERE status = 'Delivered'", "CREATE TABLE name AS SELECT ...", { check: "SELECT * FROM delivered_orders" }),
    C("Scratch space", "Create a temp table `tmp_clean` from `raw_customers` with `id` and the trimmed `name`. Then delete the rows with id 1 from it.", "CREATE TEMP TABLE tmp_clean AS SELECT id, TRIM(name) AS name FROM raw_customers; DELETE FROM tmp_clean WHERE id = 1", "Two statements, separated by a semicolon.", { check: "SELECT id, name FROM tmp_clean", must: [/create\s+temp|#\w/i, "Make it a TEMP table."] }),
    C("Silent watcher", "Create a table `employee_log` with columns `employee_id` and `note`. Then create a trigger that, after each insert into `employees`, adds a log row with the new `employee_id` and the note `hired`. We'll hire two people to test it.", "CREATE TABLE employee_log (employee_id INTEGER, note TEXT); CREATE TRIGGER trg AFTER INSERT ON employees BEGIN INSERT INTO employee_log VALUES (NEW.employee_id, 'hired'); END", "CREATE TRIGGER name AFTER INSERT ON employees BEGIN ... END; and NEW.employee_id is the new row's id.", { post: "INSERT INTO employees VALUES (11,'Zoe','Data',5000,7,'2025-06-01'),(12,'Max','Sales',4100,2,'2025-06-02')", check: "SELECT employee_id, note FROM employee_log" }),
    C("The gold layer", "Create a view `v_sales_details` with one row per order: `order_id`, `order_date`, `customer` (first name, or `Unknown` if missing), `category`, `sales`, and `is_late` (1 if shipping took more than 5 days, otherwise 0, including unshipped orders).", "CREATE VIEW v_sales_details AS SELECT o.order_id, o.order_date, COALESCE(c.first_name, 'Unknown') AS customer, p.category, o.sales, CASE WHEN julianday(o.ship_date) - julianday(o.order_date) > 5 THEN 1 ELSE 0 END AS is_late FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id LEFT JOIN products p ON p.product_id = o.product_id", "", { check: "SELECT order_id, order_date, customer, category, sales, is_late FROM v_sales_details", must: [/create\s+view/i, "Create a view."] })
  ]},

{ key: 'proc', extra: 1, name: 'Procedure Plant', topic: 'Stored procedures', time: '17:27:04', t: 62824, tier: 3,
  intro: [
    "A **stored procedure** is a named script kept inside the database. You write it once with `CREATE PROCEDURE` and run it with `EXEC`. It can hold many statements, while a view holds only one `SELECT`.",
    "**Parameters** make it reusable: `@Country` stands for a value you pass in when you run it. Give a parameter a default, as in `@Country VARCHAR(50) = 'USA'`, and the caller may leave it out.",
    "Inside, `DECLARE` creates a **variable**, and `SET` or `SELECT @x = ...` fills it. `IF ... ELSE` chooses what to run. `BEGIN TRY ... END TRY BEGIN CATCH ... END CATCH` handles errors, so one failure doesn't stop everything."
  ],
  examples: [["Create it, then run it", "CREATE PROCEDURE GetCustomers @Country VARCHAR(50) = 'USA' AS\nBEGIN\n  SELECT first_name, score\n  FROM customers\n  WHERE country = @Country;\nEND;\n\nEXEC GetCustomers @Country = 'Germany';"], ["A variable and an IF", "DECLARE @missing INT;\nSELECT @missing = COUNT(*) FROM customers WHERE score IS NULL;\n\nIF @missing > 0\n  PRINT('Missing scores: ' + CAST(@missing AS VARCHAR));\nELSE\n  PRINT('Nothing missing');"], ["Catch an error", "BEGIN TRY\n  SELECT 1/0;\nEND TRY\nBEGIN CATCH\n  PRINT('Something failed: ' + ERROR_MESSAGE());\nEND CATCH;"]],
  server: "This is SQL Server syntax, and the app runs a simplified version of it. Put a semicolon after every statement. If a script returns several tables, only the last one is shown here. In SSMS, put `GO` on its own line after the procedure, before `EXEC`.",
  quiz: [
    ["How do you run a stored procedure?", ["SELECT * FROM MyProc", "EXEC MyProc", "OPEN MyProc"], 1, "EXEC is short for EXECUTE."],
    ["What does the default in @Country VARCHAR(50) = 'USA' do?", ["It's used when no value is passed in", "It blocks other countries", "It changes the table"], 0, "Pass a value and the default is ignored."],
    ["When is a view a better choice than a procedure?", ["When you need IF and variables", "When you change several tables", "When you want to use the result in FROM and JOIN"], 2, "You can query a view like a table. A procedure can only be executed."]
  ],
  ch: [
    C("Bottle a query", "Create a procedure `GetGermans` that returns `first_name` and `score` of customers from Germany. We'll run it to check.", "CREATE PROCEDURE GetGermans AS BEGIN SELECT first_name, score FROM customers WHERE country = 'Germany'; END", "CREATE PROCEDURE name AS BEGIN ... END", { check: "EXEC GetGermans" }),
    C("Any country", "Create a procedure `GetByCountry` with one parameter `@Country`. It returns `customer_id` and `first_name` of customers from that country.", "CREATE PROCEDURE GetByCountry @Country VARCHAR(50) AS BEGIN SELECT customer_id, first_name FROM customers WHERE country = @Country; END", "The parameter goes after the name: CREATE PROCEDURE GetByCountry @Country VARCHAR(50) AS ...", { check: ["EXEC GetByCountry @Country = 'India'", "EXEC GetByCountry @Country = 'USA'"] }),
    C("Sensible default", "Create a procedure `GetBigOrders` with a parameter `@MinSales` that defaults to 400. It returns `order_id` and `sales` of orders with sales of at least `@MinSales`.", "CREATE PROCEDURE GetBigOrders @MinSales INT = 400 AS BEGIN SELECT order_id, sales FROM orders WHERE sales >= @MinSales; END", "@MinSales INT = 400", { check: ["EXEC GetBigOrders", "EXEC GetBigOrders @MinSales = 200"] }),
    C("Remember this number", "Declare a variable, store the average `price` of all products in it, then show `product` and `price` of the products above it.", "DECLARE @avg FLOAT; SELECT @avg = AVG(price) FROM products; SELECT product, price FROM products WHERE price > @avg", "DECLARE @avg FLOAT; then SELECT @avg = AVG(price) FROM products; then use @avg in a WHERE.", { must: [/\bdeclare\b/i, "Now do it with a variable (DECLARE @...)."] }),
    C("Only if needed", "Create a procedure `FixScores`. If any customer has a missing `score`, set those scores to 0. Otherwise, print `Nothing to fix`.", "CREATE PROCEDURE FixScores AS BEGIN IF EXISTS (SELECT 1 FROM customers WHERE score IS NULL) BEGIN UPDATE customers SET score = 0 WHERE score IS NULL; END ELSE BEGIN PRINT('Nothing to fix'); END; END", "IF EXISTS (SELECT 1 FROM ... WHERE score IS NULL) BEGIN ... END ELSE BEGIN ... END", { check: ["EXEC FixScores; SELECT * FROM customers"], must: [/\bif\b/i, "Use IF to check first."] }),
    C("Report on demand", "Create a procedure `CustomerReport` with a parameter `@Id`. If no customer has that `customer_id`, return one column with the text `Unknown customer`. Otherwise return one row: `first_name`, number of orders, and total sales (0 if they have none).", "CREATE PROCEDURE CustomerReport @Id INT AS BEGIN IF NOT EXISTS (SELECT 1 FROM customers WHERE customer_id = @Id) SELECT 'Unknown customer'; ELSE SELECT c.first_name, COUNT(o.order_id), COALESCE(SUM(o.sales), 0) FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE c.customer_id = @Id GROUP BY c.customer_id, c.first_name; END", "", { check: ["EXEC CustomerReport @Id = 1", "EXEC CustomerReport @Id = 11", "EXEC CustomerReport @Id = 5", "EXEC CustomerReport @Id = 500"] })
  ]},

{ name: 'Speed Circuit', topic: 'Indexes and execution plans', time: '18:23:42', t: 66222, tier: 4,
  intro: [
    "An index is a sorted copy of some columns, like the index of a book. Without one, the database reads the whole table (`SCAN`). With one, it jumps straight to the rows (`SEARCH`). Put `EXPLAIN QUERY PLAN` in front of a query to see which happened.",
    "In a multi-column index, order matters: equality columns first, then range or sort columns. Wrapping the column in a function, as in `YEAR(order_date) = 2025`, usually stops the index from helping. Indexes also slow down writes, so add them for queries you really run."
  ],
  examples: [["Before: full scan", "EXPLAIN QUERY PLAN\nSELECT * FROM prices WHERE ticker = 'NOVA';"], ["After: index search", "CREATE INDEX idx_t ON prices (ticker);\nEXPLAIN QUERY PLAN\nSELECT * FROM prices WHERE ticker = 'NOVA';"]],
  server: "The ideas carry over, but the tools differ. SQL Server shows graphical plans and also has clustered and columnstore indexes, which SQLite doesn't. Here, `CREATE NONCLUSTERED INDEX` simply creates a normal index. PostgreSQL uses `EXPLAIN ANALYZE`. Partitions come next, at the Tune-Up Garage.",
  quiz: [
    ["Index on (ticker, trade_date). Which filter can't search it efficiently?", ["ticker = 'NOVA'", "ticker = 'NOVA' AND trade_date > '2025-02-01'", "trade_date = '2025-02-03'"], 2, "It skips the first column, like looking up a phone book by first name."],
    ["What does a covering index mean?", ["It contains every column the query needs", "It covers all rows", "It's encrypted"], 0, "The table itself never has to be read."],
    ["The downside of many indexes?", ["Slower reads", "Slower inserts and updates", "Wrong results"], 1, "Each write has to update every index."]
  ],
  ch: [
    C("First index", "This query scans the whole table: `SELECT * FROM orders WHERE customer_id = 3`. Create an index that turns it into a search.", "CREATE INDEX i1 ON orders (customer_id)", "CREATE INDEX name ON table (column).", { plan: { sql: "SELECT * FROM orders WHERE customer_id = 3", yes: /SEARCH/ } }),
    C("Two for one", "Create one index that uses both conditions of `SELECT * FROM prices WHERE ticker = 'NOVA' AND trade_date >= '2025-02-01'`.", "CREATE INDEX i1 ON prices (ticker, trade_date)", "Equality column first, range column second.", { plan: { sql: "SELECT * FROM prices WHERE ticker = 'NOVA' AND trade_date >= '2025-02-01'", yes: /ticker=\? AND trade_date>/ } }),
    C("Let the index breathe", "There is already an index on `orders(order_date)`, but `SELECT order_id, sales FROM orders WHERE strftime('%Y-%m', order_date) = '2025-03'` can't use it. Rewrite the query so it can.", "SELECT order_id, sales FROM orders WHERE order_date >= '2025-03-01' AND order_date < '2025-04-01'", "Compare the bare column with a start and an end date.", { setup: "CREATE INDEX idx_date ON orders (order_date)", plan: { yes: /SEARCH/ } }),
    C("Got you covered", "Create an index so that `SELECT SUM(volume) FROM prices WHERE ticker = 'PEAK'` never has to read the table itself.", "CREATE INDEX i1 ON prices (ticker, volume)", "Include every column the query mentions.", { plan: { sql: "SELECT SUM(volume) FROM prices WHERE ticker = 'PEAK'", yes: /SEARCH.*COVERING INDEX/ } }),
    C("Perfect index", "Create **one** index so `SELECT order_date, sales FROM orders WHERE customer_id = 3 ORDER BY order_date` does no scan, no sorting step, and never reads the table itself.", "CREATE INDEX i1 ON orders (customer_id, order_date, sales)", "", { plan: { sql: "SELECT order_date, sales FROM orders WHERE customer_id = 3 ORDER BY order_date", yes: /SEARCH.*COVERING INDEX/, no: /TEMP B-TREE/ } })
  ]},

{ key: 'tips', extra: 1, name: 'Tune-Up Garage', topic: 'Partitions and performance tips', time: '21:11:03', t: 76263, tier: 4,
  intro: [
    "**Partitioning** splits one big table into smaller pieces, usually by date, while you keep querying it as one table. A query for 2025 then reads only the 2025 piece. In SQL Server you build it in four steps: a partition **function** (where to cut), **filegroups** and files (where the pieces live), a partition **scheme** (which piece goes where), and the table itself.",
    "**Read less.** Select only the columns you need. Drop `DISTINCT` and `ORDER BY` when nobody needs them. Limit rows while exploring. Keep functions off the columns in `WHERE`, and avoid a leading `%` in `LIKE`, because both stop an index from helping.",
    "**Join less.** Index the columns you join on. On big tables, filter and aggregate **before** joining. Use `UNION ALL` when duplicates are fine.",
    "**Store well.** Pick the right data type and the shortest sensible length, use `NOT NULL` where you can, give every table a primary key, and remove indexes nobody uses. Then check the execution plan: a tip that doesn't change the plan didn't help."
  ],
  examples: [["Aggregate first, then join", "SELECT c.first_name, t.total\nFROM customers AS c\nJOIN (\n  SELECT customer_id, SUM(sales) AS total\n  FROM orders\n  GROUP BY customer_id\n) AS t ON t.customer_id = c.customer_id;"], ["A leading % forces a scan", "CREATE INDEX idx_mail ON raw_customers (email COLLATE NOCASE);\nEXPLAIN QUERY PLAN\nSELECT email FROM raw_customers WHERE email LIKE 'maria%';"]],
  server: "SQLite has no partitions, so practice `CREATE PARTITION FUNCTION` and `CREATE PARTITION SCHEME` in SQL Server. With `RANGE RIGHT`, a boundary date belongs to the partition on its right. With `RANGE LEFT`, it belongs to the one on its left. The course's 30 tips start at 21:43:39.",
  quiz: [
    ["What does a partition function define?", ["Where the data is cut", "Which users may read", "Which disk is fastest"], 0, "It holds the boundary values. The scheme then maps each partition to a filegroup."],
    ["Which filter can use an index on email?", ["LIKE '%@mail.com'", "LIKE 'maria%'", "UPPER(email) = 'X'"], 1, "The start of the value is known, so the database can jump to it."],
    ["Boundary 2025-01-01 with RANGE RIGHT. Where does that exact date go?", ["The partition before it", "Both", "The partition after it"], 2, "RIGHT means the boundary value belongs to the right side."],
    ["You applied a tip. How do you know it helped?", ["Compare the execution plans", "The query is shorter", "It's in the list of 30"], 0, "On a small table, many tips change nothing."]
  ],
  ch: [
    C("Travel light", "Show the 10 most recent orders, with only `order_id`, `order_date` and `sales`. Newest first, ties by higher `order_id`.", "SELECT order_id, order_date, sales FROM orders ORDER BY order_date DESC, order_id DESC LIMIT 10", "Name the three columns, sort, then keep 10 rows.", { order: 1, mustNot: [/select\s+(top\s*\(?\d+\)?\s+)?\*/i, "Name the columns instead of using *."] }),
    C("Total, then join", "Show each customer's `first_name` and total `sales`, only for customers with orders. Total the orders **before** joining, in a subquery or CTE.", "SELECT c.first_name, t.total FROM customers c JOIN (SELECT customer_id, SUM(sales) AS total FROM orders GROUP BY customer_id) t ON t.customer_id = c.customer_id", "Write the GROUP BY query first, then join customers to it.", { must: [/\(\s*select\b/i, "Now total the orders in a subquery or CTE before the join."] }),
    C("Index the join", "Create an index so this query searches `orders` instead of scanning it: `SELECT c.first_name, o.sales FROM customers c JOIN orders o ON o.customer_id = c.customer_id WHERE c.customer_id = 3`.", "CREATE INDEX i1 ON orders (customer_id)", "Index the column that orders is joined on.", { plan: { sql: "SELECT c.first_name, o.sales FROM customers c JOIN orders o ON o.customer_id = c.customer_id WHERE c.customer_id = 3", yes: /SEARCH o USING (COVERING )?INDEX/ } }),
    C("Cut it into quarters", "Plan a partition function by hand. The boundaries are `2025-04-01`, `2025-07-01` and `2025-10-01` with RANGE RIGHT, so there are partitions 1 to 4. Show each partition number and how many orders it would hold, in order.", "SELECT CASE WHEN order_date < '2025-04-01' THEN 1 WHEN order_date < '2025-07-01' THEN 2 WHEN order_date < '2025-10-01' THEN 3 ELSE 4 END AS part, COUNT(*) FROM orders GROUP BY part ORDER BY part", "A CASE gives the number. Test order_date < the first boundary, then the second, and so on.", { order: 1 }),
    C("The slow report", "This report is slow: `SELECT c.first_name, SUM(o.sales) FROM customers c JOIN orders o ON o.customer_id = c.customer_id WHERE strftime('%m', o.order_date) IN ('01','02','03') GROUP BY c.customer_id, c.first_name`. All the orders are from 2025, and there's an index `idx_date` on `orders(order_date)`. Return the same result with a query that uses that index.", "SELECT c.first_name, t.total FROM (SELECT customer_id, SUM(sales) AS total FROM orders WHERE order_date >= '2025-01-01' AND order_date < '2025-04-01' GROUP BY customer_id) t JOIN customers c ON c.customer_id = t.customer_id", "", { setup: "CREATE INDEX idx_date ON orders (order_date)", plan: { yes: /SEARCH \w+ USING INDEX idx_date/ } })
  ]},

{ key: 'ai', extra: 1, name: 'Copilot Cove', topic: 'AI and SQL', time: '22:24:25', t: 80665, tier: 4,
  intro: [
    "AI assistants such as ChatGPT and GitHub Copilot write SQL quickly. The syntax is usually fine. The **logic** is where they slip, because they can't see your data: which columns hold NULLs, or which join repeats rows.",
    "A good prompt gives four things: the **database** (SQL Server), the **tables and columns**, the **result** you want, and the **rules** (what to do with NULLs, ties and cancelled orders). Then ask it to explain its choices.",
    "Use it to explain a long query, find a bug, tidy formatting, suggest an index, make test data or quiz you before an interview. Never paste private data or passwords, and never run a query you can't explain.",
    "In these challenges, an assistant has already answered. Every query runs without an error, and every one is wrong."
  ],
  examples: [["Looks right, loses rows", "-- Asked for: every customer and their number of shipped orders\nSELECT c.first_name, COUNT(o.order_id) AS shipped\nFROM customers AS c\nLEFT JOIN orders AS o ON o.customer_id = c.customer_id\nWHERE o.status = 'Shipped'\nGROUP BY c.customer_id, c.first_name;"], ["Check it: how many should there be?", "SELECT COUNT(*) AS customers FROM customers;"]],
  server: "Always name your database in the prompt. Otherwise you may get `LIMIT` when SQL Server needs `TOP`, or date functions from another system. The course has 16 ready-made prompts in this chapter.",
  quiz: [
    ["The AI's query runs without an error. What do you know?", ["The answer is right", "The query is fast", "Only that the syntax is valid"], 2, "Wrong logic doesn't raise errors. Check row counts and a few values by hand."],
    ["What improves a prompt most?", ["Your tables, columns and rules", "Asking politely twice", "Writing it in capitals"], 0, "Without them, the assistant has to guess your column names and your edge cases."],
    ["What should you leave out of a prompt?", ["Column names", "Real customer data and passwords", "The database you use"], 1, "Describe the structure and use invented sample rows."]
  ],
  ch: [
    C("The missing people", "Asked for: `first_name` and `country` of everyone who isn't from Germany, **including** people with no country. The assistant wrote: `SELECT first_name, country FROM customers WHERE country <> 'Germany'`. Fix it.", "SELECT first_name, country FROM customers WHERE country <> 'Germany' OR country IS NULL", "A NULL country fails every comparison. Add a second condition."),
    C("The shrinking list", "Asked for: **every** customer's `first_name` and number of delivered orders, 0 if none. The assistant wrote: `SELECT c.first_name, COUNT(o.order_id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.status = 'Delivered' GROUP BY c.customer_id, c.first_name`. Fix it.", "SELECT c.first_name, COUNT(o.order_id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'Delivered' GROUP BY c.customer_id, c.first_name", "The WHERE throws away customers with no match. Move that condition into ON."),
    C("The inflated total", "Asked for: total `sales` of orders from customers whose id appears in `raw_customers`. The assistant wrote: `SELECT SUM(o.sales) FROM orders o JOIN raw_customers r ON r.id = o.customer_id`. Some ids appear several times there. Fix it.", "SELECT SUM(sales) FROM orders WHERE customer_id IN (SELECT id FROM raw_customers)", "Each repeated id repeats the orders. IN only asks whether the id is there."),
    C("The rounded-down rate", "Asked for: the percentage of all orders that were cancelled, rounded to 1 decimal. The assistant wrote: `SELECT SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) / COUNT(*) * 100 FROM orders`, which returns 0. Fix it.", "SELECT ROUND(100.0 * SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) / COUNT(*), 1) FROM orders", "A whole number divided by a bigger whole number is 0. Multiply by 100.0 first."),
    C("The confident answer", "Asked for: the best-selling product in each category by **total** sales, ignoring cancelled orders. Show `category`, `product` and the total, with ties going to the lower `product_id`. The assistant wrote: `SELECT p.category, p.product, MAX(o.sales) FROM orders o JOIN products p ON p.product_id = o.product_id GROUP BY p.category`. It has more than one mistake. Write the correct query.", "SELECT category, product, total FROM (SELECT p.category, p.product, SUM(o.sales) AS total, ROW_NUMBER() OVER (PARTITION BY p.category ORDER BY SUM(o.sales) DESC, p.product_id) AS rn FROM products p JOIN orders o ON o.product_id = p.product_id WHERE o.status <> 'Cancelled' GROUP BY p.product_id, p.category, p.product) t WHERE rn = 1", "")
  ]},

{ key: 'dwh', extra: 1, name: 'Medallion Mine', topic: 'The data warehouse project', time: '23:21:04', t: 84064, tier: 4,
  intro: [
    "A **data warehouse** collects data from many systems in one place that is built for analysis. Loading it is called **ETL**: extract, transform, load. The course's first project builds one in three layers.",
    "**Bronze** is an exact copy of the source, so you can always trace a number back. **Silver** is cleaned: duplicates removed, text trimmed, codes made readable. **Gold** is shaped for reports.",
    "Gold uses a **star schema**. A **fact** table holds events and numbers, such as sales. **Dimension** tables describe them, such as customers and products. Each dimension gets its own **surrogate key**, a simple number you create with `ROW_NUMBER()`, so you don't depend on ids from the source systems."
  ],
  examples: [["Find what needs cleaning", "SELECT id, name, email, load_date,\n  CASE WHEN name <> TRIM(name) THEN 'spaces' ELSE 'ok' END AS name_check\nFROM raw_customers;"], ["A dimension with its own key", "CREATE VIEW dim_employees AS\nSELECT ROW_NUMBER() OVER (ORDER BY employee_id) AS employee_key,\n  employee_id, name, department\nFROM employees;\n\nSELECT * FROM dim_employees;"]],
  server: "This is a small version of the project. Build the full one in SQL Server with Baraa's files, where bronze and silver are loaded by stored procedures and gold is made of views. Put it on GitHub with a diagram and a short README. It's a strong thing to show on LinkedIn.",
  quiz: [
    ["In which layer do you remove duplicates?", ["Bronze", "Silver", "Gold"], 1, "Bronze stays an untouched copy. By gold, the data should already be clean."],
    ["Which of these is a fact?", ["A product's category", "A customer's country", "An order's sales amount"], 2, "Facts are events you can add up. Dimensions describe them."],
    ["Why create a surrogate key?", ["Your model doesn't depend on source ids", "It hides the data", "SQL Server requires it"], 0, "Two source systems may use the same id for different things."]
  ],
  ch: [
    C("Bronze: copy it", "Create a table `bronze_customers` that is an exact copy of `raw_customers`.", "CREATE TABLE bronze_customers AS SELECT * FROM raw_customers", "SELECT * INTO bronze_customers FROM ... works, and so does CREATE TABLE ... AS SELECT.", { check: "SELECT * FROM bronze_customers" }),
    C("Inspect it", "Which `id` values appear more than once in `raw_customers`? Show the `id` and how many times it appears.", "SELECT id, COUNT(*) FROM raw_customers GROUP BY id HAVING COUNT(*) > 1", "GROUP BY the id, then filter the groups."),
    C("Silver: clean it", "Create a table `silver_customers` from `raw_customers` with `id`, `name`, `email` and `phone`. Keep only the latest row per `id` by `load_date`. Trim the name and capitalize only its first letter, make the email lowercase, and remove dashes and spaces from the phone.", "CREATE TABLE silver_customers AS SELECT id, UPPER(SUBSTR(TRIM(name), 1, 1)) || LOWER(SUBSTR(TRIM(name), 2)) AS name, LOWER(email) AS email, REPLACE(REPLACE(phone, '-', ''), ' ', '') AS phone FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY id ORDER BY load_date DESC) AS rn FROM raw_customers) t WHERE rn = 1", "Number the rows per id in a subquery, keep number 1, and clean the columns outside.", { check: "SELECT id, name, email, phone FROM silver_customers" }),
    C("Gold: a dimension", "Create a view `dim_customers` with `customer_key` (1, 2, 3... in order of `customer_id`), `customer_id`, `first_name`, and `country` with `n/a` where it's missing.", "CREATE VIEW dim_customers AS SELECT ROW_NUMBER() OVER (ORDER BY customer_id) AS customer_key, customer_id, first_name, COALESCE(country, 'n/a') AS country FROM customers", "ROW_NUMBER() OVER (ORDER BY customer_id) AS customer_key.", { check: "SELECT customer_key, customer_id, first_name, country FROM dim_customers", must: [/\bview\b/i, "Make it a view."] }),
    C("Gold: the star", "Create two views. `dim_products` has `product_key` (1, 2, 3... ordered by `category`, then `product`), `product_id`, `product` and `category`. `fact_sales` has one row per order that wasn't cancelled: `order_id`, `product_key`, `order_date`, `quantity` and `sales`.", "CREATE VIEW dim_products AS SELECT ROW_NUMBER() OVER (ORDER BY category, product) AS product_key, product_id, product, category FROM products; CREATE VIEW fact_sales AS SELECT o.order_id, d.product_key, o.order_date, o.quantity, o.sales FROM orders o LEFT JOIN dim_products d ON d.product_id = o.product_id WHERE o.status <> 'Cancelled'", "", { check: ["SELECT product_key, product_id, product, category FROM dim_products", "SELECT order_id, product_key, order_date, quantity, sales FROM fact_sales"], must: [/\bview\b/i, "Make them views."] })
  ]},

{ name: 'The Gauntlet', topic: 'Real analytics projects', time: '27:41:51', t: 99711, tier: 4,
  intro: [
    "No new syntax. These are the patterns that analysts and interviewers use: KPI reports, segmentation, streaks, drawdowns and cohorts. Break each one into CTEs and check every step before adding the next.",
    "**Gaps and islands** in one idea: for consecutive dates, date minus row number stays constant. Group by that value and each group is one streak.",
    "The course's analysis projects follow the same path. First **explore**: dimensions, date range, key measures, rankings. Then **analyze**: change over time, running totals, performance against the average or last year, part to whole, segments. Finish with a **report** that puts one customer or product on each row."
  ],
  examples: [["The islands trick, step by step", "SELECT user_id, login_date,\n  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS rn,\n  date(login_date, '-' || ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) || ' days') AS island\nFROM logins WHERE user_id = 1;"], ["Peak so far", "SELECT trade_date, close,\n  MAX(close) OVER (ORDER BY trade_date) AS peak\nFROM prices WHERE ticker = 'ORBT';"]],
  server: "The exploration project starts at 27:41:51 and the advanced analytics project at 28:30:38. Build them in SQL Server and put them on GitHub: they make better LinkedIn posts than any badge.",
  quiz: [
    ["First step with an unfamiliar dataset?", ["Write the final query", "Check grain, date range and row counts", "Add indexes"], 1, "You can't trust a total until you know what one row means."],
    ["Drawdown is measured from", ["The highest value so far", "The first value", "The average"], 0, "It's the drop from the running peak."],
    ["A join doubled your revenue. The likely cause?", ["Rounding", "NULL values", "One row matched several"], 2, "Aggregate to the right grain before joining."]
  ],
  ch: [
    C("Know your data", "In one row, show the first order date, the last order date, the number of orders and the number of distinct customer ids in `orders`.", "SELECT MIN(order_date), MAX(order_date), COUNT(*), COUNT(DISTINCT customer_id) FROM orders", "MIN, MAX and two COUNTs."),
    C("KPI report", "Produce a 3-row report with a name and a value: `Total Sales`, `Total Quantity` and `Average Order Value` (rounded to 2 decimals). Exclude cancelled orders.", "SELECT 'Total Sales', SUM(sales) FROM orders WHERE status <> 'Cancelled' UNION ALL SELECT 'Total Quantity', SUM(quantity) FROM orders WHERE status <> 'Cancelled' UNION ALL SELECT 'Average Order Value', ROUND(AVG(sales), 2) FROM orders WHERE status <> 'Cancelled'", "One SELECT per KPI, stacked."),
    C("Segments", "Label each `customer_id` in `orders` by total sales: `VIP` from 1500, `Regular` from 800, otherwise `New`. Show each label and how many customers it has.", "WITH t AS (SELECT customer_id, SUM(sales) AS s FROM orders GROUP BY customer_id) SELECT CASE WHEN s >= 1500 THEN 'VIP' WHEN s >= 800 THEN 'Regular' ELSE 'New' END AS seg, COUNT(*) FROM t GROUP BY seg", "Total per customer, then label, then count."),
    C("Part to whole", "Show each category that has orders, its total sales, and its percentage of all sales rounded to 1 decimal. Biggest first.", "SELECT p.category, SUM(o.sales) AS total, ROUND(100.0 * SUM(o.sales) / SUM(SUM(o.sales)) OVER (), 1) FROM orders o JOIN products p ON p.product_id = o.product_id GROUP BY p.category ORDER BY total DESC", "A window can sum over grouped totals: SUM(SUM(x)) OVER ().", { order: 1 }),
    C("Longest streak", "For each `user_id` in `logins`, find the longest run of consecutive login days. Show `user_id` and the length.", "WITH g AS (SELECT user_id, julianday(login_date) - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS grp FROM logins), s AS (SELECT user_id, COUNT(*) AS len FROM g GROUP BY user_id, grp) SELECT user_id, MAX(len) FROM s GROUP BY user_id", "Date minus row number is constant within a streak."),
    C("Max drawdown", "For each ticker, find the maximum drawdown: the worst percentage drop from the highest close so far. Show `ticker` and the drop as a negative percentage rounded to 2 decimals.", "WITH p AS (SELECT ticker, close, MAX(close) OVER (PARTITION BY ticker ORDER BY trade_date) AS peak FROM prices) SELECT ticker, ROUND(MIN(100.0 * (close - peak) / peak), 2) FROM p GROUP BY ticker", "Running MAX first, then the lowest percentage below it."),
    C("The customer report", "Build the project's final report: one row per customer who has orders and exists in `customers`. Show `first_name`, number of orders, total sales, average order value (2 decimals), last order date, and months between their first and last order (`DATEDIFF(month, ...)`). Highest total first, ties by `customer_id`.", "SELECT c.first_name, COUNT(*), SUM(o.sales) AS total, ROUND(AVG(o.sales), 2), MAX(o.order_date), DATEDIFF(month, MIN(o.order_date), MAX(o.order_date)) FROM orders o JOIN customers c ON c.customer_id = o.customer_id GROUP BY c.customer_id, c.first_name ORDER BY total DESC, c.customer_id", "Join, group by customer, and use MIN and MAX of the date inside DATEDIFF.", { key: 'x1', order: 1 }),
    C("Cohort retention", "Group customer ids in `orders` by the month of their first order (`YYYY-MM`). For each cohort show the month, the number of customers, and how many of them ordered again in a **later** month. Sort by cohort.", "WITH f AS (SELECT customer_id, strftime('%Y-%m', MIN(order_date)) AS c FROM orders GROUP BY customer_id) SELECT f.c, COUNT(DISTINCT f.customer_id), COUNT(DISTINCT CASE WHEN strftime('%Y-%m', o.order_date) > f.c THEN o.customer_id END) FROM f JOIN orders o ON o.customer_id = f.customer_id GROUP BY f.c ORDER BY f.c", "", { order: 1 })
  ]}
];

/* Saved progress uses these ids, so they must never change. Stops from the first version
   are numbered 1 to 18, later ones have a key. Challenges added later have a key too. */
let stopNo = 0;
WORLDS.forEach((w, i) => {
  w.id = i + 1;
  w.key ??= ++stopNo;
  let n = 0;
  w.ch.forEach((c, j) => {
    c.id = `${w.key}-${c.key || ++n}`; c.world = w;
    c.boss = j === w.ch.length - 1;
    c.xp = c.boss ? 40 + w.tier * 20 : 10 + w.tier * 5;
  });
});
const ALL = WORLDS.flatMap(w => w.ch);
/* Position of a stop by its key. */
const at = key => WORLDS.findIndex(w => w.key === key);
