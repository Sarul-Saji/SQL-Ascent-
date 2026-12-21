/* Interactive line figures from Hairline (hairline.js), one per lesson.
   They answer the pointer or a finger, and play by themselves otherwise. */
const FIGURES = [
  'laptop',    // Base Camp: getting set up
  'terminal',  // SELECT: a console with its history
  'drawer',    // DDL and DML: storage you open and fill
  'sieve',     // Filtering
  'plug',      // Joins: two things that connect
  'patch',     // Advanced joins: ports with and without a cable
  'riffle',    // Set operators: a stack of cards
  'keyboard',  // Text functions
  'turntable', // Dates: things that come round again
  'basket',    // NULL: an empty basket
  'branches',  // CASE: one path splits
  'hub',       // Aggregates: many into one
  'exploded',  // Window functions: a window in layers
  'elevator',  // Ranking: floors in order
  'slow',      // LAG and LEAD: a belt of items, one after another
  'phone',     // Subqueries: one layer inside another
  'relay',     // CTEs: step by step
  'loupe',     // Views: another look at the same data
  'stack',     // Procedures: a call and what it runs
  'cabinet',   // Indexes: straight to the right blade
  'lockers',   // Partitions: one row of lockers, many doors
  'query',     // AI: a question goes in
  'vault',     // Warehouse
  'plot'       // Analytics
];
let figures = [];
function figuresStop() { figures.forEach(f => f.destroy()); figures = []; }
function figuresInit(root) {
  figuresStop();
  if (!window.Hairline) return;
  root.querySelectorAll('[data-figure]').forEach(el => {
    try { figures.push(Hairline[el.dataset.figure](el, { play: true, intensity: .7 })); }
    catch (e) { el.remove(); console.warn('Figure skipped', e); }
  });
}
const figureHtml = (name, cls = '') => `<div class="figure ${cls}" data-figure="${name}"></div>`;
