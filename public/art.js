/* Illustration and effects: mountain map, bosses, climber, confetti, sound.
   Everything is drawn in code, so there are no image files to license or load. */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pts = a => a.map(p => p.map(v => Math.round(v)).join(',')).join(' ');

/* ---------- Ridges used behind the hero and lesson banners ---------- */
function ridge(w, h, seed, peaks, fill) {
  const r = rng(seed), a = [[0, h]];
  for (let i = 0; i <= peaks * 2; i++) a.push([i / (peaks * 2) * w, i % 2 ? h * (.05 + r() * .3) : h * (.5 + r() * .35)]);
  a.push([w, h]);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polygon points="${pts(a)}" fill="${fill}"/></svg>`;
}
const tree = (x, y, s, c) => `<path d="M${x} ${y - 34 * s}l${10 * s} ${16 * s}h${-5 * s}l${8 * s} ${14 * s}h${-26 * s}l${8 * s} ${-14 * s}h${-5 * s}z" fill="${c}"/>`;

/* ---------- The mountain ---------- */
function mountain(W, H, cx, tip) {
  const r = rng(11), f = y => Math.max(0, (y - tip) / (H - tip)), hw = y => W * .025 + Math.max(W, 700) * .64 * f(y) ** .85;
  const L = [], R = [], M = [[cx, tip]];
  for (let y = tip + 50; y < H + 60; y += 62) {
    L.push([cx - hw(y) + (r() - .5) * 46, y]); R.push([cx + hw(y) + (r() - .5) * 46, y]);
    M.push([cx + (r() - .5) * Math.min(hw(y) * .5, 130), y]);
  }
  const body = [[cx, tip], ...R, ...[...L].reverse()];
  let facets = '';
  for (let i = 0; i < 90; i++) {
    const y = tip + 90 + r() * (H - tip - 90), x = cx + (r() - .5) * 1.7 * hw(y), s = 24 + r() * 70;
    facets += `<polygon points="${pts([[x, y - s], [x + s * .9, y + s * .5], [x - s * .2, y + s * .8]])}" fill="${r() > .5 ? '#fff' : '#0a1230'}" opacity="${(.03 + r() * .06).toFixed(2)}"/>`;
  }
  const snowY = tip + (H - tip) * .2, zig = [];
  for (let i = 0; i <= 12; i++) zig.push([cx + hw(snowY) * (1 - i / 6), snowY + (i % 2 ? 70 : -40) + r() * 40]);
  const snow = [[cx, tip], ...R.filter(p => p[1] < snowY - 30), ...zig, ...L.filter(p => p[1] < snowY - 30).reverse()];
  let trees = '';
  for (let i = 0; i < 95; i++) {
    const y = H - r() ** 1.7 * H * .3, x = r() * W, side = Math.abs(x - cx) / (W * .5);
    if (side > .12) trees += tree(x, y, .8 + r() * .9, ['#17543f', '#1d6148', '#124534'][i % 3]);
  }
  let stars = '';
  for (let i = 0; i < 110; i++) stars += `<circle cx="${Math.round(r() * W)}" cy="${Math.round(r() ** 1.5 * H * .3)}" r="${(.6 + r() * 1.5).toFixed(1)}" fill="#fff"${i % 4 ? ` opacity="${(.3 + r() * .6).toFixed(1)}"` : ` class="twinkle" style="animation-delay:${(-r() * 5).toFixed(1)}s"`}/>`;
  let far = '';
  [.36, .5, .64, .78, .9].forEach((p, k) => {
    const y = H * p, a = [[0, y + 420]];
    for (let i = 0; i <= 10; i++) a.push([i / 10 * W, y + (i % 2 ? 0 : 130) + r() * 90]);
    a.push([W, y + 420]);
    far += `<polygon points="${pts(a)}" fill="url(#haze${k})"/>`;
  });
  const haze = ['#5b6fb0', '#6f97c4', '#7fa9c4', '#a89bb0', '#4f8570'].map((c, k) => `<linearGradient id="haze${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('');
  return `<svg class="mtn" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${haze}
    <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb2d6"/><stop offset=".25" stop-color="#6d80ab"/><stop offset=".55" stop-color="#4f7186"/><stop offset=".78" stop-color="#357560"/><stop offset="1" stop-color="#1d6148"/></linearGradient></defs>
    ${stars}<circle cx="${W * .86}" cy="150" r="46" fill="#f8efd2"/><circle cx="${W * .86 - 18}" cy="138" r="44" fill="#141842"/>
    ${far}<polygon points="${pts(body)}" fill="url(#rock)"/><polygon points="${pts([...M, ...[...R].reverse()])}" fill="#0a1230" opacity=".2"/>${facets}
    <polygon points="${pts(snow)}" fill="#f4f8ff" opacity=".93"/><polygon points="${pts([...M.filter(p => p[1] < snowY - 40), ...R.filter(p => p[1] < snowY - 30).reverse()])}" fill="#7f94c4" opacity=".28"/>
    ${trees}
    <g transform="translate(${cx} ${tip})"><path d="M0 6V-74" stroke="#2a2140" stroke-width="5" stroke-linecap="round"/><path class="flag" d="M2-72C22-84 34-60 62-70V-36C34-26 22-50 2-38Z" fill="#f6c12c"/></g></svg>`;
}
const cloud = (top, size, dur, delay, op) => `<svg class="cloud" style="top:${top}px;width:${size}px;animation-duration:${dur}s;animation-delay:${delay}s;opacity:${op}" viewBox="0 0 200 70" aria-hidden="true"><path d="M30 62a22 22 0 0 1 2-44 34 34 0 0 1 62-8 28 28 0 0 1 46 12 20 20 0 0 1 30 40z" fill="#fff"/></svg>`;

