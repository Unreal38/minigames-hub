// The seasons in the 3D minigames: every game island (island() in scenery3d.js) and the things drifting past it
// (petals()) dress for the time of year, so all games share one look that changes with the site's shop seasons.
//
//   seasonLookNow(now)     'winter' | 'spring' | 'summer' | 'autumn' | 'halloween' for that day (default: today).
//                      The dates are SEASONS in avatar.js (winter 15 Nov to 28 Feb, spring Mar to May, summer Jun
//                      to Aug, Halloween 1 Oct to 7 Nov); the days no drop covers (September, 8 to 14 November) are autumn.
//                      Hosts can look at another season from the Account menu (seasonpeek.js); players always get the date's.
//   LOOK[season]       colours of the lawn, patches, earth and rock; flower colours and how many; the rim props;
//                      the air (what petals() drops); icicles: winter hangs icicles under the lawn (trim()).
//   SP                 the season props, each sitting on y = 0 like PROPS in scenery3d.js (snowy pine, snowman,
//                      blossom tree, sunflower, autumn tree, pumpkin, jack-o'-lantern...). Other scenes may use them.
//
// The winter lawn is the hangout plaza's snow ('#f6faff') so the plaza and the games look like one world.
// Pet Farm and profile isles wear their owner's isle look instead (they pass season: null).
import * as THREE from 'three';
import { seasonOn } from './avatar.js';
import { peekSeason } from './seasonpeek.js';

export function seasonLookNow(now = new Date()) {
  const peek = peekSeason(); if (peek) return peek; // a host looking at another season (Account menu, own view only)
  for (const s of ['halloween', 'winter', 'spring', 'summer']) if (seasonOn(s, now)) return s;
  return 'autumn';
}

// ---------- props ----------
const mats = new Map();
const flat = c => { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshStandardMaterial({ color: c, roughness: .95, flatShading: true })); return m; };
const geos = new Map(), G = (k, f) => { let g = geos.get(k); if (!g) geos.set(k, g = f()); return g; };
const put = (p, g, c, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, flat(c)); o.position.set(x, y, z); p.add(o); return o; };
const ico = (p, r, c, x, y, z) => put(p, new THREE.IcosahedronGeometry(r, 0), c, x, y, z);
const cyl = (p, a, b, h, c, x, y, z, n = 6) => put(p, new THREE.CylinderGeometry(a, b, h, n), c, x, y, z);
const _m1 = new THREE.Color(), _m2 = new THREE.Color(), mixc = (a, b) => '#' + _m1.set(a).lerp(_m2.set(b), .5).getHexString();
const cone = (p, r, h, c, x, y, z, n = 7) => put(p, new THREE.ConeGeometry(r, h, n), c, x, y, z);
// a five-pointed star of radius 1, t thick, standing up (the tree tops)
const starGeo = (r, t) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, d = i % 2 ? r * .45 : r; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); return g; };
export { starGeo };
const pickOf = (s, k, list) => list[Math.floor(s * k) % list.length]; // a steady "random" choice from the prop's size
const SNOW = '#f6faff', SNOW2 = '#e3eef9', TRUNK = '#8a5a3c', BULBS = ['#ff5a6e', '#ffd65a', '#6ec6f5', '#86e06a', '#ffffff'];

// Shapes the plain props (scenery3d.js PROPS) and the seasonal ones share.
const dod = (p, r, c, x, y, z, i = 0) => { const o = put(p, new THREE.DodecahedronGeometry(r, 0), c, x, y, z); o.rotation.set(i * 1.3, i * 2.1, i * .7); return o; };
// A leafy tree: a flared trunk with roots and a branch stub under a crown of six lumps. a, b, c: the crown's three shades.
export function leafTree(g, s, a, b = a, c = b, trunk = TRUNK) {
  cyl(g, .085 * s, .13 * s, .7 * s, trunk, 0, .35 * s); cyl(g, .13 * s, .18 * s, .08 * s, trunk, 0, .04 * s);
  cyl(g, .03 * s, .04 * s, .24 * s, trunk, .16 * s, .5 * s, .02 * s, 5).rotation.z = -.9;
  [[.42, a, 0, .98, 0], [.3, c, -.27, .82, -.1], [.3, b, .27, .86, .12], [.27, a, .03, .8, .29], [.27, c, .07, .84, -.29], [.25, b, -.06, 1.3, .05]].forEach(([r, col, x, y, z], i) => dod(g, r * s, col, x * s, y * s, z * s, i));
}
// A pumpkin of six ribs round a core, with a stalk and a leaf. Sits on y = 0 at (x, z); r: its radius. Returns its height.
export function pumpkinAt(g, x, z, r, c = '#ff9a2c', dark = '#f0851c') {
  for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .5236, l = ico(g, r * .62, k % 2 ? c : dark, x + Math.sin(a) * r * .42, r * .62, z + Math.cos(a) * r * .42); l.scale.set(1, 1.02, 1); l.rotation.y = a; }
  cyl(g, r * .1, r * .16, r * .42, '#5fa646', x, r * 1.3, z, 5).rotation.z = .25; const lf = ico(g, r * .2, '#5fb04a', x + r * .22, r * 1.2, z + r * .1); lf.scale.set(1.3, .3, .9);
  return r * 1.24;
}

