// Friendship Trail's 3D island (three.js): the big trail loop of stepping stones with its four forks, a pond and a
// stream with plank bridges, the hill with a Pet Farm barn, the forest, the beach and the cliff with its lighthouse.
// Everyone's own avatar walks the trail hop by hop with their herd of Pet Farm pets parading behind in their
// footsteps; wild pets wait beside stones. The island dresses for the season and the real sky and weather.
// Purely visual: the page (client.js) says where everyone is and what just happened.
//
// Cost rules: the whole island (stones, props, hills, bridges, Pet Farm decorations) is merged into a few meshes with
// one outline; the trees are instanced (a solid set and a see-through set, so a tree in front of the player in focus
// swaps to the see-through one); avatars and pets get soft blob shadows, no shadow maps.
import * as THREE from 'three';
import { avatar3d, animateAvatar, walkAvatar, disposeAvatar, bake } from '../../avatar3d.js';
import { skyDome, clouds, nightScene, birds, petals, createFx, toonMat, toonify, mergeStatic, flat, put, shell, PROPS, hash, seasonLookNow, lightBulbs, STAR, DOT, HEART } from '../../scenery3d.js';
import { diceKit, SIDE } from '../../dice3d.js';
import { lookOf, SP } from '../../season3d.js';
import { petModel, wiggle } from '../farm/pets3d.js';
import { itemModel } from '../farm/models.js';
import { frameLoop, autoResolution, AA, gfx } from '../../frames.js';
import { hudFitOk } from '../../camfit.js';
import { NODES, N, EL_COL } from './rules.js';
import { stoneSvgFile } from './icons.js';