const CLIMBER = `<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M45 14v52" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/><rect x="10" y="27" width="16" height="23" rx="6" fill="#e2573b"/><path d="M27 47l-7 19M33 47l6 19" stroke="#1d2a4d" stroke-width="7" stroke-linecap="round"/><rect x="19" y="25" width="21" height="27" rx="9" fill="#f6c12c"/><path d="M36 33l9 3" stroke="#f6c12c" stroke-width="6" stroke-linecap="round"/><circle cx="31" cy="16" r="10" fill="#f1c9a3"/><path d="M20 14a11 11 0 0 1 22 0z" fill="#e2573b"/><circle cx="31" cy="3.500" r="3" fill="#fff"/><circle cx="35" cy="17" r="1.500" fill="#1d2a4d"/></svg>`;

/* ---------- Bosses ----------
   name, taunt, body shape, colour, eyes, horn style, mouth */
const BOSSES = [
  ['The Blank Page', '"Go on. Type something."', 'block', '#d9cfae', 2, 'none', 'o'],
  ['The Vague Asker', '"Just give me all the data."', 'blob', '#5bbd8c', 1, 'none', 'flat'],
  ['The Truncator', '"WHERE clause? Never heard of it."', 'block', '#e2573b', 2, 'spike', 'teeth'],
  ['The Wherewolf', '"You forgot the brackets."', 'beast', '#8a6fb8', 2, 'ear', 'fang'],
  ['The Cartesian Kraken', '"Every row, times every row!"', 'squid', '#e77f4c', 2, 'none', 'o'],
  ['The Orphan Ghost', '"Nobody matches me."', 'ghost', '#a9c4e6', 2, 'none', 'o'],
  ['The Two-Headed Union', '"We contain duplicates."', 'twin', '#4aa3b8', 1, 'horn', 'smile'],
  ['The Whitespace Worm', '"   You can\'t see me   "', 'worm', '#d98bb0', 2, 'stalk', 'smile'],
  ['The Timezone Titan', '"It\'s always yesterday somewhere."', 'round', '#f0b13c', 2, 'horn', 'flat'],
  ['The Null', '"I am not zero. I am nothing."', 'void', '#2b2550', 1, 'none', 'none'],
  ['The Case Hydra', '"ELSE there will be more heads."', 'triple', '#6bab4b', 1, 'spike', 'fang'],
  ['Count Tally', '"One! Two! NULL doesn\'t count!"', 'beast', '#a2475f', 2, 'horn', 'fang'],
  ['The Window Wraith', '"You only see part of me."', 'ghost', '#7d7be0', 3, 'horn', 'fang'],
  ['The Tie Breaker', '"We are both number one."', 'block', '#d4a017', 2, 'crown', 'teeth'],
  ['Lagzilla', '"I was here one row ago."', 'beast', '#3f9d6e', 2, 'spike', 'teeth'],
  ['The Nested One', '"There\'s another me inside."', 'nest', '#c45b8f', 2, 'none', 'smile'],
  ['Recursa', '"I call upon myself."', 'spiral', '#3b8fd1', 1, 'horn', 'flat'],
  ['The Mirage', '"I store nothing."', 'ghost', '#f2c6a0', 2, 'ear', 'smile'],
  ['The Executor', '"EXEC me, if you dare."', 'golem', '#c98a3c', 1, 'spike', 'flat'],
  ['The Full Table Golem', '"I read every. Single. Row."', 'golem', '#7b8794', 2, 'none', 'teeth'],
  ['The Slow Loader', '"Please wait. 3% complete."', 'round', '#5f9ea8', 2, 'stalk', 'flat'],
  ['The Confident Bot', '"Certainly! This is 100% correct."', 'nest', '#4fb0a5', 2, 'stalk', 'smile'],
  ['The Ore Ogre', '"Raw data tastes better."', 'triple', '#b5793f', 1, 'horn', 'teeth'],
  ['The Stakeholder', '"Can I get this by end of day?"', 'suit', '#33415c', 2, 'crown', 'smile']
];
function monster(i) {
  const [, , shape, c, eyes, horn, mouth] = BOSSES[i], dark = 'rgba(10,10,40,.22)', ink = '#17152e';
  const head = (cx, cy, n, s = 1) => {
    const xs = n === 1 ? [0] : n === 2 ? [-19, 19] : [-28, 0, 28];
    const e = xs.map((x, k) => `<g transform="translate(${cx + x * s} ${cy - (n === 3 && k === 1 ? 10 : 0)})"><g class="eye"><circle r="${(n === 1 ? 19 : 13) * s}" fill="#fff"/><circle class="pupil" r="${(n === 1 ? 9 : 6) * s}" fill="${ink}"/></g></g>`).join('');
    const y = cy + 30 * s, m = {
      flat: `<path d="M${cx - 14 * s} ${y}h${28 * s}" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`,
      smile: `<path d="M${cx - 18 * s} ${y - 4}q${18 * s} ${20 * s} ${36 * s} 0" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`,
      o: `<ellipse cx="${cx}" cy="${y + 2}" rx="${8 * s}" ry="${11 * s}" fill="${ink}"/>`,
      fang: `<path d="M${cx - 20 * s} ${y - 5}h${40 * s}q${-20 * s} ${28 * s} ${-40 * s} 0z" fill="${ink}"/><path d="M${cx - 13 * s} ${y - 5}l${5 * s} ${11 * s} ${5 * s} ${-11 * s}zM${cx + 3 * s} ${y - 5}l${5 * s} ${11 * s} ${5 * s} ${-11 * s}z" fill="#fff"/>`,
      teeth: `<rect x="${cx - 24 * s}" y="${y - 7}" width="${48 * s}" height="${17 * s}" rx="4" fill="${ink}"/><path d="M${cx - 21 * s} ${y - 4}h${9 * s}v${10 * s}h${-9 * s}zM${cx - 10 * s} ${y - 4}h${9 * s}v${10 * s}h${-9 * s}zM${cx + 1 * s} ${y - 4}h${9 * s}v${10 * s}h${-9 * s}zM${cx + 12 * s} ${y - 4}h${9 * s}v${10 * s}h${-9 * s}z" fill="#fff"/>`,
      none: ''
    }[mouth];
    return e + m;
  };
  const top = (cx, y) => ({
    none: '', horn: `<path d="M${cx - 38} ${y + 14}q-22-14-14-40 8 20 32 26zM${cx + 38} ${y + 14}q22-14 14-40-8 20-32 26z" fill="#f3e6c8"/>`,
    spike: `<path d="M${cx - 34} ${y + 12}l8-28 14 20 12-32 12 32 14-20 8 28z" fill="${c}"/><path d="M${cx - 34} ${y + 12}l8-28 14 20 12-32 12 32 14-20 8 28z" fill="${dark}"/>`,
    ear: `<path d="M${cx - 50} ${y + 26}l0-48 34 26zM${cx + 50} ${y + 26}l0-48-34 26z" fill="${c}"/>`,
    stalk: `<path d="M${cx - 16} ${y + 8}q-4-26-20-30M${cx + 16} ${y + 8}q4-26 20-30" stroke="${c}" stroke-width="6" fill="none"/><circle cx="${cx - 37}" cy="${y - 23}" r="7" fill="#f6c12c"/><circle cx="${cx + 37}" cy="${y - 23}" r="7" fill="#f6c12c"/>`,
    crown: `<path d="M${cx - 32} ${y + 8}v-34l17 15 15-24 15 24 17-15v34z" fill="#f6c12c"/>`
  }[horn]);
  const b = {
    blob: `${top(100, 48)}<path d="M36 172C20 90 58 40 100 40s84 46 64 132c-12 12-24-4-34 4s-20 8-30 0-20-8-30 0-24 6-34-4z" fill="${c}"/>${head(100, 96, eyes)}`,
    block: `${top(100, 46)}<path d="M24 118l-14 34M176 118l14 34" stroke="${c}" stroke-width="16" stroke-linecap="round"/><rect x="34" y="46" width="132" height="124" rx="16" fill="${c}"/><rect x="34" y="138" width="132" height="32" rx="14" fill="${dark}"/><path d="M62 168v16M138 168v16" stroke="${c}" stroke-width="20" stroke-linecap="round"/>${head(100, 92, eyes)}`,
    beast: `${top(100, 50)}<path d="M160 160q34-6 28-46" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M40 178V104q0-60 60-60t60 60v74h-28l-8-14H76l-8 14z" fill="${c}"/><ellipse cx="100" cy="144" rx="34" ry="24" fill="rgba(255,255,255,.22)"/>${head(100, 90, eyes)}`,
    squid: `<path d="M48 120q-34 20-22 58M70 134q-18 28-8 52M100 138v50M130 134q18 28 8 52M152 120q34 20 22 58" stroke="${c}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M40 128C30 60 64 20 100 20s70 40 60 108q-60 34-120 0z" fill="${c}"/><circle cx="72" cy="50" r="7" fill="${dark}"/><circle cx="118" cy="38" r="9" fill="${dark}"/>${head(100, 88, eyes)}`,
    ghost: `${top(100, 42)}<path d="M38 184V100q0-64 62-64t62 64v84l-20-16-21 16-21-16-21 16-21-16z" fill="${c}" opacity=".93"/>${head(100, 92, eyes)}`,
    twin: `<g transform="translate(-6 6)">${top(62, 44)}</g><path d="M34 176V92q0-40 28-40t30 40q4 14 8 14t8-14q2-40 30-40t28 40v84z" fill="${c}"/>${head(62, 88, 1, .8)}${head(138, 88, 1, .8)}`,
    triple: `<path d="M60 170Q30 120 40 76M100 170V60M140 170q30-50 20-94" stroke="${c}" stroke-width="24" fill="none"/><ellipse cx="100" cy="162" rx="58" ry="26" fill="${c}"/><circle cx="40" cy="74" r="30" fill="${c}"/><circle cx="160" cy="74" r="30" fill="${c}"/><circle cx="100" cy="52" r="34" fill="${c}"/>${head(40, 68, 1, .62)}${head(160, 68, 1, .62)}${head(100, 46, 1, .75)}`,
    worm: `${top(76, 44)}<path d="M76 74v54q0 40 36 40t34-28 34-22" stroke="${c}" stroke-width="54" fill="none" stroke-linecap="round"/><path d="M52 132h48M104 146l-8 46M140 118l24 40" stroke="${dark}" stroke-width="5"/>${head(76, 74, eyes, .8)}`,
    round: `${top(100, 44)}<circle cx="100" cy="108" r="70" fill="${c}"/><circle cx="100" cy="108" r="58" fill="none" stroke="${dark}" stroke-width="5" stroke-dasharray="4 26.400"/><path d="M70 172l-8 18M130 172l8 18" stroke="${c}" stroke-width="14" stroke-linecap="round"/>${head(100, 98, eyes)}`,
    void: `<circle cx="100" cy="106" r="76" fill="#7d6fe0" opacity=".25"/><circle cx="100" cy="106" r="64" fill="${c}"/><circle cx="100" cy="106" r="70" fill="none" stroke="#b9a9ff" stroke-width="3" stroke-dasharray="20 14" class="spin"/>${head(100, 106, 1, 1.2)}`,
    nest: `<path d="M20 180Q16 30 100 30t80 150z" fill="${c}"/><path d="M42 180Q40 66 100 66t58 114z" fill="#f3b6d1"/><path d="M62 180q0-80 38-80t38 80z" fill="${c}"/>${head(100, 136, 2, .72)}`,
    spiral: `${top(100, 38)}<circle cx="100" cy="106" r="72" fill="${c}"/><path d="M100 178a72 72 0 0 1-72-72 60 60 0 0 1 112-30 48 48 0 0 1-40 78" fill="none" stroke="${dark}" stroke-width="7"/>${head(100, 98, 1, 1.05)}`,
    golem: `<rect x="10" y="84" width="30" height="70" rx="9" fill="${c}"/><rect x="160" y="84" width="30" height="70" rx="9" fill="${c}"/><rect x="58" y="24" width="84" height="66" rx="12" fill="${c}"/><rect x="42" y="94" width="116" height="66" rx="12" fill="${c}"/><rect x="52" y="164" width="36" height="24" rx="6" fill="${c}"/><rect x="112" y="164" width="36" height="24" rx="6" fill="${c}"/><path d="M42 116h116M42 138h116M80 94v66M120 94v66" stroke="${dark}" stroke-width="4"/>${head(100, 48, 2, .85)}`,
    suit: `${top(100, 32)}<path d="M28 188q0-70 72-70t72 70z" fill="${c}"/><path d="M80 120l20 28 20-28z" fill="#fff"/><path d="M100 134l9 14-9 38-9-38z" fill="#e2573b"/><circle cx="100" cy="80" r="50" fill="#d97d62"/><path d="M66 60l24 9M134 60l-24 9" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>${head(100, 80, 2, .9)}`
  }[shape];
  return `<svg class="monster" viewBox="0 -14 200 216" role="img" aria-label="${BOSSES[i][0]}"><ellipse cx="100" cy="194" rx="62" ry="8" fill="rgba(10,10,40,.2)"/><g class="mbody">${b}</g></svg>`;
}
/* Boss eyes follow the pointer. */
addEventListener('pointermove', e => {
  if (calm()) return;
  document.querySelectorAll('.big-boss .pupil').forEach(p => {
    const b = p.parentNode.getBoundingClientRect(), dx = e.clientX - b.x - b.width / 2, dy = e.clientY - b.y - b.height / 2, d = Math.hypot(dx, dy) || 1, m = Math.min(5, d / 30);
    p.style.transform = `translate(${dx / d * m}px, ${dy / d * m}px)`;
  });
}, { passive: true });

