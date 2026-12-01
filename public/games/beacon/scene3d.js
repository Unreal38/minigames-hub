// Beacon Brawl's 3D view: the bay isle (the lamp web of glades and roads, walls of rock and hedge, tall grass, the woods), the Lookouts
// and Beacons, every hero pet, the baby-pet parades, the wild camps and the Nimbowhale, the fog of war, the aim
// markers, and all the feedback: projectiles with trails, hit sparks, melee swipes, dash trails, shockwaves, element
// eruptions, KO balloons, falling Lookouts, level-up rings and a camera that kicks when something big happens.
// The page (client.js) owns the rules, the HUD and your own walking; this file only draws.
// Cost rules: the isle, the woods and the walls are baked into a handful of meshes, the walls and grass are instanced,
// health bars are one instanced mesh, the parades and camps are merged pet models (litePet), particles go through the
// shared fx pool, and there are no shadow maps.
import * as THREE from 'three';
import { avatar3d, animateAvatar, disposeAvatar, bake } from '../../avatar3d.js';
import { skyDome, clouds, nightScene, isNight, island, flat, toonify, createFx, shaker, put, ico, PROPS, STAR, DOT, HEART, CONF, RING, mergeStatic } from '../../scenery3d.js';
import { petModel, wiggle } from '../farm/pets3d.js';
import { itemModel } from '../farm/models.js';
import { litePet } from '../plaza/scene3d.js';
import { frameLoop, autoResolution, AA, gfx } from '../../frames.js';
import { Q, mapOf, HEROES, HERO_KEYS, EL_COL, TEAM_COL, VR, sight, inIsle, mulberry, AB, abOf, HOME_R, buildOn, BUILDS, LIGHT, GRASS_K } from './rules.js';

const SPS = ['fluffcoon', 'buzzlet', 'acornip', 'mossbun', 'puddlepup', 'cindercub']; // camp + parade species, as the server numbers them
const KINDS = ['h', 'm', 't', 'B', 'c', 'w', 'd'];
const ME_COL = '#5fd35a';
const wrapA = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const ease = u => 1 - (1 - u) * (1 - u);
const PATH = '#ead39b', PATH_EDGE = '#d9bd80', SAND = '#f3e2b0', WATER = '#5cc6f0';
// The ground is flat layers stacked on the lawn (its top is at .08). Every layer has its own height here, at least a
// centimetre from the next, so no two of them ever share a plane and flicker. Values are the TOP of each layer.
const GY = { patchA: .09, patchB: .10, sand: .11, grove: .12, yard: .13, water: .125, shine: .137, tall: .194, tallIn: .197, tallTop: .1995, islet: .145, trailEdge: .15, roadEdge: .16, trail: .17, road: .18, wear: .188, home: .19, cobble: .2,
  light: .21, blob: .215, edge: .22, ring: .23, hover: .25 };
const top = y => y - .03;

// a flat strip of ground from a to b
function strip(g, ax, az, bx, bz, w, c, y) {
  const len = Math.hypot(bx - ax, bz - az), m = put(g, new THREE.BoxGeometry(w, .06, len + w * .5), flat(c), (ax + bx) / 2, y, (az + bz) / 2);
  m.rotation.y = Math.atan2(bx - ax, bz - az); return m;
}
const disc = (g, r, c, x, y, z, seg = 28) => { const m = put(g, new THREE.CylinderGeometry(r, r, .06, seg), flat(c), x, y, z); return m; };

// ---------- buildings ----------
// Kuba (2026-11-29): the map's own pieces looked weak next to the Pet Farm props. They are built like those now: a
// stone foot, plaster walls, warm wood, a roof in the team colour and a big lit lantern, all chunky enough to read from
// the match camera.
const STONE = '#b9b0a2', STONE_LT = '#d6cdbd', PLASTER = '#f6eedc', WOOD = '#8a5a3a', WOOD_LT = '#c98f58', IRON = '#3a2a20', GOLD = '#ffc93c';
const lit = c => new THREE.MeshBasicMaterial({ color: c });
function ringOf(g, r, y, c, t = .06) { const m = put(g, new THREE.TorusGeometry(r, t, 5, 18), flat(c), 0, y, 0); m.rotation.x = Math.PI / 2; return m; }
function railing(g, r, y, n, c = WOOD) { for (let i = 0; i < n; i++) { const a = i / n * 6.283; put(g, new THREE.BoxGeometry(.1, .5, .1), flat(c), Math.cos(a) * r, y + .25, Math.sin(a) * r); } ringOf(g, r, y + .5, c); }
// A Lookout: a small round watch tower with a lantern room under a team roof.
function lookoutModel(team) {
  const g = new THREE.Group(), tc = TEAM_COL[team];
  put(g, new THREE.CylinderGeometry(1.75, 1.95, .45, 12), flat(STONE), 0, .22, 0);
  put(g, new THREE.CylinderGeometry(1.5, 1.6, .25, 12), flat(STONE_LT), 0, .57, 0);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + .4; const r = put(g, new THREE.DodecahedronGeometry(.36 + (i % 2) * .12, 0), flat(i % 2 ? STONE : '#a59a8c'), Math.cos(a) * 1.9, .22, Math.sin(a) * 1.9); r.rotation.set(i, i * 2, 0); }
  put(g, new THREE.CylinderGeometry(1.0, 1.32, 3.0, 12), flat(PLASTER), 0, 2.2, 0);
  put(g, new THREE.CylinderGeometry(1.2, 1.27, .5, 12), flat(tc), 0, 1.75, 0);         // the team band
  put(g, new THREE.CylinderGeometry(1.02, 1.06, .22, 12), flat(tc), 0, 3.5, 0);
  put(g, new THREE.BoxGeometry(.62, 1.0, .16), flat(WOOD), 0, 1.2, 1.27);               // the door
  put(g, new THREE.BoxGeometry(.78, .14, .2), flat(WOOD_LT), 0, 1.76, 1.27);
  put(g, new THREE.CylinderGeometry(1.62, 1.5, .22, 12), flat(WOOD_LT), 0, 3.81, 0);    // the gallery
  put(g, new THREE.CylinderGeometry(1.5, 1.2, .3, 12), flat(WOOD), 0, 3.58, 0);
  railing(g, 1.5, 3.92, 10);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; put(g, new THREE.BoxGeometry(.12, 1.0, .12), flat(IRON), Math.cos(a) * .72, 4.42, Math.sin(a) * .72); }
  put(g, new THREE.CylinderGeometry(.9, .9, .12, 10), flat(IRON), 0, 4.96, 0);
  put(g, new THREE.ConeGeometry(1.42, 1.35, 10), flat(tc), 0, 5.68, 0);
  put(g, new THREE.CylinderGeometry(1.46, 1.46, .12, 10), flat(STONE_LT), 0, 5.04, 0);
  put(g, new THREE.SphereGeometry(.16, 8, 6), flat(GOLD), 0, 6.42, 0);
  put(g, new THREE.CylinderGeometry(.04, .04, .9, 5), flat(IRON), 0, 6.8, 0);
  put(g, new THREE.BoxGeometry(.72, .42, .05), flat(tc), .38, 7.0, 0);
  bake(g); const out = mergeStatic(g, .05);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.66, .66, .9, 10), lit('#ffe9a8')); lamp.position.y = 4.42; out.add(lamp); out.userData.lamp = lamp;
  for (const [a, y] of [[.9, 2.5], [-1.1, 2.9], [2.6, 2.3]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.3, .42, .08), lit('#ffe08a')); const r = 1.16 - (y - 2.2) * .1; w.position.set(Math.sin(a) * r, y, Math.cos(a) * r); w.rotation.y = a; out.add(w); }
  return out;
}
// The Beacon: the team's lighthouse on a rocky foot, with striped walls, lit windows, a gallery and a turning light.
function beaconModel(team) {
  const g = new THREE.Group(), tc = TEAM_COL[team];
  put(g, new THREE.CylinderGeometry(3.3, 3.8, .7, 16), flat(STONE), 0, .35, 0);
  put(g, new THREE.CylinderGeometry(2.6, 2.8, .35, 16), flat(STONE_LT), 0, .87, 0);
  for (let i = 0; i < 9; i++) { const a = i * .7 + .2, d = 3.5 + (i % 3) * .25; const r = put(g, new THREE.DodecahedronGeometry(.5 + (i % 3) * .2, 0), flat(i % 2 ? '#a59a8c' : STONE), Math.cos(a) * d, .3, Math.sin(a) * d); r.rotation.set(i * 1.3, i * 2.1, 0); }
  const R = y => 2.05 - (y - 1.05) * .115; // the tower narrows on the way up
  for (let i = 0; i < 5; i++) { const y0 = 1.05 + i * 1.3; put(g, new THREE.CylinderGeometry(R(y0 + 1.3), R(y0), 1.3, 14), flat(i % 2 ? tc : '#ffffff'), 0, y0 + .65, 0); }
  put(g, new THREE.BoxGeometry(.9, 1.4, .2), flat(WOOD), 0, 1.75, R(1.75) - .02);       // the door, under a little porch roof
  put(g, new THREE.BoxGeometry(1.25, .16, .6), flat(tc), 0, 2.55, R(2.5) + .12);
  put(g, new THREE.CylinderGeometry(1.95, 1.5, .4, 14), flat(WOOD), 0, 7.72, 0);         // the gallery
  put(g, new THREE.CylinderGeometry(2.05, 2.05, .16, 14), flat(WOOD_LT), 0, 7.98, 0);
  railing(g, 1.92, 8.06, 14, IRON);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; put(g, new THREE.BoxGeometry(.12, 1.25, .12), flat(IRON), Math.cos(a) * .98, 8.66, Math.sin(a) * .98); }
  put(g, new THREE.CylinderGeometry(1.2, 1.2, .14, 12), flat(IRON), 0, 9.32, 0);
  put(g, new THREE.CylinderGeometry(1.62, 1.62, .12, 12), flat(STONE_LT), 0, 9.42, 0);
  const cap = put(g, new THREE.ConeGeometry(1.58, 1.5, 12), flat(tc), 0, 10.2, 0);
  put(g, new THREE.SphereGeometry(.2, 8, 6), flat(GOLD), 0, 11.02, 0);
  bake(g); const out = mergeStatic(g, .06);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.92, .92, 1.2, 12), lit('#fff2b0')); glass.position.y = 8.66; out.add(glass);
  for (const [a, y] of [[.7, 3.2], [-.9, 4.5], [2.4, 5.6], [.2, 6.5], [-2.3, 3.6]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.38, .56, .1), lit('#ffe08a')); const r = R(y) + .01; w.position.set(Math.sin(a) * r, y, Math.cos(a) * r); w.rotation.y = a; out.add(w); }
  const pivot = new THREE.Group(); pivot.position.y = 8.66; out.add(pivot);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2; beam.position.x = 8; pivot.add(beam);
  out.userData = { ...out.userData, glass, pivot, beam, cap };
  return out;
}
function wardModel(team) {
  const g = new THREE.Group();
  put(g, new THREE.CylinderGeometry(.05, .07, .9, 5), flat('#5a3a24'), 0, .45, 0);
  put(g, new THREE.BoxGeometry(.3, .06, .3), flat(TEAM_COL[team]), 0, .92, 0);
  bake(g); const out = mergeStatic(g, .04);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd77a' })); bulb.position.y = 1.08; out.add(bulb); out.userData.bulb = bulb;
  return out;
}
function balloonModel(team) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 10), flat(team === 'b' ? '#6fb0ff' : '#ff8a7a')); b.scale.y = 1.15; b.position.y = 2.3; g.add(b);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.2, 4), flat('#ffffff')); s.position.y = 1.4; g.add(s);
  return toonify(g, .04);
}

// a soft round glow for hit flashes and lamps
let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); glowTex.userData = { shared: true }; return glowTex;
}