export const SP = {
  // winter
  // A Christmas pine: three tiers of branches, each frosted with a snow cap of the same slope (so the snow hugs the
  // branches instead of floating as flat discs), baubles hanging at the tips of every tier and a star on top.
  // deco: true/false for a decorated or a plain snowy pine; left out, two pines in three are decorated.
  snowpine(g, s = 1, deco = pickOf(s, 61, [0, 1, 1])) {
    cyl(g, .08 * s, .11 * s, .36 * s, TRUNK, 0, .18 * s);
    const tw = s * 5.3; // each tree turned its own way
    for (let i = 0; i < 3; i++) {
      const yb = .3 + i * .32, h = .62 - i * .06, r = .56 - i * .13, top = yb + h, rot = tw + i * .39;
      cone(g, r * s, h * s, i % 2 ? '#3f8c5a' : '#367f52', 0, (yb + h / 2) * s, 0, 8).rotation.y = rot;
      const f = .6 * 1.07, sh = h * f; // the snow cap: the tier's own tip, a hair bigger
      cone(g, r * f * s, sh * s, i % 2 ? SNOW : SNOW2, 0, (top + .012 - sh / 2) * s, 0, 8).rotation.y = rot;
      if (deco) { const n = [6, 5, 3][i], y = yb + .07, rr = r * (1 - .07 / h) + .025;
        for (let k = 0; k < n; k++) { const a = rot + (k + .5) / n * 6.283 + i * .5;
          ico(g, (.062 - i * .006) * s, BULBS[(k + i * 2) % BULBS.length], Math.cos(a) * rr * s, y * s, Math.sin(a) * rr * s).userData.bulb = true; } } // baubles (island() makes them glow)
    }
    if (deco) for (const t of [0, Math.PI / 2]) { const st = put(g, G('star', () => starGeo(1, .3)), '#ffd65a', 0, 1.56 * s, 0); st.scale.setScalar(.14 * s); st.rotation.y = t; st.userData.bulb = 'star'; } }, // two crossed stars read as a star from every side
  // A snowy holly bush: two low-poly mounds, each wearing a snow cap cut from the same sphere, and a sprig of holly on top.
  snowbush(g, s = 1) {
    for (const [r, x, y, z, c] of [[.3, 0, .2, 0, '#4a9a5a'], [.21, .28, .12, .1, '#3f8c5a']]) {
      put(g, G('bush', () => new THREE.SphereGeometry(1, 7, 6)), c, x * s, y * s, z * s).scale.set(r * s, r * .82 * s, r * s);
      put(g, G('bushcap', () => new THREE.SphereGeometry(1.05, 7, 6, 0, 6.283, 0, Math.PI / 3)), SNOW, x * s, y * s, z * s).scale.set(r * s, r * .82 * s, r * s); } // the top two rows of the same sphere
    const ty = .2 + .3 * .82 * 1.05; // the top of the big mound's snow
    for (const [a, l] of [[.5, 1], [2.6, 1]]) { const lf = put(g, G('holly', () => new THREE.OctahedronGeometry(1, 0)), '#2f7a48', Math.cos(a) * .07 * s, (ty - .005) * s, Math.sin(a) * .07 * s); lf.scale.set(.09 * l * s, .02 * s, .045 * s); lf.rotation.y = -a; }
    for (const [x, z] of [[0, .02], [.045, -.025], [-.04, -.03]]) ico(g, .038 * s, '#e5343b', x * s, (ty + .03) * s, z * s); },
  snowrock(g, s = 1) { const r = ico(g, .3 * s, '#a3a2b4', 0, .15 * s, 0); r.scale.y = .7; ico(g, .18 * s, '#8a8a9e', .28 * s, .08 * s, .1 * s); const c = ico(g, .25 * s, SNOW, 0, .27 * s, 0); c.scale.y = .35; },
  snowman(g, s = 1) { ico(g, .3 * s, SNOW, 0, .26 * s, 0).scale.y = .9; ico(g, .22 * s, SNOW, 0, .66 * s, 0); ico(g, .16 * s, SNOW, 0, .97 * s, 0);
    const n = cone(g, .035 * s, .18 * s, '#ff8a2a', 0, .97 * s, .2 * s, 5); n.rotation.x = Math.PI / 2;
    for (const x of [-.06, .06]) ico(g, .025 * s, '#2e2a3a', x * s, 1.02 * s, .14 * s);
    for (const y of [.58, .7]) ico(g, .03 * s, '#2e2a3a', 0, y * s, .21 * s);
    cyl(g, .18 * s, .18 * s, .06 * s, pickOf(s, 53, ['#e5343b', '#4a7ae0', '#3fa06a']), 0, .82 * s, 0, 10); // a scarf
    cyl(g, .1 * s, .12 * s, .16 * s, '#2e2a3a', 0, 1.16 * s, 0, 8); cyl(g, .17 * s, .17 * s, .03 * s, '#2e2a3a', 0, 1.09 * s, 0, 10);
    cyl(g, .102 * s, .112 * s, .04 * s, '#e5343b', 0, 1.13 * s, 0, 8); // a band on the hat, and twig arms with two fingers each
    for (const k of [-1, 1]) { cyl(g, .014 * s, .02 * s, .3 * s, TRUNK, k * .32 * s, .72 * s, 0, 4).rotation.z = -k * 1.1; cyl(g, .01 * s, .012 * s, .1 * s, TRUNK, k * .43 * s, .83 * s, 0, 4).rotation.z = -k * .3; } },
  gifts(g, s = 1) { for (const [x, z, w, h, c, r] of [[0, 0, .34, .3, '#e5343b', '#ffd65a'], [.32, .08, .26, .22, '#4a9ae0', '#ffffff'], [.05, .3, .22, .18, '#3fa06a', '#ff5a6e']]) {
      put(g, G('gb' + w + h, () => new THREE.BoxGeometry(w * s, h * s, w * s)), c, x * s, h / 2 * s, z * s);
      put(g, G('gr' + w + h, () => new THREE.BoxGeometry(w * 1.04 * s, h * 1.05 * s, .05 * s)), r, x * s, h / 2 * s, z * s);
      put(g, G('gq' + w + h, () => new THREE.BoxGeometry(.05 * s, h * 1.05 * s, w * 1.04 * s)), r, x * s, h / 2 * s, z * s);
      for (const k of [-1, 1]) { const b = ico(g, w * .16 * s, r, (x + k * w * .14) * s, (h * 1.05 + w * .08) * s, z * s); b.scale.set(1.2, .7, .6); b.rotation.z = k * .5; } } }, // a bow on each
  // spring
  blossom(g, s = 1) { const c = pickOf(s, 97, ['#ffc1dc', '#ffd9ea', '#ffb0cf']); cyl(g, .09 * s, .13 * s, .7 * s, TRUNK, 0, .35 * s);
    ico(g, .45 * s, c, 0, .95 * s, 0); ico(g, .32 * s, '#ffffff', .22 * s, 1.18 * s, .08 * s); ico(g, .3 * s, c, -.24 * s, .82 * s, -.1 * s); ico(g, .2 * s, '#ffe9f3', .1 * s, .7 * s, .3 * s); },
  tulips(g, s = 1) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + s, x = Math.cos(a) * .16 * s, z = Math.sin(a) * .16 * s, c = ['#ff5a6e', '#ffd65a', '#ff9fd0', '#c9a8ff', '#ff8a4a'][i];
      cyl(g, .014 * s, .014 * s, .26 * s, '#5fb04a', x, .13 * s, z, 4); const b = cyl(g, .065 * s, .04 * s, .11 * s, c, x, .29 * s, z, 6); b.scale.z = .8;
      const lf = cone(g, .035 * s, .2 * s, '#4a9a45', x + Math.cos(a + 1) * .04 * s, .1 * s, z + Math.sin(a + 1) * .04 * s, 4); lf.scale.z = .4; lf.rotation.set(Math.sin(a + 1) * .35, -a, -Math.cos(a + 1) * .35); } }, // a pointed leaf by each stalk
  // summer
  sunflower(g, s = 1) { for (const [x, z, h] of [[0, 0, 1], [.26, .1, .75]]) { cyl(g, .025 * s, .03 * s, .8 * h * s, '#5fa646', x * s, .4 * h * s, z * s, 5);
      const f = new THREE.Group(); f.position.set(x * s, .82 * h * s, (z + .02) * s); f.rotation.x = -.35; g.add(f);
      for (let k = 0; k < 8; k++) { const a = k * .785, p = ico(f, .07 * s, '#ffc93c', Math.cos(a) * .12 * s, Math.sin(a) * .12 * s, 0); p.scale.z = .4; }
      const m = ico(f, .08 * s, '#7a4a2b', 0, 0, .02 * s); m.scale.z = .5; ico(f, .06 * s, '#5fb04a', -.1 * s, -.3 * s, 0).scale.z = .4; } },
  // autumn and Halloween
  autumntree(g, s = 1) { const [a, b] = pickOf(s, 97, [['#ff9a3c', '#ffc23e'], ['#e5543b', '#ff8a4a'], ['#ffc23e', '#ffe07a'], ['#d9653a', '#ffb14a']]);
    leafTree(g, s, a, b, mixc(a, b)); for (const [x, z, k] of [[.36, .2, 0], [-.3, .32, 1], [.1, -.4, 0]]) { const p = ico(g, .06 * s, k ? b : a, x * s, .014, z * s); p.scale.y = .2; } }, // and a few leaves already down
  leaves(g, s = 1) { for (let i = 0; i < 6; i++) { const a = i * 1.1 + s * 3, r = (i ? .18 : 0) * s, l = ico(g, (.2 - i * .015) * s, ['#ff9a3c', '#e5543b', '#ffc23e'][i % 3], Math.cos(a) * r, .06 * s, Math.sin(a) * r); l.scale.y = .45; } },
  pumpkin(g, s = 1) { pumpkinAt(g, 0, 0, .28 * s); pumpkinAt(g, .34 * s, .16 * s, .17 * s, '#ffb03c', '#ff9a2c'); },
  jack(g, s = 1) { const r = .3 * s; pumpkinAt(g, 0, 0, r, '#ff8a1c', '#f07a12'); ico(g, r * .5, '#ffe066', 0, r * .62, r * .52).scale.set(1.3, 1, .6); // the candle glow behind the face
    for (const x of [-.34, .34]) { const e = cone(g, r * .17, r * .2, '#ffe066', x * r, r * .82, r * .9, 3); e.rotation.set(Math.PI / 2, Math.PI, 0); } // a friendly carved face, lit from inside
    const m = put(g, G('jm', () => new THREE.BoxGeometry(1, 1, 1)), '#ffe066', 0, r * .42, r * .93); m.scale.set(r * .62, r * .13, r * .1);
    for (const x of [-.17, .13]) { const t = put(g, G('jm', () => new THREE.BoxGeometry(1, 1, 1)), '#ff8a1c', x * r, r * .46, r * .95); t.scale.set(r * .11, r * .1, r * .1); } }, // two teeth
  spooktree(g, s = 1) { cyl(g, .08 * s, .13 * s, 1 * s, '#5b4636', 0, .5 * s);
    for (const [y, a, l] of [[.7, .6, .45], [.85, -.7, .4], [.55, 2.4, .35], [.95, 3.6, .3]]) { const b = cyl(g, .025 * s, .045 * s, l * s, '#5b4636', Math.cos(a) * l * .4 * s, y * s, Math.sin(a) * l * .4 * s, 4); b.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); }
    ico(g, .07 * s, '#ff9a2c', .2 * s, .8 * s, .1 * s);
    cyl(g, .13 * s, .2 * s, .1 * s, '#5b4636', 0, .05 * s, 0, 6); const hole = ico(g, .07 * s, '#2e2a3a', 0, .42 * s, .085 * s); hole.scale.set(.8, 1.2, .5); // roots, and a hollow with two eyes peeping out
    for (const x of [-.022, .022]) ico(g, .012 * s, '#ffe066', x * s, .43 * s, .118 * s); },
  candles(g, s = 1) { for (const [x, z, h] of [[0, 0, .3], [.14, .1, .2], [-.12, .12, .24]]) { cyl(g, .045 * s, .045 * s, h * s, '#fff4e2', x * s, h / 2 * s, z * s, 6); ico(g, .04 * s, '#ffc93c', x * s, (h + .05) * s, z * s).scale.y = 1.6;
      cyl(g, .052 * s, .048 * s, .03 * s, '#f6e6c8', x * s, (h - .02) * s, z * s, 6); ico(g, .018 * s, '#f6e6c8', (x + .045) * s, (h - .07) * s, (z + .01) * s).scale.y = 1.8; } // melted wax round the top and a drip down the side
    cyl(g, .26 * s, .28 * s, .025 * s, '#8a8794', .01 * s, .0125 * s, .07 * s, 8); },
};