const K = .42;                 // avatars are drawn at this size, on a wrapper (the standing avatar sits .76 up inside it)
const HOP = 420;               // ms per stone, as the server counts it (MS.hop)
const SR = .62, SY = .18, MR = 3.2; // MR: the start meadow's radius      // stone radius and the height of a stone's top
const ISLE = { x: 1.5, z: -1, rx: 23, rz: 16.5 };
const POND = { x: -1, z: 0, rx: 4.2, rz: 3 };
const STREAM_Z = .95;
const HILL = { x: 3.8, z: -5.6, r: 2.7 };
// the kinds of stone: top colour, and whether the whole-map view labels it
// Each kind has its own bold colour and an icon painted on top (Kuba 2026-11-27: stones should be distinct at a glance,
// like a party board's spaces): gold + for treats, pink basket for a picnic, red thorns and − for brambles...
const STONE = {
  treat: '#ffc93c', picnic: '#ff7fb0', bramble: '#e5543b', stall: '#ffffff', nest: '#fff1c4', bench: '#b994f0',
  well: '#5fb4ff', spring: '#6fe0d6', den: '#6b5a9a',
};
const INK = '#3b2219';
// the icon for a stone kind, drawn once on a small canvas (transparent round, read with the top of the picture away from the camera)
const iconTex = new Map();
function stoneIcon(kind) {
  // the same SVG as the UI icons (icons.js), drawn into a canvas once it loads
  if (iconTex.has(kind)) return iconTex.get(kind);
  // 256 px with mipmaps (crisp up close, no shimmer far away), and a white sticker edge round the picture so it reads on
  // every stone colour (Kuba 2026-11-30: improve the stone icons)
  const PX = 256, PAD = 22, c = document.createElement('canvas'); c.width = c.height = PX;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const img = new Image();
  img.onload = () => {
    const sil = document.createElement('canvas'); sil.width = sil.height = PX; const sx = sil.getContext('2d');
    sx.drawImage(img, PAD, PAD, PX - PAD * 2, PX - PAD * 2); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fffaf0'; sx.fillRect(0, 0, PX, PX);
    const cx = c.getContext('2d'); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; cx.drawImage(sil, Math.cos(a) * 9, Math.sin(a) * 9); }
    cx.drawImage(img, PAD, PAD, PX - PAD * 2, PX - PAD * 2); t.needsUpdate = true; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stoneSvgFile(kind, PX));
  iconTex.set(kind, t); return t;
}
export const SPECIAL = new Set(['stall', 'nest', 'bench', 'well', 'spring', 'den', 'picnic']);
// The trail is drawn in its plain green look all year (Kuba 2026-11-30: "remove the snow from it"); winter gets
// summer's lawn, trees and air. Spring, autumn and Halloween keep their colours (no snow in any of them).
const plainSeason = s => (s === 'winter' ? 'summer' : s);
const wrapA = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function createScene(canvas, { onFrame } = {}) {
  const level = gfx(), few = level === 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: AA, powerPreference: 'high-performance' });
  const res = autoResolution(renderer, 1.5);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .3, 700);
  scene.background = new THREE.Color('#c9ecff'); scene.fog = new THREE.Fog('#c9ecff', 90, 300);
  scene.add(new THREE.HemisphereLight('#ffffff', '#ffe9c9', 1.9));
  const key = new THREE.DirectionalLight('#ffffff', 1.45); key.position.set(-10, 22, 12); scene.add(key);
  skyDome(scene, '#4fa8f0', '#c9ecff'); const cloudRing = clouds({ near: 44, far: 14, below: -12, min: 34, max: 130 }); scene.add(cloudRing);
  const fly = birds(scene, 40, 12, 4, 1.4), season = plainSeason(seasonLookNow()), SL = lookOf(season) || lookOf('summer');
  const drift = petals(scene, 40, 7, { n: few ? 10 : 22, size: .12, season });
  const fx = createFx(scene, { max: few ? 400 : 800 });
  nightScene(scene, { wx: { size: 46 } });

  // ---------- the island ----------
  const world = new THREE.Group();
  const M = c => flat(c);
  const box = (p, w, h, d, c, x, y, z) => put(p, new THREE.BoxGeometry(w, h, d), M(c), x, y, z);
  const cyl = (p, a, b, h, c, x, y, z, n = 8) => put(p, new THREE.CylinderGeometry(a, b, h, n), M(c), x, y, z);
  // ground heights (tops) of the flat layers, so no two of them ever share a plane
  const GY = { patch: .005, patch2: .009, shore: .035, edge: .035, dirt: .0475, sand: .05, wear: .052, water: .06 };
  const onSand = (x, z) => (x / 10) ** 2 + ((z + 12.6) / 3.4) ** 2 < 1.04;
  const inIsle = (x, z, k = 1) => ((x - ISLE.x) / ISLE.rx) ** 2 + ((z - ISLE.z) / ISLE.rz) ** 2 < k;
  // ---------- room on the lawn (2026-11-30, Kuba: fix spacings and overlaps) ----------
  // Every prop that stands on the lawn claims a circle; a new prop only goes where it is clear of the path, the stones
  // and every claimed circle. overlaps() (below) lists anything that still breaks this, for the harness.
  const SEGS = []; NODES.forEach(n => n.next.forEach(j => SEGS.push([n.x, n.z, NODES[j].x, NODES[j].z])));
  const segD = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const pathD = (x, z) => { let b = 1e9; for (const sg of SEGS) b = Math.min(b, segD(x, z, sg)); return b; };
  const stoneD = (x, z) => { let b = 1e9; for (const n of NODES) b = Math.min(b, Math.hypot(n.x - x, n.z - z)); return b; };
  const taken = [], claim = (x, z, r, k) => { taken.push({ x, z, r, k }); };
  const roomAt = (x, z, r, pad = .12) => pathD(x, z) > r + .42 && stoneD(x, z) > r + SR + .2 && inIsle(x, z, .94) && taken.every(t => Math.hypot(t.x - x, t.z - z) > t.r + r + pad);
  // the lawn: an oval slab with an earth band and a rocky point underneath
  const lawn = cyl(world, 1, 1, .5, SL.grass, ISLE.x, -.25, ISLE.z, 48); lawn.scale.set(ISLE.rx, 1, ISLE.rz);
  const band = cyl(world, .98, .72, 1.8, SL.earth || '#c98a5a', ISLE.x, -1.4, ISLE.z, 24); band.scale.set(ISLE.rx, 1, ISLE.rz);
  const point = put(world, new THREE.ConeGeometry(.6, 9, 10), M(SL.rock || '#857a72'), ISLE.x, -6.6, ISLE.z); point.rotation.x = Math.PI; point.scale.set(ISLE.rx, 1, ISLE.rz);
  for (let i = 0; i < 14; i++) { const a = hash(i, 3) * 6.283, k = .3 + hash(i, 4) * .4; const r = put(world, new THREE.IcosahedronGeometry(.5 + hash(i, 5) * .8, 0), M(SL.rock || '#857a72'), ISLE.x + Math.cos(a) * ISLE.rx * k, -4 - hash(i, 6) * 5, ISLE.z + Math.sin(a) * ISLE.rz * k); r.scale.y = 1.4; }
  // darker lawn patches
  for (let i = 0; i < 26; i++) { const x = ISLE.x + (hash(i, 11) - .5) * ISLE.rx * 1.7, z = ISLE.z + (hash(i, 12) - .5) * ISLE.rz * 1.7; if (!inIsle(x, z, .8)) continue;
    const m = put(world, new THREE.CircleGeometry(.8 + hash(i, 13) * 1.2, 12), M(SL.patch), x, .005, z); m.rotation.x = -Math.PI / 2; }
  // the beach along the back, where the beach detour runs
  const sand = cyl(world, 1, 1, .06, '#f3dc9a', 0, .02, -12.6, 24); sand.scale.set(10, 1, 3.4);
  // the pond, the stream to the east coast, lily pads (ice in winter)
  const WATER = '#5cc4f0';
  const pond = cyl(world, 1, 1, .06, WATER, POND.x, .03, POND.z, 28); pond.scale.set(POND.rx, 1, POND.rz);
  const shore = cyl(world, 1, 1, .04, '#c9b07a', POND.x, .015, POND.z, 28); shore.scale.set(POND.rx + .35, 1, POND.rz + .35);
  const sLen = ISLE.x + ISLE.rx * .99 - (POND.x + POND.rx - .4);
  box(world, sLen, .06, .62, WATER, POND.x + POND.rx - .4 + sLen / 2, .03, STREAM_Z);
  box(world, sLen, .04, 1, '#c9b07a', POND.x + POND.rx - .4 + sLen / 2, .015, STREAM_Z);
  // the hill with a Pet Farm barn and a fence round its paddock
  const hill = put(world, new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(SL.patch), HILL.x, 0, HILL.z); hill.scale.set(HILL.r, 1.3, HILL.r * .85);
  const props = []; // Pet Farm decorations, placed then merged with the rest
  // a Pet Farm decoration h tall, measured: userData.r is the circle it covers on the lawn
  const model = (type, h) => {
    let m; try { m = itemModel(type, false, true); } catch { return null; }
    const b = new THREE.Box3().setFromObject(m), s = h / Math.max(.01, b.max.y - b.min.y);
    m.scale.setScalar(s); m.userData.y0 = -b.min.y * s; m.userData.r = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) * s * .42; return m;
  };
  const place = (m, x, z, ry = 0, y = 0, k) => { m.position.set(x, y + m.userData.y0, z); m.rotation.y = ry; world.add(m); props.push(m); claim(x, z, m.userData.r, k); return m; };
  const deco = (type, x, z, h, ry = 0, y = 0) => { const m = model(type, h); return m && place(m, x, z, ry, y, type); };
  // the first clear spot beside stone i for something r wide: on side (ox, oz) first, then turned a little along the
  // path, then further out, then on the other side
  const besideStone = (i, ox, oz, r, both = true) => { const n = NODES[i];
    for (const sd of both ? [1, -1] : [1]) for (const ex of [0, .15, .3, .5, .75, 1]) for (const da of [0, .3, -.3, .6, -.6, .9, -.9]) {
      const c = Math.cos(da), sn = Math.sin(da), vx = (ox * c - oz * sn) * sd, vz = (ox * sn + oz * c) * sd, d = SR + .22 + r + ex, x = n.x + vx * d, z = n.z + vz * d;
      if (roomAt(x, z, r)) return [x, z, vx, vz]; }
    return null; };
  claim(HILL.x, HILL.z, HILL.r + .7, 'hill');
  deco('barn', HILL.x, HILL.z - .2, 2.1, .3, 1.2);
  // the paddock fence: posts with two rails between them, open at the front, never on a stone
  { const post = i => { const a = i / 18 * Math.PI * 2; return Math.abs(wrapA(a - Math.PI / 2)) < .4 ? null : [HILL.x + Math.cos(a) * (HILL.r + .5), HILL.z + Math.sin(a) * (HILL.r * .85 + .5)]; };
    const okP = q => q && NODES.every(n => Math.hypot(n.x - q[0], n.z - q[1]) > SR + .45);
    for (let i = 0; i < 18; i++) { const a = post(i), b = post((i + 1) % 18); if (!okP(a)) continue; box(world, .1, .52, .1, '#a8703e', a[0], .26, a[1]); box(world, .13, .04, .13, '#8a5a32', a[0], .53, a[1]);
      if (!okP(b)) continue; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
      for (const y of [.2, .4]) box(world, .05, .07, l, y > .3 ? '#c98a52' : '#b9794a', (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2).rotation.y = ry; } }
  deco('haybale', HILL.x - 2.2, HILL.z + 2.3, .55, .4);
  { const m = model('windmill', 2.6); if (m) { let at = [-3.5, -6.8]; for (let k = 0; k < 40 && !roomAt(at[0], at[1], m.userData.r); k++) at = [-3.5 + Math.cos(k) * k * .08, -6.8 + Math.sin(k) * k * .06]; place(m, at[0], at[1], .5, 0, 'windmill'); } }
  // the cliff on the east coast, with a lighthouse
  deco('lighthouse', 21.6, -3.4, 4.2, -.6);
  // the rocks stand fully on the lawn (Kuba's rule: island props stay inside the lawn), measured by their own size,
  // and leave the stream's mouth open for the waterfall
  { const ROCK = [SL.rock || '#958e86', '#a9a39b', '#8a837c'];
    for (let i = 0; i < 12; i++) { const a = -.8 + i * .145, rr = .55 + (i % 3) * .28, ca = Math.cos(a), sa = Math.sin(a);
      let k = .99; while (k > .8 && !inIsle(ISLE.x + ca * (ISLE.rx * k + rr * 1.1), ISLE.z + sa * (ISLE.rz * k + rr * 1.1), .985)) k -= .005;
      const x = ISLE.x + ca * ISLE.rx * k, z = ISLE.z + sa * ISLE.rz * k; if (Math.abs(z - STREAM_Z) < rr + .7) continue;
      if (pathD(x, z) < rr + .5 || stoneD(x, z) < rr + SR + .3 || taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + rr * 1.2)) continue; claim(x, z, rr * 1.2, 'rock');
      const r = put(world, new THREE.DodecahedronGeometry(rr, 0), M(ROCK[i % 3]), x, rr * .45, z); r.rotation.set(i, i * 2, 0); r.scale.y = .85;
      const s2 = rr * .45; put(world, new THREE.DodecahedronGeometry(s2, 0), M(ROCK[(i + 1) % 3]), x - ca * (rr + s2 * .6), s2 * .4, z - sa * (rr + s2 * .6) + (i % 2 ? .3 : -.3)).rotation.set(i * 3, i, 1);
      if (i % 2) { const m = put(world, new THREE.SphereGeometry(rr * .55, 7, 3, 0, 6.2832, 0, 1.5708), M(SL.patch), x - ca * .1, rr * .8, z); m.scale.y = .4; } } } // a cushion of moss on top
  // the beach: palms and a picnic blanket
  const palm = (x, z) => { const t = new THREE.Group(); t.position.set(x, 0, z); const tr = cyl(t, .1, .16, 1.8, '#c98a52', 0, .9, 0, 6); tr.rotation.z = .12;
    for (let k = 0; k < 5; k++) { const lf = box(t, 1.1, .06, .32, '#55b04a', Math.cos(k * 1.26) * .45, 1.78, Math.sin(k * 1.26) * .45); lf.rotation.y = -k * 1.26; lf.rotation.z = -.3; } world.add(t); };
  for (const [x, z] of [[-8.5, -13.6], [-5.5, -14.5], [3.8, -14.6], [8.8, -13.2], [6.2, -15]]) palm(x, z);
  // little islets floating offshore
  for (let i = 0; i < 9; i++) { const a = i * .72 + .3, r = 1.45 + (i % 3) * .2, x = ISLE.x + Math.cos(a) * ISLE.rx * r, z = ISLE.z + Math.sin(a) * ISLE.rz * r, y = -2 - (i % 4) * 1.2;
    cyl(world, 1.4 + (i % 2), 1.1 + (i % 2), .5, SL.grass, x, y, z, 9); put(world, new THREE.ConeGeometry(1.1 + (i % 2), 1.8, 7), M(SL.rock || '#857a72'), x, y - 1.15, z).rotation.x = Math.PI;
    const t = new THREE.Group(); ({ spring: SP.blossom, autumn: SP.autumntree, halloween: SP.autumntree }[season] || PROPS.tree)(t, 1.1); t.position.set(x, y + .25, z); world.add(t); }

  // ---------- the trail: stones, the dirt between them, bridges and signposts ----------
  const P = NODES.map(n => new THREE.Vector3(n.x, SY, n.z)), START = new THREE.Vector3();
  const nodeP = i => (i < 0 ? START : P[i]);
  const DIRT = '#d9b77c', DIRT_EDGE = '#a9814f'; 
  const icons = new THREE.Group(); scene.add(icons); let iconYaw = 99, iconCz = 99; const iconAt = new Map(), upV = new THREE.Vector3();
  const ICON_GEO = new THREE.PlaneGeometry(SR * 1.75, SR * 1.75), iconMats = new Map();
  const iconMat = kind => { if (!iconMats.has(kind)) iconMats.set(kind, new THREE.MeshStandardMaterial({ map: stoneIcon(kind), transparent: true, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); return iconMats.get(kind); };
  // how far a bridge runs either side of where the path crosses the stream (at d along a path l long): the stream's banks, but never onto a stone
  const span = (d, l) => [Math.max(-.75, -(d - SR - .16)), Math.min(.75, l - d - SR - .16)];
  // a plank boardwalk from stone to stone across the beach: two runners and planks across them
  const boardwalk = (x, z, len, a) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; world.add(g);
    for (const sx of [-.24, .24]) box(g, .07, .05, len, '#8a5a32', sx, GY.sand + .025, 0);
    const np = Math.max(1, Math.round(len / .22)); for (let k = 0; k < np; k++) box(g, .62, .035, len / np - .04, k % 2 ? '#c98a52' : '#d49a62', 0, GY.sand + .067, -len / 2 + (k + .5) * len / np); };
  NODES.forEach((n, i) => {
    const kind = n.kind, top = STONE[kind] || '#ffd36b';
    const g = new THREE.Group(); g.position.set(n.x, 0, n.z); g.rotation.y = i * .7; world.add(g);
    // a chunky grey base, a bright cream lip and the coloured top, so every stone you can stand on pops off the lawn
    cyl(g, SR + .1, SR + .2, .16, '#8d867e', 0, .06, 0, 9);
    cyl(g, SR + .1, SR + .1, .05, '#fff6e2', 0, .135, 0, 9);
    cyl(g, SR, SR + .03, .08, top, 0, .14, 0, 9);
    // the kind's icon on top, the right way up for the camera (it is not part of the merged island: it has a picture)
    if (STONE[kind]) { const ic = new THREE.Mesh(ICON_GEO, iconMat(kind)); ic.rotation.x = -Math.PI / 2; ic.position.set(n.x, .186, n.z); icons.add(ic); iconAt.set(i, ic); }
    // dirt dots to the next stones, and plank bridges over the stream
    for (const j of n.next) { const b = NODES[j];
      // a dirt path with a darker edge from stone to stone (cut where a bridge crosses the stream)
      { const dx = b.x - n.x, dz = b.z - n.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), cross = n.x > 3 && (n.z - STREAM_Z) * (b.z - STREAM_Z) < 0;
        const seg = (t0, t1) => { const len = (t1 - t0) * l; if (len < .05) return; const x = n.x + dx * (t0 + t1) / 2, z = n.z + dz * (t0 + t1) / 2;
          if (onSand(n.x, n.z) || onSand(b.x, b.z)) { boardwalk(x, z, len, a); return; } // on the beach a plank boardwalk (dirt would sink under the sand)
          box(world, .74, .03, len, DIRT_EDGE, x, GY.edge - .015, z).rotation.y = a; box(world, .5, .035, len, DIRT, x, GY.dirt - .0175, z).rotation.y = a; };
        const e0 = (SR + .1) / l, e1 = 1 - e0;
        if (!cross) seg(e0, e1); else { const tc = (STREAM_Z - n.z) / dz, [lo, hi] = span(tc * l, l); seg(e0, Math.max(e0, tc + lo / l)); seg(Math.min(e1, tc + hi / l), e1); } }
      if (n.x > 3 && (n.z - STREAM_Z) * (b.z - STREAM_Z) < 0) { const t = (STREAM_Z - n.z) / (b.z - n.z), x = lerp(n.x, b.x, t), l = Math.hypot(b.x - n.x, b.z - n.z), [lo, hi] = span(t * l, l), len = hi - lo, mid = (lo + hi) / 2;
        // the bridge spans the stream and stops short of the stones on either side (it used to run under them)
        const br = new THREE.Group(); br.position.set(x, 0, STREAM_Z); br.rotation.y = Math.atan2(b.x - n.x, b.z - n.z); world.add(br);
        const np = Math.max(3, Math.round(len / .28)); for (let k = 0; k < np; k++) box(br, .9, .07, len / np - .03, k % 2 ? '#b07a4a' : '#c98a52', 0, .11, mid - len / 2 + (k + .5) * len / np);
        for (const sx of [-.48, .48]) { box(br, .06, .05, len, '#8a5a32', sx, .3, mid); for (const z of [lo + .06, hi - .06]) box(br, .08, .32, .08, '#8a5a32', sx, .16, z); }
        for (const sx of [-.3, .3]) box(br, .08, .06, len, '#7a4c2a', sx, .05, mid); } }
  });
  // a Pet Farm prop beside every special stone, on the side away from the trail's middle
  const sideOf = i => { const n = NODES[i], prev = NODES.findIndex(m => m.next.includes(i)), a = NODES[prev >= 0 ? prev : i], b = NODES[n.next[0]];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; let ox = dz / l, oz = -dx / l;
    if ((n.x - ISLE.x) * ox + (n.z - ISLE.z) * oz < 0) { ox = -ox; oz = -oz; } return [ox, oz]; };
  const PROP = { stall: ['cart', 1], nest: ['nest', .8], bench: ['palbench', .8], well: ['well', 1.2], spring: ['hotspring', .6], den: ['treehouse', 1.6] };
  NODES.forEach((n, i) => { const pr = PROP[n.kind]; if (!pr) return; const [ox, oz] = sideOf(i), m = model(pr[0], pr[1]); if (!m) return;
    const at = besideStone(i, ox, oz, m.userData.r) || [n.x + ox * (SR + .3 + m.userData.r), n.z + oz * (SR + .3 + m.userData.r), ox, oz];
    place(m, at[0], at[1], Math.atan2(-at[2], -at[3]), 0, pr[0]); });
  // signposts at the forks, pointing down both ways, with a lamp post beside them (on the inner side when there is room)
  const forkPost = []; NODES.forEach((n, i) => { if (n.next.length < 2) return; const [ox, oz] = sideOf(i), at = besideStone(i, -ox, -oz, .42) || [n.x - ox * 1.05, n.z - oz * 1.05];
    claim(at[0], at[1], .42, 'signpost'); forkPost.push([i, at[0], at[1]]); const s = new THREE.Group(); s.position.set(at[0], 0, at[1]); world.add(s);
    cyl(s, .06, .07, 1.3, '#8a5a32', 0, .65, 0, 6);
    n.next.forEach((j, k) => { const b = NODES[j], a = Math.atan2(b.x - n.x, b.z - n.z), bd = box(s, .7, .2, .07, k ? '#ffc93c' : '#ffffff', Math.sin(a) * .3, 1.1 - k * .27, Math.cos(a) * .3); bd.rotation.y = a + Math.PI / 2; }); });
  // the start meadow off the trail beside the first stone: everyone waits here before their first roll (Kuba 2026-11-27)
  // big enough for six players in a row plus Tux (Kuba 2026-11-27: too small for 4 + the cat), pushed off the trail as far as it needs
  { let [ox, oz] = sideOf(0), d = MR + SR + .55;
    const fits = d => { const x = NODES[0].x + ox * d, z = NODES[0].z + oz * d; return NODES.every((n, i) => !i || Math.hypot(n.x - x, n.z - z) > MR + SR + .3) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => inIsle(x + Math.cos(k * .785) * (MR + .3), z + Math.sin(k * .785) * (MR + .3), .96)); };
    while (d < MR + 5 && !fits(d)) d += .25;
    if (!fits(d)) { ox = -ox; oz = -oz; d = MR + SR + .55; while (d < MR + 5 && !fits(d)) d += .25; if (!fits(d)) { ox = -ox; oz = -oz; d = MR + SR + .55; } }
    START.set(NODES[0].x + ox * d, SY, NODES[0].z + oz * d);
    const g = new THREE.Group(); g.position.set(START.x, 0, START.z); g.rotation.y = Math.atan2(ox, oz); world.add(g);
    cyl(g, MR + .15, MR + .25, .14, '#8d867e', 0, .06, 0, 18); cyl(g, MR + .1, MR + .1, .05, '#fff6e2', 0, .135, 0, 18); cyl(g, MR, MR + .02, .08, '#ff9fc8', 0, .14, 0, 18);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cyl(g, .07, .07, .05, k % 2 ? '#ffffff' : '#ffd36b', Math.cos(a) * (MR - .25), .2, Math.sin(a) * (MR - .25), 6); }
    // a party mat painted on it: twelve slices in two pinks round a cream middle (a thin layer just over the top)
    for (let k = 0; k < 12; k++) if (k % 2) put(g, new THREE.CylinderGeometry(MR - .5, MR - .5, .006, 4, 1, false, k / 12 * Math.PI * 2, Math.PI / 6), M('#ffb8d6'), 0, .183, 0);
    cyl(g, .95, .95, .008, '#fff1f6', 0, .184, 0, 18); // tops: slices .186, middle .188, under the blob shadows (.19)
    // an arch with a striped banner at the back (away from the camera, so it never stands in front of the line-up)
    const ag = new THREE.Group(); ag.position.set(START.x, 0, START.z - MR + .55); world.add(ag);
    for (const sx of [-1.05, 1.05]) cyl(ag, .08, .09, 1.6, '#c98a52', sx, .8, 0, 6);
    box(ag, 2.3, .34, .1, '#ff6f9a', 0, 1.55, 0); for (let k = 0; k < 5; k++) box(ag, .3, .36, .11, '#ffffff', -.8 + k * .4, 1.55, 0);
    for (const sx of [-1.05, 1.05]) put(ag, new THREE.ConeGeometry(.13, .3, 6), M('#ffd36b'), sx, 1.75, 0);
    // dirt path from the meadow to the first stone
    claim(START.x, START.z, MR + .3, 'meadow'); SEGS.push([START.x, START.z, NODES[0].x, NODES[0].z]);
    const dx = NODES[0].x - START.x, dz = NODES[0].z - START.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), e0 = MR + .2, len = l - e0 - SR - .1;
    if (len > .05) { const mx = START.x + dx / l * (e0 + len / 2), mz = START.z + dz / l * (e0 + len / 2);
      box(world, .74, .03, len, DIRT_EDGE, mx, .02, mz).rotation.y = a; box(world, .5, .035, len, DIRT, mx, .03, mz).rotation.y = a; } }
  // the lawn's flowers and season props, never on the trail or the water
  const clearOf = (x, z, r) => P.every(p => Math.hypot(p.x - x, p.z - z) > r) && pathD(x, z) > r * .55 + .15 && taken.every(t => Math.hypot(t.x - x, t.z - z) > t.r + r * .45) && Math.hypot(START.x - x, START.z - z) > r + MR + .2 && ((x - POND.x) / (POND.rx + .8)) ** 2 + ((z - POND.z) / (POND.rz + .8)) ** 2 > 1
    && Math.abs(z - STREAM_Z) > .9 + (x < POND.x ? 99 : 0) * 0 && Math.hypot((x - HILL.x) / (HILL.r + 1), (z - HILL.z) / (HILL.r + 1)) > 1 && inIsle(x, z, .9) && !(Math.abs(x) < 10 && z < -11.5) && !(x > 18 && z < 0 && z > -6);
  const notStream = (x, z) => x < POND.x + POND.rx - .5 || Math.abs(z - STREAM_Z) > .9;
  const fl = SL.petals || ['#ff8fab', '#ffffff', '#ffd84a', '#b994f0'];
  let nfl = 0; for (let i = 0; i < 800 && nfl < (few ? 60 : 140); i++) { const x = ISLE.x + (hash(i, 31) - .5) * ISLE.rx * 1.9, z = ISLE.z + (hash(i, 32) - .5) * ISLE.rz * 1.9; if (!clearOf(x, z, .9) || !notStream(x, z)) continue; nfl++;
    const h = .1 + hash(i, 33) * .08; cyl(world, .012, .012, h, '#4f9e48', x, h / 2, z, 4); // a stalk, a flat blossom and a yellow middle
    put(world, new THREE.IcosahedronGeometry(.085, 0), M(fl[i % fl.length]), x, h + .02, z).scale.y = .5; put(world, new THREE.IcosahedronGeometry(.035, 0), M('#ffd84a'), x, h + .055, z); }
  for (let i = 0; i < 14; i++) { const x = -20 + hash(i, 41) * 13, z = -9 + hash(i, 42) * 18; if (!clearOf(x, z, 1)) continue; const g = new THREE.Group(); (PROPS.shroom)(g, 1.3); g.position.set(x, 0, z); world.add(g); }
  for (let i = 0; i < 10; i++) { const x = ISLE.x + (hash(i, 51) - .5) * 40, z = ISLE.z + (hash(i, 52) - .5) * 28; if (!clearOf(x, z, 1.4) || !notStream(x, z)) continue; const g = new THREE.Group(); (PROPS.bush)(g, 1.4); g.position.set(x, 0, z); world.add(g); }
  dressUp();
  lightBulbs(world); bake(world);
  const ground = mergeStatic(world, .05); scene.add(ground);
  scene.add(...littleThings());

  // ---------- the detail pass (2026-11-30): the pond's edge, the stream's waterfall, the beach, lamps, the meadow ----------
  function dressUp() {
    const REED = ['#4f9e48', '#5fb04a', '#6dbb4f'], CAT = '#7a4c2a';
    const stoneNear = (x, z, r) => NODES.some(n => Math.hypot(n.x - x, n.z - z) < SR + r);
    // reeds and cattails in clumps round the pond, stones on its shore (open toward the stream and the meadow)
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2, x = POND.x + Math.cos(a) * (POND.rx + .1), z = POND.z + Math.sin(a) * (POND.rz + .1);
      if (Math.abs(wrapA(a)) < .45 || Math.abs(wrapA(a - Math.PI / 2)) < .6 || stoneNear(x, z, .6)) continue;
      if (i % 3 === 2) { const r = .14 + hash(i, 91) * .1; put(world, new THREE.DodecahedronGeometry(r, 0), M(i % 2 ? '#a9a39b' : '#8f8a84'), x, r * .4, z).rotation.set(i, i * 2, 0); put(world, new THREE.DodecahedronGeometry(r * .6, 0), M('#b9b4ad'), x + .2, r * .25, z + .12).rotation.set(i, 1, 2); continue; }
      for (let k = 0; k < 5; k++) { const ox = (hash(i * 7 + k, 92) - .5) * .4, oz = (hash(i * 7 + k, 93) - .5) * .3, h = .32 + hash(i * 7 + k, 94) * .3;
        const st = cyl(world, .014, .02, h, REED[k % REED.length], x + ox, h / 2, z + oz, 4); st.rotation.set((hash(k, i) - .5) * .25, 0, (hash(i, k) - .5) * .25);
        if (k % 2 === 0) cyl(world, .035, .035, .1, CAT, x + ox, h + .02, z + oz, 6); } }
    // a little jetty into the pond with a rowboat tied up beside it (on the ice in winter)
    { const g = new THREE.Group(); g.position.set(-2.1, 0, POND.z - POND.rz - .3); world.add(g);
      for (let k = 0; k < 6; k++) box(g, .7, .05, .2, k % 2 ? '#c98a52' : '#b9794a', 0, .14, .1 + k * .24);
      for (const sx of [-.3, .3]) for (const z of [.15, 1.3]) cyl(g, .045, .05, .32, '#8a5a32', sx, .07, z, 6);
      const boat = new THREE.Group(); boat.position.set(.85, GY.water, 1.25); boat.rotation.y = .35; g.add(boat);
      // a little red rowboat: hull, a pointed bow, a cream inside and a seat
      box(boat, .74, .16, .4, '#e5543b', 0, .04, 0); const bow = put(boat, new THREE.CylinderGeometry(.2, .2, .16, 3), M('#e5543b'), .37, .04, 0); bow.rotation.y = Math.PI; bow.scale.set(1.15, 1, 1);
      box(boat, .62, .02, .3, '#fff1dc', -.02, .125, 0); box(boat, .1, .04, .4, '#c98a52', .05, .14, 0); }
    // lily pads with a notch, some with a flower (summer and spring only)
    for (let i = 0; i < 9; i++) { const a = i * .83 + .4, r = .35 + (i % 3) * .2, x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r;
      const m = put(world, new THREE.CylinderGeometry(.26 + (i % 2) * .08, .26 + (i % 2) * .08, .02, 9, 1, false, .5, 5.6), M(i % 2 ? '#5fb356' : '#4f9e48'), x, GY.water + .01 + (i % 3) * .003, z); m.rotation.y = i * 1.9;
      if (i % 3 === 0) { put(world, new THREE.IcosahedronGeometry(.08, 0), M(i % 2 ? '#ffffff' : '#ffb3cf'), x, GY.water + .07, z).scale.y = .6; put(world, new THREE.IcosahedronGeometry(.03, 0), M('#ffd84a'), x, GY.water + .11, z); } }
    // the stream: stones along both banks, and a waterfall where it runs off the island's edge
    const x0 = POND.x + POND.rx - .4, x1 = ISLE.x + ISLE.rx * .99;
    for (let x = x0 + .8, i = 0; x < x1 - .6; x += .7 + hash(i, 95) * 1.1, i++) { const sd = i % 2 ? 1 : -1, z = STREAM_Z + sd * (.52 + hash(i, 96) * .1);
      if (stoneNear(x, z, .5) || NODES.some((n, j) => n.next.some(q => { const b = NODES[q]; return (n.z - STREAM_Z) * (b.z - STREAM_Z) < 0 && Math.abs(lerp(n.x, b.x, (STREAM_Z - n.z) / (b.z - n.z)) - x) < 1; }))) continue;
      const r = .1 + hash(i, 97) * .08; put(world, new THREE.DodecahedronGeometry(r, 0), M(i % 3 ? '#a9a39b' : '#8f8a84'), x, r * .4, z).rotation.set(i, i, 1); }
    { const xe = ISLE.x + ISLE.rx * Math.sqrt(Math.max(0, 1 - ((STREAM_Z - ISLE.z) / ISLE.rz) ** 2)), fall = '#7fd3f5';
      box(world, .1, 3.2, .58, fall, xe + .03, -1.55, STREAM_Z); box(world, .04, 3.2, .2, '#ffffff', xe + .09, -1.6, STREAM_Z - .08); box(world, .04, 2.4, .12, '#ffffff', xe + .09, -1.4, STREAM_Z + .16);
      for (let k = 0; k < 4; k++) put(world, new THREE.IcosahedronGeometry(.16 + k * .03, 0), M('#ffffff'), xe + .12 + (k % 2) * .1, -3.15 + (k % 2) * .1, STREAM_Z + (k - 1.5) * .2); }
    // the beach: shells and starfish, a sandcastle and driftwood, never on the boardwalk
    const onWalk = (x, z) => NODES.some(n => n.next.some(q => { const b = NODES[q]; if (!onSand(n.x, n.z) && !onSand(b.x, b.z)) return false; const dx = b.x - n.x, dz = b.z - n.z, t = Math.max(0, Math.min(1, ((x - n.x) * dx + (z - n.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - n.x - dx * t, z - n.z - dz * t) < .75; }));
    const free = (x, z, r) => onSand(x, z) && (x / 10) ** 2 + ((z + 12.6) / 3.4) ** 2 < .85 && !onWalk(x, z) && !stoneNear(x, z, r + .3);
    for (let i = 0, n = 0; i < 300 && n < 18; i++) { const x = (hash(i, 101) - .5) * 19, z = -12.6 + (hash(i, 102) - .5) * 6.4; if (!free(x, z, .2)) continue; n++;
      if (n % 3 === 0) { const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? .05 : .14, a = k / 10 * Math.PI * 2; k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(r, 0); }
        const m = put(world, new THREE.ExtrudeGeometry(st, { depth: .03, bevelEnabled: false }), M(n % 2 ? '#ff8a4a' : '#ff9fb8'), x, GY.sand + .03, z); m.rotation.set(-Math.PI / 2, 0, i); }
      else { const m = put(world, new THREE.SphereGeometry(.08, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), M(['#fff1e0', '#ffd0e4', '#ffe9b0'][n % 3]), x, GY.sand - .005, z); m.scale.set(1, .7, 1.2); m.rotation.y = i; } }
    for (let i = 0, n = 0; i < 200 && n < 2; i++) { const x = (hash(i, 111) - .5) * 15, z = -12.6 + (hash(i, 112) - .5) * 5; if (!free(x, z, 1)) continue; n++;
      const g = new THREE.Group(); g.position.set(x, GY.sand, z); g.rotation.y = i; world.add(g);
      if (n === 1) { const SC = '#e9c77e'; box(g, .5, .22, .5, SC, 0, .11, 0); for (const [cx, cz] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) { cyl(g, .09, .1, .32, SC, cx, .16, cz, 6); put(g, new THREE.ConeGeometry(.1, .14, 6), M(SC), cx, .39, cz); }
        cyl(g, .12, .14, .22, SC, 0, .33, 0, 6); cyl(g, .008, .008, .25, '#8a5a32', 0, .56, 0, 3); box(g, .12, .07, .01, '#ff6f9a', .06, .64, 0); }
      else { const lg = cyl(g, .07, .09, 1.1, '#b9a48a', 0, .07, 0, 6); lg.rotation.z = Math.PI / 2; cyl(g, .03, .04, .3, '#b9a48a', .2, .14, .1, 5).rotation.set(.9, 0, .4); } }
    // lamp posts beside every fork's signpost and by the start meadow's path: they light up the trail at night
    const lampAt = (x, z) => { if (!roomAt(x, z, .16, .05)) return false; claim(x, z, .16, 'lamp'); const g = new THREE.Group(); PROPS.lamp(g, .85); g.position.set(x, 0, z); world.add(g); return true; };
    for (const [, x, z] of forkPost) for (let k = 0; k < 12; k++) { const a = k * 2.4; if (lampAt(x + Math.cos(a) * .72, z + Math.sin(a) * .72)) break; }
    { const dx = NODES[0].x - START.x, dz = NODES[0].z - START.z, l = Math.hypot(dx, dz), m = (MR + .2 + l - SR - .1) / 2; for (const sd of [-1, 1]) lampAt(START.x + dx / l * m - dz / l * .75 * sd, START.z + dz / l * m + dx / l * .75 * sd); }
    // the start meadow: flower tubs round its back edge
    for (let k = 0; k < 7; k++) { const a = Math.PI + .5 + k * .36, x = START.x + Math.cos(a) * (MR + .55), z = START.z + Math.sin(a) * (MR + .55);
      if (stoneNear(x, z, .4) || !inIsle(x, z, .97) || ((x - POND.x) / (POND.rx + .5)) ** 2 + ((z - POND.z) / (POND.rz + .5)) ** 2 < 1) continue;
      const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); cyl(g, .2, .16, .24, '#c98a52', 0, .12, 0, 8); cyl(g, .21, .21, .04, '#a8703e', 0, .24, 0, 8);
      const f = new THREE.Group(); PROPS.flowers(f, .9, fl[k % fl.length]); f.position.y = .22; g.add(f); }
  }
  // tufts of grass over the open lawn and pebbles along the dirt path: two instanced meshes (one draw call each)
  function littleThings() {
    const out = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
    const lawnC = new THREE.Color(SL.grass), tone = (dl, ds = .05) => lawnC.clone().offsetHSL(0, ds, dl);
    const TC = [tone(-.1), tone(-.15, .08), tone(-.06, .1)];
    const tuftAt = [], peb = [];
    for (let i = 0, n = 0; i < 5000 && n < (few ? 110 : 260); i++) { const x = ISLE.x + (hash(i, 121) - .5) * ISLE.rx * 1.95, z = ISLE.z + (hash(i, 122) - .5) * ISLE.rz * 1.95;
      if (!clearOf(x, z, 1) || !notStream(x, z) || onSand(x, z)) continue; n++; const k = 1 + (i % 3);
      for (let j = 0; j < k; j++) tuftAt.push([x + (hash(i * 3 + j, 123) - .5) * .7, z + (hash(i * 3 + j, 124) - .5) * .7, hash(i * 3 + j, 125)]); }
    NODES.forEach((n, i) => { for (const j of n.next) { const b = NODES[j], dx = b.x - n.x, dz = b.z - n.z, l = Math.hypot(dx, dz); if (onSand(n.x, n.z) || onSand(b.x, b.z)) continue;
      for (let d = SR + .3; d < l - SR - .3; d += .45 + hash(i * 9 + j, 126) * .5) { if (hash(i * 31 + d * 7, 127) < .45) continue; const sd = hash(i + d, 128) < .5 ? -1 : 1, o = sd * (.46 + hash(i + d, 129) * .15);
        const x = n.x + dx / l * d - dz / l * o, z = n.z + dz / l * d + dx / l * o; if (Math.abs(z - STREAM_Z) < .7 && x > POND.x) continue; peb.push([x, z, hash(i + d, 130)]); } } });
    const inst = (geo, list, mat, fn) => { if (!list.length) return; const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((p, i) => { fn(p, i); m4.compose(pos, q, sc); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col); }); mesh.userData.noInk = true; out.push(mesh); };
    // a tuft: three blades leaning out from one spot
    const blade = new THREE.ConeGeometry(.045, .26, 3).translate(0, .13, 0), blades = [];
    for (const [x, z, r] of tuftAt) for (let k = 0; k < 3; k++) blades.push([x, z, r, k]);
    inst(blade, blades, flat('#ffffff'), ([x, z, r, k], i) => { pos.set(x + Math.cos(k * 2.1 + r * 6) * .04, 0, z + Math.sin(k * 2.1 + r * 6) * .04); q.setFromEuler(e.set(Math.cos(k * 2.1 + r * 6) * .35, r * 6, Math.sin(k * 2.1 + r * 6) * .35)); const s = .7 + r * .6 - k * .1; sc.set(s, s, s); col.copy(TC[(k + Math.floor(r * 3)) % 3]); });
    inst(new THREE.DodecahedronGeometry(.06, 0), peb, flat('#ffffff'), ([x, z, r]) => { pos.set(x, .02, z); q.setFromEuler(e.set(r * 5, r * 9, r * 3)); sc.set(1 + r * .6, .6, .8 + r * .5); col.set(['#a9a39b', '#bdb6ad', '#8f8a84'][Math.floor(r * 3)]); });
    return out;
  }

  // ---------- trees: instanced, a solid set and a see-through set ----------
  const KINDS = { spring: [SP.blossom, PROPS.tree], summer: [PROPS.tree, PROPS.pine], autumn: [SP.autumntree, PROPS.pine], halloween: [SP.autumntree, SP.spooktree] }[season] || [PROPS.tree, PROPS.pine];
  const spots = [];
  for (let i = 0; i < 1400 && spots.length < 34; i++) { const x = -21 + hash(i, 61) * 14, z = -11 + hash(i, 62) * 21; if (clearOf(x, z, 1.9) && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > 1.5)) spots.push([x, z, i]); } // the thick forest in the west
  for (let i = 0; i < 1400 && spots.length < 62; i++) { const x = ISLE.x + (hash(i, 71) - .5) * 44, z = ISLE.z + (hash(i, 72) - .5) * 31; if (x > -7 && clearOf(x, z, 2) && notStream(x, z) && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > 2.2)) spots.push([x, z, i]); }
  const trees = []; // { mesh pairs, index, x, z, faded }
  const treeSets = KINDS.map(fn => {
    const g = new THREE.Group(); fn(g, 1); bake(g);
    const geos = []; g.traverse(o => { if (o.isMesh) geos.push(o.geometry); });
    return geos;
  });
  const byKind = [[], []]; spots.forEach((s, k) => byKind[s[2] % 2].push(s));
  const fadeMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .22, depthWrite: false });
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  const treeMeshes = [];
  byKind.forEach((list, kk) => { if (!list.length) return;
    for (const geo of treeSets[kk]) {
      const solid = new THREE.InstancedMesh(geo, toonMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })), list.length);
      const ghost = new THREE.InstancedMesh(geo, fadeMat, list.length);
      list.forEach(([x, z, i], k) => { const s = 1.15 + hash(i, 81) * .45; m4.compose(v3.set(x, 0, z), q.setFromAxisAngle(sc.set(0, 1, 0), hash(i, 82) * 6.28), sc.set(s, s, s)); solid.setMatrixAt(k, m4); ghost.setMatrixAt(k, ZERO); solid.userData.m ||= []; solid.userData.m[k] = m4.clone(); });
      solid.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ghost.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(solid, ghost); treeMeshes.push({ solid, ghost, kk });
    }
    list.forEach(([x, z], k) => trees.push({ kk, k, x, z, faded: false }));
  });
  function fadeTree(t, on) {
    t.faded = on;
    for (const tm of treeMeshes) if (tm.kk === t.kk) { const m = tm.solid.userData.m[t.k]; tm.solid.setMatrixAt(t.k, on ? ZERO : m); tm.ghost.setMatrixAt(t.k, on ? m : ZERO); tm.solid.instanceMatrix.needsUpdate = tm.ghost.instanceMatrix.needsUpdate = true; }
  }

  // ---------- soft blob shadows for everything that moves ----------
  const blobGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
  const BLOBS = 64, blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ color: '#2a3a20', transparent: true, opacity: .22, depthWrite: false }), BLOBS);
  blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs);

  // ---------- whole-map outlines: a ring round every special stone, wild pet and honey pot ----------
  const ringGeo = new THREE.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2);
  const ringMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 });
  const OUTLINE = { stall: '#ffffff', nest: '#ffe9a8', bench: '#c9a8ff', well: '#7cc6ff', spring: '#9fe6f0', den: '#c9a8ff', picnic: '#ff9fc8' };
  const stoneRings = [];
  // every other stone gets a thin cream ring in the whole-map view too, so the trail reads as one line of stepping stones
  const plain = NODES.filter(n => !OUTLINE[n.kind]), plainRings = new THREE.InstancedMesh(new THREE.RingGeometry(.8, 1, 24).rotateX(-Math.PI / 2), ringMat('#fff6e2'), Math.max(1, plain.length));
  plain.forEach((n, k) => plainRings.setMatrixAt(k, new THREE.Matrix4().makeScale(SR + .3, 1, SR + .3).setPosition(n.x, SY + .02, n.z)));
  plainRings.count = plain.length; plainRings.renderOrder = 2; plainRings.frustumCulled = false; scene.add(plainRings);
  NODES.forEach((n, i) => { if (!OUTLINE[n.kind]) return; const r = new THREE.Mesh(ringGeo, ringMat(OUTLINE[n.kind])); r.position.set(n.x, SY + .02, n.z); r.scale.setScalar(SR + .5); r.renderOrder = 2; scene.add(r); stoneRings.push(r); });

  // ---------- pets ----------
  const protos = new Map();
  function petOf(sp, look, h) {
    const key = sp + '|' + (look ? JSON.stringify(look) : '') + '|' + h;
    let p = protos.get(key);
    if (!p) {
      let m; try { m = petModel(sp, 2, look || null); } catch { m = petModel('mossbun', 2); }
      const box3 = new THREE.Box3().setFromObject(m), size = box3.getSize(new THREE.Vector3()), ctr = box3.getCenter(new THREE.Vector3());
      const k = Math.min(h / size.y, h * 1.2 / Math.max(size.x, size.z)); m.userData = { ...m.userData };
      p = new THREE.Group(); m.scale.multiplyScalar(k); m.position.set(-ctr.x * k, -box3.min.y * k, -ctr.z * k); p.add(m); protos.set(key, p);
    }
    const c = p.clone(), m = c.children[0], wigs = [];
    m.traverse(o => { if (o.userData.wig) wigs.push({ o, k: o.userData.wig, r: [o.rotation.x, o.rotation.y, o.rotation.z] }); });
    m.userData.wigs = wigs;
    return c;
  }

  // ---------- players: avatar, ring, parade ----------
  let me = -1, folk = [], seatKey = '';
  function drop(f) { scene.remove(f.wrap, f.ring); disposeAvatar(f.av); f.ring.material.dispose(); for (const p of f.pets) scene.remove(p.g); }
  function setSeats(seats, mine) {
    me = mine;
    const k = seats.map(p => p.color + (p.av || []).join('')).join('|');
    if (k === seatKey) return; seatKey = k;
    for (const f of folk) drop(f); folk = [];
    seats.forEach((p, i) => {
      const wrap = new THREE.Group(); wrap.rotation.order = 'YXZ'; wrap.scale.setScalar(K);
      const av = avatar3d(p.color, p.av, { pose: 'stand', hand: false }); av.position.y = .76; wrap.add(av); scene.add(wrap);
      const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }));
      ring.renderOrder = 3; scene.add(ring);
      folk.push({ i, wrap, av, ring, node: null, q: [], hop: null, x: 0, z: 0, y: 0, ry: 0, tr: 0, ph: 0, amt: 0, steps: [], pets: [], herdKey: '', cheer: 0, sad: 0, sx: 0, sy: 0, on: false });
    });
  }
  // ---------- the line-up in the start meadow (Kuba 2026-11-27) ----------
  // During the intro everyone stands in a row facing the camera and waves, with Puff the host beside them; during the
  // roll for the first turn they stay in the row and the camera stays on them. mode: 'intro', 'order' or null.
  let lineup = null, lz = 0, hz0 = 0, host = null, pz0 = 0, pcx = 0, pcz = 0, peekS = -1, peekT = 0, holdT = 0;
  function peek(s, ms) { peekS = s; peekT = performance.now() + ms; if (s < 0) holdT = 0; } // keep the camera on someone for a moment (their die landing)
  const LSP = .9;
  function lineSpot(i) { const n = folk.length, x0 = START.x - n * LSP / 2 - .2; return [x0 + i * LSP, START.z + .1]; }
  const hostSpot = () => [START.x - folk.length * LSP / 2 - .2 + folk.length * LSP + .25 + (lineup === 'show' ? .55 : 0), START.z];
  // ---------- the Pet Show at the end (Kuba 2026-11-27: "Pet Show podium") ----------
  // everyone pops back to the meadow; ribbon winners step forward; then a 1-2-3 podium (place per seat, 1 = first)
  let stepped = new Set(), podium = null, podBlocks = null;
  const POD_X = [0, -.82, .82], POD_Y = [.46, .3, .16];
  function showSpot(i) {
    if (podium) { const order = folk.map(f => f.i).sort((a, b) => podium[a] - podium[b] || a - b), r = order.indexOf(i);
      if (r < 3) return [START.x + POD_X[r], START.z + .35, POD_Y[r]];
      const back = order.length - 3, k = r - 3; return [START.x + (k - (back - 1) / 2) * .7, START.z - .45, 0]; }
    const [x, z] = lineSpot(i); return [x, z + (stepped.has(i) ? .55 : 0), 0];
  }
  function stepOut(list) { stepped = new Set(list || []); }
  function setPodium(places) {
    podium = places || null;
    if (podium && !podBlocks) {
      podBlocks = new THREE.Group(); scene.add(podBlocks);
      ['#ffd34d', '#dfe6ee', '#e9a873'].forEach((c, r) => { if (r >= folk.length) return;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(.36, .4, POD_Y[r], 8), flat(c)); m.position.set(START.x + POD_X[r], SY + POD_Y[r] / 2, START.z + .35); m.scale.y = .01; m.userData.k = r; podBlocks.add(m); shell(m, 1.06); });
    }
    if (podBlocks) podBlocks.visible = !!podium;
  }
  function setLineup(mode) {
    if (mode === 'show' && lineup !== 'show') for (const f of folk) { // a puff, and everyone is back in the meadow
      if (f.node != null && f.node >= 0) fx.puff(at(f.x, f.z, .4), { n: 10, color: ['#ffffff', '#ffd6ec'], size: .45, speed: 1.8 });
      f.q.length = 0; f.hop = null; f.node = -1; const [x, z] = showSpot(f.i); f.x = x; f.z = z + .4; f.steps.length = 0;
      fx.puff(at(f.x, f.z, .4), { n: 10, color: ['#ffffff', '#ffd6ec'], size: .45, speed: 1.8 });
    }
    lineup = mode || null;
    if (lineup && !host) { const g = petOf('tuxpurr', null, 1.15), [x, z] = hostSpot(); g.position.set(x + 2.2, SY, z); scene.add(g); host = { g, x: x + 2.2, z, seed: 7.3 }; }
  }
  // where a player stands on a stone: alone in the middle, or round the edge when others share it
  function spotOf(i, node) {
    const same = folk.filter(f => (f.q.length ? f.q[f.q.length - 1] : f.node) === node), j = same.findIndex(f => f.i === i), n = same.length, p = nodeP(node);
    if (n <= 1 || j < 0) return [p.x, p.z];
    const a = j / n * Math.PI * 2 + .6, r = node < 0 ? MR * .62 : .36; return [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
  }
  function setHerd(f, herd) {
    const k = herd.map(h => h.sp + (h.look ? JSON.stringify(h.look) : '')).join('|'); if (k === f.herdKey) return; f.herdKey = k;
    const old = f.pets; f.pets = [];
    herd.forEach((h, n) => {
      const key = h.sp + (h.look ? JSON.stringify(h.look) : '');
      const was = old.findIndex(p => p.key === key);
      if (was >= 0) { f.pets.push(old.splice(was, 1)[0]); return; }
      const g = petOf(h.sp, h.look, h.start ? .82 : .72); g.position.set(f.x, SY, f.z); scene.add(g);
      f.pets.push({ g, key, el: h.el, seed: f.i * 7 + n, born: T });
      if (folk.length && T > 1) fx.burst(new THREE.Vector3(f.x, .8, f.z), { n: few ? 8 : 16, colors: [EL_COL[h.el] || '#ffd84a', '#ffffff'], shape: HEART, speed: 2, up: 3, size: .26, life: .9 });
    });
    for (const p of old) { scene.remove(p.g); fx.puff(p.g.position.clone(), { n: 8, color: ['#ffffff'], size: .4, speed: 1.6 }); }
  }

  // ---------- wild pets and honey pots ----------
  const wild = new Map();
  function setWild(list) {
    const seen = new Set();
    for (const w of list) {
      seen.add(w.id);
      const [x, z] = wildSpot(w.pos);
      let o = wild.get(w.id);
      if (!o) {
        const g = petOf(w.sp, null, w.rare === 2 ? 1.15 : .95);
        // its stone gets a glowing ring in the pet's element colour: stop on that stone to meet it (Kuba 2026-11-27)
        const ring = new THREE.Mesh(new THREE.RingGeometry(SR - .02, SR + .2, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: EL_COL[w.el], transparent: true, opacity: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }));
        ring.renderOrder = 2; const out = new THREE.Mesh(ringGeo, ringMat(EL_COL[w.el])); out.renderOrder = 2;
        g.position.set(x, SY, z); scene.add(g, ring, out);
        o = { g, ring, out, x, z, tx: x, tz: z, w, seed: w.id }; wild.set(w.id, o);
        if (T > 1) fx.burst(new THREE.Vector3(x, .6, z), { n: few ? 6 : 12, colors: [EL_COL[w.el], '#ffffff'], shape: STAR, speed: 2, up: 3, size: .24, life: .8 });
      }
      o.w = w; o.tx = x; o.tz = z;
    }
    for (const [id, o] of wild) if (!seen.has(id)) { scene.remove(o.g, o.ring, o.out); o.ring.material.dispose(); o.out.material.dispose(); fx.puff(o.g.position.clone().setY(.5), { n: 10, color: ['#ffffff', EL_COL[o.w.el]], size: .45, speed: 2 }); wild.delete(id); }
  }
  // a wild pet waits just off its stone, on the outer side
  function wildSpot(node) { const n = NODES[node]; let [ox, oz] = sideOf(node); if (SPECIAL.has(n.kind) && n.kind !== 'picnic') { ox = -ox; oz = -oz; } return [n.x + ox * .4, n.z + oz * .4]; } // on its own stone, at the outer edge
  const honey = new Map();
  function setHoney(h) {
    const seen = new Set();
    for (const [pos, s] of Object.entries(h || {})) { const k = +pos; seen.add(k); if (honey.has(k)) continue;
      const g = new THREE.Group(); const jar = cyl(g, .16, .14, .26, '#ffb547', 0, .13, 0, 10); cyl(g, .17, .17, .06, '#fff4e2', 0, .29, 0, 10); toonify(g, .03);
      g.position.set(P[k].x + .28, SY, P[k].z - .2); scene.add(g); honey.set(k, g); }
    for (const [k, g] of honey) if (!seen.has(k)) { scene.remove(g); honey.delete(k); }
  }

  // ---------- the dice: thrown in the roller's own dice skin (dice3d.js), tumbling onto the lawn beside them ----------
  const kit = diceKit(), DS = .4, DIE_MS = 820, DIE_HOLD = 2600;
  const FACE_N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a));
  const UPV = new THREE.Vector3(0, 1, 0);
  const thrown = []; // { m, from, to, spin, q, t0, s, k, landed }
  function faceUpQ(v, yaw) { const f = Math.max(0, SIDE.indexOf(v)); return new THREE.Quaternion().setFromAxisAngle(UPV, yaw).multiply(new THREE.Quaternion().setFromUnitVectors(FACE_N[f], UPV)); }
  const dropDie = d => { scene.remove(d.m); for (const c of d.m.children) c.material.dispose(); };
  function clearDice() { for (const d of thrown) dropDie(d); thrown.length = 0; }
  function roll(s, vals) {
    const f = folk[s]; if (!f || !vals?.length) return; clearDice();
    const k = S?.seats?.[s]?.fl?.dc | 0, now = performance.now();
    // land just in front of the roller, towards the camera, side by side when there are two
    const cx = camera.position.x - f.x, cz = camera.position.z - f.z, l = Math.hypot(cx, cz) || 1, fx0 = cx / l, fz0 = cz / l;
    vals.forEach((v, j) => {
      const m = new THREE.Mesh(kit.geo(k, DS), kit.mat(k)); shell(m, 1.1); m.renderOrder = 4; scene.add(m);
      const sc = lineup ? .6 : 1; m.scale.setScalar(sc); // the line-up camera is close: smaller dice, so nobody is hidden behind one
      const off = vals.length > 1 ? (j - .5) * .62 : 0;
      const to = new THREE.Vector3(f.x + fx0 * (lineup ? .75 : 1.05) - fz0 * off, SY + DS * sc / 2, f.z + fz0 * (lineup ? .75 : 1.05) + fx0 * off);
      const from = new THREE.Vector3(f.x - fz0 * off * .4, lineup ? 1.5 : 2.4, f.z + fz0 * .1);
      m.position.copy(from);
      thrown.push({ m, from, to, spin: new THREE.Vector3(9 + Math.random() * 8, Math.random() * 6, 9 + Math.random() * 8), q: faceUpQ(v, Math.atan2(cx, cz) + (Math.random() - .5) * .5), t0: now + j * 90, s, k, sc, landed: false });
    });
  }
  function stepDice(now, blob) {
    for (let i = thrown.length - 1; i >= 0; i--) { const d = thrown[i], t = now - d.t0;
      if (t < 0) { d.m.visible = false; continue; } d.m.visible = true;
      if (t > DIE_HOLD) { const u = Math.min(1, (t - DIE_HOLD) / 220); d.m.scale.setScalar((1 - u) * (d.sc || 1)); if (u >= 1) { dropDie(d); thrown.splice(i, 1); } continue; }
      const u = Math.min(1, t / DIE_MS);
      d.m.position.lerpVectors(d.from, d.to, ease(Math.min(1, u * 1.15)));
      d.m.position.y = d.to.y + (1 - Math.min(1, u * 1.15)) * (d.from.y - d.to.y) + Math.abs(Math.sin(u * Math.PI * 2.5)) * (1 - u) * .7;
      if (u < .72) d.m.rotation.set(d.spin.x * u, d.spin.y * u, d.spin.z * u); else d.m.quaternion.slerp(d.q, Math.min(1, (u - .72) / .28 * .7 + .15));
      if (u >= 1) d.m.quaternion.copy(d.q);
      if (!d.landed && u > .55) { d.landed = true; fx.puff(d.to.clone().setY(SY + .05), { n: 3, color: [DIRT], size: .1, speed: 1, life: .35 });
        if (!few) fx.burst(d.to.clone().setY(SY + .5), { n: 8, colors: kit.sparks(d.k), shape: STAR, speed: 1.6, up: 2.4, size: .16, life: .7 }); }
      blob(d.m.position.x, d.m.position.z, .22 * (1 - Math.min(.6, (d.m.position.y - d.to.y) * .4)));
    }
  }

  // ---------- state ----------
  let S = null;
  function setState(s) {
    S = s; setSeats(s.seats, s.me);
    // players who jumped (a new state, a rejoin): note everyone's stone first, so players sharing a stone spread out round it
    const moved = s.pl.map((p, i) => { const f = folk[i]; if (!f || f.q.length || f.hop || f.node === p.pos) return false; f.node = p.pos; return true; });
    s.pl.forEach((p, i) => { const f = folk[i]; if (!f) return;
      if (moved[i]) { const [x, z] = spotOf(i, p.pos); f.x = x; f.z = z; f.steps = []; }
      setHerd(f, p.herd); });
    setWild(s.wild); setHoney(s.honey);
  }
  // walk a player along a path of stones, one hop per stone
  function walk(s, path) { const f = folk[s]; if (!f || !path?.length) return; f.q.push(...path); }

  // ---------- events ----------
  const at = (x, z, y = 0) => new THREE.Vector3(x, y, z);
  function seatAt(s) { const f = folk[s]; return f ? at(f.x, f.z, .9) : at(0, 0, 1); }
  // little acted moments for the avatars (Kuba 2026-11-27): each one blends in, holds and blends out over d seconds
  const EMOTE_S = { throw: 1.2, cheer: 1.1, win: 2.6, sad: 1.5, spin: 1.1, item: 1.1, point: .9, wave: 1.3, surprise: 1.1, slide: 1.6 };
  function emote(s, k) { const f = folk[s]; if (f && EMOTE_S[k]) f.em = { k, t: 0, d: EMOTE_S[k] }; }
  let thinker = -1;
  function setThink(s) { thinker = s ?? -1; }
  const EM_OF = { gain: 'cheer', lose: 'sad', friend: 'spin', miss: 'sad', item: 'item', win: 'win' };
  function cue(s, kind, el) {
    const f = folk[s]; if (!f) return; const p = seatAt(s);
    if (EM_OF[kind]) emote(s, EM_OF[kind]);
    if (kind === 'gain') { f.cheer = 1; fx.burst(p, { n: few ? 8 : 14, colors: ['#ffd36b', '#ffffff', '#c98a52'], shape: DOT, speed: 2.4, up: 3.4, size: .2, life: .8 }); }
    else if (kind === 'lose') { f.sad = 1; fx.puff(p, { n: 8, color: ['#9b6b4a', '#5d8a3a'], size: .35, speed: 1.6 }); }
    else if (kind === 'friend') { f.cheer = 1; fx.burst(p.setY(1.3), { n: few ? 12 : 24, colors: [EL_COL[el] || '#ffd84a', '#ffffff', '#ff9fc8'], shape: HEART, speed: 2.6, up: 4, size: .3, life: 1.1 }); }
    else if (kind === 'miss') { f.sad = 1; fx.puff(p, { n: 10, color: ['#ffffff'], size: .45, speed: 2.2 }); }
    else if (kind === 'item') fx.burst(p.setY(1.2), { n: 14, colors: ['#ffffff', '#ffd84a', '#7cc6ff'], shape: STAR, speed: 2.2, up: 3, size: .26, life: .9 });
    else if (kind === 'win') { f.cheer = 1; fx.confetti(at(f.x, f.z, 3), { n: s === me ? 70 : 34, w: 3, h: 3, s }); }
  }

  // ---------- camera ----------
  let cw = 0, ch = 0, rw = 0, rh = 0, focus = -1, mapView = false, zoom = 1, hudTop = 0, hudBottom = 0;
  const camL = new THREE.Vector3(ISLE.x, 0, ISLE.z);
  const ro = new ResizeObserver(es => { const b = es[es.length - 1].contentRect; rw = b.width; rh = b.height; }); ro.observe(canvas);
  function fit() { camera.aspect = cw / ch; camera.updateProjectionMatrix(); }

  // ---------- what a stone does, shown on the stone (Kuba 2026-11-27: every stone needs visual feedback) ----------
  const boneMat = new THREE.SpriteMaterial({ map: stoneIcon('bone'), depthWrite: false, transparent: true });
  const eggMat = flat('#fff6e2'), spikeMat = flat('#4d7a32'), fxRingGeo = new THREE.RingGeometry(.78, 1, 28).rotateX(-Math.PI / 2);
  const vec = (x, y, z) => new THREE.Vector3(x, y, z), anims = []; // { o, t, d, step(o, u) }
  const anim = (o, d, step, delay = 0) => { scene.add(o); anims.push({ o, t: -delay, d, step }); step(o, 0); o.visible = delay <= 0; };
  const headOf = s => { const f = folk[s]; return f ? vec(f.x, SY + 1.3, f.z) : null; };
  function ring(p, col, d = .7, r1 = 1.4) { const m = new THREE.Mesh(fxRingGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
    anim(m, d, (o, u) => { const k = SR * (.9 + u * r1); o.scale.set(k, 1, k); o.position.set(p.x, SY + .2, p.z); o.material.opacity = (1 - u) * .9; }); }
  function bump(node) { const ic = iconAt.get(node); if (!ic) return; anims.push({ o: null, t: 0, d: .45, step: (o, u) => { const k = 1 + Math.sin(u * Math.PI) * .3; ic.scale.set(k, k, 1); ic.position.y = .186 + Math.sin(u * Math.PI) * .05; } }); }
  // a spot just in front of the stone, on the camera's side, so the player standing on it doesn't hide the show
  const front = (p, d = .62) => { const dx = camera.position.x - p.x, dz = camera.position.z - p.z, l = Math.hypot(dx, dz) || 1; return vec(p.x + dx / l * d, p.y, p.z + dz / l * d); };
  // treats pop up out of the stone in a fan, hang for a beat, then fly to the player (gain);
  // or they jump off the player and scatter on the ground (loss)
  function bones(p, s, n, lose) {
    const head = headOf(s); if (!head) return; const q = front(p), m = Math.min(n, 8);
    for (let k = 0; k < m; k++) {
      const sp = new THREE.Sprite(boneMat), fan = (k - (m - 1) / 2) * .42, side = vec(-(q.z - p.z), 0, q.x - p.x).normalize();
      if (!lose) {
        const up = vec(q.x + side.x * fan, SY + 1.25 + (k % 2) * .18, q.z + side.z * fan), from = vec(q.x, SY + .2, q.z);
        anim(sp, 1.25, (o, u) => { let sc = .55;
          if (u < .3) { const e = ease(u / .3); o.position.copy(from).lerp(up, e); sc *= .3 + e * .7; }
          else if (u < .55) { o.position.copy(up); o.position.y += Math.sin((u - .3) * 25) * .04; }
          else { const e = ease((u - .55) / .45); o.position.copy(up).lerp(head, e); o.position.y += Math.sin(e * Math.PI) * .35; sc *= 1 - e * .7; }
          o.scale.set(sc, sc, 1); o.material.rotation = Math.sin(u * 9 + k) * .35; }, k * .08);
      } else {
        const a = k / m * 6.283 + .4, to = vec(q.x + Math.cos(a) * 1.1, SY - .1, q.z + Math.sin(a) * 1.1), mid = head.clone().lerp(to, .5).setY(head.y + .9);
        anim(sp, .95, (o, u) => { const e = ease(u); o.position.copy(head).lerp(mid, e).lerp(mid.clone().lerp(to, e), e); const sc = .5 * (u < .12 ? u / .12 : u > .8 ? (1 - u) / .2 : 1); o.scale.set(sc, sc, 1); o.material.rotation = u * 5 * (k % 2 ? 1 : -1); }, k * .06);
      }
    }
  }
  function spikes(p, miss) {
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.1, .7, 5), spikeMat), a = k / 7 * 6.283 + .3, r = SR * .8;
      anim(m, 1, (o, u) => { const up = u < .15 ? ease(u / .15) : u > .7 ? (1 - u) / .3 : 1; o.scale.set(1, Math.max(.01, up), 1); o.position.set(p.x + Math.cos(a) * r, SY + .1 + .35 * up, p.z + Math.sin(a) * r); o.rotation.set(Math.sin(a) * .45, 0, -Math.cos(a) * .45); }, k * .025); }
    if (miss) fx.burst(vec(p.x, SY + 1.1, p.z), { n: 16, colors: ['#9fd8ff', '#ffffff'], shape: STAR, speed: 1.8, up: 2.4, size: .28, life: .8 });
  }
  // an egg wobbles up out of the nest, cracks a little sparkle and hops into the player's arms
  function egg(p, s) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.26, 14, 12), eggMat); shell(m, 1.1); const head = headOf(s), q = front(p, .7);
    let sparked = false;
    anim(m, 2.1, (o, u) => {
      if (u < .3) { const v = ease(u / .3); o.position.set(q.x, SY + .25 + v * 1, q.z); o.scale.set(1, 1.3, 1).multiplyScalar(.2 + v * .8); o.rotation.z = 0; }
      else if (u < .68) { o.position.set(q.x, SY + 1.25 + Math.sin((u - .3) * 16) * .05, q.z); o.rotation.z = Math.sin((u - .3) * 45) * .3; o.scale.set(1, 1.3, 1);
        if (!sparked && u > .5) { sparked = true; fx.burst(vec(q.x, SY + 1.4, q.z), { n: 14, colors: ['#ffe27a', '#ffffff', '#9fd8ff'], shape: STAR, speed: 1.6, up: 2, size: .22, life: .8 }); } }
      else { const v = ease((u - .68) / .32); o.position.set(q.x, SY + 1.25, q.z).lerp(head || o.position, v); o.position.y += Math.sin(v * Math.PI) * .3; o.scale.set(1, 1.3, 1).multiplyScalar(1 - v * .75); o.rotation.z = 0; }
    });
    fx.burst(vec(q.x, SY + .4, q.z), { n: 12, colors: ['#fff6e2', '#b07a4a'], shape: DOT, speed: 1.4, up: 2.2, size: .18, life: .7 });
  }
  // waits till that player has hopped onto the stone (the events come in with the hop); node null = where they stand
  const fxWait = [];
  function stoneFx(node, kind, s, v = 0, then) {
    const f = folk[s]; if (f && (f.hop || f.q.length)) { fxWait.push([node, kind, s, v, then]); return; }
    then?.(); if (!kind) return; if (node == null) node = f?.node;
    const p = node != null && node >= 0 && nodeP(node); if (!p) return;
    bump(node); ring(p, STONE[kind] || STONE[kind?.replace(/0$/, '')] || '#ffffff');
    const pt = vec(p.x, SY + .4, p.z);
    if (v > 0 && (kind === 'treat' || kind === 'picnic' || kind === 'spring')) bones(p, s, v, false);
    if (kind === 'picnic') fx.burst(pt, { n: 14, colors: ['#ff7fb0', '#ffd36b', '#ffffff'], shape: HEART, speed: 1.8, up: 3, size: .22, life: .9 });
    else if (kind === 'bramble') { spikes(p, false); if (v < 0) bones(p, s, -v, true); }
    else if (kind === 'guarded') spikes(p, true);
    else if (kind === 'honey') { if (v < 0) bones(p, s, -v, true); fx.burst(pt, { n: 12, colors: ['#f2a93b', '#ffd36b'], shape: DOT, speed: 1.2, up: 1.6, size: .2, life: .8 }); }
    else if (kind === 'egg') egg(p, s);
    else if (kind === 'nest0' || kind === 'bench0') fx.puff(pt, { n: 10, color: ['#ffffff', '#d8d0c8'], size: .35, speed: 1.2 });
    else if (kind === 'spring') { for (let k = 0; k < 3; k++) anims.push({ o: null, t: -k * .25, d: .01, step: (o, u) => { if (u > 0) fx.puff(front(p, .5).setY(SY + .5), { n: 6, color: ['#ffffff', '#cdeffd'], size: .3, speed: 1.2 }); } });
      fx.burst(pt, { n: 14, colors: ['#6fe0d6', '#ffffff'], shape: DOT, speed: 1.2, up: 3.4, size: .16, life: 1 }); }
    else if (kind === 'den') { fx.burst(pt, { n: 18, colors: ['#ffd34d', '#ffffff', '#b994f0'], shape: STAR, speed: 2.2, up: 3, size: .26, life: .9 }); fx.puff(pt, { n: 10, color: ['#8d7a66', '#c9b59a'], size: .45, speed: 1.6 }); }
    else if (kind === 'well') { ring(p, '#ffe27a', 1, 2.2); fx.burst(pt, { n: 22, colors: ['#ffe27a', '#ffffff', '#5fb4ff'], shape: STAR, speed: 1.4, up: 4.5, size: .24, life: 1.2 }); }
    else if (kind === 'bench') fx.burst(pt, { n: 14, colors: ['#ff6f9a', '#ffd6ec'], shape: HEART, speed: 1.4, up: 3, size: .26, life: 1.1 });
    else if (kind === 'stall') fx.burst(pt, { n: 12, colors: ['#ffd36b', '#ff7a59', '#ffffff'], shape: DOT, speed: 1.6, up: 2.6, size: .18, life: .8 });
  }
  function stepAnims(dt) {
    for (let k = 0; k < fxWait.length; k++) { const w = fxWait[k], f = folk[w[2]]; if (!f || !(f.hop || f.q.length)) { fxWait.splice(k--, 1); stoneFx(...w); } }
    for (let k = anims.length - 1; k >= 0; k--) { const a = anims[k]; a.t += dt; if (a.t < 0) continue;
      if (a.o) a.o.visible = true; const u = Math.min(1, a.t / a.d); a.step(a.o, u);
      if (u >= 1) { if (a.o) { scene.remove(a.o); if (a.o.geometry !== fxRingGeo && !a.o.isSprite) a.o.geometry?.dispose?.(); if (a.o.material !== boneMat && a.o.material !== eggMat && a.o.material !== spikeMat) a.o.material?.dispose?.(); } anims.splice(k, 1); } }
  }
  // one pose of an emote; e: 0..1 how far it is blended in, u: 0..1 time through it. Returns extra yaw for a twirl.
  function pose(f, ud, k, e, u) {
    const arms = ud.arms || [], hd = ud.head, mix = (a, key, to) => { a.rotation[key] += (to - a.rotation[key]) * e; };
    const sgOf = a => Math.sign(a.position.x) || 1;
    if (k === 'cheer' || k === 'win') { arms.forEach((a, i) => { mix(a, 'z', sgOf(a) * (2.5 + Math.sin(T * 14 + i * Math.PI) * .28)); mix(a, 'x', -.1); });
      if (k === 'win' && f.cheer < .2) f.cheer = .9; }
    else if (k === 'sad') { arms.forEach(a => { mix(a, 'z', sgOf(a) * .08); mix(a, 'x', .35); }); if (hd) hd.rotation.x += .38 * e; }
    else if (k === 'surprise') { arms.forEach(a => { mix(a, 'z', sgOf(a) * 1.45); mix(a, 'x', -.35); }); if (hd) hd.rotation.x -= .22 * e; }
    else if (k === 'slide') { arms.forEach((a, i) => { mix(a, 'z', sgOf(a) * (1.5 + Math.sin(T * 9 + i * 2) * .25)); }); f.wrap.rotation.z = Math.sin(T * 8) * .12 * e; }
    else if (k === 'item') { const a = arms[1] || arms[0]; if (a) { mix(a, 'z', sgOf(a) * 2.95); mix(a, 'x', -.1); } }
    else if (k === 'point') { const a = arms[1] || arms[0]; if (a) { mix(a, 'x', -1.55); mix(a, 'z', sgOf(a) * .15); } if (hd) hd.rotation.x += .1 * e; }
    else if (k === 'wave') { const a = arms[f.i % 2]; if (a) { mix(a, 'z', sgOf(a) * (2.55 + Math.sin(T * 8 + f.i) * .35)); mix(a, 'x', -.15); } }
    else if (k === 'think') { const a = arms[1] || arms[0], wob = Math.sin(T * 2 + f.i) * .05; if (a) { mix(a, 'x', -2.05 + wob); mix(a, 'z', -sgOf(a) * .55); } if (hd) { hd.rotation.z += .16 * e; hd.rotation.x -= .08 * e; } }
    else if (k === 'throw') { const a = arms[1] || arms[0]; if (a) { const w = u < .25 ? u / .25 : 1; mix(a, 'x', lerp(1.1, -1.9, ease(w))); mix(a, 'z', sgOf(a) * .25); } if (hd) hd.rotation.x += (u < .25 ? .1 : -.12) * e; }
    else if (k === 'spin') { arms.forEach(a => { mix(a, 'z', sgOf(a) * 1.9); }); return ease(Math.min(1, u * 1.25)) * Math.PI * 2; }
    return 0;
  }
  // ---------- every frame ----------
  let T = 0; const T0 = performance.now() / 1000;
  const info = { tags: [], marks: [], zoom: 1, w: 0, h: 0 }, bm = new THREE.Matrix4(), pv = new THREE.Vector3();
  const proj = (x, y, z, o) => { pv.set(x, y, z).project(camera); o.x = (pv.x * .5 + .5) * cw; o.y = (-pv.y * .5 + .5) * ch; o.on = pv.z < 1 && Math.abs(pv.x) < 1.05 && Math.abs(pv.y) < 1.05; return o; };
  const loop = frameLoop(dt => {
    if (!canvas.isConnected) return;
    if (rw !== cw || rh !== ch) { cw = rw; ch = rh; if (cw && ch) { renderer.setSize(cw, ch, false); fit(); } }
    if (!cw || !ch) return;
    T = performance.now() / 1000 - T0;
    let nb = 0;
    const blob = (x, z, r) => { if (nb < BLOBS) blobs.setMatrixAt(nb++, bm.makeScale(r, 1, r).setPosition(x, SY + .01, z)); };
    // players hop from stone to stone; their pets follow their footsteps
    for (const f of folk) {
      if (!f.hop && f.q.length) { const to = f.q.shift(), [x, z] = spotOf(f.i, to); f.hop = { fx: f.x, fz: f.z, x, z, t: 0, to }; }
      if (f.hop) { const h = f.hop; h.t = Math.min(1, h.t + dt * 1000 / (HOP * .92)); const e = ease(h.t);
        f.x = lerp(h.fx, h.x, e); f.z = lerp(h.fz, h.z, e); f.y = Math.sin(h.t * Math.PI) * .45; f.tr = Math.atan2(h.x - h.fx, h.z - h.fz); f.amt = 1;
        if (h.t >= 1) { f.node = h.to; f.hop = null; f.y = 0; if (!few) fx.puff(at(f.x, f.z, .2), { n: 3, color: ['#ffffff', DIRT], size: .2, speed: .8, life: .4 }); } }
      else if (f.node == null || f.node < 0) { // in the meadow: walk to the line-up spot, or back to a meadow spot
        const [tx, tz, ty = 0] = lineup === 'show' ? showSpot(f.i) : lineup ? lineSpot(f.i) : spotOf(f.i, -1), dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
        if (d > .03) { const st = Math.min(d, dt * 2.4); f.x += dx / d * st; f.z += dz / d * st; f.tr = Math.atan2(dx, dz); f.amt += (1 - f.amt) * Math.min(1, dt * 8); }
        else { f.amt += (0 - f.amt) * Math.min(1, dt * 8); if (lineup) f.tr = Math.atan2(camera.position.x - f.x, camera.position.z - f.z); }
        f.y += (ty - f.y) * Math.min(1, dt * 6); // onto the podium
      }
      else { f.amt += (0 - f.amt) * Math.min(1, dt * 8); f.y = 0; }
      f.ry += wrapA(f.tr - f.ry) * Math.min(1, dt * 12); f.ph += dt * 12 * Math.max(f.amt, .001);
      f.cheer = Math.max(0, f.cheer - dt * 1.6); f.sad = Math.max(0, f.sad - dt * 1.2);
      f.wrap.position.set(f.x, SY + f.y + Math.abs(Math.sin(f.cheer * Math.PI * 3)) * .3 * f.cheer, f.z); f.wrap.rotation.set(f.sad * .25, f.ry, 0);
      animateAvatar(f.av, T, { seed: f.i, active: f.i === focus, hop: f.cheer });
      const ud = f.av.userData; if (f.amt > .05) { walkAvatar(f.av, f.ph, f.amt); ud.legs?.forEach(l => { l.rotation.z = 0; }); } else ud.legs?.forEach(l => { l.rotation.x = 0; l.rotation.z = 0; });
      // waving hello in the intro line-up: one arm up and swinging, each player a little out of step
      { const wave = lineup === 'intro' && f.amt < .2 && !f.hop, arm = ud.arms?.[f.i % 2];
        ud.arms?.forEach(a => { a.userData.rz0 ??= a.rotation.z; if (a !== arm || !wave) a.rotation.z = a.userData.rz0; });
        if (arm && wave) { const sg = Math.sign(arm.position.x) || 1; arm.rotation.z = sg * (2.55 + Math.sin(T * 7 + f.i * 1.7) * .32); arm.rotation.x = -.15; } }
      { let spinY = 0;
        if (f.em) { f.em.t += dt; const u = f.em.t / f.em.d; if (u >= 1) f.em = null; else spinY = pose(f, ud, f.em.k, Math.min(1, u * 5, (1 - u) * 5), u); }
        else if (f.i === thinker && !lineup && !f.hop && f.amt < .2) pose(f, ud, 'think', 1, 0);
        if (spinY) f.wrap.rotation.y = f.ry + spinY; }
      f.ring.position.set(f.x, SY + .015, f.z); f.ring.material.opacity = f.i === focus ? .95 : .55;
      blob(f.x, f.z, .38);
      const last = f.steps[f.steps.length - 1];
      if (!last || Math.hypot(last[0] - f.x, last[1] - f.z) > .08) { f.steps.push([f.x, f.z]); if (f.steps.length > 300) f.steps.shift(); }
      f.pets.forEach((p, k) => {
        const back = (k + 1) * 7, st = f.steps[Math.max(0, f.steps.length - 1 - back)] || [f.x, f.z];
        // a pet with no footsteps to follow yet stands beside its player
        let tx = f.steps.length > back ? st[0] : f.x + Math.cos(k * 1.3 + f.i) * (.55 + k * .12), tz = f.steps.length > back ? st[1] : f.z + Math.sin(k * 1.3 + f.i) * (.55 + k * .12);
        if (lineup && (f.node == null || f.node < 0)) { tx = f.x + (k - (f.pets.length - 1) / 2) * .3 + .18; tz = f.z - .45 - k * .05; } // in the line-up: just behind their player, so the dice in front stay in view
        const px = p.g.position.x, pz = p.g.position.z, kk = 1 - Math.pow(.002, dt);
        p.g.position.x = lerp(px, tx, kk); p.g.position.z = lerp(pz, tz, kk);
        const moved = Math.hypot(p.g.position.x - px, p.g.position.z - pz);
        p.g.position.y = SY + Math.abs(Math.sin(T * 9 + p.seed)) * (moved > .004 ? .14 : .02);
        if (moved > .004) p.g.rotation.y += wrapA(Math.atan2(p.g.position.x - px, p.g.position.z - pz) - p.g.rotation.y) * Math.min(1, dt * 10);
        p.g.children[0] && wiggle(p.g.children[0], T, p.seed, moved > .004 ? .6 : .2);
        blob(p.g.position.x, p.g.position.z, .26);
      });
    }
    // wild pets hop on the spot, and run when they move
    for (const o of wild.values()) {
      const d = Math.hypot(o.tx - o.x, o.tz - o.z);
      if (d > .01) { const s = Math.min(d, Math.max(dt * 7, d * dt * 3)); o.x += (o.tx - o.x) / d * s; o.z += (o.tz - o.z) / d * s; }
      o.g.position.set(o.x, SY + Math.abs(Math.sin(T * (d > .01 ? 10 : 3) + o.seed)) * (d > .01 ? .2 : .08), o.z);
      o.g.rotation.y = d > .01 ? Math.atan2(o.tx - o.x, o.tz - o.z) : Math.atan2(camera.position.x - o.x, camera.position.z - o.z) + Math.sin(T * .9 + o.seed) * .5;
      o.g.children[0] && wiggle(o.g.children[0], T, o.seed, .5);
      const sp = P[o.w.pos]; if (sp) o.ring.position.set(sp.x, SY + .012, sp.z); o.ring.material.opacity = .75 + Math.sin(T * 4 + o.seed) * .22; o.ring.scale.setScalar(1 + Math.sin(T * 4 + o.seed) * .04);
      if (sp) o.out.position.set(sp.x, SY + .014, sp.z); o.out.scale.setScalar(SR + .5 + Math.sin(T * 3 + o.seed) * .04);
      blob(o.x, o.z, .3);
    }
    // Tux the host: hops in beside the line-up, faces the camera, and bounces while talking; hops away after
    if (host) { const [hx, hz] = lineup ? hostSpot() : [START.x + 4, START.z - 2.5], dx = hx - host.x, dz = hz - host.z, d = Math.hypot(dx, dz);
      if (d > .03) { const st = Math.min(d, dt * 3); host.x += dx / d * st; host.z += dz / d * st; }
      host.g.visible = !!lineup || d > .3; const run = d > .03;
      host.g.position.set(host.x, SY + Math.abs(Math.sin(T * (run ? 9 : 3.2) + host.seed)) * (run ? .22 : .07), host.z);
      host.g.rotation.y = run ? Math.atan2(dx, dz) : Math.atan2(camera.position.x - host.x, camera.position.z - host.z) + Math.sin(T * 1.1) * .25;
      host.g.children[0] && wiggle(host.g.children[0], T, host.seed, .6);
      if (host.g.visible) blob(host.x, host.z, .4); }
    if (podBlocks?.visible) for (const m of podBlocks.children) if (m.scale) m.scale.y += (1 - m.scale.y) * Math.min(1, dt * 5);
    stepAnims(dt);
    stepDice(performance.now(), blob);
    // icons stay upright on screen: each one turns toward the camera's foot on its own (one shared turn made the "+" on
    // stones off to the side read as an "x", Kuba 2026-11-30)
    // Every ground line that looks vertical on screen runs through F, where the camera's own up axis meets the ground.
    { upV.set(0, 1, 0).applyQuaternion(camera.quaternion); const k = (camera.position.y - .19) / Math.max(.05, upV.y), cx = camera.position.x - upV.x * k, cz = camera.position.z - upV.z * k;
      if (Math.abs(cx - iconYaw) + Math.abs(cz - iconCz) > .004) { iconYaw = cx; iconCz = cz; for (const ic of icons.children) ic.rotation.z = Math.atan2(cx - ic.position.x, cz - ic.position.z); } }
    for (const a of forkArrows) { a.position.y = .55 + Math.sin(T * 4 + a.userData.k) * .09; }
    blobs.count = nb; blobs.instanceMatrix.needsUpdate = true;
    // camera: a close-up that follows the player in focus, or the whole island
    const f = focus >= 0 && !mapView && !lineup ? folk[focus] : null;
    lz += ((lineup && !mapView ? 1 : 0) - lz) * (1 - Math.pow(.02, dt));
    hz0 += ((lineup === 'intro' && host && !mapView ? 1 : 0) - hz0) * (1 - Math.pow(.05, dt)); // the intro: Tux talking on the right, the players beside him (Kuba: show the contestants)
    // the roll for the first turn: close on each roller (and hold on them while their die lands), then back to the row (Kuba 2026-11-27)
    const ps = performance.now() < peekT ? peekS : focus, pf = lineup === 'order' && !mapView && ps >= 0 ? folk[ps] : null;
    if (pf) { pcx = pf.x; pcz = pf.z; holdT = performance.now() + 1500; } // between rollers the camera stays close and glides on, it doesn't pull back to the row
    const close = lineup === 'order' && !mapView && (pf || performance.now() < holdT);
    pz0 += ((close ? 1 : 0) - pz0) * (1 - Math.pow(.006, dt));
    const lx = lerp(lerp(START.x + .35, host ? (ch > cw * 1.05 ? host.x - .35 : (lineSpot(0)[0] + host.x) / 2) : START.x, hz0), pcx + .25, pz0), lzz = lerp(lerp(START.z + .3, host ? host.z : START.z, hz0), pcz + .3, pz0);
    const tx = lineup && !mapView ? lx : f ? f.x : ISLE.x, tz = lineup && !mapView ? lzz : f ? f.z : ISLE.z - .5;
    const kk = 1 - Math.pow(pz0 > .05 ? .008 : .04, dt);
    camL.x = lerp(camL.x, tx, kk); camL.z = lerp(camL.z, tz, kk);
    zoom += ((f || (lineup && !mapView) ? 0 : 1) - zoom) * (1 - Math.pow(.03, dt));
    const port = ch > cw * 1.05, asp = cw / ch;
    // far enough back for the whole island to fit the screen under the HUD
    const vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp), tilt = 52 * Math.PI / 180;
    const farD = Math.max((ISLE.rx + .5) / Math.tan(hf / 2), (ISLE.rz * Math.sin(tilt) + 1) / Math.tan(vf / 2) + ISLE.rz * Math.cos(tilt)) * (1 + (hudTop + hudBottom) / Math.max(1, ch) * .35);
    // the line-up shot: low and close, just wide enough for the whole row and Puff
    const rowW = folk.length * LSP + 1.6, lineD = lerp(Math.max(6.5, (rowW / 2 + .6) / Math.tan(hf / 2)), port ? 6 : 6.4, hz0);
    const nearD = port ? 16 : 13, D = lerp(lerp(nearD, lerp(lineD, port ? 3.4 : 2.7, pz0), lz), farD, zoom), tiltNow = lerp(lerp(46, lerp(26, 16, hz0), lz) * Math.PI / 180, tilt, zoom);
    // the HUD at the top and the choices at the bottom: the spot in focus sits in the clear band between them
    const shiftZ = (hudBottom - hudTop) / Math.max(1, ch) * D * .5;
    camera.position.set(camL.x, Math.sin(tiltNow) * D, camL.z + shiftZ + Math.cos(tiltNow) * D);
    camera.lookAt(camL.x, lerp(lerp(.5, lerp(.75, .7, hz0) + pz0 * .05, lz), 0, zoom), camL.z + shiftZ);
    // trees between the camera and the player in focus turn see-through
    if (f && zoom < .6) { proj(f.x, .8, f.z, info); const fx0 = info.x, fy0 = info.y, cd = camera.position.distanceTo(f.wrap.position), o = {};
      for (const t of trees) { proj(t.x, 1.4, t.z, o); const dd = Math.hypot(t.x - camera.position.x, t.z - camera.position.z), hide = o.on && dd < cd && Math.abs(o.x - fx0) < Math.min(cw, ch) * .22 && o.y > fy0 - ch * .35; if (hide !== t.faded) fadeTree(t, hide); } }
    else for (const t of trees) if (t.faded) fadeTree(t, false);
    // whole-map outlines fade in as the camera pulls back
    const ro2 = Math.max(0, (zoom - .5) * 2) * .9;
    plainRings.material.opacity = ro2 * .8; plainRings.visible = ro2 > .02;
    for (const r of stoneRings) { r.material.opacity = ro2 * (.75 + Math.sin(T * 3) * .2); r.visible = ro2 > .02; }
    for (const o of wild.values()) { o.out.material.opacity = ro2; o.out.visible = ro2 > .02; }
    cloudRing.rotation.y = T * .005; fly?.(T); drift?.(T);
    fx.update(dt, camera, ch);
    renderer.render(scene, camera);
    // screen spots for the page: name tags over heads, and labels for the whole-map view
    info.zoom = zoom; info.w = cw; info.h = ch;
    folk.forEach((f2, i) => { const t = info.tags[i] ||= {}; proj(f2.x, SY + f2.y + 1.55, f2.z, t); });
    info.tags.length = folk.length;
    info.host = host && lineup ? proj(host.x, SY + 1.5, host.z, info.host || {}) : null;
    onFrame?.(info);
  }, { onSlow: () => res.lower?.() });

  // labels for the whole map: special stones and wild pets, as screen spots (the page draws them)
  function marks() {
    const out = [], o = {};
    NODES.forEach((n, i) => { if (!OUTLINE[n.kind]) return; proj(n.x, SY + .9, n.z, o); if (o.on) out.push({ k: 'stone', kind: n.kind, i, x: o.x, y: o.y }); });
    for (const w of wild.values()) { proj(w.x, SY + 1.1, w.z, o); if (o.on) out.push({ k: 'wild', w: w.w, x: o.x, y: o.y }); }
    for (const [pos] of honey) { proj(P[pos].x, SY + .7, P[pos].z, o); if (o.on) out.push({ k: 'honey', pos, x: o.x, y: o.y }); }
    return out;
  }

  // arrows on the board at a fork, one down each way (white for the first route, gold for the second, like the signposts
  // and the choice tiles), bobbing over the next stone while the walker decides
  let forkArrows = [], forkKey = '';
  const ARROW = (() => { const sh = new THREE.Shape(); sh.moveTo(0, .5); sh.lineTo(.42, 0); sh.lineTo(.17, 0); sh.lineTo(.17, -.42); sh.lineTo(-.17, -.42); sh.lineTo(-.17, 0); sh.lineTo(-.42, 0); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, .12, 0); return g; })(); // the tip points along +z, turned toward the next stone
  function setFork(at, opts) {
    const key = at == null ? '' : at + ':' + opts.join(',');
    if (key === forkKey) return; forkKey = key;
    for (const a of forkArrows) { scene.remove(a); a.material.dispose(); for (const c of a.children) c.material.dispose(); } forkArrows = [];
    if (at == null) return;
    const from = nodeP(at);
    opts.forEach((j, k) => { const to = P[j]; if (!from || !to) return;
      const m = new THREE.Mesh(ARROW, flat(k ? '#ffc93c' : '#ffffff', { emissive: k ? '#5a3d00' : '#3a3a3a' }));
      shell(m, 1.12);
      m.position.set(lerp(from.x, to.x, .62), .55, lerp(from.z, to.z, .62)); m.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); m.userData.k = k * 1.6;
      scene.add(m); forkArrows.push(m); });
  }

  return {
    setState, walk, cue, emote, setThink, peek, stepOut, setPodium, stoneFx, roll, setFork,
    rolling: () => thrown.length > 0,
    focus(s) { focus = s; },
    setLineup,
    // for the harness: anything on the lawn that overlaps the path, a stone or another prop (should stay empty)
    overlaps() {
      const out = [], free = t => !['hill', 'meadow'].includes(t.k);
      for (const t of taken) if (free(t)) { const pd = pathD(t.x, t.z) - t.r - .37, sd = stoneD(t.x, t.z) - t.r - SR - .1; if (pd < 0 || sd < 0) out.push(`${t.k} at ${t.x.toFixed(1)},${t.z.toFixed(1)} on the path (${pd.toFixed(2)}, ${sd.toFixed(2)})`); }
      taken.forEach((a, i) => taken.forEach((b, j) => { if (j > i && free(a) && free(b) && Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r) out.push(`${a.k} overlaps ${b.k} at ${a.x.toFixed(1)},${a.z.toFixed(1)}`); }));
      for (const [x, z, i] of spots) { const r = (1.15 + hash(i, 81) * .45) * .55; if (pathD(x, z) < r + .3) out.push(`tree at ${x.toFixed(1)},${z.toFixed(1)} over the path`); }
      return out;
    },
    setMap(on) { mapView = !!on; },
    mapping: () => mapView,
    zoom: () => zoom,
    marks,
    stonePx(i, y = .6) { const o = {}; const p = nodeP(i); return p ? proj(p.x, y, p.z, o) : null; },
    seatPx(s) { const f = folk[s]; if (!f) return null; return proj(f.x, 1.2, f.z, {}); },
    walking: () => folk.some(f => f.hop || f.q.length),
    setHud(topPx, bottomPx) { if ((Math.abs(topPx - hudTop) > 4 || Math.abs(bottomPx - hudBottom) > 4) && hudFitOk(canvas)) { hudTop = topPx; hudBottom = bottomPx; } },
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, fps: loop.fps?.() }),
    dispose() {
      loop.stop(); ro.disconnect(); clearDice(); if (host) scene.remove(host.g); for (const f of folk) drop(f); folk = []; fx.dispose(); kit.dispose();
      scene.traverse(o => { if (o.isMesh || o.isPoints) { o.geometry?.dispose(); for (const mt of [].concat(o.material || [])) if (!mt.userData?.shared) mt.dispose?.(); } });
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
void N;
