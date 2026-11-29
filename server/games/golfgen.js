// Mini Golf Party: makes a new hole out of random parts. A hole is stacked from the tee (bottom) to the green (top):
// a tee box, one to four obstacle sections and a green. Each part sits in its own lane of columns, so the fairway
// bends and narrows, and parts can sit on different levels joined by ramps. The result has the same shape as the
// hand-made entries in HOLES (course.js); golf.js checks it can be played and works out the par.
//
// `diff` (0..1) is how far into the round the hole comes: the first holes are short and gentle, the last ones longer,
// with more and nastier parts (moving gates, ice, tunnels, more climbs) and trickier greens.
const W = 9;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[ri(0, a.length - 1)], chance = p => Math.random() < p;
const line = (a, b, ch = '.') => '#'.repeat(a) + ch.repeat(b - a + 1) + '#'.repeat(W - 1 - b);
const put = (s, c, ch) => s.slice(0, c) + ch + s.slice(c + 1);
const fill = (s, a, b, ch) => { for (let c = a; c <= b; c++) s = put(s, c, ch); return s; };

// Pet Farm pets that wander across the fairway (they bounce the ball back)
export const WANDERERS = ['mossbun', 'strawbun', 'waddlet', 'pumpkit', 'snowfox', 'carrofox', 'puddlepup', 'magmutt', 'acornip', 'bambear', 'cindercub', 'tuxpurr', 'ottershell', 'koalith', 'dustmole', 'cragcrab', 'pebblet', 'sproutle'];

// a lane `w` wide that shares at least three columns (or all it can) with the one below
function lane(prev, w) {
  const need = prev ? Math.min(3, w, prev[1] - prev[0] + 1) : 0, opts = [];
  for (let a = 0; a + w <= W; a++) if (!prev || Math.min(a + w - 1, prev[1]) - Math.max(a, prev[0]) + 1 >= need) opts.push([a, a + w - 1]);
  return pick(opts);
}