/* ---------- Confetti ---------- */
function burst(x = innerWidth / 2, y = innerHeight / 3, n = 90) {
  if (calm()) return;
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), colors = ['#f6c12c', '#e2573b', '#4cc797', '#7d7be0', '#fff'];
  cv.className = 'fx'; cv.width = innerWidth; cv.height = innerHeight; document.body.append(cv);
  const ps = Array.from({ length: n }, () => { const a = Math.random() * 6.283, v = 4 + Math.random() * 11; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, s: 5 + Math.random() * 7, r: Math.random() * 6, c: colors[Math.floor(Math.random() * 5)] }; });
  const t0 = performance.now(); let last = t0;
  (function tick(t) {
    const k = Math.min(3, (t - last) / 16.7); last = t;
    g.clearRect(0, 0, cv.width, cv.height); g.globalAlpha = Math.max(0, 1 - (t - t0) / 1900);
    for (const p of ps) {
      p.vy += .32 * k; p.vx *= .985; p.x += p.vx * k; p.y += p.vy * k; p.r += .15 * k;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    }
    t - t0 < 1900 ? requestAnimationFrame(tick) : cv.remove();
  })(t0);
}

/* ---------- Sound: short synthesized notes ---------- */
let audio = null;
const TUNES = { good: [[660, 0], [880, .09]], bad: [[190, 0], [150, .12]], boss: [[523, 0], [659, .1], [784, .2], [1047, .32]], level: [[587, 0], [740, .1], [880, .2], [1175, .3], [1480, .42]], tick: [[520, 0]] };
function sound(name) {
  if (!S.sound) return;
  try {
    audio ||= new AudioContext(); audio.resume();
    for (const [f, d] of TUNES[name]) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.type = name === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(name === 'bad' ? .035 : .09, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .28);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .3);
    }
  } catch { /* sound is optional */ }
}
