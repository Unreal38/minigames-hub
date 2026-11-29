// The Arena's rank badges (public/arena.js TIERS, lowest first): Breeze, Cloud, Storm, Lightning, Aurora, Star.
// Blocky SVG emblems in the style of rankicons.js: flat facets and a thick ink line. Every badge is a faceted shield in
// its rank's colours with the rank's sky sign on it, and the frame grows with the rank: plain, then side wings, then a
// crown of points, so the height of a rank reads at a glance even at 20 px.
const INK = '#3b2219';
const f = n => +n.toFixed(1);
const pts = a => a.map(([x, y]) => `${f(x)} ${f(y)}`).join(' ');
const poly = (a, fill, extra = '') => `<path d="M${pts(a)}z" fill="${fill}" ${extra}/>`;
const line = (a, col, w) => `<path d="M${pts(a)}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
const thin = 'stroke-width="2.5"';
const mir = a => a.map(([x, y]) => [120 - x, y]);
// [light, mid, dark, sign] per rank
const COL = [
  ['#d6f1ff', '#9fd8f5', '#6fb4dc', '#ffffff'],
  ['#ffffff', '#dfe8f2', '#b3c2d4', '#ffffff'],
  ['#b9c2ee', '#8f9bd6', '#6470b4', '#e8ecff'],
  ['#ffe98a', '#ffd34d', '#f0a51e', '#fff6c9'],
  ['#b6f3d6', '#7be0b0', '#3fb98a', '#eafff6'],
  ['#ffc9e3', '#ff9fd0', '#e86aa9', '#fff0f8'],
];
const SHIELD = [[60, 14], [96, 26], [96, 66], [60, 106], [24, 66], [24, 26]];
function shield(c) {
  const [lt, md, dk] = c;
  return poly(SHIELD, md) + poly([[60, 14], [96, 26], [60, 40]], lt, thin) + poly([[60, 14], [24, 26], [60, 40]], lt, thin)
    + poly([[96, 26], [96, 66], [60, 106], [60, 40]], dk, thin) + poly([[24, 26], [24, 66], [60, 106], [60, 40]], md, thin) + poly(SHIELD, 'none');
}
// side wings (from Storm up), bigger with the rank
function wings(c, n) {
  const w = k => [[24, 34 + k * 17], [8 - (n - 1) * 2, 28 + k * 17], [12, 46 + k * 17], [24, 48 + k * 17]];
  let s = '';
  for (let k = 0; k < n; k++) s += poly(w(k), k % 2 ? c[1] : c[0]) + poly(mir(w(k)), k % 2 ? c[2] : c[1]);
  return s;
}
// crown points over the shield (from Aurora up)
function crown(c, n) {
  const xs = n === 3 ? [42, 60, 78] : [34, 47, 60, 73, 86]; let s = '';
  xs.forEach((x, i) => { const tall = x === 60 ? 14 : i % 2 ? 8 : 10; s += poly([[x - 7, 22 - (x === 60 ? 4 : 0)], [x, 22 - tall - (x === 60 ? 4 : 0)], [x + 7, 22 - (x === 60 ? 4 : 0)]], x === 60 ? '#ffe27a' : c[0]); });
  return s;
}
const SIGN = [
  // Breeze: two curls of wind
  c => line([[36, 52], [70, 52], [78, 46], [74, 38], [66, 40]], INK, 11) + line([[36, 52], [70, 52], [78, 46], [74, 38], [66, 40]], c[3], 5)
    + line([[44, 68], [78, 68], [84, 75], [78, 82], [71, 79]], INK, 11) + line([[44, 68], [78, 68], [84, 75], [78, 82], [71, 79]], c[3], 5),
  // Cloud
  c => poly([[36, 72], [34, 60], [44, 54], [48, 44], [62, 40], [72, 48], [82, 52], [86, 64], [82, 72]], c[3]) + poly([[36, 72], [82, 72], [86, 64], [60, 62], [34, 60]], '#c9d6e6', thin) + poly([[36, 72], [34, 60], [44, 54], [48, 44], [62, 40], [72, 48], [82, 52], [86, 64], [82, 72]], 'none'),
  // Storm: a dark cloud with rain
  c => poly([[36, 62], [34, 52], [44, 46], [48, 38], [62, 34], [72, 42], [82, 46], [86, 56], [82, 62]], '#4b5391') + poly([[36, 62], [82, 62], [86, 56], [60, 54], [34, 52]], '#353b72', thin) + poly([[36, 62], [34, 52], [44, 46], [48, 38], [62, 34], [72, 42], [82, 46], [86, 56], [82, 62]], 'none')
    + [[46, 70], [60, 72], [74, 70]].map(([x, y]) => poly([[x, y], [x + 5, y + 2], [x - 1, y + 13], [x - 5, y + 10]], '#9fd8f5', thin)).join(''),
  // Lightning: a bolt
  c => poly([[66, 26], [42, 62], [57, 62], [50, 92], [80, 52], [64, 52], [74, 26]], '#fffbe0') + poly([[66, 26], [42, 62], [57, 62], [64, 52], [74, 26]], '#ffffff', thin) + poly([[66, 26], [42, 62], [57, 62], [50, 92], [80, 52], [64, 52], [74, 26]], 'none'),
  // Aurora: three arcs of light over a dark peak
  c => { const band = (ro, ri, fill) => { const P = (r, k) => { const a = Math.PI * (1.08 + k / 5 * .84); return [60 + Math.cos(a) * r, 80 + Math.sin(a) * r * 1.15]; };
      return poly([...[0, 1, 2, 3, 4, 5].map(k => P(ro, k)), ...[5, 4, 3, 2, 1, 0].map(k => P(ri, k))], fill, thin); };
    return band(34, 26, '#eafff6') + band(26, 18, '#8fe9ff') + band(18, 10, '#d7b8ff') + poly([[38, 88], [60, 68], [82, 88]], '#1f6b55') + poly([[60, 68], [67, 74], [60, 78], [53, 74]], '#ffffff', thin); },
  // Star: a faceted star
  c => { const R = (r, n, a0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [60 + Math.cos(a) * r, 58 + Math.sin(a) * r]; });
    const o = R(30, 5, -Math.PI / 2), i = R(13, 5, -Math.PI / 2 + Math.PI / 5), ctr = [60, 58]; let s = '';
    for (let k = 0; k < 5; k++) s += poly([ctr, o[k], i[k]], '#fff6c9', thin) + poly([ctr, i[k], o[(k + 1) % 5]], '#ffd34d', thin);
    const out = []; for (let k = 0; k < 5; k++) out.push(o[k], i[k]); return s + poly(out, 'none'); },
];
/** The badge of rank t (0..5) as an SVG string. off: a greyed outline, for "no rank yet". */
export function tierIcon(t, off = false) {
  t = Math.max(0, Math.min(COL.length - 1, t | 0));
  const c = off ? ['#f1ece6', '#e3dcd4', '#cfc6bc', '#ffffff'] : COL[t];
  const body = off ? shield(c) + `<path d="M52 50a9 9 0 1 1 13 8c-4 2-5 4-5 9m0 9v1" fill="none" stroke-width="6"/>`
    : (t >= 2 ? wings(c, t >= 4 ? 3 : 2) : '') + (t >= 4 ? crown(c, t >= 5 ? 5 : 3) : '') + shield(c) + SIGN[t](c);
  return `<svg class="tieric${off ? ' off' : ''}" viewBox="0 0 120 120" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