// Each part returns its rows from the far side to the near side. The first and last row are always plain fairway
// across the whole lane, so parts join up whatever is inside them. `d` is how hard the part is (0 gentle, 2 tough);
// `hard` (0..1) lets a part turn nastier late in the round. Movers (spin, slide, pets) and bumps give their row in the part.
const PARTS = {
  mill: { d: 1, w: [3, 3, 5], make([a, b], hard) {
    const w = b - a + 1, fast = 1.15 + Math.random() * .5 + hard * .35;
    return { rows: [line(a, b), line(a, b), line(a, b)], spin: [{ c: (a + b) / 2, r: 1, hl: w === 3 ? 1.1 : 1.7, w: (chance(.5) ? 1 : -1) * fast }] };
  } },
  water: { d: 2, w: [5, 5, 7], make([a, b], hard) {
    const bw = b - a + 1 === 7 && chance(.6 - hard * .4) ? 2 : 1, c = ri(a + (chance(.5) ? 0 : 1), b - bw - (chance(.5) ? 0 : 1) + 1);
    let wr = line(a, b, 'w'); for (let k = 0; k < bw; k++) wr = put(wr, c + k, '.');
    return { rows: [line(a, b), wr, ...(chance(.4 + hard * .3) ? [wr] : []), line(a, b)] };
  } },
  pond: { d: 1, w: [5, 7], make([a, b]) { // water in the middle, a path down each side
    const m = b - a + 1 === 7 ? 3 : 1, c = a + (b - a + 1 - m) / 2;
    let wr = line(a, b); for (let k = 0; k < m; k++) wr = put(wr, c + k, 'w');
    return { rows: [line(a, b), wr, ...(chance(.4) ? [wr] : []), line(a, b)] };
  } },
  posts: { d: 1, w: [5, 7], make([a, b]) {
    const rows = [line(a, b), line(a, b), line(a, b), line(a, b)], off = ri(0, 1);
    for (let r = 0; r < 3; r++) for (let c = a + 1 + ((r + off) % 2); c < b; c += 2) rows[r] = put(rows[r], c, 'o');
    rows[3] = line(a, b);
    return { rows: [line(a, b), ...rows.slice(0, 3), line(a, b)].slice(chance(.5) ? 0 : 1) };
  } },
  sand: { d: 0, w: [3, 5, 7], make([a, b]) {
    const rows = [line(a, b), line(a, b), line(a, b), line(a, b)], n = b - a + 1 >= 5 ? 2 : 1;
    for (let k = 0; k < n; k++) { const c = ri(a, b - 1), r = ri(1, 2); rows[r] = put(put(rows[r], c, 's'), c + 1, 's'); if (chance(.5)) rows[3 - r] = put(rows[3 - r], c + ri(0, 1), 's'); }
    return { rows };
  } },
  baffle: { d: 1, w: [5, 7], make([a, b], hard) { // a wall right across with a gap at one end, then another with the gap at the other end
    const gap = b - a + 1 === 7 ? ri(2, 3) : 2, left = chance(.5);
    const wall = l => (l ? line(a, a + gap - 1) : line(b - gap + 1, b));
    return { rows: chance(.45 + hard * .3) ? [line(a, b), wall(left), line(a, b), line(a, b), wall(!left), line(a, b)] : [line(a, b), wall(left), line(a, b)] };
  } },
  island: { d: 1, w: [5, 7], make([a, b]) { // a block in the middle to go round
    const m = b - a + 1 - 4, ch = chance(.3) ? 's' : '#';
    let r = line(a, b); for (let k = 0; k < m; k++) r = put(r, a + 2 + k, ch);
    return { rows: [line(a, b), r, r, line(a, b)] };
  } },
  open: { d: 0, w: [3, 5], make([a, b]) {
    const rows = [line(a, b), line(a, b), line(a, b)];
    if (b - a + 1 === 5 && chance(.7)) rows[1] = put(rows[1], ri(a + 1, b - 1), 'o');
    return { rows };
  } },
  // a rink: ice right across, so the ball hardly slows; sometimes with bumpers or sand to catch it
  ice: { d: 1, w: [5, 7], make([a, b], hard) {
    const n = chance(.5) ? 2 : 3, rows = [line(a, b)];
    for (let k = 0; k < n; k++) rows.push(line(a, b, 'i'));
    rows.push(line(a, b));
    const r = ri(1, n);
    if (chance(.5)) rows[r] = put(rows[r], ri(a + 1, b - 1), 'o');
    else if (chance(.5 + hard * .3)) { const c = ri(a, b - 1); rows[r] = put(put(rows[r], c, 's'), c + 1, 's'); }
    return { rows };
  } },
  // speed arrows: a launch strip up the hole beside a pond or sand, or a belt that drags the ball sideways
  boost: { d: 1, w: [5, 7], make([a, b], hard) {
    const w = b - a + 1;
    if (chance(.55)) {
      const c = ri(a + 1, b - 1), side = c - a > b - c ? -1 : 1, hz = chance(.4 + hard * .4) ? 'w' : 's';
      let r = put(line(a, b), c, '^'); const far = side > 0 ? b : a; r = put(r, far, hz);
      if (w === 7) r = put(r, far - side, hz);
      return { rows: [line(a, b), r, r, ...(chance(.5) ? [put(line(a, b), c, '^')] : []), line(a, b)] };
    }
    const right = chance(.5), belt = right ? fill(line(a, b), a, b - 1, '>') : fill(line(a, b), a + 1, b, '<');
    const rows = [line(a, b), belt, line(a, b)];
    if (chance(.5)) rows.splice(1, 0, right ? fill(line(a, b), a + 1, b, '<') : fill(line(a, b), a, b - 1, '>')); // two belts running opposite ways
    return { rows };
  } },
  // gates that slide across the fairway: pick your moment
  slide: { d: 2, w: [5, 7], make([a, b], hard) {
    const w = b - a + 1, hl = w === 7 ? 1.3 : .9, amp = w / 2 - hl - .45, sp = 1.1 + Math.random() * .5 + hard * .4;
    const two = w === 7 || chance(.3 + hard * .4), ph = Math.random() * 6.28;
    const g = r => ({ c: (a + b) / 2, r, hl, amp, w: sp * (chance(.5) ? 1 : -1), ph: ph + r * 1.6 });
    return two ? { rows: [line(a, b), line(a, b), line(a, b), line(a, b), line(a, b)], slide: [g(1), g(3)] } : { rows: [line(a, b), line(a, b), line(a, b)], slide: [g(1)] };
  } },
  // Pet Farm pets ambling to and fro across the fairway
  pets: { d: 1, w: [5, 7], make([a, b], hard) {
    const w = b - a + 1, amp = w / 2 - .3 - .48, n = chance(.35 + hard * .4) ? 2 : 1, first = pick(WANDERERS);
    const p = (r, k) => ({ sp: k ? pick(WANDERERS.filter(s => s !== first)) : first, c: (a + b) / 2, r, amp, w: (.7 + Math.random() * .45 + hard * .25) * (chance(.5) ? 1 : -1), ph: Math.random() * 6.28 });
    return n === 2 ? { rows: [line(a, b), line(a, b), line(a, b), line(a, b), line(a, b)], pets: [p(1, 0), p(3, 1)] } : { rows: [line(a, b), line(a, b), line(a, b)], pets: [p(1, 0)] };
  } },
  // a hedge right across with a narrow way round at one end, and a tunnel through it for the bold
  tunnel: { d: 1, w: [5, 7], make([a, b], hard) {
    const left = chance(.5), gap = hard > .6 ? 1 : pick([1, 2]);
    const hedge = left ? line(a, a + gap - 1) : line(b - gap + 1, b);
    const pc = left ? ri(a + gap + 1, b) : ri(a, b - gap - 1), qc = ri(a + 1, b - 1);
    const near = put(line(a, b), pc, 'P');
    return { rows: [line(a, b), put(line(a, b), qc, 'Q'), hedge, line(a, b), near, line(a, b)] };
  } },
  // a hump in the fairway: roll over the top or go round
  hump: { d: 1, w: [5, 7], make([a, b]) {
    const c = ri(a + 1, b - 1), rows = [line(a, b), put(line(a, b), c, 'r'), put(put(line(a, b), c - 1, 'R'), c + 1, 'R'), put(line(a, b), c, 'r'), line(a, b)];
    if (b - a + 1 === 7 && chance(.5)) { const o = c - a > b - c ? a : b; rows[2] = put(rows[2], o, 'o'); }
    return { rows, bumps: [{ r: 2, c }] };
  } },
};
const ADJ = { mill: 'Windy', water: 'Soggy', pond: 'Misty', posts: 'Bumpy', sand: 'Sandy', baffle: 'Twisty', island: 'Loopy', open: 'Breezy', ramp: 'Steep', hill: 'Lofty',
  ice: 'Frosty', boost: 'Zippy', slide: 'Shifty', pets: 'Furry', tunnel: 'Sneaky', hump: 'Lumpy', guard: 'Tricky' };
