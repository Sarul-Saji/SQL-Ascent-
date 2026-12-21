/* Phone support: SQL quick keys above the keyboard, and installing to the home screen. */
const touch = () => matchMedia('(pointer: coarse)').matches || innerWidth < 820;

/* ---------- Quick keys ---------- */
const SNIPS = ['SELECT', '*', 'FROM', 'WHERE', ',', "''", '()', '=', '>', '<', 'AND', 'OR', 'GROUP BY', 'ORDER BY', 'DESC', 'LIMIT', 'JOIN', 'LEFT JOIN', 'ON', 'AS', '.', 'COUNT()', 'SUM()', 'AVG()', 'HAVING', 'IN ()', 'LIKE', 'IS NULL', 'CASE WHEN', 'THEN', 'ELSE', 'END', 'WITH', 'OVER ()', 'PARTITION BY', ';'];
const keybar = document.createElement('div');
keybar.id = 'keybar'; keybar.hidden = true;
document.body.append(keybar);
let typing = null;

function keyNames() {
  const text = play ? play.c.ask + ' ' + play.c.sol : typing ? typing.value : '';
  let t = schema().filter(x => new RegExp(`\\b${x.n}\\b`).test(text));
  if (!t.length) t = schema().slice(0, 1);
  return [...new Set(t.flatMap(x => [x.n, ...x.cols.map(c => c[0])]))];
}
function showKeys(area) {
  typing = area;
  const row = a => `<div class="keys-row">${a.map(k => `<button type="button" data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div>`;
  keybar.innerHTML = `<div class="keys-main">${row(SNIPS)}${row(keyNames())}</div><button type="button" class="keys-run" data-run>Run</button>`;
  keybar.hidden = false; document.body.classList.add('typing'); placeKeys();
}
function hideKeys() { typing = null; keybar.hidden = true; document.body.classList.remove('typing'); }
/* The visual viewport shrinks when the on-screen keyboard opens; stay on top of it. */
function placeKeys() {
  if (keybar.hidden) return;
  const v = window.visualViewport;
  keybar.style.bottom = v ? Math.max(0, innerHeight - v.height - v.offsetTop) + 'px' : '0px';
}
if (window.visualViewport) { visualViewport.addEventListener('resize', placeKeys); visualViewport.addEventListener('scroll', placeKeys); }

function insertKey(k) {
  const a = typing;
  let s = a.selectionStart;
  // "price ," becomes "price,"
  if (/^[,;.]$/.test(k) && a.value[s - 1] === ' ') { a.setRangeText('', s - 1, s, 'end'); s--; }
  const before = a.value.slice(0, s), after = a.value.slice(a.selectionEnd);
  const word = /^[A-Za-z*=<>]/.test(k), glue = /[\s(.']$/.test(before) || !before;
  let text = (word && !glue ? ' ' : '') + k;
  const inside = text.search(/\)$|''$/);
  // Leave the cursor inside brackets and quotes; add a space after whole words.
  if (inside < 0 && (word || k === ',') && !/^[\s,;).]/.test(after)) text += ' ';
  a.setRangeText(text, s, a.selectionEnd, 'end');
  if (inside >= 0) a.selectionStart = a.selectionEnd = s + text.length - 1;
  a.dispatchEvent(new Event('input', { bubbles: true }));
  a.focus({ preventScroll: true });
}
document.addEventListener('focusin', e => { if (touch() && e.target.matches('.editor textarea')) showKeys(e.target); });
document.addEventListener('focusout', e => { if (e.target === typing) setTimeout(() => { if (document.activeElement !== typing) hideKeys(); }, 120); });
// Keep focus (and the keyboard) while tapping keys. Click still fires, and swiping still scrolls.
keybar.addEventListener('mousedown', e => e.preventDefault());
keybar.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !typing) return;
  if (b.dataset.key) return insertKey(b.dataset.key);
  const ex = typing.closest('.ex'), out = ex ? ex.querySelector('.out') : null;
  typing.blur();
  if (ex) ex.querySelector('[data-act=runex]').click();
  else if ($('[data-act=box]')) ACTS.box();
  else ACTS.try();
  const seen = out || ($('#verdict').textContent ? $('#verdict') : $('#out'));
  setTimeout(() => seen.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }), 250);
});

/* ---------- Install ---------- */
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; const b = $('#install'); if (b) b.hidden = false; });
function installHtml() {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return '';
  const web = location.protocol === 'https:';
  return `<h2>Put it on your phone</h2>${web
    ? `<p>It opens full screen like an app and works offline.</p><button class="btn primary" id="install" data-act="install"${installer ? '' : ' hidden'}>Install app</button>
       <ul><li><b>iPhone:</b> in Safari, tap Share, then Add to Home Screen.</li><li><b>Android:</b> in Chrome, open the menu, then tap Add to Home screen or Install app.</li></ul>`
    : '<p>Open the hosted web address on your phone, and this section will show how to install it.</p>'}`;
}
ACTS.install = async () => { if (!installer) return; installer.prompt(); await installer.userChoice; installer = null; $('#install').hidden = true; };

/* The free Netlify plan adds a "Powered by Netlify" badge in the bottom corner.
   Leave room for it under the tab bar while it is showing, and take the room back once it is closed. */
function fitBadge() {
  const f = document.getElementById('nl-badge-frame');
  const h = f && f.isConnected && getComputedStyle(f).display !== 'none' ? Math.round(f.getBoundingClientRect().height) : 0;
  document.documentElement.style.setProperty('--badge', (h > 0 && h < 120 ? h : 0) + 'px');
}
const badgeWatch = new MutationObserver(fitBadge);
new MutationObserver(() => {
  fitBadge();
  const f = document.getElementById('nl-badge-frame');
  if (f && !f.dataset.watched) { f.dataset.watched = 1; badgeWatch.observe(f, { attributes: true }); if (window.ResizeObserver) new ResizeObserver(fitBadge).observe(f); }
}).observe(document.body, { childList: true });
addEventListener('load', fitBadge);