export function createScene(canvas, opts = {}) {
  const level = gfx(), few = level === 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: AA, powerPreference: 'high-performance' });
  const res = autoResolution(renderer, 1.5);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .5, 700);
  scene.add(new THREE.HemisphereLight('#ffffff', '#ffe9c9', 1.8));
  const key = new THREE.DirectionalLight('#ffffff', 1.4); key.position.set(-14, 30, 18); scene.add(key);
  skyDome(scene, '#4fa8f0', '#c9ecff'); scene.add(clouds({ near: 70, far: 24, below: -16, min: 50, max: 200 }));
  const fx = createFx(scene, { max: few ? 700 : 1400 });
  const shake = shaker();
  nightScene(scene, { wx: { size: 60 } });
  res.prep?.(scene);

  let M = null, world = null, myTeam = 'b', meId = 0, T = 0, waterM = null, foamM = null, fogMesh = null, puffMesh = null, puffs = [], fogCv = null, fogTex = null, fogA = null, fogT = 0;
  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  const P = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- the isle ----------
  function clearWorld() {
    if (!world) return; scene.remove(world); fogMats.clear();
    world.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!m.userData?.shared) m.dispose?.(); } });
    world = null;
  }
  function build(size) {
    clearWorld(); for (const e of ents.values()) dropEnt(e); ents.clear();
    M = mapOf(size); const S = M.S, f = M.f;
    world = new THREE.Group(); scene.add(world);
    const isle = island(S * 2 - 3.2, S * 2 - 3.2, { rim: 1.6, depth: 3.2, props: Math.round(S * 1.5), flowers: 120, seed: 7, size: 2.2, season: null }); // season: null = the map's own plain look all year (Kuba); a snow look comes later as a layer on top
    world.add(isle);
    const deco = new THREE.Group();
    // the bay across the middle, from the bottom-left corner to the top-right one, with sandy banks
    const e = S * .8;
    strip(deco, -e, -e, e, e, 11.5, SAND, top(GY.sand));
    // the roads between the glades (the lamp web), bridges over the bay
    for (const g of M.roads) { strip(deco, g.a.x, g.a.z, g.b.x, g.b.z, 3.6, PATH_EDGE, top(GY.roadEdge)); strip(deco, g.a.x, g.a.z, g.b.x, g.b.z, 2.9, PATH, top(GY.road)); }
    // kerb stones along the road sides, so the roads don't end in a ruler-straight line
    { const kr = mulberry(23);
      for (const g of M.roads) { const dx = g.b.x - g.a.x, dz = g.b.z - g.a.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
        for (let d = 1; d < len - 1; d += few ? 2.6 : 1.3) for (const sd of [-1, 1]) { if (kr() < .35) continue;
          const o = 1.75 + kr() * .35, x = g.a.x + ux * d - uz * o * sd, z = g.a.z + uz * d + ux * o * sd;
          if (Math.abs(x - z) < 6.5 || M.glades.some(q => Math.hypot(q.x - x, q.z - z) < q.r + .5) || M.nearLane(x, z) < 1.6) continue;
          const sz = .16 + kr() * .16, m = put(deco, new THREE.DodecahedronGeometry(sz, 0), flat(kr() < .5 ? STONE : STONE_LT), x, GY.road - .03 + sz * .25, z); m.scale.y = .55; m.rotation.y = kr() * 6; } } }
    // camp groves in the woods: a mossy floor and the two trails out to the roads
    for (const g of M.groves || []) { disc(deco, g.r + .6, '#93c873', g.x, top(GY.grove), g.z, 28);
      for (const t of g.trails) { strip(deco, g.x, g.z, t.x, t.z, 2.3, PATH_EDGE, top(GY.trailEdge)); strip(deco, g.x, g.z, t.x, t.z, 1.7, '#dcc28a', top(GY.trail)); } }
    for (const b of M.bridges) { const g = new THREE.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = -Math.PI / 4;
      for (let i = -4; i <= 4; i++) put(g, new THREE.BoxGeometry(5.6, .24, .92), flat(i % 2 ? '#c98f58' : '#d49c63'), 0, .22, i * 1.0);
      for (const x of [-2.75, 2.75]) { put(g, new THREE.BoxGeometry(.2, .2, 9), flat('#8a5a3a'), x, .8, 0); for (let i = -4; i <= 4; i += 2) put(g, new THREE.BoxGeometry(.2, .7, .2), flat('#8a5a3a'), x, .5, i); }
      deco.add(g); }
    // homes: a round pad (it heals you and lets you shop), the acorn stall, a picnic of folk cheering
    for (const tm of ['b', 'r']) { const b = M.base[tm];
      disc(deco, HOME_R, tm === 'b' ? '#cfe3f5' : '#f6d6cf', b.x, top(GY.home), b.z, 36); ringOfStones(deco, b.x, b.z, HOME_R - .55, 26, .34, GY.home + .012, 5);
      { const band = put(deco, new THREE.RingGeometry(HOME_R * .66, HOME_R * .66 + .34, 48).rotateX(-Math.PI / 2), flat(TEAM_COL[tm]), b.x, GY.cobble, b.z); band.material.transparent = true; band.material.opacity = .55; band.userData.dyn = true;
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, d = put(deco, new THREE.CircleGeometry(i % 2 ? .3 : .46, 4).rotateX(-Math.PI / 2), flat('#ffffff'), b.x + Math.cos(a) * HOME_R * .5, GY.cobble, b.z + Math.sin(a) * HOME_R * .5); d.rotation.y = -a; d.material.transparent = true; d.material.opacity = .7; d.userData.dyn = true; } }
      const st = M.stall(tm), g = new THREE.Group(); g.position.set(st.x, 0, st.z); g.rotation.y = tm === 'b' ? Math.PI * .75 : -Math.PI * .25;
      // the acorn stall: a plank counter under a striped awning in the team colour, with baskets, a barrel and a crate
      put(g, new THREE.BoxGeometry(3.0, .9, 1.3), flat(WOOD_LT), 0, .45, 0); put(g, new THREE.BoxGeometry(3.2, .12, 1.5), flat('#e2b47e'), 0, .96, 0);
      for (let i = -2; i <= 2; i++) put(g, new THREE.BoxGeometry(.06, .8, .04), flat(WOOD), i * .6, .45, .66);
      for (const x of [-1.45, 1.45]) { put(g, new THREE.BoxGeometry(.15, 2.5, .15), flat(WOOD), x, 1.25, -.6); put(g, new THREE.BoxGeometry(.12, 2.0, .12), flat(WOOD), x, 1.0, .68); }
      for (let i = 0; i < 6; i++) { const m = put(g, new THREE.BoxGeometry(.56, .1, 2.0), flat(i % 2 ? '#ffffff' : TEAM_COL[tm]), -1.4 + i * .56, 2.27, .05); m.rotation.x = .28; }
      for (let i = 0; i < 6; i++) put(g, new THREE.ConeGeometry(.28, .3, 3), flat(i % 2 ? '#ffffff' : TEAM_COL[tm]), -1.4 + i * .56, 1.86, 1.02).rotation.set(Math.PI, 0, 0);
      for (const x of [-.95, 0, .95]) { put(g, new THREE.CylinderGeometry(.32, .24, .26, 8), flat('#d9a55f'), x, 1.15, .1); for (let k = 0; k < 4; k++) ico(g, .13, k % 2 ? '#a8753e' : '#8f5f2e', x + (k % 2 - .5) * .22, 1.33 + (k > 1 ? .1 : 0), .1 + ((k >> 1) - .5) * .2); }
      put(g, new THREE.CylinderGeometry(.42, .42, .9, 9), flat(WOOD), 2.15, .45, .2); put(g, new THREE.CylinderGeometry(.44, .44, .08, 9), flat(IRON), 2.15, .7, .2); put(g, new THREE.CylinderGeometry(.44, .44, .08, 9), flat(IRON), 2.15, .22, .2);
      put(g, new THREE.BoxGeometry(.7, .6, .7), flat('#d9a55f'), -2.1, .3, .3).rotation.y = .4;
      deco.add(g); }
    // trees and rocks in the outer woods (the inner woods are walls and grass)
    const rnd = mulberry(7); let n = 0;
    for (let i = 0; i < 3000 && n < (M.wood ? 0 : 56); i++) {
      const x = (rnd() * 2 - 1) * (S - 2.5), z = (rnd() * 2 - 1) * (S - 2.5);
      if (!inIsle(M, x, z) || Math.abs(x - z) < 10 || M.nearLane(x, z) < 4.8) continue;
      if (Math.hypot(x - M.base.b.x, z - M.base.b.z) < 12 || Math.hypot(x - M.base.r.x, z - M.base.r.z) < 12) continue;
      if (M.camps.some(c => Math.hypot(c.x - x, c.z - z) < 5.5) || M.wallPts.some(([wx, wz]) => Math.hypot(wx - x, wz - z) < 2.4) || M.grass.some(g => Math.abs(g.x - x) < g.w / 2 + 1 && Math.abs(g.z - z) < g.d / 2 + 1)) continue;
      if (M.paths.some(p => p.some(([px, pz]) => Math.hypot(px - x, pz - z) < 2.5)) || M.glades.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 2.5)) continue;
      const g = new THREE.Group(), k = rnd(); (k < .45 ? PROPS.tree : k < .75 ? PROPS.pine : k < .9 ? PROPS.bush : PROPS.rock)(g, 2.2 + rnd() * 1.1); g.position.set(x, 0, z); g.rotation.y = rnd() * 6.28; deco.add(g); n++;
    }
    // grass floor under the tall grass
    groundDetail(deco, isle);
    bake(deco); deco.traverse(m => { if (m.isMesh) m.userData.noInk = true; }); world.add(deco);
    // the bay's water, a little lit so it reads at night too
    waterM = new THREE.MeshBasicMaterial({ color: WATER, transparent: true, opacity: .92 });
    const wl = Math.hypot(e * 2, e * 2), water = new THREE.Mesh(new THREE.BoxGeometry(8, .06, wl), waterM); water.position.set(0, top(GY.water), 0); water.userData.noFog = true; water.rotation.y = Math.atan2(2 * e, 2 * e); world.add(water);
    const shineM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .25, depthWrite: false });
    // a line of foam where the water meets the sand
    foamM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false });
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, wl).rotateX(-Math.PI / 2), foamM); m.position.set(sd * 3.86 * Math.SQRT1_2, GY.shine, -sd * 3.86 * Math.SQRT1_2); m.rotation.y = water.rotation.y; m.userData.noFog = true; world.add(m); }
    for (let i = 0; i < 18; i++) { const u = (i + .5) / 18 * 2 - 1, m = new THREE.Mesh(new THREE.PlaneGeometry(.9 + (i % 3) * .4, .14), shineM); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; m.position.set(u * e + ((i * 37) % 5 - 2) * .6, GY.shine, u * e - ((i * 37) % 5 - 2) * .6); m.userData.shine = i; world.add(m); }
    buildWalls(); buildWoods(); buildGrass(); buildFog(); buildGlades();
    // the folk at home, cheering their team on
    placeFolk();
    fogify(world);
    lastCam = null;
  }
  // flat stepping stones in a ring (round lamps, round the home pads)
  function ringOfStones(g, x, z, r, n, size, y, seed) {
    const rnd = mulberry(seed * 13 + 5);
    for (let i = 0; i < n; i++) { const a = (i + rnd() * .35) / n * 6.283, s = size * (.8 + rnd() * .45), m = put(g, new THREE.CylinderGeometry(s, s * 1.06, .05, 6), flat(i % 3 ? STONE_LT : STONE), x + Math.cos(a) * r, y - .025 + (i % 2) * .007, z + Math.sin(a) * r); m.rotation.y = rnd() * 3; m.scale.set(1, 1, .75 + rnd() * .3); }
  }
  // Ground detail: soft patches of lighter and darker lawn, worn spots on the roads, lily pads on the bay (all baked into
  // the ground), and pebbles, grass tufts and bank stones as three instanced meshes. Colours come from the lawn itself, so
  // the detail follows the season's isle.
  let detail = [];
  function groundDetail(deco, isle) {
    const rnd = mulberry(31), lawnC = new THREE.Color('#8fd06a'); let found = false;
    isle.traverse(m => { if (!found && m.isMesh && m.geometry.type === 'ExtrudeGeometry') { lawnC.copy(m.material.color); found = true; } });
    const hex = (dh, ds, dl) => '#' + lawnC.clone().offsetHSL(dh, ds, dl).getHexString(), snow = lawnC.getHSL({}).l > .86;
    const cA = hex(0, .02, snow ? -.035 : .035), cB = hex(.01, .03, snow ? -.07 : -.045), tuftC = [hex(0, .06, snow ? -.1 : -.1), hex(.02, .05, snow ? -.14 : -.16), hex(-.02, .08, snow ? -.06 : -.05)];
    const S = M.S, segD = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
    const trailD = (x, z) => { let b = 1e9; for (const g of M.groves || []) for (const t of g.trails) b = Math.min(b, segD(x, z, g, t)); return b; };
    const wood = new Set((M.wood || []).map(([x, z]) => Math.floor(x) + ',' + Math.floor(z))), inWood = (x, z) => wood.has(Math.floor(x) + ',' + Math.floor(z));
    const bay = (x, z) => Math.abs(x - z) * .7071, homeD = (x, z) => Math.min(Math.hypot(x - M.base.b.x, z - M.base.b.z), Math.hypot(x - M.base.r.x, z - M.base.r.z));
    const bridgeD = (x, z) => { let b = 1e9; for (const q of M.bridges) b = Math.min(b, Math.hypot(x - q.x, z - q.z)); return b; };
    const built = (x, z, r) => (M.builds || []).some(b => Math.hypot(b.x - x, b.z - z) < r) || (M.groves || []).some(g => Math.hypot(g.x - x, g.z - z) < g.r + .9 + r * .2) || M.grass.some(g => Math.abs(g.x - x) < g.w / 2 + .4 && Math.abs(g.z - z) < g.d / 2 + .4);
    const open = (x, z, road) => inIsle(M, x, z) && Math.max(Math.abs(x), Math.abs(z)) < S - 2.2 && bay(x, z) > 6.4 && M.nearLane(x, z) > road && trailD(x, z) > 1.5 && homeD(x, z) > HOME_R + .6;
    // lawn patches: two tones on two heights, so overlapping ones never share a plane
    for (let i = 0, n = 0; i < 4000 && n < 150; i++) { const x = (rnd() * 2 - 1) * S, z = (rnd() * 2 - 1) * S, r = 1.3 + rnd() * 2.2;
      if (!open(x, z, 2 + r) || built(x, z, r + 2.4) || inWood(x, z)) continue;
      const dark = n % 2, m = put(deco, new THREE.CylinderGeometry(r, r, .02, 7 + (n % 3)), flat(dark ? cB : cA), x, (dark ? GY.patchB : GY.patchA) - .01, z); m.rotation.y = rnd() * 3; m.scale.set(1, 1, .55 + rnd() * .4); n++; }
    // the roads: worn spots, then pebbles and tufts along their edges
    const peb = [], tuft = [];
    for (const g of M.roads) { const dx = g.b.x - g.a.x, dz = g.b.z - g.a.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
      for (let d = 1.5 + rnd() * 2; d < len - 1.5; d += 3 + rnd() * 3.5) { const o = (rnd() - .5) * 1.1, x = g.a.x + ux * d - uz * o, z = g.a.z + uz * d + ux * o;
        if (homeD(x, z) < HOME_R + 1.2 || bridgeD(x, z) < 6.5 || M.glades.some(q => Math.hypot(q.x - x, q.z - z) < 2.9)) continue;
        const m = put(deco, new THREE.CylinderGeometry(.5 + rnd() * .35, .5, .016, 7), flat(rnd() < .5 ? '#f3e2b4' : '#dfc68d'), x, GY.wear - .008, z); m.rotation.y = Math.atan2(ux, uz) + (rnd() - .5); m.scale.set(.6 + rnd() * .3, 1, 1.2 + rnd() * .6); }
      for (let d = .6; d < len - .6; d += .75 + rnd() * 1.1) for (const sd of [-1, 1]) { if (rnd() < .3) continue; const o = sd * (1.85 + rnd() * .55), x = g.a.x + ux * d - uz * o, z = g.a.z + uz * d + ux * o;
        if (M.nearLane(x, z) < 1.75 || bay(x, z) < 6 || homeD(x, z) < HOME_R + .4 || !inIsle(M, x, z)) continue;
        (rnd() < .42 ? peb : tuft).push([x, z, rnd()]); } }
    // tufts over the open lawn, in loose clumps
    for (let i = 0, n = 0; i < 9000 && n < (few ? 220 : 520); i++) { const x = (rnd() * 2 - 1) * S, z = (rnd() * 2 - 1) * S;
      if (!open(x, z, 2.1) || built(x, z, 2.6) || inWood(x, z)) continue; const k = 1 + Math.floor(rnd() * 3);
      for (let j = 0; j < k; j++) tuft.push([x + (rnd() - .5) * 1.2, z + (rnd() - .5) * 1.2, rnd()]); n++; }
    // the bay: stones on the banks, lily pads on the water
    const e = S * .8, bank = [];
    for (let u = -e + 2; u < e - 2; u += .9 + rnd() * 1.6) { const sd = rnd() < .5 ? -1 : 1, o = sd * (4.25 + rnd() * 1.2) * .7071, x = u + o, z = u - o; if (bridgeD(x, z) < 5.2 || !inIsle(M, x, z)) continue; bank.push([x, z, rnd()]); }
    for (let u = -e + 3; u < e - 3; u += 2.2 + rnd() * 3) { const o = (rnd() - .5) * 5.6 * .7071, x = u + o, z = u - o; if (bridgeD(x, z) < 5.8 || !inIsle(M, x, z)) continue;
      const r = .34 + rnd() * .22, m = put(deco, new THREE.CylinderGeometry(r, r, .03, 9, 1, false, .5, 5.6), flat(rnd() < .5 ? '#5fb356' : '#4f9e48'), x, GY.water + .012, z); m.rotation.y = rnd() * 6.28;
      if (rnd() < .4) ico(deco, .11, rnd() < .5 ? '#ffb3cf' : '#ffffff', x, GY.water + .09, z); }
    // a lamp that stands in the bay gets a sandbank under it, so its glade is not painted on the water
    M.glades.forEach(g => { if (g.k !== 'home' && bay(g.x, g.z) < 5.5) disc(deco, g.r + 1.1, SAND, g.x, GY.islet - .03, g.z, 30); });
    // three instanced meshes carry the small stuff
    for (const m of detail) m.geometry.dispose(); detail = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
    const inst = (geo, list, fn) => { if (!list.length) return; const mesh = new THREE.InstancedMesh(geo, flat('#ffffff'), list.length); list.forEach((p, i) => { fn(p, i); m4.compose(pos, q, sc); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col); });
      mesh.userData.noInk = true; mesh.frustumCulled = false; world.add(mesh); detail.push(mesh); };
    const stoneCols = ['#b9ada0', '#a59a8c', '#cdc3b6', '#948a7e'];
    inst(new THREE.DodecahedronGeometry(1, 0), peb, ([x, z, r]) => { const s = .13 + r * .17; eu.set(r * 5, r * 9, r * 3); q.setFromEuler(eu); sc.set(s, s * .62, s * (.8 + r * .4)); pos.set(x, .08 + s * .3, z); col.set(stoneCols[(r * 97 | 0) % 4]); });
    inst(new THREE.DodecahedronGeometry(1, 0), bank, ([x, z, r]) => { const s = .22 + r * .3; eu.set(r * 4, r * 7, r * 2); q.setFromEuler(eu); sc.set(s, s * .6, s * (.8 + r * .5)); pos.set(x, GY.sand + s * .28, z); col.set(stoneCols[(r * 53 | 0) % 4]); });
    const blade = (rz, ry, h) => new THREE.ConeGeometry(.075, h, 3).translate(0, h / 2, 0).rotateZ(rz).rotateY(ry);
    inst(mergeGeo([[blade(0, 0, .5)], [blade(.42, .6, .4)], [blade(-.4, 2.4, .42)], [blade(.3, 4.2, .34)]]), tuft, ([x, z, r]) => { const s = 1 + r * .8; eu.set(0, r * 6.28, 0); q.setFromEuler(eu); sc.set(s, s * (.8 + ((r * 31) % 1) * .5), s); pos.set(x, .07, z); col.set(tuftC[(r * 61 | 0) % 3]); });
  }
  // The pillars round the Heart are a ring of standing stones: tall leaning menhirs, each a little different, with a mossy
  // cap and a carved band that glows in the colour of whoever holds the Heart.
  let runes = [];
  function buildStones() {
    const rnd = mulberry(19), runeMat = new THREE.MeshBasicMaterial({ color: NEUTRAL }); runes = [];
    M.wallPts.forEach(([x, z], i) => { const g = new THREE.Group(), h = 3.3 + rnd() * 1.5, r0 = .98, r1 = .56 + rnd() * .1, shaft = new THREE.Group();
      put(g, new THREE.CylinderGeometry(1.2, 1.36, .34, 7), flat('#8f8578'), 0, .17, 0).rotation.y = rnd() * 3;
      for (let k = 0; k < 3; k++) { const a = rnd() * 6.28, m = put(g, new THREE.DodecahedronGeometry(.3 + rnd() * .16, 0), flat(k % 2 ? '#b9b0a2' : '#a59a8c'), Math.cos(a) * 1.25, .2, Math.sin(a) * 1.25); m.rotation.set(rnd() * 3, rnd() * 3, 0); m.scale.y = .7; }
      put(shaft, new THREE.CylinderGeometry(r1, r0, h, 6), flat(i % 2 ? '#a59a8c' : '#9b9084'), 0, h / 2, 0);
      const top = put(shaft, new THREE.CylinderGeometry(r1 * .5, r1 * 1.02, .5, 6), flat('#b9b0a2'), 0, h + .22, 0); top.rotation.z = .16;
      const moss = put(shaft, new THREE.IcosahedronGeometry(r1 * .78, 0), flat('#6fae52'), -.1, h + .36, .05); moss.scale.y = .42;
      put(shaft, new THREE.IcosahedronGeometry(.3, 0), flat('#5f9c48'), r0 * .8, .5, .3).scale.y = .5;
      // chips knocked out of the stone, so no two look alike
      for (let k = 0; k < 2; k++) { const y = h * (.25 + rnd() * .55), a = rnd() * 6.28, rr = r0 + (r1 - r0) * y / h; put(shaft, new THREE.BoxGeometry(.34, .5, .2), flat('#857a6e'), Math.cos(a) * rr * .86, y, Math.sin(a) * rr * .86).rotation.y = -a + 1.57; }
      shaft.position.y = .3; shaft.rotation.set((rnd() - .5) * .16, rnd() * 6.28, (rnd() - .5) * .16); g.add(shaft);
      bake(g);
      const yb = h * .58, rb = r0 + (r1 - r0) * yb / h, rune = new THREE.Mesh(new THREE.CylinderGeometry(rb + .035, rb + .06, .2, 6, 1, true), runeMat); rune.position.set(0, yb, 0);
      const holder = new THREE.Group(); holder.position.copy(shaft.position); holder.rotation.copy(shaft.rotation); holder.add(rune); g.add(holder); runes.push(rune);
      g.position.set(x, 0, z); world.add(g); });
  }
  function buildWalls() {
    if (M.wood?.length) { buildStones(); return; }
    const n = M.wallPts.length, rnd = mulberry(11), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), m4 = new THREE.Matrix4(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    const rockG = new THREE.DodecahedronGeometry(1.05, 0), hedgeG = new THREE.DodecahedronGeometry(1.05, 0);
    const ink = new THREE.MeshBasicMaterial({ color: '#3a2620', side: THREE.BackSide });
    const rockM = new THREE.InstancedMesh(rockG, flat('#ffffff'), n), hedgeM = new THREE.InstancedMesh(hedgeG, flat('#ffffff'), n);
    const rockI = new THREE.InstancedMesh(rockG, ink, n), hedgeI = new THREE.InstancedMesh(hedgeG, ink, n);
    M.wallPts.forEach(([x, z], i) => {
      const ry = rnd() * 6.28, h = .8 + rnd() * .35; q.setFromAxisAngle(up, ry);
      sc.set(1, h, 1); pos.set(x, .55 * h, z); m4.compose(pos, q, sc); rockM.setMatrixAt(i, m4); sc.set(1.07, h * 1.07, 1.07); m4.compose(pos, q, sc); rockI.setMatrixAt(i, m4);
      // a few smaller stones leaning on the boulder (the old green ball on top read as a tree stump)
      const hh = .34 + rnd() * .14, an = rnd() * 6.28; sc.set(hh, hh, hh); pos.set(x + Math.cos(an) * .95, .3 * hh + .12, z + Math.sin(an) * .95); q.setFromAxisAngle(up, -ry); m4.compose(pos, q, sc); hedgeM.setMatrixAt(i, m4);
      sc.multiplyScalar(1.1); m4.compose(pos, q, sc); hedgeI.setMatrixAt(i, m4);
      rockM.setColorAt(i, col.set(rnd() < .5 ? '#a59a8c' : '#958a7c')); hedgeM.setColorAt(i, col.set(rnd() < .5 ? '#b9b0a2' : '#8f8578'));
    });
    world.add(rockM, hedgeM, rockI, hedgeI);
  }
  // the thick woods (3v3): the site's own tree, pine and bush props (Kuba: re-use the prop models we have), each baked to
  // one mesh and instanced on every other 1 m wood cell, with an ink shell: 6 draw calls for the whole forest
  function buildWoods() {
    if (!M.wood?.length) return;
    // Every tree spot on the edge of the woods gets a plant of its own (a low bush or a small tree, standing exactly on
    // its spot), so the wall you can't walk through is the wall you see; inside, every other spot is enough.
    const has = new Set(M.wood.map(([x, z]) => x + ',' + z)), rnd = mulberry(23);
    const isEdge = ([x, z]) => !has.has((x + 1) + ',' + z) || !has.has((x - 1) + ',' + z) || !has.has(x + ',' + (z + 1)) || !has.has(x + ',' + (z - 1));
    const kinds = { tree: [], pine: [], bush: [] };
    for (const p of M.wood) { const e = isEdge(p); if (!e && (Math.floor(p[0]) + Math.floor(p[1])) % 2) continue; const r = rnd();
      (e ? (r < .5 ? kinds.bush : r < .75 ? kinds.tree : kinds.pine) : r < .6 ? kinds.tree : kinds.pine).push([p[0], p[1], e]); }
    const ink = new THREE.MeshBasicMaterial({ color: '#21341f', side: THREE.BackSide });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    const size = { tree: [1.45, .45], pine: [1.4, .45], bush: [2.1, .6] };
    for (const k in kinds) { const list = kinds[k]; if (!list.length) continue;
      const proto = new THREE.Group(); PROPS[k](proto, 1); bake(proto); const mesh = proto.children.find(c => c.isMesh); if (!mesh) continue;
      const body = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length), line = new THREE.InstancedMesh(mesh.geometry, ink, list.length);
      list.forEach(([x, z, e], i) => { const s1 = (size[k][0] + rnd() * size[k][1]) * (e ? (k === 'bush' ? .8 : .72) : 1), j = e ? 0 : .6; q.setFromAxisAngle(up, rnd() * 6.28);
        pos.set(x + (rnd() - .5) * j, 0, z + (rnd() - .5) * j); sc.set(s1, s1 * (.9 + rnd() * .25), s1); m4.compose(pos, q, sc); body.setMatrixAt(i, m4);
        sc.multiplyScalar(1.05); m4.compose(pos, q, sc); line.setMatrixAt(i, m4); const v = .86 + rnd() * .2; body.setColorAt(i, col.setRGB(v, v * (.97 + rnd() * .06), v)); });
      world.add(body, line); }
  }
  let grassMesh = null, grassBase = [];
  // Tall grass (Kuba: the square floor under it looked wrong): each patch is an uneven rounded blob of darker turf with a
  // lighter heart, blades tall in the middle and short at the rim, and a few stray tufts just outside. The blob follows the
  // same ellipse the rules hide you in (inGrass), so what you see is where you are hidden.
  function buildGrass() {
    const rnd = mulberry(5), dens = few ? 5 : 11, spots = [];
    const blob = (g, k, wob, y, colr, op) => { const n = 14, pts = [], R = Math.sqrt(GRASS_K) * k, ph = rnd() * 6.28;
      for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = R * (1 + Math.sin(a * 2 + ph) * wob + (rnd() - .5) * wob * 1.6); pts.push([Math.cos(a) * g.w / 2 * r, Math.sin(a) * g.d / 2 * r]); }
      const sh = new THREE.Shape(), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], m0 = mid(pts[n - 1], pts[0]); sh.moveTo(m0[0], m0[1]);
      for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); sh.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(sh, 5).rotateX(Math.PI / 2), flat(colr)); mesh.material.side = THREE.DoubleSide; mesh.material.transparent = true; mesh.material.opacity = op; mesh.material.depthWrite = false; mesh.renderOrder = 1; mesh.position.set(g.x, y, g.z); world.add(mesh); };
    for (const g of M.grass) {
      blob(g, 1.2, .1, GY.tall, '#4a9a40', .32); blob(g, .98, .09, GY.tallIn, '#3f8a38', .5); blob(g, .62, .13, GY.tallTop, '#4f9f43', .6); // three see-through rings: the road shades into the patch instead of stopping at an edge
      const nb = Math.round(g.w * g.d * dens);
      for (let i = 0; i < nb; i++) { const a = rnd() * 6.28, u = Math.sqrt(rnd()), R = Math.sqrt(GRASS_K) * .97 * u; spots.push([g.x + Math.cos(a) * g.w / 2 * R, g.z + Math.sin(a) * g.d / 2 * R, (1.75 - u * u * .85) * (.8 + rnd() * .4)]); }
      for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, R = Math.sqrt(GRASS_K) * (1.08 + rnd() * .22); spots.push([g.x + Math.cos(a) * g.w / 2 * R, g.z + Math.sin(a) * g.d / 2 * R, .35 + rnd() * .3]); } // strays past the rim
    }
    const geo = new THREE.ConeGeometry(.19, 1, 4); geo.scale(1, 1, .5); geo.translate(0, .5, 0);
    grassMesh = new THREE.InstancedMesh(geo, flat('#ffffff'), spots.length); grassBase = [];
    const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    spots.forEach(([x, z, h], k) => { const rx = (rnd() - .5) * .5, rz = (rnd() - .5) * .5;
      e.set(rx, rnd() * 3, rz); q.setFromEuler(e); m4.compose(v3.set(x, 0, z), q, v4.set(1, h, 1)); grassMesh.setMatrixAt(k, m4);
      grassMesh.setColorAt(k, col.set(['#3f8f3a', '#4ca043', '#5bb04c', '#377f33', '#6cbf55', '#7ac95f'][(rnd() * (h > 1.3 ? 6 : 4)) | 0])); grassBase.push([x, z, h, rx, rz, rnd() * 6]); });
    grassMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(grassMesh);
  }
  // grass sways, and parts round anything walking through it
  const gq = new THREE.Quaternion(), ge = new THREE.Euler(), gm = new THREE.Matrix4();
  function swayGrass(walkers) {
    if (!grassMesh || few) return;
    for (let i = 0; i < grassBase.length; i++) {
      const [x, z, h, rx, rz, ph] = grassBase[i]; let px = 0, pz = 0;
      for (const w of walkers) { const dx = x - w.x, dz = z - w.z, d2 = dx * dx + dz * dz; if (d2 < 2.2) { const k = (1 - d2 / 2.2) * .9; px += dz * k; pz -= dx * k; } }
      ge.set(rx + Math.sin(T * 1.6 + ph) * .06 + px * .5, ph, rz + Math.cos(T * 1.3 + ph) * .06 + pz * .5); gq.setFromEuler(ge);
      gm.compose(v3.set(x, 0, z), gq, v4.set(1, h, 1)); grassMesh.setMatrixAt(i, gm);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- Light the isle: glades, lantern posts and the light that joins them ----------
  // Each glade: a coloured patch of ground (its light), a lantern post whose lamp takes the team colour, a ring that fills
  // while someone lights it, and a soft glow over the lamp. Links between joined glades of a team glow on the ground.
  let glades = [], links = [], glState = null, flowerSpots = [], flowerMesh = null, flowerStem = null;
  const NEUTRAL = '#e9e2d0', gladeGlowMat = c => new THREE.SpriteMaterial({ map: glowTexture(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  // A lamp of the isle: a stout post on a stone foot carrying a big lantern (its glass takes the colour of the light).
  function postModel() {
    const g = new THREE.Group();
    put(g, new THREE.CylinderGeometry(.66, .78, .24, 8), flat(STONE), 0, .12, 0);
    put(g, new THREE.CylinderGeometry(.46, .54, .22, 8), flat(STONE_LT), 0, .35, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; const r = put(g, new THREE.DodecahedronGeometry(.2 + i * .04, 0), flat('#a59a8c'), Math.cos(a) * .82, .12, Math.sin(a) * .82); r.rotation.set(i, i * 2, 0); }
    put(g, new THREE.CylinderGeometry(.15, .2, 1.75, 7), flat(WOOD), 0, 1.32, 0);
    put(g, new THREE.CylinderGeometry(.22, .22, .1, 7), flat(IRON), 0, .62, 0); put(g, new THREE.CylinderGeometry(.19, .19, .1, 7), flat(IRON), 0, 1.75, 0);
    put(g, new THREE.CylinderGeometry(.44, .2, .22, 8), flat(WOOD_LT), 0, 2.28, 0);
    const lamp = new THREE.Group(); lamp.position.set(0, 2.82, 0); g.add(lamp);
    put(lamp, new THREE.CylinderGeometry(.5, .46, .1, 8), flat(IRON), 0, -.4, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; put(lamp, new THREE.BoxGeometry(.07, .76, .07), flat(IRON), Math.cos(a) * .42, 0, Math.sin(a) * .42); }
    put(lamp, new THREE.CylinderGeometry(.54, .54, .08, 8), flat(IRON), 0, .4, 0);
    put(lamp, new THREE.ConeGeometry(.66, .46, 8), flat('#5a3d2a'), 0, .66, 0);
    put(lamp, new THREE.SphereGeometry(.1, 6, 5), flat(GOLD), 0, .94, 0);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.38, .34, .72, 8), new THREE.MeshBasicMaterial({ color: NEUTRAL })); lamp.add(glass);
    return { g, glass, lamp };
  }
  // The Heart: not a post but a shrine. A stepped stone dais, four arched stone arms and a big crystal that hangs between
  // them, turning slowly, in the colour of the light that holds it.
  function heartModel() {
    const g = new THREE.Group();
    put(g, new THREE.CylinderGeometry(2.3, 2.5, .28, 10), flat(STONE), 0, .14, 0);
    put(g, new THREE.CylinderGeometry(1.75, 1.9, .26, 10), flat(STONE_LT), 0, .41, 0);
    put(g, new THREE.CylinderGeometry(1.1, 1.25, .3, 8), flat(STONE), 0, .69, 0);
    put(g, new THREE.CylinderGeometry(.84, .84, .07, 8), flat(GOLD), 0, .875, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, arm = new THREE.Group(); arm.position.set(Math.cos(a) * 1.5, .54, Math.sin(a) * 1.5); arm.rotation.y = -a;
      put(arm, new THREE.BoxGeometry(.44, 1.9, .44), flat(i % 2 ? '#a59a8c' : STONE), 0, .95, 0).rotation.z = .12;
      put(arm, new THREE.BoxGeometry(.4, 1.5, .4), flat(STONE_LT), -.24, 2.3, 0).rotation.z = .34;
      put(arm, new THREE.BoxGeometry(.34, .9, .34), flat(i % 2 ? STONE : '#a59a8c'), -.52, 3.05, 0).rotation.z = .2;
      put(arm, new THREE.OctahedronGeometry(.22, 0), flat(GOLD), -.62, 3.66, 0);
      put(arm, new THREE.IcosahedronGeometry(.3, 0), flat('#6fae52'), .22, .12, .2).scale.y = .5;
      g.add(arm); }
    const lamp = new THREE.Group(); lamp.position.set(0, 2.75, 0); g.add(lamp);
    const glass = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0).scale(.8, 1.3, .8), new THREE.MeshBasicMaterial({ color: NEUTRAL })); lamp.add(glass);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.42, 0).scale(.8, 1.3, .8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); lamp.add(core);
    for (let i = 0; i < 3; i++) { const a = i * 2.094, s = new THREE.Mesh(new THREE.OctahedronGeometry(.16, 0), new THREE.MeshBasicMaterial({ color: '#fff2b0' })); s.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3); lamp.add(s); }
    return { g, glass, lamp, spin: lamp };
  }
  function buildGlades() {
    glades = []; links = []; glState = null;
    M.glades.forEach((q, i) => {
      if (q.k === 'home') { glades.push(null); return; }
      const grp = new THREE.Group(); grp.position.set(q.x, 0, q.z); world.add(grp);
      const patch = new THREE.Mesh(new THREE.CircleGeometry(q.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: NEUTRAL, transparent: true, opacity: 0, depthWrite: false }));
      patch.position.y = GY.light; patch.renderOrder = 1; grp.add(patch);
      const edge = new THREE.Mesh(new THREE.RingGeometry(q.r - .18, q.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35, depthWrite: false }));
      edge.position.y = GY.edge; edge.renderOrder = 1; grp.add(edge);
      const fill = new THREE.Mesh(new THREE.RingGeometry(q.r - .5, q.r - .2, 48, 1, 0, .01).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide }));
      fill.position.y = .62; fill.renderOrder = 4; grp.add(fill);
      const cb = new THREE.Group(); ringOfStones(cb, 0, 0, q.k === 'heart' ? 3.3 : 1.8, q.k === 'heart' ? 18 : 10, q.k === 'heart' ? .42 : .34, GY.cobble, i + 3); bake(cb); cb.traverse(m => { if (m.isMesh) m.userData.noInk = true; }); grp.add(cb);
      const heart = q.k === 'heart', post = heart ? heartModel() : postModel(); post.g.scale.setScalar(heart ? 1.25 : 1.35); post.g.rotation.y = heart ? 0 : (i * 1.7) % 6.28; grp.add(post.g);
      // a gate lamp is carried by its Lookout: the post only stands once the Lookout has fallen (they crowded each other)
      const tw = q.k === 'lh' ? M.towers.find(t => Math.hypot(t.x - q.x, t.z - q.z) < 5) : null;
      if (tw) { post.g.visible = false; cb.visible = false; }
      const glow = new THREE.Sprite(gladeGlowMat('#ffffff')); glow.scale.setScalar(0); const wp = new THREE.Vector3(); post.lamp.getWorldPosition(wp); grp.updateMatrixWorld(true); post.lamp.getWorldPosition(wp); glow.position.copy(wp).sub(grp.position); glow.renderOrder = 6; grp.add(glow);
      const glowPost = glow.position.clone(), glowTw = tw ? new THREE.Vector3(tw.x - q.x, 4.7, tw.z - q.z) : null; if (glowTw) glow.position.copy(glowTw);
      // a lamp structure (mill, watchtower, drum): the Pet Farm's own windmill, climbing tower and bandstand, set off the
      // roads inside the glade, with a pennant in the colour of the team that holds the lamp
      let bld = null; const B = M.builds?.find(x => x.g === i);
      if (B) { const bk = B.k, dx = B.x - q.x, dz = B.z - q.z;
        const m = itemModel({ mill: 'windmill', tower: 'tower', drum: 'bandstand' }[bk], true), sc = { mill: 2, tower: 1.9, drum: 1.05 }[bk];
        m.scale.setScalar(sc); m.position.set(dx, 0, dz); m.rotation.y = B.face; grp.add(m);
        disc(grp, 2.3, '#cdb98a', dx, top(GY.yard), dz, 24); // a trodden patch under it
        const ux = -dz / Math.hypot(dx, dz), uz = dx / Math.hypot(dx, dz), flag = new THREE.Group(); flag.position.set(dx + ux * 2.1, 0, dz + uz * 2.1); grp.add(flag);
        put(flag, new THREE.CylinderGeometry(.06, .07, 2.6, 6), flat('#7a5236'), 0, 1.3, 0);
        const cloth = put(flag, new THREE.BoxGeometry(.9, .55, .05), flat('#ffffff'), .48, 2.25, 0); cloth.material = cloth.material.clone();
        bld = { m, cloth, tick: m.userData.tick, k: bk }; }
      glades.push({ grp, patch, edge, fill, glass: post.glass, glow, theta: 0, p: 0, own: 0, pulse: 0, r: q.r, bld, heart, spin: post.spin, tw, twUp: !!tw, post: post.g, cb, glowPost, glowTw });
    });
    // flowers that bloom in a lit glade (one instanced mesh for the whole isle)
    // flowers that bloom over a lit glade: little clumps of five-petal flowers in the team's colours
    const rf = mulberry(5); flowerSpots = [];
    glades.forEach((G2, gi) => { if (!G2) return; const q = M.glades[gi], put1 = (x, z) => { const d = Math.hypot(x - q.x, z - q.z); if (d < 1.5 || d > q.r - .5) return; flowerSpots.push({ gi, x, z, s: .85 + rf() * .65, ph: rf() * 6.28, ry: rf() * 6.28, c: Math.floor(rf() * 5), b: 0, dl: rf() * .6 }); };
      for (let c = 0; c < 10; c++) { const a = (c + rf() * .7) / 10 * 6.28, d = 2.1 + rf() * (q.r - 3.2), cx = q.x + Math.cos(a) * d, cz = q.z + Math.sin(a) * d, n = 3 + Math.floor(rf() * 3);
        for (let k = 0; k < n; k++) { const a2 = rf() * 6.28, d2 = .25 + rf() * .75; put1(cx + Math.cos(a2) * d2, cz + Math.sin(a2) * d2); } }
      for (let k = 0; k < 12; k++) { const a = rf() * 6.28, d = 1.6 + rf() * (q.r - 2.2); put1(q.x + Math.cos(a) * d, q.z + Math.sin(a) * d); } });
    const petals = [], rest = [], lam = c => new THREE.MeshLambertMaterial({ color: c });
    for (let i = 0; i < 5; i++) petals.push(new THREE.SphereGeometry(.17, 6, 4).scale(1, .3, .62).translate(.2, 0, 0).rotateZ(.38).rotateY(i * 1.2566).translate(0, .42, 0));
    rest.push([new THREE.SphereGeometry(.1, 6, 4).scale(1, .7, 1).translate(0, .45, 0), '#ffd34d'], [new THREE.CylinderGeometry(.025, .035, .42, 4).translate(0, .21, 0), '#4f9e48'],
      [new THREE.SphereGeometry(.12, 5, 3).scale(1, .25, .5).translate(.13, 0, 0).rotateZ(.5).translate(0, .1, 0), '#5fb356'], [new THREE.SphereGeometry(.12, 5, 3).scale(1, .25, .5).translate(.13, 0, 0).rotateZ(.5).rotateY(2.6).translate(0, .16, 0), '#5fb356']);
    const fmat = lam('#ffffff'), smat = lam('#ffffff'); smat.vertexColors = true;
    flowerMesh = new THREE.InstancedMesh(mergeGeo(petals.map(g => [g])), fmat, flowerSpots.length); flowerStem = new THREE.InstancedMesh(mergeGeo(rest), smat, flowerSpots.length);
    for (const m of [flowerMesh, flowerStem]) { m.frustumCulled = false; world.add(m); }
    flowerSpots.forEach((f, k) => { bm4.compose(v3.set(f.x, -5, f.z), fq, v4.set(.001, .001, .001)); flowerMesh.setMatrixAt(k, bm4); flowerStem.setMatrixAt(k, bm4); flowerMesh.setColorAt(k, bcol.set('#ffffff')); });
    for (const [i, j] of M.links) { const a = M.glades[i], b = M.glades[j], d = Math.hypot(b.x - a.x, b.z - a.z), ra = a.k === 'home' ? a.r : a.r, rb = b.r;
      if (d <= ra + rb) { links.push(null); continue; }
      const ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, ax = a.x + ux * ra, az = a.z + uz * ra, bx = b.x - ux * rb, bz = b.z - uz * rb;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, d - ra - rb).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      m.position.set((ax + bx) / 2, GY.light, (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az); m.renderOrder = 1; world.add(m); links.push({ m, i, j }); }
  }
  const tcol = new THREE.Color(), ncol = new THREE.Color(NEUTRAL), fq = new THREE.Quaternion();
  const fe = new THREE.Euler(), FL_B = ['#8fc8ff', '#ffffff', '#b9a8ff', '#8fc8ff', '#d6ecff'], FL_R = ['#ff9a8c', '#fff2b0', '#ffb3cf', '#ff9a8c', '#ffd0a0'];
  function mergeGeo(list) { const pos = [], nor = [], col = [], c = new THREE.Color(); for (let [g, cc] of list) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array; for (const v of p) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); c.set(cc || '#ffffff'); for (let i = 0; i < p.length; i += 3) col.push(c.r, c.g, c.b); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o; }
  // gl: [light -50..50, owner 0/1/2, joined to home, who stands there] per glade
  let snuffOf = { b: 0, r: 0 };
  function setGlades(gl, sn) { glState = gl; if (sn) snuffOf = sn; }
  function stepGlades(dt) {
    if (!glState || !glades.length) return;
    for (let i = 0; i < glades.length; i++) {
      const G2 = glades[i], st = glState[i]; if (!G2 || !st) continue;
      const p = st[0] / 50, own = st[1], conn = st[2], lead = p > 0 ? 'b' : 'r', a = Math.abs(p);
      G2.p += (p - G2.p) * Math.min(1, dt * 6);
      if (own && !G2.own) G2.pulse = 1; G2.own = own;
      const col = TEAM_COL[own === 1 ? 'b' : own === 2 ? 'r' : lead];
      tcol.set(col);
      G2.patch.material.color.copy(ncol).lerp(tcol, own ? 1 : a * .7);
      const dim = own ? Math.max(.25, Math.min(1, a)) : 1; // being taken back: the owner's light shrinks on the ground too (Kuba)
      G2.patch.material.opacity = own ? (conn ? .26 : .12 + .08 * Math.sin(T * 6)) * dim : a * .2;
      const myBit = myTeam === 'b' ? 1 : 2, canMe = (st[4] || 0) & myBit, hold = st[5] || 0, mineOwn = own === myBit;
      // where to go next: glades you can light pulse white, glades out of your reach stay faint
      const guard = st[6] === 1; // a wild pet sits on this lamp: beat it first (2 / 3: a team's own guard, drawn in its colours)
      G2.edge.material.color.set(guard ? '#ffb547' : own ? col : canMe ? '#ffffff' : '#d8d2c4');
      G2.edge.material.opacity = guard ? .8 : own ? .85 * (.4 + .6 * dim) : canMe ? .55 + .4 * Math.sin(T * 4 + i) : .12;
      G2.edge.scale.setScalar(canMe && !own ? 1 + .03 * Math.sin(T * 4 + i) : 1);
      G2.glass.material.color.copy(ncol).lerp(tcol, a);
      if (G2.heart) { G2.spin.rotation.y = T * .7; G2.spin.position.y = 2.75 + Math.sin(T * 1.3) * .12; if (runes[0]) runes[0].material.color.copy(G2.glass.material.color); }
      if (G2.tw) { let up = G2.twUp; for (const e of ents.values()) if (e.k === 't' && Math.hypot(e.tx - G2.tw.x, e.tz - G2.tw.z) < 1.5) { up = e.hp > 0; break; }
        if (up !== G2.twUp) { G2.twUp = up; G2.post.visible = G2.cb.visible = !up; G2.glow.position.copy(up ? G2.glowTw : G2.glowPost); if (!up) { G2.pulse = 1; fx.puff(P(G2.grp.position.x, .4, G2.grp.position.z), { n: 10, color: ['#fff4e2', '#ffffff'], size: .6, speed: 2.4 }); } } }
      if (G2.bld) { G2.bld.cloth.material.color.set(own ? col : '#e9e2d0'); G2.bld.cloth.rotation.y = Math.sin(T * 2.2 + i) * .25; if (own && G2.bld.tick) G2.bld.tick(T); }
      const glowK = own ? (conn ? 1 : .5 + .3 * Math.sin(T * 6)) * dim : a * .6;
      G2.glow.material.color.set(col); G2.glow.scale.setScalar((night ? 5.4 : 3.8) * glowK + G2.pulse * 3.5); G2.glow.material.opacity = (night ? .95 : .7) * Math.min(1, glowK + G2.pulse);
      // the ring fills while it is being lit (half-lit glades show how far they got); a freshly lit glade shows its hold running down
      const th = own ? (hold ? hold / 20 * Math.PI * 2 : a < .98 ? a * Math.PI * 2 : 0) : a * Math.PI * 2; void mineOwn; // owned and losing light: the ring shows the light left
      if (Math.abs(th - G2.theta) > .05) { G2.theta = th; G2.fill.geometry.dispose(); G2.fill.geometry = new THREE.RingGeometry(G2.r - .5, G2.r - .2, 48, 1, Math.PI / 2, Math.max(.01, th)).rotateX(-Math.PI / 2); }
      G2.fill.visible = th > .05; G2.fill.material.color.set(own && hold ? '#ffffff' : col); G2.fill.material.opacity = own && hold ? .55 : .9;
      G2.edge.material.opacity *= st[3] === 3 ? .5 + .5 * Math.sin(T * 14) : 1;
      if (G2.pulse > 0) G2.pulse = Math.max(0, G2.pulse - dt * 1.5);
    }
    if (flowerMesh) { let ch = false; flowerSpots.forEach((f, k) => { const st = glState[f.gi], own = st?.[1] || 0, want = own ? 1 : 0;
        if (!want && !f.b) { f.w = 0; return; }
        if (want && (f.w = (f.w || 0) + dt) < f.dl) return;
        f.b += (want - f.b) * Math.min(1, dt * (want ? 3 : 1.6)); if (f.b < .003) f.b = 0;
        const sc = f.b * f.s, sw = Math.sin(T * 1.6 + f.ph) * .09; fq.setFromEuler(fe.set(sw, f.ry, sw * .7)); bm4.compose(v3.set(f.x, .08, f.z), fq, v4.set(sc, sc * (.5 + .5 * f.b), sc)); flowerMesh.setMatrixAt(k, bm4); flowerStem.setMatrixAt(k, bm4);
        if (own) flowerMesh.setColorAt(k, bcol.set((own === 1 ? FL_B : FL_R)[f.c])); ch = true; });
      fq.identity();
      if (ch) { flowerMesh.instanceMatrix.needsUpdate = flowerStem.instanceMatrix.needsUpdate = true; if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true; } }
    for (const L of links) { if (!L) continue; const a = glState[L.i], b = glState[L.j], ownA = L.i < 2 ? L.i + 1 : a?.[1], ownB = L.j < 2 ? L.j + 1 : b?.[1];
      const on = ownA && ownA === ownB && (L.i < 2 || a[2]) && (L.j < 2 || b[2]);
      L.m.material.opacity = on ? .55 + .15 * Math.sin(T * 3 + L.i) : 0; if (on) L.m.material.color.set(TEAM_COL[ownA === 1 ? 'b' : 'r']); }
  }
  let night = false; // kept up to date by the frame loop
  function glowGlade(i) { const G2 = glades[i]; if (G2) G2.pulse = 1; }

  // ---------- fog of war ----------
  // The mist lies on everything that stands in it (Kuba 2026-11-29: trees, lamps and towers stuck out of the fog in full
  // colour). Every static thing on the isle samples the same fog picture at its own spot on the ground and fades to the
  // mist colour there, so a wood in the fog is a pale shape and comes back as the light reaches it.
  const fogU = { map: { value: null }, col: { value: new THREE.Color() }, n: { value: 1 }, k: { value: .87 } }, fogMats = new Map();
  function fogMat(mt) {
    if (!mt || mt.userData?.bcFog || mt.isSpriteMaterial || mt.isShaderMaterial || mt.depthWrite === false) return mt;
    let m = fogMats.get(mt); if (m) return m;
    const prev = mt.onBeforeCompile, key = mt.customProgramCacheKey?.() || '';
    m = mt.clone(); m.userData = { ...mt.userData, bcFog: true, shared: false };
    m.onBeforeCompile = (sh, r) => { prev?.call(m, sh, r);
      sh.uniforms.bcFogMap = fogU.map; sh.uniforms.bcFogCol = fogU.col; sh.uniforms.bcFogN = fogU.n; sh.uniforms.bcFogK = fogU.k;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBcFog;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 bcw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nbcw = instanceMatrix * bcw;\n#endif\nvBcFog = (modelMatrix * bcw).xz; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D bcFogMap; uniform vec3 bcFogCol; uniform float bcFogN; uniform float bcFogK; varying vec2 vBcFog;')
        .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, bcFogCol, texture2D(bcFogMap, vec2(vBcFog.x / bcFogN + .5, .5 - vBcFog.y / bcFogN)).a * bcFogK);\n#include <tonemapping_fragment>'); };
    m.customProgramCacheKey = () => key + '|bcfog';
    fogMats.set(mt, m); return m;
  }
  function fogify(root) { root.traverse(o => { if (!o.isMesh || o.userData.noFog) return; o.material = Array.isArray(o.material) ? o.material.map(fogMat) : fogMat(o.material); }); }
  // The server never sends what your team cannot see; this paints the same sight on the ground so you know where it ends.
  function buildFog() {
    const N = M.NG; fogCv = document.createElement('canvas'); fogCv.width = fogCv.height = N; fogA = new Float32Array(N * N).fill(1);
    fogTex = new THREE.CanvasTexture(fogCv); fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter;
    fogMesh = new THREE.Mesh(new THREE.PlaneGeometry(N, N), new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false }));
    fogMesh.rotation.x = -Math.PI / 2; fogMesh.position.set(0, .55, 0); fogMesh.renderOrder = 3; world.add(fogMesh);
    fogU.map.value = fogTex; fogU.n.value = N;
    // the fog as a bank of cloud (Kuba: the flat sheet looked bad): low-poly puffs lie over everything out of sight, swell
    // and shrink with the sight edge and bob a little. Lamps, Lookouts and tree tops still stand out of it.
    const step = few ? 3.6 : 2.7, o = M.off, rr = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    puffs = [];
    for (let z = -o + 1; z < o - 1; z += step) for (let x = -o + 1; x < o - 1; x += step) {
      const px = x + (rr(x, z) - .5) * step * .8, pz = z + (rr(z, x + 9) - .5) * step * .8; if (!inIsle(M, px, pz) && !inIsle(M, px * .96, pz * .96)) continue;
      puffs.push({ x: px, z: pz, r: (few ? 2.6 : 1.95) * (.8 + rr(x + 3, z) * .5), y: .75 + rr(x, z + 5) * .5, ph: rr(x + 7, z + 1) * 6.28, s: 1, ry: rr(z, x) * 6.28 }); }
    const pg = new THREE.IcosahedronGeometry(1, 1), pm = new THREE.MeshLambertMaterial({ color: '#eef3fb', flatShading: true, transparent: true, opacity: .82 });
    puffMesh = new THREE.InstancedMesh(pg, pm, puffs.length); puffMesh.userData.noFog = true; puffMesh.frustumCulled = false; puffMesh.renderOrder = 4; world.add(puffMesh);
  }
  const puffD = new THREE.Object3D();
  function stepPuffs(dt) {
    if (!puffMesh || !fogA) return; const N = M.NG, o = M.off, at = (x, z) => { const ix = Math.floor(x + o), iz = Math.floor(z + o); return ix < 0 || iz < 0 || ix >= N || iz >= N ? 1 : fogA[iz * N + ix]; };
    const k = Math.min(1, dt * 6);
    puffs.forEach((p, i) => { const e = p.r * .75, a = Math.min(at(p.x, p.z), at(p.x + e, p.z), at(p.x - e, p.z), at(p.x, p.z + e), at(p.x, p.z - e));
      p.s += ((a > .6 ? 1 : 0) - p.s) * k; const s = p.s < .02 ? 0 : p.s * (1 + Math.sin(T * .7 + p.ph) * .05);
      puffD.position.set(p.x + Math.sin(T * .23 + p.ph) * .25, p.y * (.4 + .6 * p.s) + Math.sin(T * .6 + p.ph) * .12, p.z); puffD.rotation.y = p.ry; puffD.scale.set(p.r * s, p.r * .45 * s, p.r * s); puffD.updateMatrix(); puffMesh.setMatrixAt(i, puffD.matrix); });
    puffMesh.instanceMatrix.needsUpdate = true;
  }
  const VK = { h: 'hero', m: 'minion', t: 'tower', B: 'beacon', d: 'ward' };
  function paintFog(dt) {
    if (!fogCv) return; const N = M.NG, o = M.off, vis = new Uint8Array(N * N);
    for (const e of ents.values()) {
      if (e.team !== myTeam || e.gone || (e.fl & 1) || (e.k === 't' || e.k === 'B') && e.hp <= 0) continue; const r = VR[VK[e.k]]; if (!r) continue;
      const cx = e.x, cz = e.z;
      for (let iz = Math.max(0, Math.floor(cz - r + o)); iz <= Math.min(N - 1, Math.ceil(cz + r + o)); iz++) for (let ix = Math.max(0, Math.floor(cx - r + o)); ix <= Math.min(N - 1, Math.ceil(cx + r + o)); ix++) {
        const j = iz * N + ix; if (vis[j]) continue; const x = ix - o + .5, z = iz - o + .5; if ((x - cx) ** 2 + (z - cz) ** 2 > r * r) continue; if (e.k === 'h' && !sight(M, cx, cz, x, z)) continue; vis[j] = 1; }
    }
    if (glState) M.glades.forEach((q, gi) => { const st = glState[gi], own = q.k === 'home' ? (q.t === 'b' ? 1 : 2) : st?.[1]; if (!own || (own === 1 ? 'b' : 'r') !== myTeam) return; const r = Math.max(q.r, LIGHT.vis, buildOn(q.k) === 'tower' ? BUILDS.tower.r : 0); /* same as the server: a held watchtower lifts the fog far round it */
      for (let iz = Math.max(0, Math.floor(q.z - r + o)); iz <= Math.min(N - 1, Math.ceil(q.z + r + o)); iz++) for (let ix = Math.max(0, Math.floor(q.x - r + o)); ix <= Math.min(N - 1, Math.ceil(q.x + r + o)); ix++)
        if ((ix - o + .5 - q.x) ** 2 + (iz - o + .5 - q.z) ** 2 <= r * r) vis[iz * N + ix] = 1; });
    const x = fogCv.getContext('2d'), img = x.createImageData(N, N), night = isNight(), k = Math.min(1, dt * 7);
    for (let i = 0; i < N * N; i++) {
      const ix = i % N, iz = (i / N) | 0, t = vis[i] ? 0 : 1; fogA[i] += (t - fogA[i]) * k;
      const p = i * 4; img.data[p] = night ? 10 : 196; img.data[p + 1] = night ? 18 : 208; img.data[p + 2] = night ? 46 : 222;
      img.data[p + 3] = inIsle(M, ix - o + .5, iz - o + .5) || inIsle(M, ix - o + .5 + (ix < N / 2 ? 1.5 : -1.5), iz - o + .5 + (iz < N / 2 ? 1.5 : -1.5)) ? fogA[i] * (night ? 215 : 222) : 0;
    }
    x.putImageData(img, 0, 0); fogTex.needsUpdate = true;
    if (puffMesh) puffMesh.material.color.set(night ? '#27356e' : '#eef3fb');
    fogU.col.value.setRGB((night ? 10 : 196) / 255, (night ? 18 : 208) / 255, (night ? 46 : 222) / 255); fogU.k.value = night ? .84 : .87;
  }

  // ---------- models for things ----------
  const protos = new Map();
  function normPet(m, H) {
    const box = new THREE.Box3().setFromObject(m), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = H / Math.max(.01, s.y);
    const g = new THREE.Group(); m.scale.multiplyScalar(k); m.position.set(-c.x * k, -box.min.y * k, -c.z * k); g.add(m); g.userData.w = Math.max(s.x, s.z) * k; return g;
  }
  function liteOf(sp, form, H) {
    const key = sp + form + H; let p = protos.get(key);
    if (!p) { let m; try { m = litePet(petModel(sp, form)); } catch { m = new THREE.Group(); } p = normPet(m, H); protos.set(key, p); }
    const c = p.clone(); c.userData.w = p.userData.w; return c;
  }
  function heroOf(sp, look = null) {
    let m; try { m = petModel(sp, 2, look); } catch { m = new THREE.Group(); }
    const wigs = []; m.traverse(o => { if (o.userData.wig) wigs.push({ o, k: o.userData.wig, r: [o.rotation.x, o.rotation.y, o.rotation.z] }); }); m.userData.wigs = wigs;
    toonify(m, .045); return normPet(m, 1.6);
  }
  const ringGeo = new THREE.RingGeometry(.78, 1, 32).rotateX(-Math.PI / 2), blobGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const blobMat = new THREE.MeshBasicMaterial({ color: '#2b3a1f', transparent: true, opacity: .22, depthWrite: false });
  const bubbleGeo = new THREE.SphereGeometry(1, 18, 12), rootGeo = new THREE.TorusGeometry(.75, .09, 5, 16).rotateX(Math.PI / 2);
  const scarfGeo = new THREE.TorusGeometry(.22, .06, 5, 12).rotateX(Math.PI / 2);
  const ringMats = {}; const ringMat = c => ringMats[c] || (ringMats[c] = Object.assign(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false }), { userData: { shared: true } }));

  // ---------- entities ----------
  // rows from the server: [id, kind, team, x, z, hp, max, face, flags, a, b]
  const ents = new Map();
  function makeEnt(r) {
    const [id, kc, team, , , , , , , a, b] = r, k = KINDS[kc];
    const e = { id, k, team, x: r[3] / Q, z: r[4] / Q, tx: r[3] / Q, tz: r[4] / Q, face: r[7] / 100, tf: r[7] / 100, hp: r[5], max: r[6], lag: r[5], fl: r[8], a, b, g: new THREE.Group(), body: null,
      ph: Math.random() * 6, amt: 0, lunge: 0, lungeDir: 0, punch: 0, flash: 0, cast: 0, born: T, gone: false, goneT: 0, H: 1, R: .6, mv: null, fell: 0 };
    if (k === 'h') {
      const key = HERO_KEYS[a] || HERO_KEYS[0]; e.hero = key; e.seat = (b / 100) | 0; e.lv = b % 100;
      e.body = heroOf(key, petLooks[e.seat]?.[1] || null); e.H = 1.6; // a person's hero wears their own farm pet's look e.R = .8;
      const mine = id === meId, col = mine ? ME_COL : TEAM_COL[team];
      e.ring = new THREE.Mesh(ringGeo, ringMat(col)); e.ring.scale.setScalar(mine ? .95 : .85); e.ring.position.y = GY.ring; e.ring.renderOrder = 2; e.g.add(e.ring);
    } else if (k === 'm') {
      const sp = SPS[a] || 'mossbun'; e.body = liteOf(sp, 0, b ? .82 : .92); e.H = .9; e.R = .45; // a little bigger than at first: pale babies vanished on the ground
      const sc = new THREE.Mesh(scarfGeo, flat(TEAM_COL[team])); sc.position.y = .42; sc.scale.setScalar(1.25); e.body.add(sc); e.scarf = sc;
      // a team-coloured patch under every little one, so a parade reads as blue or red at a glance (cream pets have no dark edge)
      e.ring = new THREE.Mesh(blobGeo, ringMat(TEAM_COL[team])); e.ring.scale.setScalar(.5); e.ring.position.y = GY.ring; e.ring.renderOrder = 2; e.g.add(e.ring);
    } else if (k === 'c') {
      // a camp pet: little, middle or big by the pack it came in; a buff keeper is one of a kind (taller, crowned, glowing in its buff's colour)
      const sp = SPS[a] || 'acornip', buff = b % 10, sz = b / 10 | 0, H = buff ? 2 : [.7, 1.05, 1.7][sz] || 1.15; e.body = liteOf(sp, sz ? 2 : 0, H); e.H = H; e.R = buff ? 1.2 : [.55, .85, 1.2][sz] || 1.2;
      if (team !== 'n') { // a team's lamp guard wears its scarf and stands on its colour
        const sc = new THREE.Mesh(scarfGeo, flat(TEAM_COL[team])); sc.position.y = H * .46; sc.scale.setScalar(1.25 * H / .9); e.body.add(sc); e.scarf = sc;
        e.ring = new THREE.Mesh(blobGeo, ringMat(TEAM_COL[team])); e.ring.scale.setScalar(e.R * .7); e.ring.position.y = GY.ring; e.ring.renderOrder = 2; e.g.add(e.ring); }
      if (buff) { const col = buff === 1 ? '#ff9fd0' : '#ffd34d';
        e.ring = new THREE.Mesh(ringGeo, ringMat(col)); e.ring.scale.setScalar(1.7); e.ring.position.y = GY.ring; e.g.add(e.ring);
        const aura = new THREE.Mesh(blobGeo, ringMat(col)); aura.material = aura.material.clone(); aura.material.opacity = .28; aura.scale.setScalar(2.1); aura.position.y = GY.hover; aura.renderOrder = 2; e.g.add(aura);
        const cr = new THREE.Group(); cr.position.y = H + .62; e.g.add(cr); e.crown = cr;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(.34, .3, .16, 8, 1, true), flat('#ffd34d')); band.material.side = THREE.DoubleSide; cr.add(band);
        for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2, pt = new THREE.Mesh(new THREE.ConeGeometry(.1, .26, 4), flat('#ffe27a')); pt.position.set(Math.cos(an) * .31, .2, Math.sin(an) * .31); cr.add(pt); }
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.17, 0), new THREE.MeshBasicMaterial({ color: col })); gem.position.y = .52; cr.add(gem); e.gem = gem; }
    } else if (k === 'w') {
      e.body = liteOf('nimbowhale', 2, 3.6); e.H = 3.6; e.R = 3; e.fly = 3.4;
    } else if (k === 't') { e.body = lookoutModel(team); e.H = 7.6; e.R = 1.6; e.face = e.tf = 0; }
    else if (k === 'B') { e.body = beaconModel(team); e.H = 11.4; e.R = 3.4; e.face = e.tf = 0; }
    else if (k === 'd') { e.body = wardModel(team); e.H = 1.2; e.R = .4; }
    e.g.add(e.body);
    if (k === 't' || k === 'B') fogify(e.body); // a Lookout or Beacon in the mist is a pale shape, like the woods round it
    if (k !== 't' && k !== 'B' && k !== 'w') { e.blob = new THREE.Mesh(blobGeo, blobMat); e.blob.scale.setScalar(e.R * .9); e.blob.position.y = GY.blob; e.blob.renderOrder = 1; e.g.add(e.blob); }
    e.g.position.set(e.x, 0, e.z); scene.add(e.g);
    if (k === 'm' || k === 'h' || k === 'c') { e.g.scale.setScalar(.01); }
    return e;
  }
  function dropEnt(e) {
    scene.remove(e.g); if (e.k === 'h') e.g.traverse(o => { if (o.isMesh && !o.userData?.shared) { o.geometry?.dispose?.(); } });
    if (e.bubble) e.bubble.material.dispose();
  }
  function setEnts(rows) {
    const seen = new Set();
    for (const r of rows) {
      const id = r[0]; seen.add(id); let e = ents.get(id);
      if (e && e.gone) { e.gone = false; e.g.visible = true; e.g.scale.setScalar(1); }
      if (!e) { e = makeEnt(r); ents.set(id, e); }
      const nx = r[3] / Q, nz = r[4] / Q;
      if (Math.hypot(nx - e.tx, nz - e.tz) > 7) { e.x = nx; e.z = nz; } // respawn, pull or blink: no slide across the isle
      e.tx = nx; e.tz = nz; e.tf = r[7] / 100;
      if (r[5] < e.hp) e.lagAt = T + .25;
      e.hp = r[5]; e.max = r[6]; e.fl = r[8];
      if (e.k === 'h') { const lv = r[10] % 100; e.lv = lv; }
    }
    for (const [id, e] of ents) if (!seen.has(id) && !e.gone) { e.gone = true; e.goneT = T; }
  }
  // your own pet: where your page walks it
  let mine = null;
  function setMine(m) { mine = m; }
  function setMeId(id, team) {
    if (id !== meId) { const old = ents.get(meId); if (old?.ring) old.ring.material = ringMat(TEAM_COL[old.team]); meId = id; const e = ents.get(id); if (e?.ring) { e.ring.material = ringMat(ME_COL); e.ring.scale.setScalar(.95); } }
    myTeam = team || myTeam;
  }

  // ---------- health bars (one instanced mesh, always facing the camera) ----------
  const BARS = 400, barMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, depthWrite: false, transparent: true }), BARS);
  barMesh.frustumCulled = false; barMesh.renderOrder = 12; scene.add(barMesh);
  const bcol = new THREE.Color(), bm4 = new THREE.Matrix4(), bq = new THREE.Quaternion(), right = new THREE.Vector3(), upv = new THREE.Vector3(); let nb = 0;
  function bar(x, y, z, w, h, c, off = 0) {
    if (nb >= BARS) return; v3.set(x, y, z).addScaledVector(right, off);
    bm4.compose(v3, bq, v4.set(w, h, 1)); barMesh.setMatrixAt(nb, bm4); barMesh.setColorAt(nb, bcol.set(c)); nb++;
  }
  function hpBar(e, y) {
    const w = e.k === 'h' ? 1.6 : e.k === 'm' ? .62 : e.k === 'c' ? Math.max(.7, e.R * 1.17) : e.k === 'w' ? 3 : 2.4, h = e.k === 'h' ? .2 : e.k === 'm' ? .09 : .2, fr = Math.max(0, Math.min(1, e.hp / e.max)), lg = Math.max(fr, Math.min(1, e.lag / e.max));
    const col = e.id === meId ? ME_COL : e.team === 'n' ? '#ffb547' : e.team === myTeam ? '#4fa8ff' : '#ff5a4a';
    bar(e.x, y, e.z, w + .1, h + .08, '#2a2336');
    if (lg > fr) bar(e.x, y, e.z, w * lg, h, '#fff3c4', -w / 2 + w * lg / 2);
    bar(e.x, y, e.z, w * fr, h, col, -w / 2 + w * fr / 2);
    if (e.k === "h" && e.max >= 300) { const st = e.max >= 900 ? 200 : 100; for (let i = 1; i * st < e.max; i++) { const u = i * st / e.max; if (u < fr) bar(e.x, y, e.z, .025, h, "#2a2336", -w / 2 + w * u); } } // a notch every 100 (200 on big pets) hearts
    if (e.fl & 16) bar(e.x, y + h * .9, e.z, w, h * .35, '#ffffff');
    // the match level: a square welded onto the bar's left end (Kuba); the number on it is drawn by the page at heroes().lx
    if (e.k === 'h' && !(e.fl & 1)) { bar(e.x, y, e.z, LV_W, h + .08, '#2a2336', LV_OFF); bar(e.x, y, e.z, LV_W - .08, h, e.team === 'b' ? '#d6ebff' : '#ffdcd6', LV_OFF); }
  }
  const LV_W = .34, LV_SQ = .28, LV_OFF = -(1.6 + .1) / 2 - LV_W / 2 + .04; // the level box is as tall as the bar's own frame (Kuba); hero bars are 1.6 wide

  // each seat's own farm pet for its hero: [name, look] or null (set before the heroes appear)
  let petLooks = [];
  const setPets = list => { petLooks = Array.isArray(list) ? list : []; };
  // ---------- folk at home ----------
  let folk = [], seatsInfo = null, tmOf = null;
  function setSeats(info, tm) {
    const key = info.map(p => p.name + p.color + JSON.stringify(p.av)).join('|') + tm.join('');
    if (key === seatsKey) return; seatsKey = key; seatsInfo = info; tmOf = tm; placeFolk();
  }
  let seatsKey = '';
  function placeFolk() {
    for (const f of folk) { scene.remove(f.wrap); disposeAvatar(f.av); } folk = [];
    if (!M || !seatsInfo) return;
    for (const tm of ['b', 'r']) {
      const list = seatsInfo.map((p, i) => [p, i]).filter(([, i]) => tmOf[i] === tm), b = M.base[tm], sg = tm === 'b' ? 1 : -1;
      list.forEach(([p, i], j) => {
        const wrap = new THREE.Group(), av = avatar3d(p.color, p.av, { pose: 'stand', hand: false }); av.position.y = .76; av.userData.gone = true; /* not a head for name tags: the tags belong to the hero pets */ wrap.add(av); wrap.scale.setScalar(.62);
        const a = (-.25 - j * .17) * Math.PI + (tm === 'b' ? 0 : Math.PI);
        wrap.position.set(b.x + Math.cos(a) * 7.2 * 1, .1, b.z + Math.sin(a) * 7.2); wrap.rotation.y = Math.atan2(-(wrap.position.x - b.x) + 4 * sg, -(wrap.position.z - b.z) - 4 * sg);
        scene.add(wrap); folk.push({ wrap, av, i, tm, hop: 0, ph: j * 1.3 });
      });
    }
  }
  function cheer(tm) { for (const f of folk) if (f.tm === tm) f.hop = 1.6 + Math.random() * .5; }

  // ---------- markers: aim, move, hover, ranges ----------
  const aimMat = o => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: o, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const AIM = new THREE.Group(); AIM.visible = false; scene.add(AIM);
  const aimRange = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 96).rotateX(-Math.PI / 2), aimMat(.9)); AIM.add(aimRange);
  const aimLine = new THREE.Group(); const aimFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), aimMat(.4)); aimLine.add(aimFill);
  const aimTip = new THREE.Mesh(new THREE.ConeGeometry(.6, 1, 3).rotateX(Math.PI / 2), aimMat(.95)); aimTip.scale.set(1, .02, 1); aimLine.add(aimTip); AIM.add(aimLine);
  const aimCirc = new THREE.Group(); aimCirc.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), aimMat(.3)), new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), aimMat(1))); AIM.add(aimCirc);
  AIM.traverse(m => { if (m.isMesh) m.renderOrder = 9; });
  let aimSpec = null;
  // aim: { k: 'q'|'e'|'r', hero, x, z } (the point under the pointer), or null
  function aim(a) { aimSpec = a; AIM.visible = !!a; }
  function drawAim() {
    if (!aimSpec || !hereMe()) { AIM.visible = false; return; }
    const me = hereMe(), kind = abOf(aimSpec.hero, aimSpec.k), sp = AB[kind], el = HEROES[aimSpec.hero].el, col = EL_COL[el];
    AIM.visible = true; AIM.position.set(me.x, .2, me.z);
    const pulse = .85 + Math.sin(T * 9) * .15;
    for (const m of [aimRange, aimFill, aimTip, ...aimCirc.children]) m.material.color.set(col);
    aimRange.material.color.set('#ffffff');
    let dx = aimSpec.x - me.x, dz = aimSpec.z - me.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const reach = kind === 'hopback' ? sp.r : sp.r;
    aimRange.scale.setScalar(sp.t === 'self' ? sp.r : reach); aimRange.visible = true;
    aimLine.visible = sp.t === 'line'; aimCirc.visible = sp.t !== 'line';
    if (sp.t === 'line') {
      const len = sp.r, ry = Math.atan2(kind === 'hopback' ? -dx : dx, kind === 'hopback' ? -dz : dz);
      aimLine.rotation.y = ry; aimFill.scale.set(sp.w || 1, 1, len); aimTip.position.set(0, 0, len); aimTip.scale.set((sp.w || 1) * 1.1, .02, 1.1);
      aimFill.material.opacity = .32 * pulse + .08;
      aimCirc.visible = false;
    } else if (sp.t === 'point') {
      const r = Math.min(sp.r, d); aimCirc.position.set(dx * r, 0, dz * r); aimCirc.scale.setScalar(sp.a);
    } else { aimCirc.position.set(0, 0, 0); aimCirc.scale.setScalar(sp.r); aimRange.visible = false; }
  }
  const moveMark = new THREE.Mesh(new THREE.RingGeometry(.55, .8, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7ee06a', transparent: true, depthWrite: false, depthTest: false })); moveMark.visible = false; moveMark.renderOrder = 8; scene.add(moveMark);
  let markT = 0, markRed = false;
  function mark(x, z, foe = false) { moveMark.position.set(x, .2, z); moveMark.visible = true; markT = 0; markRed = foe; moveMark.material.color.set(foe ? '#ff5a4a' : '#7ee06a'); }
  const hoverRing = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, depthWrite: false, depthTest: false })); hoverRing.visible = false; hoverRing.renderOrder = 8; scene.add(hoverRing);
  const rangeRing = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: .75, depthWrite: false, depthTest: false })); rangeRing.visible = false; rangeRing.renderOrder = 8; scene.add(rangeRing);
  const reachRing = new THREE.Mesh(new THREE.RingGeometry(.98, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false, depthTest: false })); reachRing.visible = false; reachRing.renderOrder = 8; scene.add(reachRing);
  let hoverId = 0, myReach = 2.5, tgtId = 0;
  function hover(id, reach) { hoverId = id; if (reach) myReach = reach; }
  function target(id) { tgtId = id; }

  // ---------- projectiles ----------
  const shots = [];
  const orbGeo = new THREE.SphereGeometry(.22, 10, 8), pebGeo = new THREE.DodecahedronGeometry(.2, 0), leafGeo = new THREE.SphereGeometry(.2, 6, 4).scale(.7, .3, 1.4), boltGeo = new THREE.OctahedronGeometry(.24, 0).scale(.6, .6, 1.8);
  const pMats = {}; const pMat = c => pMats[c] || (pMats[c] = new THREE.MeshBasicMaterial({ color: c }));
  const glowMat = c => { const k = 'g' + c; return pMats[k] || (pMats[k] = new THREE.SpriteMaterial({ map: glowTexture(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); };
  // what flies for whom: hero pets by element, Lookouts and Beacons a team lantern bolt, parade pets a pebble
  function shotLook(src) {
    if (!src) return { geo: orbGeo, col: '#ffffff', trail: ['#ffffff'], size: 1 };
    if (src.k === 't' || src.k === 'B') return { geo: orbGeo, col: src.team === 'b' ? '#bfe0ff' : '#ffd0c4', trail: [TEAM_COL[src.team], '#ffffff'], size: src.k === 'B' ? 1.9 : 1.5, glow: TEAM_COL[src.team] };
    if (src.k === 'm') return { geo: pebGeo, col: '#d9c9b0', trail: ['#fff4e2'], size: .7 };
    if (src.k === 'c') return { geo: pebGeo, col: '#c9a36a', trail: ['#fff4e2'], size: .8 };
    const el = HEROES[src.hero]?.el;
    return {
      Ember: { geo: orbGeo, col: '#ffb347', trail: ['#ff7a2f', '#ffd34d', '#ff4a2a'], glow: '#ff8a3a', size: 1.7, fire: 1, hero: 1 },
      Tide: { geo: orbGeo, col: '#bfeaff', trail: ['#7fd1ff', '#ffffff'], glow: '#4fb8ff', size: 1.7, bub: 1, hero: 1 },
      Leaf: { geo: leafGeo, col: '#7ad66b', trail: ['#9fe08a', '#4f9e48'], glow: '#7ad66b', size: 1.8, spin: 1, hero: 1 },
      Spark: { geo: boltGeo, col: '#fff27a', trail: ['#fff27a', '#ffffff'], glow: '#ffe14a', size: 1.8, zap: 1, hero: 1 },
      Stone: { geo: pebGeo, col: '#b9ada0', trail: ['#d9cfc4'], glow: '#d9cfc4', size: 1.7, hero: 1 },
    }[el] || { geo: orbGeo, col: '#ffffff', trail: ['#ffffff'], size: 1 };
  }
  // a shot from entity a to entity b (homing on where b is drawn), landing in ms
  const tailGeo = new THREE.ConeGeometry(1, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), tailMat = c => { const k = 't' + c; return pMats[k] || (pMats[k] = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, depthWrite: false })); };
  function shot(aId, bId, ms, c, from, to) {
    const A = ents.get(aId), B = ents.get(bId), L = shotLook(A);
    const m = new THREE.Mesh(L.geo, pMat(c === 2 ? '#ffffff' : L.col)); m.scale.setScalar(L.size * (c === 2 ? 1.35 : 1));
    const g = new THREE.Group(); g.add(m);
    // a comet tail behind hero and tower shots, so a shot reads as flying even on the low graphics level
    let tail = null; if (L.glow) { tail = new THREE.Mesh(tailGeo, tailMat(c === 2 ? '#ffd34d' : L.glow)); tail.scale.set(L.size * .2, L.size * .2, L.size * (L.hero ? 1.5 : 1.1)); g.add(tail); }
    if (L.glow && !few) { const s = new THREE.Sprite(glowMat(c === 2 ? '#ffb547' : L.glow)); s.scale.setScalar((L.hero ? 1.9 : 1.3) * L.size * (c === 2 ? 1.5 : 1)); g.add(s); }
    const fx0 = A ? A.x : from[0], fz0 = A ? A.z : from[1], fy = A ? (A.k === 't' ? 4.4 : A.k === 'B' ? 8.3 : A.fly ? A.fly + 1 : A.H * .6) : 1;
    g.position.set(fx0, fy, fz0); scene.add(g); if (L.hero) glowAt(fx0, fy, fz0, L.glow, 1.7, .16);
    shots.push({ g, m, tail, L, a: aId, b: bId, t0: T, dur: Math.max(.08, ms / 1000), sx: fx0, sy: fy, sz: fz0, ex: to ? to[0] : B?.x ?? fx0, ez: to ? to[1] : B?.z ?? fz0, c, tr: 0, arc: A?.k === 'm' ? .8 : A?.k === 't' || A?.k === 'B' ? -1.2 : .25 });
  }
  function stepShots(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], u = Math.min(1, (T - s.t0) / s.dur), B = ents.get(s.b);
      if (B && !B.gone) { s.ex = B.x; s.ez = B.z; s.ey = B.fly ? B.fly + 1 : B.H * .55; }
      const ey = s.ey ?? .8, x = s.sx + (s.ex - s.sx) * u, z = s.sz + (s.ez - s.sz) * u, y = s.sy + (ey - s.sy) * u + Math.sin(u * Math.PI) * s.arc;
      const px = s.g.position.x, pz = s.g.position.z; s.g.position.set(x, y, z);
      if (s.L.spin) s.m.rotation.set(T * 14, Math.atan2(x - px, z - pz), 0); else s.m.rotation.y = Math.atan2(x - px, z - pz);
      if (s.tail) s.tail.rotation.y = Math.atan2(x - px, z - pz);
      if (s.L.zap) s.m.scale.setScalar(s.L.size * (.8 + Math.random() * .5));
      s.tr -= dt; if (s.tr <= 0) { s.tr = few ? .05 : .022;
        fx.burst(s.g.position.clone(), { n: s.L.fire ? 2 : 1, colors: s.L.trail, speed: .4, up: s.L.fire ? 1.2 : .2, size: .2 * s.L.size, life: s.L.fire ? .4 : .3, shape: s.L.bub ? RING : s.L.zap ? STAR : DOT, grav: s.L.fire ? -2 : 0, drag: 3 }); }
      if (u >= 1) { impact(s); scene.remove(s.g); shots.splice(i, 1); }
    }
  }
  function impact(s) {
    const p = s.g.position.clone(), L = s.L, big = s.c === 2;
    fx.burst(p, { n: few ? 5 : big ? 16 : 9, colors: big ? ['#ffffff', '#ffd34d', '#ff9f43'] : [...L.trail, '#ffffff'], speed: big ? 5 : 3.2, up: 2, size: big ? .3 : .22, life: .35, shape: big ? STAR : L.bub ? RING : DOT, grav: 4, drag: 4 });
    if (L.fire && !few) for (let i = 0; i < 4; i++) fx.rise(p, { color: ['#ff7a2f', '#ffd34d'], size: .26, life: .5, speed: 1.6, wobble: .8 });
    if (L.glow) { wave(p.x, p.z, big ? 1.7 : L.hero ? 1.3 : 1.5, L.glow, .32, .25, true); glowAt(p.x, p.y, p.z, big ? '#fff2b0' : '#ffffff', big ? 3 : 2.1, .2); }
  }

  // ---------- quick meshes: swipes, shockwaves, spikes, lines, bubbles ----------
  const quick = [];
  const swipeGeo = new THREE.RingGeometry(.35, 1.25, 18, 1, -1.05, 2.1).rotateX(-Math.PI / 2);
  const waveGeo = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const spikeGeo = new THREE.ConeGeometry(.28, 1.6, 5).translate(0, .8, 0), pillarGeo = new THREE.CylinderGeometry(.55, .75, 2.2, 6).translate(0, 1.1, 0);
  const lineGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5), colMat = (c, o = 1, add = false) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  function q(mesh, life, upd) { scene.add(mesh); quick.push({ mesh, t: 0, life, upd }); return mesh; }
  function stepQuick(dt) {
    for (let i = quick.length - 1; i >= 0; i--) { const o = quick[i]; o.t += dt; const u = Math.min(1, o.t / o.life); o.upd(u, o.mesh, o.t);
      if (u >= 1) { scene.remove(o.mesh); o.mesh.traverse(m => { if (m.isMesh || m.isSprite) { if (m.material && !m.material.userData?.shared) m.material.dispose(); } }); quick.splice(i, 1); } }
  }
  function swipe(x, z, ry, col = '#ffffff', size = 1) {
    ry -= Math.PI / 2; // the arc is modelled opening toward +x, headings count from +z
    const m = new THREE.Mesh(swipeGeo, colMat(col, .95)); m.position.set(x, .7, z); m.rotation.y = ry; m.renderOrder = 6;
    q(m, .26, (u, mm) => { mm.scale.setScalar(size * (.6 + ease(u) * .7)); mm.rotation.y = ry + (u - .5) * 1.1; mm.material.opacity = .95 * (1 - u); });
  }
  function wave(x, z, r, col, life = .45, y = .2, thick = false) {
    const m = new THREE.Mesh(thick ? new THREE.RingGeometry(.7, 1, 48).rotateX(-Math.PI / 2) : waveGeo, colMat(col, .9)); m.position.set(x, y, z); m.renderOrder = 6;
    q(m, life, (u, mm) => { mm.scale.setScalar(r * (.15 + ease(u) * .85)); mm.material.opacity = .9 * (1 - u); if (thick && u >= 1) mm.geometry.dispose(); });
  }
  function flashDisc(x, z, r, col, life = .35) {
    const m = new THREE.Mesh(discGeo, colMat(col, .5)); m.position.set(x, .22, z); m.scale.setScalar(r); m.renderOrder = 5;
    q(m, life, (u, mm) => { mm.material.opacity = .5 * (1 - u * u); mm.scale.setScalar(r * (1 + u * .08)); });
  }
  function spikes(x, z, r, n, geo, col, life = .9, h = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); const mt = toonOf(col);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, d = r * (.25 + Math.random() * .7), m = new THREE.Mesh(geo, mt); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); m.rotation.set((Math.random() - .5) * .5, Math.random() * 6, (Math.random() - .5) * .5); m.userData.d = Math.random() * .2; g.add(m); }
    q(g, life, u => { for (const m of g.children) { const k = Math.max(0, Math.min(1, (u - m.userData.d) * 6)), out = u > .7 ? (1 - u) / .3 : 1; m.scale.set(1, h * ease(k) * out + .001, 1); } });
  }
  const toonMats = {}; function toonOf(c) { if (!toonMats[c]) { toonMats[c] = flat(c); toonMats[c].userData.shared = true; } return toonMats[c]; }
  function beam(ax, az, bx, bz, col, w = .35, life = .32, y = .8) {
    const m = new THREE.Mesh(lineGeo, colMat(col, .9)); const len = Math.hypot(bx - ax, bz - az); m.position.set(ax, y, az); m.rotation.y = Math.atan2(bx - ax, bz - az); m.renderOrder = 6;
    q(m, life, u => { const k = u < .2 ? ease(u / .2) : 1; m.scale.set(w * (u < .3 ? 1 : 1 - (u - .3) / .7 * .75), w * .6, Math.max(.01, len * k)); m.material.opacity = .95 * (1 - u * u * u); });
  }
  function bolt(ax, ay, az, bx, by, bz, col = '#fff27a', life = .22) {
    const g = new THREE.Group(), n = 6, mt = colMat(col, 1, true); let px = ax, py = ay, pz = az;
    for (let i = 1; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u + (i < n ? (Math.random() - .5) * .8 : 0), y = ay + (by - ay) * u + (i < n ? (Math.random() - .5) * .6 : 0), z = az + (bz - az) * u + (i < n ? (Math.random() - .5) * .8 : 0);
      const len = Math.hypot(x - px, y - py, z - pz), m = new THREE.Mesh(lineGeo, mt); m.position.set(px, py, pz); m.lookAt(x, y, z); m.scale.set(.09, .09, len); g.add(m); px = x; py = y; pz = z; }
    q(g, life, u => { g.visible = Math.random() > u * .5; mt.opacity = 1 - u; });
  }
  const glowOne = (c, add) => new THREE.SpriteMaterial({ map: glowTexture(), color: c, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  function flashAt(e, col = '#ffffff', s = 1) {
    if (!e || e.gone) return; const sp = new THREE.Sprite(glowOne(col)); const y = e.fly ? e.fly + e.H * .4 : e.H * .5;
    sp.position.set(e.x, y, e.z); sp.renderOrder = 7;
    q(sp, .2, u => { sp.scale.setScalar(e.H * 1.7 * s * (1 + u * .5)); sp.material.opacity = 1 - u * u; sp.position.set(e.x, y, e.z); });
  }
  // the shared pieces every power is drawn from, in brighter element colours than the UI uses
  const FX_COL = { Tide: '#4fb8ff', Ember: '#ff7a2f', Leaf: '#6fd65a', Stone: '#cdbda8', Spark: '#ffd91f' }, FX_LT = { Tide: '#d6f1ff', Ember: '#ffe2a0', Leaf: '#d8ffc4', Stone: '#fff4e2', Spark: '#fffbd0' };
  function glowAt(x, y, z, col, s = 2, life = .25) {
    const sp = new THREE.Sprite(glowOne(col)); sp.position.set(x, y, z); sp.renderOrder = 7;
    q(sp, life, u => { sp.scale.setScalar(s * (.55 + ease(u) * .6)); sp.material.opacity = 1 - u * u; });
  }
  // a line power: a coloured beam with a bright core and a flash where it leaves the pet
  function rayFx(ax, az, bx, bz, col, lt, w = .45, life = .4, y = .8) {
    beam(ax, az, bx, bz, col, w, life, y); beam(ax, az, bx, bz, lt, w * .4, life * .85, y + .05); glowAt(ax, y, az, lt, w * 5.5, .22);
  }
  // where a power lands on someone: ring, flash, sparks
  function strike(x, z, col, lt, r = 1.4, shape = STAR) {
    wave(x, z, r, col, .4, .25, true); glowAt(x, .9, z, lt, r * 2.3, .26);
    fx.burst(P(x, .8, z), { n: few ? 6 : 14, colors: [col, lt, '#ffffff'], shape, speed: 4.2, up: 2.4, size: .34, life: .5, grav: 5, drag: 3 });
  }
  // a boon reaching a pet: rings rising round it
  const haloGeo = new THREE.CylinderGeometry(1, 1, .45, 28, 1, true);
  function halo(e, col, r = 1.15, life = .8) {
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(haloGeo, colMat(col, .75)), d = i * .2; m.renderOrder = 6; m.visible = false;
      q(m, life + d, (u, mm, t) => { const k = Math.min(1, Math.max(0, (t - d) / life)); mm.visible = t >= d; mm.position.set(e.x, .3 + k * (e.H || 1.6) * 1.15, e.z); const s = r * (1 + k * .12); mm.scale.set(s, 1 - k * .6, s); mm.material.opacity = .75 * (1 - k * k); }); }
  }
  // a shield going up: a bubble over the pet
  const domeGeo = new THREE.SphereGeometry(1, 22, 10, 0, 6.2832, 0, 1.5708);
  function dome(e, col, r = 1.5, life = 1.1) {
    const m = new THREE.Mesh(domeGeo, colMat(col, .4)); m.renderOrder = 6;
    q(m, life, u => { const k = u < .14 ? ease(u / .14) : 1; m.position.set(e.x, .1, e.z); m.scale.setScalar(r * k * (1 + Math.sin(u * 22) * .02)); m.material.opacity = .42 * (u < .55 ? 1 : (1 - u) / .45); });
  }
  // the trail a moving power leaves on the grass, drawn as the pet travels
  function streak(ax, az, bx, bz, col, w = .9, life = .5, dur = 0) {
    const m = new THREE.Mesh(lineGeo, colMat(col, .6)), len = Math.hypot(bx - ax, bz - az); m.position.set(ax, .22, az); m.rotation.y = Math.atan2(bx - ax, bz - az); m.renderOrder = 5;
    q(m, life + dur, (u, mm, t) => { const k = dur ? Math.min(1, t / dur) : 1, f = Math.max(0, (t - dur) / life); m.scale.set(w * (1 - f * .6), .04, Math.max(.01, len * k)); m.material.opacity = .6 * (1 - f); });
  }
  // a sweep all the way round a pet
  function whirl(x, z, r, col, lt) {
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(swipeGeo, colMat(i ? lt : col, .9)), a0 = i * Math.PI; m.position.set(x, .6 + i * .15, z); m.renderOrder = 6;
      q(m, .42, u => { m.scale.setScalar(r / 1.25 * (.55 + ease(u) * .45)); m.rotation.y = a0 - u * 7.5; m.material.opacity = .9 * (1 - u * u); }); }
  }
  const friendsIn = (a, x, z, r) => a ? [...ents.values()].filter(e => e.k === 'h' && !e.gone && e.team === a.team && Math.hypot(e.x - x, e.z - z) <= r + .3) : [];

  // ---------- events from the match ----------
  const posOf = id => { const e = ents.get(id); return e && !e.gone ? e : null; };
  const elOf = e => e && e.k === 'h' ? HEROES[e.hero]?.el : '';
  const colGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, .5, 0), q2 = (m, life, upd) => q(m, life, upd);
  function onEv(ev) {
    const t = ev.t;
    if (t === 'gl' && M?.glades[ev.g]) { const q = M.glades[ev.g], c = TEAM_COL[ev.tm]; glowGlade(ev.g);
      fx.burst(P(q.x, 2.6, q.z), { n: few ? 10 : 26, colors: [c, '#ffffff', '#fff2b0'], shape: STAR, speed: 4, up: 3, size: .3, life: .9, grav: 2 });
      wave(q.x, q.z, q.r, c, .7);
      const col = new THREE.Mesh(colGeo, colMat(c, .5, true)); col.position.set(q.x, .3, q.z); col.renderOrder = 6;
      q2(col, 1.1, u => { const w = 1.5 * (u < .15 ? ease(u / .15) : 1 - (u - .15) * .5); col.scale.set(w, 3 + ease(u) * 11, w); col.material.opacity = .5 * (1 - u * u); }); return; }
    if (t === 'gd' && M?.glades[ev.g]) { const q = M.glades[ev.g]; fx.puff(P(q.x, 1.8, q.z), { n: few ? 4 : 9, color: ['#d9dde6', '#ffffff'], size: .6, speed: .8, life: 1 }); return; }
    if (t === 'atk') { const a = posOf(ev.a), b = posOf(ev.b); if (!a) return;
      if (a.k === 'h' || a.k === 'm' || a.k === 'c') { a.lunge = 1; a.lungeR = !!ev.r; if (b) { a.lungeDir = Math.atan2(b.x - a.x, b.z - a.z); } }
      if (!ev.r && b) { const col = a.k === 'h' ? (FX_COL[elOf(a)] || '#ffffff') : '#ffffff'; if (a.k === 'h') swipe(a.x + Math.sin(a.lungeDir) * 1.1, a.z + Math.cos(a.lungeDir) * 1.1, a.lungeDir + .25, col, 1.55); swipe(a.x + Math.sin(a.lungeDir) * .9, a.z + Math.cos(a.lungeDir) * .9, a.lungeDir, a.k === 'h' ? '#ffffff' : '#fff4e2', a.k === 'h' ? 1.25 : .7); }
      if ((a.k === 't' || a.k === 'B') && a.body.userData.lamp) a.lampHot = 1;
      return; }
    if (t === 'sh') { shot(ev.a, ev.b, ev.ms, ev.c, [ev.x / 1, ev.z / 1], null); return; }
    if (t === 'hit') { const b = posOf(ev.b); if (!b) return; b.punch = Math.max(b.punch, ev.c === 2 ? 1.4 : 1); b.flash = 1; flashAt(b, ev.c === 2 ? '#ffd34d' : ev.c === 3 ? '#ff8a3a' : '#ffffff', ev.c === 2 ? 1.4 : 1);
      const a = posOf(ev.a), melee = a && Math.hypot(a.x - b.x, a.z - b.z) < 4.2;
      if (melee || ev.c) fx.burst(P(b.x, (b.fly || 0) + b.H * .55, b.z), { n: few ? 4 : ev.c === 2 ? 16 : 9, colors: ev.c === 2 ? ['#ffd34d', '#ffffff', '#ff9f43'] : ev.c === 1 && a ? [FX_COL[elOf(a)] || '#ffffff', '#ffffff'] : ['#ffffff', '#fff4c0'], speed: ev.c === 2 ? 5 : 3.4, up: 2.4, size: ev.c === 2 ? .36 : .27, life: .36, shape: STAR, grav: 5, drag: 4 });
      if (ev.b === meId || (a && a.id === meId && (ev.c === 2 || b.k === 'h'))) shake.kick(ev.b === meId ? .08 : .05);
      if (b.k === 't' || b.k === 'B') fx.burst(P(b.x, 2 + Math.random() * 2, b.z), { n: few ? 2 : 4, colors: ['#c98f58', '#8a5a3a', '#fff4e2'], shape: CONF, speed: 2.6, up: 2, size: .22, life: .6 });
      return; }
    if (t === 'cast') { castFx(ev); return; }
    if (t === 'heal') { const b = posOf(ev.b); if (!b) return; for (let i = 0; i < (few ? 3 : 7); i++) fx.rise(P(b.x + (Math.random() - .5) * 1, .3 + Math.random() * .6, b.z + (Math.random() - .5) * 1), { color: ['#7be36a', '#c8ffb0', '#ffffff'], size: .3, life: .9, speed: 1.4, wobble: .3, shape: HEART }); wave(b.x, b.z, 1.3, '#7be36a', .4); return; }
    if (t === 'fx') { const b = posOf(ev.b); if (!b) return; if (ev.k === 'tuck') { wave(b.x, b.z, 1.8, '#c9bfb3', .4); fx.burst(P(b.x, .8, b.z), { n: 10, colors: ['#d9c9b0', '#ffffff'], shape: DOT, speed: 2, up: 1, size: .3, life: .5 }); } else { flashAt(b, '#d9cfc4', 1.3); } return; }
    if (t === 'zap') { const a = posOf(ev.a), b = posOf(ev.b); if (a && b) bolt(a.x, a.H * .6, a.z, b.x, b.H * .6, b.z, '#fff27a'); return; }
    if (t === 'lv') { const b = posOf(ev.b); if (!b) return; wave(b.x, b.z, 2.4, '#ffd34d', .7); wave(b.x, b.z, 1.6, '#ffffff', .5, .3);
      for (let i = 0; i < (few ? 6 : 16); i++) fx.rise(P(b.x + Math.cos(i) * .9, .2, b.z + Math.sin(i) * .9), { color: ['#ffd34d', '#ffffff'], size: .3, life: 1.1, speed: 2.4, wobble: .2, shape: STAR }); return; }
    if (t === 'die') { const b = ents.get(ev.b); if (!b) return; b.dying = T; fx.puff(P(b.x, .3, b.z), { n: few ? 5 : 9, color: ['#ffffff', '#fff4e2'], size: .4, speed: 2 });
      fx.burst(P(b.x, .6, b.z), { n: few ? 4 : 8, colors: [TEAM_COL[b.team], '#ffffff', '#ffd34d'], shape: STAR, speed: 2.6, up: 3, size: .22, life: .55 }); return; }
    if (t === 'ko') { const b = ents.get(ev.b); if (!b) return; b.koT = T; b.koX = b.x; b.koZ = b.z;
      fx.burst(P(b.x, 1, b.z), { n: few ? 14 : 32, colors: [TEAM_COL[b.team], '#ffffff', '#ffd34d', '#ff9fb8'], shape: STAR, speed: 5, up: 5, size: .34, life: 1, grav: 7 });
      fx.puff(P(b.x, .3, b.z), { n: 12, color: ['#ffffff'], size: .6, speed: 3 }); wave(b.x, b.z, 3.2, '#ffffff', .5);
      const bl = balloonModel(b.team), body = b.body.clone(); body.scale.multiplyScalar(.8); bl.add(body); bl.position.set(b.x, 0, b.z); const x0 = b.x, z0 = b.z;
      q(bl, 2.6, u => { bl.position.set(x0 + Math.sin(u * 9) * .3, ease(u) * 9, z0); bl.rotation.y = u * 5; bl.scale.setScalar(u > .8 ? (1 - u) / .2 : 1); });
      if (ev.b === meId || ev.a === meId) shake.kick(.35); return; }
    if (t === 'tw') { const b = ents.get(ev.b); if (!b) return; towerFall(b); shake.kick(near(b, 22) ? .6 : .2); cheer(b.team === 'b' ? 'r' : 'b'); return; }
    if (t === 'camp') { const b = ents.get(ev.b); if (!b) return; b.dying = T; fx.burst(P(b.x, 1, b.z), { n: few ? 10 : 22, colors: ['#7ad66b', '#ffd34d', '#ffffff', '#c98f58'], shape: CONF, speed: 4, up: 4, size: .3, life: .9 }); wave(b.x, b.z, 3, '#ffd34d', .5); return; }
    if (t === 'jarU') { fx.burst(P(ev.x, 1.2, ev.z), { n: few ? 14 : 36, colors: ['#fff27a', '#ffd34d', '#ffffff'], speed: 4, up: 3, size: .3, life: 1 }); wave(ev.x, ev.z, 5, '#fff27a', .6); return; }
    if (t === 'whale') { const w = [...ents.values()].find(e => e.k === 'w'); const x = ev.x, z = ev.z; fx.burst(P(x, 5, z), { n: few ? 24 : 60, colors: ['#8fd8ff', '#ffd34d', '#ffffff', '#ff9fd0'], shape: CONF, speed: 6, up: 5, size: .4, life: 1.4 }); wave(x, z, 7, '#ffffff', .8); shake.kick(.25); if (w) w.dying = T; return; }
    if (t === 'buff') { const b = posOf(ev.b); if (b) { wave(b.x, b.z, 2.2, ev.k === 'cozy' ? '#ff9fd0' : '#ffd34d', .6); fx.sparkle(P(b.x, 1, b.z), { n: 12, colors: ev.k === 'cozy' ? ['#ff9fd0', '#ffffff'] : ['#ffd34d', '#ffffff'], r: 1 }); } return; }
    if (t === 'back') { const b = ents.get(ev.b); if (b) { b.koT = 0; b.backT = T; fx.sparkle(P(b.tx, .8, b.tz), { n: 14, colors: [TEAM_COL[b.team], '#ffffff'], r: 1 }); wave(b.tx, b.tz, 2, TEAM_COL[b.team], .5); } return; }
    if (t === 'bell') { const a = posOf(ev.a); if (a) { wave(a.x, a.z, 2, '#ffd34d', .35); } const p = P(ev.x / 1, 1.2, ev.z / 1); fx.burst(p, { n: 14, colors: ['#ffd34d', '#ffffff', '#ff9f43'], shape: STAR, speed: 4, up: 3, size: .35, life: .5 }); flashDisc(ev.x, ev.z, 1.6, '#ffd34d', .3); return; }
    if (t === 'ping') { const col = ev.k === 'go' ? '#7be36a' : ev.k === 'care' ? '#ffd34d' : '#ff5a4a'; wave(ev.x, ev.z, 2.4, col, .8, .3); setTimeout(() => wave(ev.x, ev.z, 2.4, col, .8, .3), 280); return; }
    if (t === 'end') { const loser = [...ents.values()].find(e => e.k === 'B' && e.team !== ev.w); if (loser) beaconPop(loser); cheer(ev.w); return; }
    if (t === 'storm') { shake.kick(.2); return; }
  }
  function near(e, r) { const m = hereMe(); return m && Math.hypot(m.x - e.x, m.z - e.z) < r; }
  function hereMe() { const e = ents.get(meId); return e && !e.gone ? e : null; }
  function towerFall(b) {
    if (b.fell) return; b.fell = T;
    fx.puff(P(b.x, .4, b.z), { n: few ? 10 : 22, color: ['#fff4e2', '#e9d49c', '#ffffff'], size: 1, speed: 4, life: .9 });
    fx.burst(P(b.x, 3.5, b.z), { n: few ? 14 : 30, colors: ['#c98f58', '#8a5a3a', TEAM_COL[b.team], '#ffffff'], shape: CONF, speed: 6, up: 6, size: .4, life: 1.2, grav: 9 });
    wave(b.x, b.z, 5, '#fff4e2', .6, .25, true);
  }
  function beaconPop(b) {
    fx.confetti(P(b.x, 12, b.z), { n: few ? 60 : 140, w: 10, h: 10, s: myTeam && myTeam !== b.team ? 'me' : ([...ents.values()].find(e => e.k === 'h' && e.team !== b.team)?.seat ?? 'me') });
    fx.burst(P(b.x, 8.5, b.z), { n: few ? 20 : 50, colors: ['#ffffff', '#ffd34d', TEAM_COL[b.team]], shape: STAR, speed: 9, up: 6, size: .5, life: 1.6, grav: 5 });
    wave(b.x, b.z, 9, '#ffffff', .9, .3, true); shake.kick(.7); b.fell = T;
  }
  // powers: what each one looks like, whoever cast it (the server already settled what it did)
  function castFx(ev) {
    const a = ents.get(ev.a), el = ev.el, col = FX_COL[el] || '#ffffff', lt = FX_LT[el] || '#ffffff', k = ev.kind, x = ev.x, z = ev.z, x2 = ev.x2, z2 = ev.z2, sp = AB[k] || {};
    if (a) a.cast = 1;
    // every power starts the same way: a ring and a flash in the pet's element
    wave(x, z, 1.7, col, .35, .22, true); glowAt(x, a ? a.H * .6 : 1, z, lt, 2.8, .22);
    // moves: a trail in the element's colour, sparks along the way, a ring where it ends
    if (k === 'dash' || k === 'hopback' || k === 'leap') {
      const dur = Math.max(.05, (ev.ms || 200) / 1000);
      if (a) a.mv = { fx: x, fz: z, tx: x2, tz: z2, t0: T, dur, kind: k, col, lt };
      fx.puff(P(x, .2, z), { n: 8, color: ['#ffffff', '#fff4e2'], size: .5, speed: 2.6 });
      fx.burst(P(x, .6, z), { n: few ? 5 : 10, colors: [col, lt], shape: STAR, speed: 3, up: 2, size: .3, life: .45 });
      if (k === 'leap') flashDisc(x2, z2, 1.9, col, dur + .25); else streak(x, z, x2, z2, col, k === 'dash' ? 1.2 : .85, .5, dur);
      return;
    }
    if (k === 'blink') { streak(x, z, x2, z2, lt, .4, .35); strike(x, z, col, lt, 1.3, RING); strike(x2, z2, col, lt, 1.7, RING);
      if (a) { a.x = a.tx = x2; a.z = a.tz = z2; a.punch = 1.2; } return; }
    // lines: a beam to where it landed, sparks along it, a strike on the pet it caught
    if (sp.t === 'line' && k !== 'triple' && !sp.ult) {
      const tongue = k === 'root' && HEROES[a?.hero]?.q === 'root';
      const c2 = k === 'scorch' ? '#ff8a3c' : k === 'chill' ? '#9fdcff' : k === 'drain' || k === 'pull' || tongue ? '#ff8aa6' : col, l2 = k === 'chill' ? '#ffffff' : lt;
      rayFx(x, z, x2, z2, c2, l2, k === 'bolt' ? .6 : .45, k === 'pull' ? .6 : .5);
      if (k === 'bolt') bolt(x, .95, z, x2, .95, z2, '#ffffff', .3);
      const n = few ? 4 : 9; for (let i = 1; i <= n; i++) { const u = i / (n + 1); fx.burst(P(x + (x2 - x) * u, .8, z + (z2 - z) * u), { n: 1, colors: [c2, l2], shape: k === 'chill' ? RING : k === 'scorch' ? DOT : STAR, speed: 1.2, up: k === 'scorch' ? 2.4 : 1, size: .3, life: .55, grav: k === 'scorch' ? -2 : 2, drag: 3 }); }
      const b = ev.b && posOf(ev.b);
      if (!b) { wave(x2, z2, .9, c2, .3); return; }
      strike(x2, z2, c2, l2, k === 'bolt' ? 2 : 1.4, k === 'chill' ? RING : STAR);
      if (k === 'root') spikes(x2, z2, .9, 6, spikeGeo, '#4f9e48', 1.4, .7);
      if (k === 'scorch' && !few) for (let i = 0; i < 6; i++) fx.rise(P(x2 + (Math.random() - .5) * .9, .3, z2 + (Math.random() - .5) * .9), { color: ['#ff7a2f', '#ffd34d'], size: .34, life: .7, speed: 2, wobble: .6 });
      if (k === 'chill') flashDisc(x2, z2, 1.5, '#bfeaff', .7);
      if (k === 'drain' && a) { halo(a, '#7be36a'); for (let i = 0; i < (few ? 3 : 6); i++) fx.rise(P(x + (Math.random() - .5), .3, z + (Math.random() - .5)), { color: ['#7be36a', '#c8ffb0'], size: .26, life: .8, speed: 1.6, shape: HEART }); }
      if (k === 'bolt' && a && near(a, 14)) shake.kick(.15);
      return; }
    if (k === 'triple') {
      const d = Math.hypot(x2 - x, z2 - z);
      for (let i = 0; i < 3; i++) setTimeout(() => { if (!world) return; if (ev.b && posOf(ev.b)) shot(ev.a, ev.b, d / 24 * 1000, 1); else shot(ev.a, 0, d / 24 * 1000, 1, [x, z], [x2 + (i - 1) * .4, z2]); }, i * 110);
      return; }
    // boons round the caster or thrown to a spot: a soft disc, rising sparks, and a halo (or a bubble for shields) on every friend reached
    if (sp.heal || sp.shield || sp.zoom) {
      const cx = sp.t === 'point' ? x2 : x, cz = sp.t === 'point' ? z2 : z, r = sp.t === 'point' ? sp.a : sp.r, c2 = sp.heal ? '#7be36a' : sp.zoom ? '#ffe45a' : '#ffd98a', l2 = sp.heal ? '#d8ffc4' : '#fffbd0';
      flashDisc(cx, cz, r, c2, .55); wave(cx, cz, r, c2, .55, .2, true); wave(cx, cz, r * .6, l2, .4, .24);
      for (let i = 0; i < (few ? 6 : 16); i++) { const an = Math.random() * 6.28, d = Math.random() * r; fx.rise(P(cx + Math.cos(an) * d, .2, cz + Math.sin(an) * d), { color: [c2, l2], size: .28, life: .9, speed: sp.zoom ? 2.8 : 1.6, shape: sp.heal ? (i % 3 ? DOT : HEART) : i % 2 ? DOT : STAR }); }
      for (const e of sp.own || sp.zoom ? (a ? [a] : []) : friendsIn(a, cx, cz, r)) { if (sp.shield) dome(e, c2, e.H * .95 + .5); else halo(e, c2); }
      return; }
    // sweeps round the caster
    if (k === 'spin' || k === 'gust' || k === 'stomp') { const r = sp.r;
      flashDisc(x, z, r, col, .4); wave(x, z, r, k === 'spin' ? col : '#fff4e2', .45, .2, true); wave(x, z, r * .6, lt, .32, .24);
      if (k === 'spin') { whirl(x, z, r, col, lt); fx.burst(P(x, .5, z), { n: few ? 8 : 18, colors: [col, lt, '#ffffff'], shape: DOT, speed: 5, up: 1.5, size: .3, life: .5 }); }
      if (k === 'gust') { for (let i = 1; i < 3; i++) setTimeout(() => world && wave(x, z, r * (1 + i * .12), '#ffffff', .4, .2 + i * .15, true), i * 80);
        fx.burst(P(x, .7, z), { n: few ? 8 : 20, colors: ['#ffffff', lt, col], shape: RING, speed: 8, up: 1, size: .34, life: .5, drag: 2 }); fx.puff(P(x, .3, z), { n: few ? 6 : 12, color: ['#ffffff', '#eef6ff'], size: .6, speed: 6 }); }
      if (k === 'stomp') { fx.puff(P(x, .2, z), { n: few ? 10 : 20, color: ['#fff4e2', '#e9d49c'], size: .7, speed: 5 }); fx.burst(P(x, .3, z), { n: few ? 6 : 14, colors: ['#a59a8c', '#c98f58', '#ffffff'], shape: DOT, speed: 5, up: 4, size: .26, life: .6, grav: 12 });
        if (a && near(a, 14)) shake.kick(a.id === meId ? .35 : .18); }
      if (a) a.punch = 1; return; }
    // thrown at a spot
    if (k === 'flare' || k === 'snare' || k === 'puddle' || k === 'burst') { const r = sp.a, c2 = k === 'flare' ? '#ff8a3c' : col;
      flashDisc(x2, z2, r, c2, k === 'puddle' ? .9 : .6); wave(x2, z2, r, c2, .45, .2, true); wave(x2, z2, r * .55, lt, .32, .24); glowAt(x2, .8, z2, lt, r * 1.6, .25);
      if (k === 'snare') { spikes(x2, z2, r * .7, 7, spikeGeo, '#4f9e48', 1.2, .7); fx.burst(P(x2, .5, z2), { n: few ? 6 : 14, colors: ['#7ad66b', '#4f9e48', '#d8ffc4'], shape: CONF, speed: 4, up: 3.4, size: .3, life: .7 }); }
      if (k === 'flare') { fx.burst(P(x2, .5, z2), { n: few ? 10 : 22, colors: ['#ff8a3c', '#ffd34d', '#ffffff'], shape: STAR, speed: 4, up: 5, size: .32, life: .6, grav: 8 });
        for (let i = 0; i < (few ? 5 : 12); i++) { const an = Math.random() * 6.28, d = Math.random() * r * .9; fx.rise(P(x2 + Math.cos(an) * d, .2, z2 + Math.sin(an) * d), { color: ['#ff7a2f', '#ffd34d', '#ff4a2a'], size: .4, life: .8, speed: 2.4, wobble: .6 }); } }
      if (k === 'puddle') { fx.burst(P(x2, .4, z2), { n: few ? 8 : 18, colors: [col, '#ffffff', lt], shape: el === 'Tide' ? RING : DOT, speed: 3.6, up: 4, size: .3, life: .6, grav: 10 });
        if (el !== 'Tide') fx.burst(P(x2, .4, z2), { n: 10, colors: ['#8a5a3a', '#c98f58'], shape: STAR, speed: 3, up: 3, size: .3, life: .6 }); }
      if (k === 'burst') { if (el === 'Stone') for (let i = 0; i < (few ? 6 : 12); i++) { const an = Math.random() * 6.28, d = Math.random() * r * .9, px = x2 + Math.cos(an) * d, pz = z2 + Math.sin(an) * d, m = new THREE.Mesh(pebGeo, toonOf('#a59a8c')), dl = Math.random() * .25;
          q(m, .55 + dl, (u, mm, tt) => { const k2 = Math.max(0, (tt - dl) / .3); mm.position.set(px, Math.max(.1, 6 - k2 * k2 * 6), pz); mm.scale.setScalar(1.4); mm.rotation.x = tt * 8; if (k2 >= 1 && !mm.userData.hit) { mm.userData.hit = 1; fx.puff(P(px, .2, pz), { n: 3, color: ['#fff4e2'], size: .4, speed: 1.5 }); } }); }
        else fx.burst(P(x2, .6, z2), { n: few ? 12 : 26, colors: [col, '#ffffff', '#ff9fd0', lt], shape: RING, speed: 4.6, up: 4, size: .34, life: .6, grav: 6 }); }
      return; }
    if (sp.ult) { // an ultimate: the role's shape, drawn with the element's colours and flourish (a bred pet adds its second element's)
      const U = sp.ult, EC = { Tide: '#4fb8ff', Ember: '#ff7a2f', Leaf: '#4f9e48', Spark: '#ffe14a', Stone: '#a59a8c' };
      const flourish = (E, cx, cz, r, big) => { const n = (few ? .5 : 1) * (big ? 1 : .4);
        if (E === 'Tide') { for (let i = 0; i < (big ? 3 : 1); i++) setTimeout(() => world && wave(cx, cz, r * (.6 + i * .25), '#7fd1ff', .5, .3 + i * .1, true), i * 90);
          fx.burst(P(cx, .5, cz), { n: Math.round(36 * n), colors: ['#4fb8ff', '#bfeaff', '#ffffff'], shape: RING, speed: 7, up: 5, size: .4, life: .9, grav: 9 }); }
        if (E === 'Ember') { for (let i = 0; i < Math.round(30 * n); i++) { const an = Math.random() * 6.28, d = Math.random() * r; fx.rise(P(cx + Math.cos(an) * d, .2, cz + Math.sin(an) * d), { color: ['#ff7a2f', '#ffd34d', '#ff4a2a'], size: .5, life: .9, speed: 3, wobble: .6, shape: DOT }); }
          fx.burst(P(cx, .5, cz), { n: Math.round(22 * n), colors: ['#ff7a2f', '#ffd34d', '#ffffff'], shape: STAR, speed: 6, up: 5, size: .4, life: .7 }); }
        if (E === 'Leaf') { spikes(cx, cz, r, Math.max(4, Math.round(16 * n)), spikeGeo, '#4f9e48', big ? 2.2 : 1.4, 1.2); fx.burst(P(cx, .5, cz), { n: Math.round(20 * n), colors: ['#7ad66b', '#4f9e48', '#c8ffb0'], shape: CONF, speed: 5, up: 4, size: .34, life: .9 }); }
        if (E === 'Spark') { for (let i = 0; i < Math.max(1, Math.round(6 * n)); i++) { const an = Math.random() * 6.28, d = Math.random() * r; bolt(cx + Math.cos(an) * d, 9, cz + Math.sin(an) * d, cx + Math.cos(an) * d, 0, cz + Math.sin(an) * d, '#fff27a', .3); }
          fx.burst(P(cx, .5, cz), { n: Math.round(26 * n), colors: ['#fff27a', '#ffffff', '#ffe14a'], shape: STAR, speed: 7, up: 4, size: .34, life: .5 }); }
        if (E === 'Stone') { spikes(cx, cz, r * .9, Math.max(4, Math.round(12 * n)), pillarGeo, '#a59a8c', big ? 1.6 : 1.1, 1); fx.puff(P(cx, .3, cz), { n: Math.round(14 * n) + 2, color: ['#fff4e2', '#d9cfc4'], size: .8, speed: 4 }); } };
      const spot = (cx, cz, r, big) => { flashDisc(cx, cz, r, EC[U.el], big ? .7 : .5); wave(cx, cz, r, EC[U.el], .6, .2, true); if (big) { wave(cx, cz, r * .6, '#ffffff', .4, .3); glowAt(cx, 1, cz, lt, r * 1.8, .3); }
        flourish(U.el, cx, cz, r, big); if (U.el2) flourish(U.el2, cx, cz, r * .7, false); };
      if (sp.t === 'line') { const n = 6, r = sp.w * .9; for (let i = 0; i < n; i++) { const u = (i + .5) / n, wx = x + (x2 - x) * u, wz = z + (z2 - z) * u; setTimeout(() => world && spot(wx, wz, r, false), i * 55); } }
      else spot(x2, z2, sp.a || sp.r, true);
      if (U.role === 'Guardian' || U.role === 'Helper') wave(x2, z2, (sp.a || sp.r) * 1.02, '#ffffff', .8, .12, true); // the friendly edge of a wall or a blessing
      if (a && near(P(x2, 0, z2), 18)) shake.kick(U.role === 'Bruiser' ? .5 : .35);
      return; }
  }

  // ---------- the pick screen: your pet standing on the home pad ----------
  let preview = null, previewKey = '', previewTeam = 'b';
  function setPreview(heroKey, team) {
    if (heroKey === previewKey && team === previewTeam) return; previewKey = heroKey || ''; previewTeam = team || 'b';
    if (preview) { scene.remove(preview); preview = null; }
    if (!heroKey || !M) return;
    preview = heroOf(heroKey); preview.scale.setScalar(1.25); const b = M.spawn(previewTeam); preview.position.set(b.x, .1, b.z); preview.userData.t0 = T; scene.add(preview);
    fx.burst(P(b.x, 1.2, b.z), { n: 18, colors: [EL_COL[HEROES[heroKey].el], '#ffffff', '#ffd34d'], shape: STAR, speed: 3, up: 4, size: .3, life: .8 }); wave(b.x, b.z, 2.6, EL_COL[HEROES[heroKey].el], .5);
  }

  // ---------- camera ----------
  let cw = 0, ch = 0, rw = 0, rh = 0, camX = 0, camZ = 0, camD = 30, lastCam = null, look = null, zoom = 1;
  const ro = new ResizeObserver(es => { const b = es[es.length - 1].contentRect; rw = b.width; rh = b.height; }); ro.observe(canvas);
  const TILT = 56 * Math.PI / 180;
  function fit() { camera.aspect = cw / ch; camera.updateProjectionMatrix(); const portrait = ch > cw; camD = (portrait ? 28 : 25) * zoom; }
  function lookAt(x, z) { look = x == null ? null : { x, z }; }
  function setZoom(k) { zoom = Math.max(.75, Math.min(1.35, k)); if (cw) fit(); }

  // ---------- every frame ----------
  const T0 = performance.now() / 1000;
  const walkers = [];
  const loop = frameLoop(dt => {
    if (!canvas.isConnected) return;
    if (rw !== cw || rh !== ch) { cw = rw; ch = rh; if (cw && ch) { renderer.setSize(cw, ch, false); fit(); } }
    if (!cw || !ch) return;
    T = performance.now() / 1000 - T0;
    if (!M) { renderer.render(scene, camera); return; }
    camera.getWorldQuaternion(bq); right.set(1, 0, 0).applyQuaternion(bq); upv.set(0, 1, 0).applyQuaternion(bq); nb = 0;
    walkers.length = 0;
    night = isNight();
    for (const [id, e] of ents) {
      // where it is drawn: yours where your page walks it, a power's dash along its exact line, others eased to the server's spot
      if (id === meId && mine && !(e.fl & 1)) { e.x = mine.x; e.z = mine.z; e.tf = mine.f; e.walking = mine.moving; }
      else if (e.mv && T - e.mv.t0 < e.mv.dur) { const u = (T - e.mv.t0) / e.mv.dur; e.x = e.mv.fx + (e.mv.tx - e.mv.fx) * u; e.z = e.mv.fz + (e.mv.tz - e.mv.fz) * u; e.tf = Math.atan2(e.mv.tx - e.mv.fx, e.mv.tz - e.mv.fz) + (e.mv.kind === 'hopback' ? Math.PI : 0); }
      else { const dx = e.tx - e.x, dz = e.tz - e.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-dt * 14); e.walking = d > .04; e.x += dx * k; e.z += dz * k; }
      if (e.mv && e.mv.col && T - e.mv.t0 < e.mv.dur && (e.mv.p = (e.mv.p || 0) - dt) <= 0) { e.mv.p = few ? .07 : .028; fx.burst(P(e.x, .7, e.z), { n: 2, colors: [e.mv.col, e.mv.lt], speed: .9, up: .5, size: .36, life: .42, shape: DOT, drag: 3 }); }
      if (e.mv && T - e.mv.t0 >= e.mv.dur) { if (e.mv.kind !== 'leap' && e.id !== meId) { e.x = e.mv.tx; e.z = e.mv.tz; } fx.puff(P(e.x, .2, e.z), { n: 6, color: ['#ffffff', '#fff4e2'], size: .45, speed: 2 }); wave(e.x, e.z, e.mv.kind === 'leap' ? 2.2 : 1.4, e.mv.col || '#fff4e2', .35, .22, true); if (e.mv.kind === 'leap') { glowAt(e.x, .8, e.z, e.mv.lt || '#ffffff', 3.4, .25); shake.kick(e.id === meId ? .15 : 0); } e.mv = null; }
      e.face += wrapA(e.tf - e.face) * Math.min(1, dt * 14);
      e.amt += ((e.walking ? 1 : 0) - e.amt) * Math.min(1, dt * 10); e.ph += dt * 13 * Math.max(.001, e.amt);
      e.lag += (e.hp - e.lag) * (T > (e.lagAt || 0) ? Math.min(1, dt * 4) : 0);
      const down = !!(e.fl & 1), struct = e.k === 't' || e.k === 'B';
      // shown, appearing, fading out of sight, gone for good
      let vis = !e.gone, sc = 1;
      if (e.gone) { const u = (T - e.goneT) / .18; if (u >= 1) { if (e.k === 'm' || e.k === 'd' || T - e.goneT > 8) { dropEnt(e); ents.delete(id); continue; } e.g.visible = false; continue; } sc = 1 - u; }
      if (e.dying) { const u = (T - e.dying) / .25; sc *= Math.max(.01, 1 - u); if (e.k === 'm' && u >= 1) { e.g.visible = false; continue; } if (e.k !== 'm' && !down) e.dying = 0; }
      if ((e.k === 'm' || e.k === 'h' || e.k === 'c') && T - e.born < .3) sc *= ease((T - e.born) / .3) * 1.1 - Math.max(0, (T - e.born - .2)) * .5;
      if (e.k === 'h' && down) { vis = false; }
      if ((e.k === 'c' || e.k === 'w') && down) { vis = false; }
      e.g.visible = vis; if (!vis) continue;
      // body animation: hops when walking, lunges at what it hits, squashes on a power, jolts when hit
      const b = e.body; e.lunge = Math.max(0, e.lunge - dt * 6); e.punch = Math.max(0, e.punch - dt * 7); e.cast = Math.max(0, e.cast - dt * 4); e.flash = Math.max(0, e.flash - dt * 8);
      let y = e.fly || 0, lx = 0, lz = 0;
      if (e.gem) { e.gem.rotation.y = T * 2; e.crown.position.y = e.H + .62 + Math.sin(T * 2.2) * .06; }
      if (!struct && e.k !== 'd') {
        const hop = Math.abs(Math.sin(e.ph)) * (e.k === 'm' ? .16 : .2) * e.amt; y += hop;
        if (e.fly) y += Math.sin(T * .8 + e.id) * .35;
        const l = Math.sin(Math.min(1, e.lunge) * Math.PI) * (e.lungeR ? -.12 : .42); lx = Math.sin(e.lungeDir) * l; lz = Math.cos(e.lungeDir) * l;
        if (e.mv && e.mv.kind === 'leap') { const u = (T - e.mv.t0) / e.mv.dur; y += Math.sin(u * Math.PI) * 3.2; }
        const sq = 1 + e.cast * .25 * Math.sin(e.cast * 9) + e.punch * .12, wob = Math.sin(e.ph * 2) * .05 * e.amt;
        b.scale.set(sq + wob, 1 / sq - wob + (e.amt ? .03 : 0), sq + wob);
        b.rotation.y = e.face; b.rotation.z = e.punch * Math.sin(T * 50) * .08;
        if (e.k === 'h' && b.children[0]) wiggle(b.children[0], T, e.id, e.amt * .6 + (e.lunge > 0 ? 1 : 0));
      }
      if (e.k === 'm' && e.scarf) e.scarf.visible = true;
      e.g.position.set(e.x + lx, 0, e.z + lz); b.position.y = y; e.g.scale.setScalar(Math.max(.01, sc));
      if (e.blob) { e.blob.position.set(-lx, .12, -lz); e.blob.visible = !e.fly; }
      // structures: lamps glow at night and flare as they fire, a fallen Lookout lies in a heap
      if (struct) {
        const ud = b.userData;
        if (e.hp <= 0) { if (!e.fell) { e.fell = T - 5; } const u = Math.min(1, (T - e.fell) / 1.1); b.rotation.set(e.k === 't' ? ease(u) * 1.25 : 0, 0, e.k === 't' ? ease(u) * .3 : 0); b.position.y = -ease(u) * (e.k === 't' ? 1.6 : 3.5); if (ud.lamp) ud.lamp.visible = false; if (ud.beam) ud.beam.material.opacity = 0; }
        else { e.lampHot = Math.max(0, (e.lampHot || 0) - dt * 4); const shake2 = e.punch * .05; b.position.x = Math.sin(T * 60) * shake2; b.position.y = 0;
          if (ud.lamp) { ud.lamp.material.color.set(e.lampHot > .1 ? '#ffffff' : night ? '#ffe08a' : '#ffe9a8'); ud.lamp.scale.setScalar(1 + e.lampHot * .12); }
          if (ud.pivot) { const sn = e.k === 'B' ? (snuffOf[e.team === 'b' ? 'r' : 'b'] || 0) / 100 : 0, fl = sn > 0 ? .75 + .25 * Math.sin(T * 23) * Math.sin(T * 7) : 1;
            ud.pivot.rotation.y = T * .6 * (1 - sn * .8); ud.beam.material.opacity = (night ? .2 : .06) * (1 - sn) * fl;
            if (ud.glass) ud.glass.material.color.set('#fff2b0').lerp(tcol.set('#3a3550'), sn * (2 - fl)); } }
      }
      if (e.k === 'd' && b.userData.bulb) b.userData.bulb.scale.setScalar(1 + Math.sin(T * 4 + e.id) * .15);
      // little status marks: shield bubble, roots, burning, slowed, Nimbus
      if (e.k === 'm' && (e.fl & 2048) && !few && Math.random() < dt * 3) fx.sparkle(P(e.x, .9, e.z), { n: 1, colors: [TEAM_COL[e.team], '#ffffff'], r: .2, size: .18 }); // marching to a drum
      if (e.k === 'h') {
        if (e.fl & 16) { if (!e.bubble) { e.bubble = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: .28, depthWrite: false })); e.g.add(e.bubble); } e.bubble.visible = true; e.bubble.position.y = .75; e.bubble.scale.setScalar(1.05 + Math.sin(T * 6) * .04); }
        else if (e.bubble) e.bubble.visible = false;
        if (e.fl & 4) { if (!e.vine) { e.vine = new THREE.Mesh(rootGeo, toonOf('#4f9e48')); e.g.add(e.vine); } e.vine.visible = true; e.vine.position.y = .25; e.vine.rotation.y = T * 2; } else if (e.vine) e.vine.visible = false;
        if ((e.fl & 32) && !few && Math.random() < dt * 14) fx.rise(P(e.x + (Math.random() - .5) * .6, .6, e.z + (Math.random() - .5) * .6), { color: ['#ff7a2f', '#ffd34d'], size: .22, life: .5, speed: 1.8, wobble: .4 });
        if ((e.fl & 8) && !few && Math.random() < dt * 6) fx.rise(P(e.x + (Math.random() - .5) * .7, 1.3, e.z + (Math.random() - .5) * .7), { color: ['#9fd6ff'], size: .18, life: .5, speed: -1.2, wobble: .1 });
        if ((e.fl & 1024) && Math.random() < dt * (few ? 5 : 14)) { const a = Math.random() * 6.28; fx.sparkle(P(e.x + Math.cos(a) * .9, .2 + Math.random() * 1.6, e.z + Math.sin(a) * .9), { n: 1, colors: ['#bfe9ff', '#7fd1ff', '#ffffff'], r: .15, size: .22 }); } // flying home: a swirl of light
        if ((e.fl & 512) && Math.random() < dt * (few ? 3 : 9)) fx.sparkle(P(e.x + Math.sin(T * 3 + e.id) * .7, 1.2 + Math.sin(T * 5) * .2, e.z + Math.cos(T * 3 + e.id) * .7), { n: 1, colors: ['#fff27a', '#ffd34d'], r: .2, size: .2 }); // a firefly jar
        if ((e.fl & 256) && !few && Math.random() < dt * 4) fx.sparkle(P(e.x, 1.6, e.z), { n: 1, colors: ['#ffffff', '#cfe8ff'], r: .5, size: .18 });
        if ((e.fl & 64) && !few && Math.random() < dt * 40) fx.burst(P(e.x, .5, e.z), { n: 1, colors: [TEAM_COL[e.team], '#ffffff'], speed: .3, up: .3, size: .35, life: .3, shape: DOT, grav: 0 });
        if (e.amt > .6 && !few && (e.dust = (e.dust || 0) - dt) < 0) { e.dust = .16; fx.puff(P(e.x - Math.sin(e.face) * .3, .1, e.z - Math.cos(e.face) * .3), { n: 1, color: ['#ffffff', '#fff4e2'], size: .22, speed: .4, life: .35 }); }
        walkers.push(e);
      }
      // health bars over everything still standing
      const top = (e.fly || 0) + e.H + (e.k === 'h' ? .45 : e.k === 'm' ? .3 : .5);
      if (!(struct && e.hp <= 0) && e.k !== 'w' || (e.k === 'w' && e.hp < e.max)) { if (e.k !== 'd' && e.k !== 'B' && ((e.k !== 'c' && e.k !== 'm') || e.hp < e.max)) hpBar(e, top); } // camps and parade babies show a bar only once hurt: a full parade was a pile of bars
      e.sy = top;
    }
    barMesh.count = nb; barMesh.instanceMatrix.needsUpdate = true; if (barMesh.instanceColor) barMesh.instanceColor.needsUpdate = true;
    swayGrass(walkers);
    stepShots(dt); stepQuick(dt);
    // markers
    if (moveMark.visible) { markT += dt; const u = markT / .45; moveMark.scale.setScalar(1.3 - u * .7); moveMark.material.opacity = 1 - u; if (u >= 1) moveMark.visible = false; }
    const hv = hoverId ? ents.get(hoverId) : null, tg = tgtId ? ents.get(tgtId) : null, rr = hv && !hv.gone ? hv : tg && !tg.gone ? tg : null;
    if (rr && rr.g.visible) { hoverRing.visible = true; hoverRing.position.set(rr.x, GY.hover, rr.z); hoverRing.scale.setScalar(rr.R * 1.15 * (1 + Math.sin(T * 8) * .05)); hoverRing.material.color.set(rr.team === myTeam ? '#4fa8ff' : rr.team === 'n' ? '#ffb547' : '#ff5a4a'); }
    else hoverRing.visible = false;
    const tr = hv && (hv.k === 't' || hv.k === 'B') && hv.hp > 0 ? hv : null;
    rangeRing.visible = !!tr; if (tr) { rangeRing.position.set(tr.x, GY.hover, tr.z); rangeRing.scale.setScalar(tr.k === 'B' ? 9 : 8.5); rangeRing.material.color.set(tr.team === myTeam ? '#4fa8ff' : '#ff5a4a'); }
    const me = hereMe(); reachRing.visible = !!(me && hv && hv.team !== myTeam && !aimSpec); if (reachRing.visible) { reachRing.position.set(me.x, GY.hover, me.z); reachRing.scale.setScalar(myReach); }
    drawAim();
    // water shimmer, folk at home, the pick-screen pet
    if (waterM) waterM.color.set(night ? '#2f6c9a' : WATER); if (foamM) foamM.opacity = (night ? .3 : .55) + Math.sin(T * 1.6) * .12;
    for (const f of folk) { f.hop = Math.max(0, f.hop - dt); const h = f.hop > 0 ? Math.abs(Math.sin(T * 10 + f.ph)) * .5 : 0; f.wrap.position.y = .1 + h; animateAvatar(f.av, T, { seed: f.i, hop: h, active: f.hop > 0 }); }
    if (preview) { preview.rotation.y = Math.sin(T * .7) * .6 + .4 * (previewTeam === 'b' ? 1 : -1); const u = T - preview.userData.t0; preview.position.y = .1 + Math.abs(Math.sin(T * 3)) * .12; preview.scale.setScalar(1.25 * Math.min(1, ease(Math.min(1, u * 4)) * 1.08)); if (preview.children[0]) wiggle(preview.children[0], T, 3, .8); }
    if ((fogT -= dt) <= 0) { fogT = .1; paintFog(.1); }
    stepGlades(dt);
    if (fogMesh) fogMesh.visible = !preview; if (puffMesh) { puffMesh.visible = !preview; if (!preview) stepPuffs(dt); }
    // camera: over your pet (or the home pad on the pick screen), eased
    let tx = 0, tz = 0;
    if (preview) { const b = M.spawn(previewTeam); tx = b.x; tz = b.z; }
    else if (look) { tx = look.x; tz = look.z; }
    else if (me) { tx = me.x; tz = me.z; } else { const b = M.base[myTeam]; tx = b.x; tz = b.z; }
    const ease2 = lastCam ? Math.min(1, dt * (preview ? 3 : 7)) : 1; lastCam = 1;
    camX += (tx - camX) * ease2; camZ += (tz - camZ) * ease2;
    const d = camD; // the pick screen keeps the match view: the pet waits on its home pad, the big picture is on the pet card
    camera.position.set(camX, Math.sin(TILT) * d, camZ + Math.cos(TILT) * d);
    camera.lookAt(camX, 0, camZ + (preview ? -.4 : 0));
    shake.apply(camera, dt);
    fx.update(dt, camera, ch);
    renderer.render(scene, camera);
    opts.frame?.(cw, ch);
  }, { onSlow: () => res.lower?.() });

  // ---------- screen helpers for the page ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return { x: (v3.x * .5 + .5) * cw, y: (-v3.y * .5 + .5) * ch, on: v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15 }; }
  function ground(sx, sy) { ndc.set(sx / cw * 2 - 1, -(sy / ch) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plane, hitP) ? { x: hitP.x, z: hitP.z } : null; }
  // the thing under the pointer: the nearest drawn thing whose body covers that spot on screen (generous on phones)
  function pick(sx, sy, pad = 0, pred = null) {
    let best = 0, bd = 1e9;
    for (const e of ents.values()) {
      if (!e.g.visible || e.gone || e.k === 'd' || (e.fl & 1) || ((e.k === 't' || e.k === 'B') && e.hp <= 0)) continue; if (pred && !pred(e)) continue;
      const a = toScreen(e.x, (e.fly || 0) + e.H * .5, e.z), t = toScreen(e.x, (e.fly || 0) + e.H, e.z), f = toScreen(e.x, e.fly || 0, e.z);
      if (!a.on && !t.on && !f.on) continue; // off screen, or behind the camera: a point behind the lens projects mirrored onto the top of the screen, so a click up there used to pick a foe far below and send the pet down to it
      // generous: small pets (parade babies, camps) get a fat target so a quick click still lands on them
      const side = toScreen(e.x + e.R, e.fly || 0, e.z), w = Math.abs(side.x - f.x), small = e.k === 'm' || e.k === 'c' || e.k === 'h';
      const hr = Math.max(Math.abs(t.y - f.y) * (small ? .95 : .6), w * (small ? 1.7 : 1), small ? 34 : 18) + pad, d = Math.hypot(sx - a.x, (sy - a.y) * .85);
      // tall buildings: only the tower itself counts (foot to top, as wide as its base), so a click on the ground beside or behind one is a walk, not an attack
      if (e.k === 't' || e.k === 'B') { const hw = w * 1.1 + pad, dx = Math.abs(sx - f.x); if (dx < hw && sy > t.y - pad && sy < f.y + w * .45 + pad && dx / hw < bd) { bd = dx / hw; best = e.id; } continue; }
      if (d < hr && d / hr < bd) { bd = d / hr; best = e.id; }
    }
    return best;
  }
  function entInfo(id) { const e = ents.get(id); return e && !e.gone ? { x: e.x, z: e.z, top: e.sy || e.H + .5, k: e.k, team: e.team, vis: e.g.visible } : null; }

  return {
    build, setEnts, setGlades, glowGlade, setMine, setMeId, setSeats, setPets, onEv, aim, mark, hover, target, setPreview, lookAt, setZoom, toScreen, ground, pick, entInfo, cheer,
    shake: a => shake.kick(a),
    fogCanvas: () => fogCv, heroes: () => [...ents.values()].filter(e => e.k === 'h' && !e.gone && e.g.visible && !(e.fl & 1)).map(e => ({ id: e.id, seat: e.seat, x: e.x, z: e.z, top: e.sy || 2, team: e.team, lv: e.lv || 1, lx: e.x + right.x * LV_OFF, ly: (e.sy || 2) + right.y * LV_OFF, lz: e.z + right.z * LV_OFF, ls: LV_SQ - .08, ux: upv.x, uy: upv.y, uz: upv.z })), // lx/ly/lz: the middle of the level square left of the health bar, ls its inner size
    built: () => M?.size,
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, fps: loop.fps(), ents: ents.size, fx: fx.count() }),
    dispose() {
      loop.stop(); ro.disconnect(); for (const e of ents.values()) dropEnt(e); ents.clear(); for (const f of folk) { scene.remove(f.wrap); disposeAvatar(f.av); } folk = [];
      clearWorld(); fx.dispose(); for (const s of shots) scene.remove(s.g); shots.length = 0; for (const o of quick) scene.remove(o.mesh); quick.length = 0;
      scene.traverse(o => { if (o.isMesh || o.isPoints) { o.geometry?.dispose(); for (const mt of [].concat(o.material || [])) if (!mt.userData?.shared) mt.dispose?.(); } });
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