const NOUN = { mill: 'Mill', water: 'Crossing', pond: 'Pond', posts: 'Arcade', sand: 'Dunes', baffle: 'Maze', island: 'Roundabout', open: 'Lane', ramp: 'Steps', hill: 'Summit',
  ice: 'Rink', boost: 'Express', slide: 'Gates', pets: 'Meadow', tunnel: 'Tunnel', hump: 'Hump', guard: 'Corner' };

// how many parts, how long, how likely the levels change and how the parts are picked, by how hard the hole should be
function plan(diff) {
  const n = diff < .25 ? pick([1, 1, 2]) : diff < .6 ? pick([2, 2, 3]) : pick([3, 3, 4]);
  const weight = P => (P.d === 0 ? 1.3 - diff : P.d === 1 ? 1 : .35 + diff * 1.3);
  const bag = Object.keys(PARTS).map(id => ({ id, k: -Math.log(Math.random()) / weight(PARTS[id]) })).sort((x, y) => x.k - y.k).map(x => x.id);
  return { n, bag, maxRows: diff > .6 ? 17 : diff > .3 ? 15 : 13, climb: .15 + diff * .4, top: diff > .5 ? 3 : 2 };
}

export function genSpec(diff = .5) {
  diff = Math.max(0, Math.min(1, +diff || 0));
  const { n, bag, maxRows: MAX_ROWS, climb, top } = plan(diff);
  const tags = [], secs = []; // sections from the tee upwards: { rows, lane, level, spin, slide, pets, bumps }
  // tee box
  let ln = lane(null, pick([3, 5, 5])), level = 0;
  { const [a, b] = ln, t = [line(a, b), put(line(a, b), ri(a + (b - a > 2 ? 1 : 0), b - (b - a > 2 ? 1 : 0)), 'T'), line(a, b)]; secs.push({ rows: t, lane: ln, level }); }
  let rows = 3;
  const step = (next) => { // maybe change level on the way into the next part, over a ramp as wide as the overlap allows
    if (rows >= MAX_ROWS - 4 || !chance(climb)) return;
    const a = Math.max(ln[0], next[0]), b = Math.min(ln[1], next[1]); if (b - a < 1) return;
    const w = Math.min(diff > .6 && chance(.4) ? 2 : 3, b - a + 1), s = a + ri(0, b - a + 1 - w);
    level += level === 0 ? 1 : level >= top ? -1 : pick([-1, 1]);
    secs.push({ rows: [line(s, s + w - 1, 'r')], lane: [s, s + w - 1], level, ramp: true }); rows++; tags.push('ramp');
  };
  for (let k = 0, got = 0; k < bag.length && got < n && rows < MAX_ROWS - 5; k++) {
    const id = bag[k], P = PARTS[id], next = lane(ln, pick(P.w));
    const part = P.make(next, diff);
    if (rows + part.rows.length + (diff > .3 ? 1 : 0) > MAX_ROWS - 3) continue;
    step(next);
    secs.push({ rows: part.rows, lane: next, level, spin: part.spin, slide: part.slide, pets: part.pets, bumps: part.bumps }); rows += part.rows.length; ln = next; tags.push(id); got++;
  }
  // green: flat, the cup up on a little hill, or (late in the round) tucked behind a block or ringed with sand
  const hill = rows <= MAX_ROWS - 5 && chance(.25), gl = lane(ln, hill ? pick([5, 7]) : diff > .5 ? pick([5, 5, 7]) : pick([3, 5, 5, 7]));
  step(gl);
  const [a, b] = gl, cc = ri(a + 1, b - 1);
  let green, bumps = null;
  if (hill) {
    green = [line(a, b), put(line(a, b), cc, 'r'), put(put(put(line(a, b), cc - 1, 'R'), cc, 'H'), cc + 1, 'R'), put(line(a, b), cc, 'r'), line(a, b)];
    bumps = [{ r: 2, c: cc }]; tags.push('hill');
  } else {
    green = [line(a, b), put(line(a, b), cc, 'H'), line(a, b)];
    const wide = b - a + 1 >= 5, roll = Math.random();
    if (wide && diff > .45 && roll < .35) { green[2] = put(green[2], cc, '#'); green.push(line(a, b)); tags.push('guard'); } // a block right in front of the cup: bank it in
    else if (wide && diff > .3 && roll < .6) { green[1] = put(put(green[1], cc - 1, 's'), cc + 1, 's'); }               // sand either side of the cup
    else if (wide && chance(.35)) green[2] = put(green[2], cc === a + 1 ? b - 1 : a + 1, 's');
  }
  secs.push({ rows: green, lane: gl, level, bumps });
  // stack it up, far side first
  const map = [], lv = [], spin = [], slide = [], pets = [];
  for (const s of secs.reverse()) {
    const r0 = map.length;
    for (const r of s.rows) { map.push(r); lv.push(String(s.level).repeat(W)); }
    for (const sp of s.spin || []) spin.push({ ...sp, r: r0 + sp.r });
    for (const sp of s.slide || []) slide.push({ ...sp, r: r0 + sp.r });
    for (const sp of s.pets || []) pets.push({ ...sp, r: r0 + sp.r });
    for (const u of s.bumps || []) lv[r0 + u.r] = put(lv[r0 + u.r], u.c, String(s.level + 1));
  }
  // trim empty columns so the hole sits in the middle
  let c0 = W, c1 = 0;
  for (const r of map) for (let c = 0; c < W; c++) if (r[c] !== '#') { c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
  const feat = [...new Set(tags)].sort(() => Math.random() - .5);
  const name = feat.length >= 2 ? `${ADJ[feat[0]]} ${NOUN[feat[1]]}` : feat.length ? `${pick(['Little', 'Old', 'Lucky', 'Sunny'])} ${NOUN[feat[0]]}` : 'Easy Street';
  const cut = s => ({ ...s, c: s.c - c0 });
  const out = { name, par: 3, map: map.map(r => r.slice(c0, c1 + 1)), lv: lv.map(r => r.slice(c0, c1 + 1)), spin: spin.map(cut), tags: feat, diff };
  if (slide.length) out.slide = slide.map(cut);
  if (pets.length) out.pets = pets.map(cut);
  return out;
}
