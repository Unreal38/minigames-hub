// The Arena's rank badges (public/arena.js TIERS, lowest first): Breeze, Cloud, Storm, Lightning, Aurora, Star.
// SVG emblems with flat shading and an ink line, like rankicons.js. Every badge is a curved shield with a metal rim, a
// shaded field and the rank's sky sign on it, and the frame grows with the rank: plain, then feathered wings, then a
// crown, so the height of a rank reads at a glance even at 20 px. No gradients or ids: a badge is safe to repeat on a page.
const INK = '#3b2219';
const f = n => +n.toFixed(1);
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const bare = 'stroke="none"', thin = 'stroke-width="2.4"';
// [field light, field, field dark, rim light, rim dark, sign] per rank
const COL = [
  ['#dff4ff', '#a9dcf7', '#74b9e0', '#f4fbff', '#9cc4dc', '#ffffff'],
  ['#ffffff', '#e4ecf5', '#b9c7d8', '#ffffff', '#aab6c6', '#ffffff'],
  ['#c3caf3', '#939fdb', '#6672b8', '#e3e7ff', '#7c86c4', '#e8ecff'],
  ['#fff0a3', '#ffd34d', '#f2a81f', '#fff8d2', '#e09a17', '#fffbe0'],
  ['#c5f7df', '#7fe2b4', '#41bb8c', '#ffeaa0', '#eba92a', '#eafff6'],
  ['#ffd6ea', '#ff9fd0', '#e96dab', '#ffeaa0', '#eba92a', '#fff6c9'],
];
const OFF = ['#f4efe9', '#e6dfd7', '#d2c9bf', '#f6f2ed', '#cbc2b8', '#ffffff'];
const OUT_L = 'M60 15C48 21 34 23.5 23 23.5V60C23 82 40 98 60 109', OUT_R = 'C80 98 97 82 97 60V23.5C86 23.5 72 21 60 15Z';
const IN_L = 'M60 24.5C50 29 39.5 30.6 31 31V60C31 77.500 44 91 60 100', IN_R = 'C76 91 89 77.500 89 60V31C80.500 30.6 70 29 60 24.5Z';
function shield(c) {
  return P(OUT_L + OUT_R, c[4], 'stroke-width="4"') + P(OUT_L + 'Z', c[3], bare)
    + P(IN_L + IN_R, c[1], thin) + P('M60 100' + IN_R, c[2], bare + ' opacity=".5"')
    + P('M31 31C39.500 30.6 50 29 60 24.5C70 29 80.500 30.6 89 31V43C72 37.5 48 37.5 31 43Z', c[0], bare + ' opacity=".85"')
    + P(IN_L + IN_R, 'none', thin)
    + `<path d="M37 56V45M42.5 50V43.500" fill="none" stroke="#ffffff" stroke-width="3.2" opacity=".75"/>`;
}
// feathered wings (from Storm up), more feathers with the rank
function wings(c, n) {
  let l = '', r = '';
  for (let k = n - 1; k >= 0; k--) {
    const bx = 30, by = 38 + k * 13, tx = 3 + k * 5 - (n - 2) * 1.5, ty = 19 + k * 17, mx = (bx + tx) / 2, my = (by + ty) / 2, dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy), nx = -dy / d, ny = dx / d, w = 15;
    const path = m => { const X = x => f(m ? 120 - x : x); return `M${X(bx)} ${f(by - 5)}Q${X(mx - nx * w)} ${f(my - ny * w)} ${X(tx)} ${f(ty)}Q${X(mx + nx * w * .35)} ${f(my + ny * w * .35)} ${X(bx)} ${f(by + 9)}Z`; };
    l += P(path(0), k % 2 ? c[1] : c[0], 'stroke-width="3"'); r += P(path(1), k % 2 ? c[2] : c[1], 'stroke-width="3"');
  }
  return l + r;
}
// a crown on the shield (from Aurora up): three points, then five with pearls and sparkles
function crown(c, big) {
  const G1 = '#ffe27a', G2 = '#f2a81f';
  const pts = big ? [[37, 25], [33, 6], [46, 14], [60, 1.5], [74, 14], [87, 6], [83, 25]] : [[42, 24], [40, 9], [50.500, 15], [60, 5], [69.500, 15], [80, 9], [78, 24]];
  const d = 'M' + pts.map(p => p.join(' ')).join('L') + 'Z', half = 'M60 ' + pts[3][1] + 'L' + pts.slice(4).map(p => p.join(' ')).join('L') + 'L60 ' + pts[6][1] + 'Z';
  let s = P(d, G1, 'stroke-width="3.2"') + P(half, G2, bare + ' opacity=".8"') + P(d, 'none', 'stroke-width="3.2"')
    + `<path d="M${pts[0][0] + 1.5} ${pts[0][1] - 5}H${pts[6][0] - 1.5}" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".5"/>`
    + `<circle cx="60" cy="${big ? 15.5 : 16}" r="${big ? 3.6 : 3}" fill="${c[1]}" stroke-width="2"/>`;
  if (big) {
    s += [[33, 6], [60, 1.5], [87, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff6c9" stroke-width="2"/>`).join('');
    s += [[16, 13, 5], [104, 13, 5], [108, 100, 4], [12, 100, 4]].map(([x, y, r]) => P(`M${x} ${y - r}L${x + r * .3} ${y - r * .3}L${x + r} ${y}L${x + r * .3} ${y + r * .3}L${x} ${y + r}L${x - r * .3} ${y + r * .3}L${x - r} ${y}L${x - r * .3} ${y - r * .3}Z`, '#fff6c9', 'stroke-width="1.8"')).join('');
  }
  return s;
}
const inked = (d, col, w = 5) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 4.6}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
const CLOUD = y => `M44 ${y + 14}a9.500 9.500 0 0 1 -1 -19a13.500 13.500 0 0 1 25.500 -5a11 11 0 0 1 9.500 24Z`;
const SIGN = [
  // Breeze: curls of wind
  c => inked('M38 55H67a7.500 7.500 0 1 0 -7.500 -7.500', c[5]) + inked('M45 68H77a6.500 6.500 0 1 1 -6.500 6.500', c[5]) + inked('M40 80H53', c[5]),
  // Cloud
  c => P(CLOUD(60), c[5], thin) + P('M44 74a9.500 9.500 0 0 1 -9 -7C46 70 70 70 86.500 65a11 11 0 0 1 -8.500 9Z', '#cfdae8', bare) + P(CLOUD(60), 'none', thin),
  // Storm: a dark cloud with rain
  c => P(CLOUD(52), '#59629f', thin) + P('M44 66a9.500 9.500 0 0 1 -9 -7C46 62 70 62 86.500 57a11 11 0 0 1 -8.500 9Z', '#3d4480', bare) + P(CLOUD(52), 'none', thin)
    + [[47, 72], [60, 75], [73, 72]].map(([x, y]) => P(`M${x + 2} ${y}C${x + 6} ${y + 6} ${x + 3} ${y + 12} ${x - 1} ${y + 11}C${x - 5} ${y + 10} ${x - 3} ${y + 5} ${x + 2} ${y}Z`, '#bfeaff', 'stroke-width="2"')).join(''),
  // Lightning: a bolt with sparks
  c => P('M67 30L43 64H57L50 94L79 55H64L73 30Z', '#fffbe0', 'stroke-width="2.8"') + P('M64 55H79L50 94L57 64Z', '#ffe27a', bare) + P('M67 30L43 64H57L50 94L79 55H64L73 30Z', 'none', 'stroke-width="2.8"')
    + `<path d="M38 44l5 3M80 78l5 3M82 42l-4 4" fill="none" stroke="#fffbe0" stroke-width="2.6"/>`,
  // Aurora: ribbons of light under a star
  c => [[50, '#eafff6'], [62, '#8fe9ff'], [74, '#d7b8ff']].map(([y, col]) => inked(`M38 ${y + 3}C45 ${y - 8} 53 ${y + 9} 61 ${y}S76 ${y - 7} 82 ${y - 1}`, col, 6)).join('')
    + P('M72 80l1.800 3.700 3.700 1.800-3.700 1.800-1.800 3.700-1.800-3.700-3.700-1.800 3.700-1.800Z', '#ffffff', 'stroke-width="1.6"') + P('M46 82l1.200 2.500 2.500 1.200-2.500 1.200-1.200 2.500-1.200-2.500-2.500-1.200 2.500-1.200Z', '#ffffff', 'stroke-width="1.4"'),
  // Star: a faceted star
  c => { const R = (r, n, a0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [f(60 + Math.cos(a) * r), f(62 + Math.sin(a) * r)]; });
    const o = R(29, 5, -Math.PI / 2), i = R(12.5, 5, -Math.PI / 2 + Math.PI / 5); let s = '';
    for (let k = 0; k < 5; k++) s += P(`M60 62L${o[k].join(' ')}L${i[k].join(' ')}Z`, '#fff6c9', bare) + P(`M60 62L${i[k].join(' ')}L${o[(k + 1) % 5].join(' ')}Z`, '#ffcf45', bare);
    const out = []; for (let k = 0; k < 5; k++) out.push(o[k].join(' '), i[k].join(' ')); const d = 'M' + out.join('L') + 'Z';
    return `<path d="${d}" fill="none" stroke-width="7"/>` + s + `<path d="${d}" fill="none" stroke-width="2.6"/>` + `<circle cx="60" cy="62" r="3" fill="#ffffff" stroke="none"/>`; },
];
/** The badge of rank t (0..5) as an SVG string. off: a greyed shield with a question mark, for "no rank yet". */
export function tierIcon(t, off = false) {
  t = Math.max(0, Math.min(COL.length - 1, t | 0));
  const c = off ? OFF : COL[t];
  const body = off ? shield(c) + `<path d="M52 54a8.500 8.500 0 1 1 12.500 7.500c-3.500 2-4.500 4-4.500 8m0 9v.5" fill="none" stroke-width="5.5" opacity=".7"/>`
    : (t >= 2 ? wings(c, t >= 5 ? 4 : t >= 4 ? 3 : 2) : '') + shield(c) + (t >= 4 ? crown(c, t >= 5) : '') + SIGN[t](c);
  return `<svg class="tieric${off ? ' off' : ''}" viewBox="0 0 120 120" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