// ---------- the looks ----------
// grass/patch/earth/rock: island colours; petals: flower colours (n: share of the flowers kept); kinds: rim props
// (PROPS names from scenery3d.js or SP functions); air: petals() colours and amount.
export const LOOK = {
  winter: { grass: SNOW, patch: SNOW2, earth: '#b99a86', rock: '#7d7a8c', petals: ['#ffffff', '#e8f4ff', '#cfe6ff'], n: .3,
    kinds: [SP.snowpine, SP.snowbush, SP.snowpine, SP.snowrock, SP.snowman, SP.snowpine, SP.gifts, SP.snowbush, SP.snowpine, SP.snowrock],
    air: { colors: ['#ffffff', '#f2f8ff', '#e3eef9'], more: 2.2, size: .07, snow: true }, icicles: true },
  spring: { grass: '#9ad46a', patch: '#8cc95c', petals: ['#ffc1dc', '#ffffff', '#fff1a8', '#d9c8ff', '#ff9fd0'], n: 1.2,
    kinds: [SP.blossom, 'bush', SP.tulips, 'tree', SP.blossom, 'shroom', SP.tulips, SP.blossom, 'flowers', 'bush'],
    air: { colors: ['#ffc1dc', '#ffd9ea', '#ffffff', '#ffb0cf'] } },
  summer: { grass: '#8bca60', patch: '#7fbf56', petals: ['#ffffff', '#ffd0e4', '#fff1a8', '#d9c8ff'], n: 1,
    kinds: ['tree', 'bush', SP.sunflower, 'pine', 'rock', 'bush', 'tree', SP.sunflower, 'flowers', 'pine'],
    air: { colors: ['#ffc1dc', '#ffffff', '#a8e08a', '#ffd9ea', '#ffe9a8', '#c9f0a8'] } },
  autumn: { grass: '#a3b45a', patch: '#c2a24c', earth: '#b97f52', petals: ['#ff9a3c', '#e5543b', '#ffc23e'], n: .7,
    kinds: [SP.autumntree, SP.leaves, 'pine', SP.autumntree, SP.pumpkin, 'shroom', SP.autumntree, 'rock', SP.leaves, SP.autumntree],
    air: { colors: ['#ff9a3c', '#e5543b', '#ffc23e', '#d9653a'], size: .12 } },
  halloween: { grass: '#97a858', patch: '#ae8f48', earth: '#a8744e', rock: '#6f6a7c', petals: ['#ff9a3c', '#b48ae0', '#ffc23e'], n: .6,
    kinds: [SP.autumntree, SP.jack, SP.spooktree, SP.pumpkin, SP.autumntree, SP.candles, SP.jack, 'shroom', SP.spooktree, SP.leaves],
    air: { colors: ['#ff9a3c', '#e5543b', '#ffc23e', '#9b7bff'], size: .12 } },
};
export const lookOf = season => LOOK[season] || null;

// Season-only bits that hang off the island itself: icicles under the snowy rim in winter.
// edge: points [x, z] round the lawn's outline; under: the y of the lawn's underside.
export function trim(root, season, edge, under, seed = 1) {
  if (!LOOK[season]?.icicles || !edge.length) return;
  const g = new THREE.Group();
  edge.forEach(([x, z], i) => { const h = .18 + ((i * 7 + seed * 3) % 5) * .07, c = cone(g, .05 + (i % 3) * .015, h, i % 2 ? '#dff2ff' : '#ffffff', x, under - h / 2 + .02, z, 5); c.rotation.x = Math.PI; });
  root.add(g);
}
