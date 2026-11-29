// Shared look for the 3D minigames: the same toon style, lively surroundings and juicy effects Pet Farm has.
//
//   toonify(root, ink)        flat three-step cartoon shading on every plain mesh under root, plus one dark outline
//                             hull around the whole model (ink = outline thickness, 0 for none). Call bake() first.
//                             Parts flagged userData.dyn are left out of the hull: toonify them on their own.
//   toonMat(material)         the toon stand-in for one MeshStandardMaterial (keeps its map and colours).
//   skyDome(scene, top, low)  a gradient sky ball.
//   clouds(opts)              soft toon clouds (one instanced mesh). Turn the group slowly for drift.
//   island(w, d, opts)        a floating grass island with a rocky underside, flowers, trees and bushes round the rim.
//                             Its top is y = 0 and the clear middle is w by d.
//                             It dresses for the season (season3d.js: snow and snowy pines in winter, blossom in spring,
//                             autumn trees, Halloween pumpkins); season: null keeps the colours and props passed in.
//   birds(parent, R, y, n)    white birds circling far off; returns update(T).
//   petals(parent, span, y)   petals and leaves drifting past (snow in winter); returns update(T).
//   createFx(scene)           particles in one draw call: burst, puff, confetti, sparkle, rise; call update(dt, camera, H).
//   shaker()                  camera shake: kick(strength) and apply(camera, dt) after lookAt.
//   roundDeck(R, opts)        the round wooden floor under the game tables: planks (or painted stripes) cut to the
//                             floor's own outline, so nothing pokes past the edge, and a rounded rim that matches it.
//   rim(color)                a hover or selection rim: show(root) wraps root's outline hull in a glowing copy.
import * as THREE from 'three';
import { bake, hullGeo, hullMat } from './avatar3d.js';
import { fxOf, winSheet } from './winfx.js';
import { drawShape } from './fxart.js';
import { seasonLookNow, lookOf, trim, leafTree } from './season3d.js';
import { WX_LOOK, skyPhase, GLOW } from './weather.js';
import { skyHour } from './seasonpeek.js';
import { wxShown, onWeather, weatherLayer } from './weather3d.js';
export { seasonLookNow } from './season3d.js';

export const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- the toon look ----------
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const _hsl = {}, _tc = new THREE.Color();
const tint = c => { c.getHSL(_hsl); return c.setHSL(_hsl.h, Math.min(1, _hsl.s * 1.12 + (_hsl.s > .04 ? .04 : 0)), Math.min(.97, _hsl.l * 1.05 + .03)); };
const mats = new Map();
export function toonMat(old) {
  const make = () => new THREE.MeshToonMaterial({ color: old.vertexColors || old.map ? old.color.clone() : tint(old.color.clone()), map: old.map || null, vertexColors: !!old.vertexColors,
    transparent: old.transparent, opacity: old.opacity, depthWrite: old.depthWrite, side: old.side,
    emissive: old.emissive?.clone() || new THREE.Color(0), emissiveIntensity: old.emissiveIntensity ?? 1, gradientMap: RAMP });
  if (old.map) return make(); // textured surfaces are one of a kind
  const key = [old.color.getHexString(), +!!old.vertexColors, +!!old.transparent, old.opacity, old.emissive?.getHexString(), old.emissiveIntensity, old.side, +old.depthWrite].join();
  let m = mats.get(key); if (!m) { mats.set(key, m = make()); m.userData.shared = true; }
  return m;
}
// One hull around a whole model: every solid part merged, corners welded so the line has no gaps, drawn inside out.
// Small parts get a thinner line in their own dark shade (hullGeo / inkLook in avatar3d.js).
function inkHull(root, t, color) {
  const meshes = [];
  const walk = o => { for (const m of o.children) {
    if (m.userData.dyn || m.userData.noInk || m.userData.ink || !m.visible) continue;
    if (m.isMesh && !m.isInstancedMesh && !m.material.transparent && !(m.material.emissiveIntensity > 0 && m.material.emissive?.getHex())) meshes.push(m);
    walk(m);
  } };
  walk(root);
  const g = hullGeo(root, meshes, t, color); if (!g) return null;
  const hull = new THREE.Mesh(g, hullMat(t)); hull.userData = { baked: true, ink: true, toon: true }; hull.castShadow = hull.receiveShadow = false;
  return hull;
}
export function toonify(root, ink = 0, { color = '#4a2c22', tinted = true } = {}) {
  root.traverse(m => {
    if (!m.isMesh || m.userData.toon) return;
    if (Array.isArray(m.material)) { m.material = m.material.map(x => x.isMeshStandardMaterial ? toonMat(x) : x); m.userData.toon = true; return; }
    if (!m.material?.isMeshStandardMaterial) return;
    const old = m.material, C = tinted && old.vertexColors && m.userData.baked && m.geometry.attributes.color;
    if (C) { for (let i = 0; i < C.count; i++) { tint(_tc.setRGB(C.getX(i), C.getY(i), C.getZ(i))); C.setXYZ(i, _tc.r, _tc.g, _tc.b); } C.needsUpdate = true; }
    m.material = toonMat(old); m.userData.toon = true;
  });
  if (ink) { const h = inkHull(root, ink, color); if (h) root.add(h); }
  return root;
}
// Frees what a toonified tree made, leaving the shared materials alone.
export function disposeToon(root) {
  root.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!m.userData.shared) { m.map?.dispose(); m.dispose(); } });
}
export const flat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .95, flatShading: true, ...o });

// A dark shell round a single box-like mesh (dice, cards): a slightly bigger copy drawn inside out.
export function shell(mesh, grow = 1.1, color = '#4a2c22') {
  const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })); o.scale.setScalar(grow); o.userData = { ink: true, noInk: true }; mesh.add(o); return o;
}

// ---------- night ----------
// The website's day/night switch (body.night) carries into the games: call nightScene(scene) once the lights,
// sky and clouds exist. It notes the scene's daytime look, then paints it for the current mode: at night a
// starry navy sky, moonlight for sunlight, tinted clouds, a moon, and the islands' lamp posts. The switch can be
// flipped mid-game: setScenesNight(on) repaints every live scene both ways.
// Since 2026-11-25 (Kuba) the skies follow the real clock, like Pet Farm: night after the real sunset (weather.js sunHour) on the player's own
// clock. The day/night switch (body.night) only changes the panels and buttons, never a 3D sky.
// Since 2026-11-26 the change is gradual: a dusk round the real sunset and a dawn round the real sunrise (weather.js sunHour, skyPhase) tint the
// sky, the fog, the light and the clouds warm, then deepen into night; stars and the moon fade in. Lamps light up halfway.
export const skyNow = () => skyPhase(skyHour());
export const isNight = () => skyNow().n >= .5; // past the middle of the dusk, before the middle of the dawn
export const NIGHT_TOP = '#0c1236', NIGHT_LOW = '#2d2b63';
const liveScenes = new Set(); // WeakRefs, so a finished game's scene can still be collected
// It also dresses the scene for the world weather (weather3d.js, the same spell as Pet Farm): a greyer sky and clouds,
// a softer sun, rain or wind streaks, a rainbow. wx: { size } for a scene whose camera roams far from the middle
// (the width of the box of air kept round the view); wx: false for a scene that must stay dry.
export function nightScene(scene, { top = NIGHT_TOP, low = NIGHT_LOW, stars = 320, moon = true, wx = {} } = {}) {
  if (!scene.userData.dayNight) {
    const S = scene.userData.dayNight = { top: new THREE.Color(top), low: new THREE.Color(low), stars, moon, lights: [], domes: [], clouds: [], on: false, ph: null, key: '', wxOpts: wx,
      bg: scene.background?.isColor ? scene.background.clone() : null, fog: scene.fog ? scene.fog.color.clone() : null };
    scene.traverse(o => {
      if (o.isHemisphereLight || o.isDirectionalLight || o.isAmbientLight) S.lights.push({ o, c: o.color.clone(), g: o.groundColor?.clone(), i: o.intensity });
      else if (o.isMesh && o.userData.sky) S.domes.push({ o, day: o.geometry.attributes.color.array.slice() });
      else if (o.isInstancedMesh && o.userData.cloud) S.clouds.push({ o, day: o.material, mix: o.material.clone() });
    });
    if (typeof WeakRef !== 'undefined') liveScenes.add(new WeakRef(scene));
  }
  applyNight(scene, skyNow());
  return isNight();
}
// on: true/false forces full night or full day; leave it out to follow the clock (dusk and dawn included).
export function setScenesNight(on) {
  const ph = on === undefined ? skyNow() : { n: on ? 1 : 0, g: 0, dawn: false };
  for (const r of liveScenes) { const s = r.deref(); if (s) applyNight(s, ph); else liveScenes.delete(r); }
}
// The weather turned over (or a host previews another kind): repaint every live scene for it.
const wxScenes = kind => { for (const r of liveScenes) { const s = r.deref(); if (s) applyNight(s, s.userData.dayNight.ph || skyNow(), kind); else liveScenes.delete(r); } };
if (typeof window === 'object') onWeather(wxScenes);
// The clock moves on: repaint every live scene a small step at a time (a repaint only happens once the step shows).
if (typeof window === 'object') setInterval(() => setScenesNight(), 15_000);
const GREY_DAY = new THREE.Color('#8f9bb3'), GREY_NIGHT = new THREE.Color('#2a2d52'); // Pet Farm's rainy grey, and a moonlit one
const C_HEMI_N = new THREE.Color('#8f9cff'), C_GROUND_N = new THREE.Color('#3b2f5e'), C_MOON = new THREE.Color('#c9d2ff'), C_CLOUD_N = new THREE.Color('#6d72b4'), C_CLOUD_WX = new THREE.Color('#9aa4b8');
const GLOWC = Object.fromEntries(Object.entries(GLOW).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([q, c]) => [q, new THREE.Color(c)]))]));
const _c = new THREE.Color(), _g = new THREE.Color(), _top = new THREE.Color(), _low = new THREE.Color();
function applyNight(scene, ph, kind = wxShown()) {
  const S = scene.userData.dayNight; if (!S) return;
  if (typeof ph === 'boolean') ph = { n: ph ? 1 : 0, g: 0, dawn: false };
  const n = Math.round(ph.n * 100) / 100, gl = Math.round(ph.g * 100) / 100, on = n >= .5, G = GLOWC[ph.dawn ? 'dawn' : 'dusk'];
  if (S.wxOpts === false) kind = 'sunny';
  const key = n + ',' + gl + ph.dawn + kind; if (S.key === key) return; S.key = key; S.on = on; S.ph = { n, g: gl, dawn: ph.dawn };
  scene.traverse(o => { if (o.userData.nightOnly && o !== S.sky) o.visible = on; }); // island lamps
  const W = WX_LOOK[kind] || WX_LOOK.sunny, grey = _g.copy(GREY_DAY).lerp(GREY_NIGHT, n), dull = 1 - W.sky; // dull: how far the sky goes grey
  const glowW = gl * (1 - dull * .7); // cloud cover mutes the glow
  // a day colour through the glow into night
  const shade = (out, day, glow, night) => out.copy(day).lerp(glow, glowW).lerp(night, n);
  if (S.bg && scene.background?.isColor) shade(scene.background, S.bg, G.low, S.low).lerp(grey, dull);
  if (S.fog && scene.fog) shade(scene.fog.color, S.fog, G.low, S.low).lerp(grey, dull);
  for (const { o, c: dc, g, i } of S.lights) {
    o.color.copy(dc); if (g) o.groundColor.copy(g); o.intensity = i;
    if (o.isHemisphereLight) { o.color.lerp(G.hemi, glowW * .8).lerp(C_HEMI_N, .75 * n); o.groundColor.lerp(C_GROUND_N, n); o.intensity *= 1 - .1 * glowW - .45 * n; }
    else if (o.isDirectionalLight) { o.color.lerp(G.sun, glowW * .85).lerp(C_MOON, .8 * n); o.intensity *= 1 - .12 * glowW - .45 * n; }
    else { o.color.lerp(G.hemi, glowW * .6).lerp(C_MOON, .6 * n); o.intensity *= 1 - .4 * n; }
    if (o.isDirectionalLight) o.intensity *= W.sun; else o.intensity *= W.hemi; // a softer sun under cloud, the sky light nearly as bright
  }
  for (const { o, day } of S.domes) { // repaint the dome's gradient
    const g = o.geometry, p = g.attributes.position, col = g.attributes.color;
    col.array.set(day);
    if (glowW || n) { const r = g.boundingSphere?.radius || (g.computeBoundingSphere(), g.boundingSphere.radius);
      for (let i = 0; i < p.count; i++) { const y = Math.min(1, Math.max(0, p.getY(i) / r * 1.5 + .1));
        _top.copy(G.low).lerp(G.top, Math.min(1, y * 1.3)); _low.copy(S.low).lerp(S.top, y);
        _c.fromArray(col.array, i * 3).lerp(_top, glowW).lerp(_low, n); col.setXYZ(i, _c.r, _c.g, _c.b); } }
    if (dull) for (let i = 0; i < p.count; i++) { _c.fromArray(col.array, i * 3).lerp(grey, dull); col.setXYZ(i, _c.r, _c.g, _c.b); }
    col.needsUpdate = true;
  }
  for (const k of S.clouds) {
    if (!glowW && !n && !W.clouds) { k.o.material = k.day; continue; }
    shade(k.mix.color, k.day.color, G.cloud, C_CLOUD_N); if (W.clouds) k.mix.color.lerp(on ? GREY_NIGHT : C_CLOUD_WX, W.clouds); k.o.material = k.mix; // rain clouds
  }
  const U = scene.userData; // the layer lives on the scene, so a game that registers its scene again (kart tracks) keeps one
  if (W.fall || W.wind || W.bow || W.aur || U.wxLayer) { try { (U.wxLayer ||= weatherLayer(scene, S.wxOpts || {})).set(kind, on); } catch {} }
  if (n > .05 && !S.sky) { // stars and moon are made the first time dusk deepens, then faded in and out
    S.sky = new THREE.Group(); S.sky.userData.nightOnly = true; scene.add(S.sky); S.fades = [];
    if (S.stars) { // a fixed dome of stars, far out past the fog
      const pos = new Float32Array(S.stars * 3);
      for (let i = 0; i < S.stars; i++) { const a = hash(i, 71) * 6.283, e = .04 + hash(i, 72) * 1.45, r = 260; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff6d8', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .9, depthWrite: false }));
      pts.renderOrder = -9; S.sky.add(pts); S.fades.push([pts.material, .9]);
    }
    if (S.moon) {
      const grp = new THREE.Group(); grp.position.set(-120, 120, -170); grp.lookAt(0, 0, 0);
      for (const [r, o] of [[9, 1], [13, .25], [19, .1]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: o, depthWrite: false, fog: false })); m.renderOrder = -8; grp.add(m); S.fades.push([m.material, o]); }
      S.sky.add(grp);
    }
  }
  if (S.sky) { // rain clouds hide the stars and the moon; they come out as the dusk deepens
    const a = Math.min(1, Math.max(0, (n - .2) / .6)); S.sky.visible = a > 0 && dull < .3;
    for (const [m, o] of S.fades) m.opacity = o * a;
  }
}

// ---------- sky and clouds ----------
export function skyDome(scene, top, low, { r = 300, k = 1.6, off = .25 } = {}) {
  const g = new THREE.SphereGeometry(r, 16, 10), p = g.attributes.position, col = [], T = new THREE.Color(top), L = new THREE.Color(low), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(L).lerp(T, Math.min(1, Math.max(0, p.getY(i) / r * k + off))); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; m.userData.sky = true; scene.add(m); return m;
}
// near: a sea of clouds below; far: a few big ones round the horizon.
export function clouds({ near = 40, far = 12, below = -9, min = 6, max = 80, color = '#ffffff', seed = 0 } = {}) {
  const grp = new THREE.Group(), puffs = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const cloud = (x, y, z, s) => { for (const [dx, dy, dz, r] of [[0, 0, 0, 1], [.9, -.1, .2, .75], [-.9, -.12, -.1, .7], [.2, .3, -.3, .65]]) puffs.push([x + dx * s, y + dy * s, z + dz * s, r * s]); };
  for (let i = 0; i < near; i++) { const a = hash(i + seed, 1) * 6.283, d = min + hash(i + seed, 2) * max; cloud(Math.cos(a) * d, below - hash(i, 3) * 8 - d * .04, Math.sin(a) * d, 2.2 + hash(i, 4) * 3.2); }
  for (let i = 0; i < far; i++) { const a = hash(i + seed, 5) * 6.283, d = max + 10 + hash(i, 6) * 50; cloud(Math.cos(a) * d, 4 + hash(i, 7) * 22, Math.sin(a) * d, 4 + hash(i, 8) * 4); }
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), toonMat(flat(color)), puffs.length);
  puffs.forEach(([x, y, z, r], i) => im.setMatrixAt(i, m.compose(v.set(x, y, z), q, sc.set(r * 1.2, r * .6, r))));
  im.frustumCulled = false; im.userData.cloud = true; grp.add(im);
  return grp;
}

// ---------- a floating island ----------
// Rough up a shape's lower part so rock looks hand cut.
export function rough(geo, amt, keepY = Infinity) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 10) * 7 + Math.round(y * 10) * 13 + Math.round(z * 10) * 29;
    if (y < keepY) p.setXYZ(i, x + (hash(k, 1) - .5) * amt, y + (hash(k, 2) - .5) * amt * .6, z + (hash(k, 3) - .5) * amt);
  }
  geo.computeVertexNormals(); return geo;
}
export const put = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
export const ico = (p, r, c, x, y, z) => put(p, new THREE.IcosahedronGeometry(r, 0), flat(c), x, y, z);
// Little props for the rim. Each sits on y = 0.
export const PROPS = {
  tree(g, s = 1, c = '#5fb04a') { leafTree(g, s, c, '#86cc5a', '#4a9a45'); },
  pine(g, s = 1) { put(g, new THREE.CylinderGeometry(.07 * s, .1 * s, .4 * s, 6), flat('#8a5a3c'), 0, .2 * s); // four tiers, each turned a little, with a cone or two hanging
    for (let i = 0; i < 4; i++) put(g, new THREE.ConeGeometry((.5 - i * .1) * s, .5 * s, 7), flat(i % 2 ? '#4a9a45' : '#3f8c4a'), 0, (.55 + i * .26) * s).rotation.y = i * .45;
    for (const [a, r, y] of [[.5, .38, .38], [3.1, .3, .64]]) ico(g, .045 * s, '#8a5a3c', Math.sin(a) * r * s, y * s, Math.cos(a) * r * s).scale.y = 1.4; },
  bush(g, s = 1) { const L = [[.3, '#5fb04a', 0, .22, 0], [.23, '#86cc5a', .24, .18, .08], [.2, '#4a9a45', -.23, .15, .08], [.18, '#5fb04a', .02, .16, -.22], [.15, '#86cc5a', -.05, .43, .05]];
    L.forEach(([r, c, x, y, z], i) => put(g, new THREE.DodecahedronGeometry(r * s, 0), flat(c), x * s, y * s, z * s).rotation.set(i * 1.3, i * 2.1, i * .7));
    for (const [i, a, e, c] of [[0, .4, .7, '#ff9fb8'], [0, -.9, .5, '#ffffff'], [1, .9, .5, '#ff9fb8'], [2, -.6, .6, '#ffffff'], [4, .3, .9, '#ff9fb8']]) { const [r, , x, y, z] = L[i], k = r * .86; // blossoms sitting on the lumps
      ico(g, .05 * s, c, (x + Math.sin(a) * Math.cos(e) * k) * s, (y + Math.sin(e) * k) * s, (z + Math.cos(a) * Math.cos(e) * k) * s); } },
  rock(g, s = 1) { const r = put(g, new THREE.DodecahedronGeometry(.3 * s, 0), flat('#a9a6b0'), 0, .16 * s, 0); r.scale.set(1.15, .75, 1); // a boulder, two smaller stones and a cushion of moss
    put(g, new THREE.DodecahedronGeometry(.16 * s, 0), flat('#8a8794'), .28 * s, .09 * s, .12 * s).rotation.set(.4, 1, 0); put(g, new THREE.DodecahedronGeometry(.11 * s, 0), flat('#b9b6bf'), -.3 * s, .07 * s, .14 * s).rotation.set(1, .3, .5);
    const m = put(g, new THREE.SphereGeometry(.2 * s, 7, 3, 0, 6.2832, 0, 1.5708), flat('#6dbb4f'), -.04 * s, .3 * s, 0); m.scale.y = .45; },
  shroom(g, s = 1) { put(g, new THREE.CylinderGeometry(.045 * s, .065 * s, .18 * s, 6), flat('#fff4e2'), 0, .09 * s); put(g, new THREE.CylinderGeometry(.13 * s, .13 * s, .02 * s, 8), flat('#ffe9cf'), 0, .165 * s); // a spotted cap, with a little one beside it
    put(g, new THREE.SphereGeometry(.15 * s, 8, 3, 0, 6.2832, 0, 1.5708), flat('#e5543b'), 0, .17 * s).scale.y = .85;
    for (const [a, e] of [[.3, 1.1], [2.2, .6], [4.3, .7], [5.6, .45]]) ico(g, .028 * s, '#ffffff', Math.sin(a) * Math.cos(e) * .145 * s, (.17 + Math.sin(e) * .12) * s, Math.cos(a) * Math.cos(e) * .145 * s);
    put(g, new THREE.CylinderGeometry(.025 * s, .035 * s, .09 * s, 5), flat('#fff4e2'), .17 * s, .045 * s, .08 * s); put(g, new THREE.SphereGeometry(.075 * s, 7, 3, 0, 6.2832, 0, 1.5708), flat('#d9483a'), .17 * s, .085 * s, .08 * s).scale.y = .85; },
  flowers(g, s = 1, c = '#ff9fb8') { for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * .14 * s, z = Math.sin(a) * .14 * s, h = (.18 + (i % 3) * .05) * s, col = i % 2 ? c : '#fff1a8'; // petals round a middle, on stalks of different heights
      put(g, new THREE.CylinderGeometry(.012 * s, .012 * s, h, 4), flat('#5fb04a'), x, h / 2, z);
      for (let k = 0; k < 5; k++) ico(g, .034 * s, col, x + Math.cos(k * 1.2566) * .045 * s, h + .01 * s, z + Math.sin(k * 1.2566) * .045 * s).scale.y = .5;
      ico(g, .028 * s, i % 2 ? '#ffe066' : '#ff9a4d', x, h + .025 * s, z); } },
  lamp(g, s = 1) { put(g, new THREE.CylinderGeometry(.04 * s, .06 * s, 1.1 * s, 6), flat('#5b4636'), 0, .55 * s); put(g, new THREE.BoxGeometry(.2 * s, .05 * s, .2 * s), flat('#5b4636'), 0, 1.24 * s); const l = put(g, new THREE.BoxGeometry(.16 * s, .2 * s, .16 * s), flat('#ffe27a', { emissive: '#ffb547', emissiveIntensity: .8 }), 0, 1.11 * s); l.userData.noInk = true; put(g, new THREE.BoxGeometry(.2 * s, .04 * s, .2 * s), flat('#5b4636'), 0, 1 * s);
    put(g, new THREE.CylinderGeometry(.07 * s, .1 * s, .08 * s, 6), flat('#8a8794'), 0, .04 * s); put(g, new THREE.CylinderGeometry(.06 * s, .06 * s, .04 * s, 6), flat('#5b4636'), 0, .6 * s); // a stone foot, a collar, a little roof and corner bars round the light
    const r = put(g, new THREE.ConeGeometry(.17 * s, .1 * s, 4), flat('#5b4636'), 0, 1.31 * s); r.rotation.y = Math.PI / 4; ico(g, .025 * s, '#5b4636', 0, 1.38 * s, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, new THREE.BoxGeometry(.018 * s, .2 * s, .018 * s), flat('#5b4636'), x * .085 * s, 1.11 * s, z * .085 * s); },
};
// w, d: the clear middle. opts.round: a round island; grass: top colour; props: how many things round the rim.
// ---------- the round deck under the game tables ----------
// A floor of planks on a many-sided disc (radius R, top at y + h / 2) with a rounded rim. Every plank is cut to the
// disc's own outline (not a circle), a little inside the rim, so no plank end ever pokes past the edge. The darker
// floor shows through thin gaps between the planks and at a butt joint in each long plank (staggered row to row).
//   wood, seam   plank colour and the colour in the gaps (and the disc's side); rim: the rim's colour (null for none)
//   pitch, off   plank width and where the rows start (a row centre sits at off + i * pitch)
//   stripes      { w, colors: [a, b] }: painted stripes on a plain disc instead of planks (Pan, Piotruś)
//   seg          the disc's sides; tube: the rim's thickness
// Returns a group of plain meshes: add it to the room before bake() + toonify() like any other part.
export function roundDeck(R, { y = -2.42, h = .16, seg = 28, wood = '#e9d3a7', seam = null, rim = '#c9a26b', tube = .14, pitch = 1.3, off = 0, stripes = null, seed = 3 } = {}) {
  const g = new THREE.Group(), A = 2 * Math.PI / seg, top = y + h / 2;
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, seg), mat(stripes ? wood : seam || deckShade(wood, -.12)));
  base.position.y = y; base.receiveShadow = true; g.add(base);
  const inR = R - (rim ? tube * .7 : .06), poly = []; // the disc's outline (same corners as the cylinder), pulled in
  for (let j = 0; j < seg; j++) poly.push([inR * Math.sin(j * A), inR * Math.cos(j * A)]);
  const slab = (x0, x1, z0, z1, t, c) => { // the part of the rectangle inside the outline, as a flat-topped slab t thick
    let pts = poly;
    for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) pts = clip(pts, k, v, s);
    if (pts.length < 3) return;
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 }); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat(c)); m.position.y = top - .005; m.receiveShadow = true; g.add(m);
  };
  const n = Math.ceil((inR + Math.abs(off)) / pitch) + 1;
  for (let i = -n; i <= n; i++) {
    const zc = off + i * pitch;
    if (stripes) { slab(-inR, inR, zc - stripes.w / 2, zc + stripes.w / 2, .025, stripes.colors[(i % 2 + 2) % 2]); continue; }
    const z0 = zc - pitch / 2 + .035, z1 = zc + pitch / 2 - .035, c = deckShade(wood, (hash(i, seed) - .5) * .07);
    const half = Math.sqrt(Math.max(0, inR * inR - zc * zc));
    if (half > 2.6) { // a butt joint somewhere along the plank, never near its ends, staggered from the row next to it
      const jx = (i % 2 ? -1 : 1) * half * (.15 + hash(i, seed + 7) * .3);
      slab(-inR, jx - .03, z0, z1, .035, c); slab(jx + .03, inR, z0, z1, .035, deckShade(c, .03));
    } else slab(-inR, inR, z0, z1, .035, c);
  }
  if (rim) {
    const tg = new THREE.TorusGeometry(R, tube, 6, seg); tg.rotateX(Math.PI / 2);
    tg.rotateY(-(Math.PI / 2 % A)); // turn its corners onto the disc's corners (a torus starts its sides at +x, a cylinder at +z)
    const r = new THREE.Mesh(tg, mat(rim)); r.position.y = top - .02; r.receiveShadow = true; g.add(r);
  }
  return g;
}
function clip(pts, k, v, s) { // keeps the side of the line (coordinate k = v) where s * (p[k] - v) >= 0
  const out = [], inside = p => s * (p[k] - v) >= 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) { const t = (v - a[k]) / (b[k] - a[k]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const deckShade = (c, d) => { const x = new THREE.Color(c), hsl = {}; x.getHSL(hsl); return '#' + x.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + d))).getHexString(); };

export function island(w, d, { round = false, grass = '#8bca60', patch = '#7fbf56', earth = '#c98a5a', rock = '#857a72', props = 14, seed = 1, rim = 1.6, depth = 1, flowers = 40, lamps = 0, size = 1, open = 0, kinds = null, petals = null, under = true, clear = 0, season = seasonLookNow() } = {}) { // open: 0..1, how much of the front (towards +z) is kept free of props; clear: radius of a round floor in the middle that patches and flowers stay off
  // kinds: which props stand round the rim (names from PROPS, or functions (group, size)); petals: flower colours; under: false leaves the rock underneath to the caller
  // season: the time of year the island dresses for (season3d.js; default today's). Its look replaces the colours,
  // flowers and props passed in, so every game island matches. season: null keeps them (Pet Farm and profile isles, themed tracks).
  const SL = lookOf(season);
  if (SL) { grass = SL.grass; patch = SL.patch; earth = SL.earth || '#c98a5a'; rock = SL.rock || '#857a72'; petals = SL.petals; kinds = SL.kinds; flowers = Math.round(flowers * SL.n); }
  const autoLamps = !lamps; // lamp posts light the island at night: built always, shown only at night (nightScene toggles them)
  if (autoLamps) lamps = Math.max(3, Math.round((w + d) / 5));
  const root = new THREE.Group(), deco = new THREE.Group();
  const W = w / 2 + rim, D = d / 2 + rim, R = round ? Math.max(W, D) : Math.hypot(W, D);
  // the top: a rounded slab of lawn
  let top;
  if (round) top = new THREE.CylinderGeometry(R, R - .2, .5, 40);
  else { const s = new THREE.Shape(), r = Math.min(W, D) * .3; s.moveTo(-W + r, -D); s.lineTo(W - r, -D); s.quadraticCurveTo(W, -D, W, -D + r); s.lineTo(W, D - r); s.quadraticCurveTo(W, D, W - r, D); s.lineTo(-W + r, D); s.quadraticCurveTo(-W, D, -W, D - r); s.lineTo(-W, -D + r); s.quadraticCurveTo(-W, -D, -W + r, -D);
    top = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .08, bevelSize: .12, bevelSegments: 2, curveSegments: 6 }); top.rotateX(Math.PI / 2); }
  const lawn = put(root, top, flat(grass), 0, round ? -.25 : 0); lawn.receiveShadow = true;
  // A point on a square island pulled in off the rounded corners, so it stands at least inset inside the lawn's edge
  // (props and lamps were placed on the square's corners and hung off the rounded lawn into the sky).
  const cornerR = Math.min(W, D) * .3, onLawn = (x, z, inset) => {
    const cx = W - cornerR, cz = D - cornerR, ax = Math.abs(x) - cx, az = Math.abs(z) - cz, room = cornerR - inset, d = Math.hypot(ax, az);
    if (ax <= 0 || az <= 0 || d <= room) return [x, z];
    return [Math.sign(x) * (cx + ax / d * room), Math.sign(z) * (cz + az / d * room)]; };
  if (SL?.icicles) { let edge; const n = Math.round((round ? R * 6.283 : (W + D) * 4) / .8);
    if (round) edge = Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * (R - .1), Math.sin(i / n * 6.283) * (R - .1)]);
    else { const s = new THREE.Shape(), r = Math.min(W, D) * .3, X = W + .04, Z = D + .04; s.moveTo(-X + r, -Z); s.lineTo(X - r, -Z); s.quadraticCurveTo(X, -Z, X, -Z + r); s.lineTo(X, Z - r); s.quadraticCurveTo(X, Z, X - r, Z); s.lineTo(-X + r, Z); s.quadraticCurveTo(-X, Z, -X, Z - r); s.lineTo(-X, -Z + r); s.quadraticCurveTo(-X, -Z, -X + r, -Z);
      edge = s.getSpacedPoints(n).slice(0, n).map(p => [p.x, p.y]); }
    trim(root, season, edge, round ? -.5 : -.58, seed); }
  // earth band and a rock cone underneath, with loose stones hanging about
  // The band's top ring tucks inside the lawn slab and is left smooth, so no lump of earth pokes out through the lawn's
  // sides (a roughened ring at R * .98 stuck out of round lawns; the stretched octagon's corners stuck out of square ones).
  // On a square island every column of the band is pulled in to the lawn's rounded outline instead.
  const bandH = 1.6 * depth, bandY = -1.2 * depth, roundTop = Math.min(R * .98, R - .2 * Math.min(1, -(bandY + bandH / 2) / .5) - .12); // a round lawn's side slopes from R (top) to R - .2 (y -.5)
  const bandGeo = new THREE.CylinderGeometry(1, round ? R * .7 / roundTop : .76, bandH, round ? 18 : 16, 3); // a round band's bottom stays R * .7 wide, as before
  { const p = bandGeo.attributes.position, cr = Math.min(W, D) * .3;
    const edge = a => { if (round) return roundTop;
      const c = Math.cos(a), s = Math.sin(a); let lo = 0, hi = Math.hypot(W, D); // walk out along the ray to the rounded rectangle's edge
      for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2, x = Math.abs(c * m) - (W - cr), z = Math.abs(s * m) - (D - cr); (x > 0 && z > 0 ? Math.hypot(x, z) <= cr : Math.abs(c * m) <= W && Math.abs(s * m) <= D) ? lo = m : hi = m; }
      return lo - .1; };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-6) continue; const k = edge(Math.atan2(z, x)); p.setX(i, x * k); p.setZ(i, z * k); } }
  const band = put(root, rough(bandGeo, .4, bandH / 2 - .01), flat(earth), 0, bandY);
  const deep = Math.max(W, D) * 1.1 * depth;
  if (under) { const cone = put(root, rough(new THREE.ConeGeometry(R * .62, deep, 8, 3), R * .08), flat(rock), 0, -2 * depth - deep / 2); // its top meets the band's bottom at every depth (it floated free under shallow isles)
  cone.rotation.x = Math.PI; if (!round) cone.scale.set(W / R * 1.1, 1, D / R * 1.1);
  for (let i = 0; i < 7; i++) { const a = hash(i, seed) * 6.283, k = .35 + hash(i, seed + 9) * .35, st = ico(root, (.3 + hash(i, 3) * .5) * Math.min(1, depth), rock, Math.cos(a) * W * k, -3 * depth - hash(i, 4) * deep * .5, Math.sin(a) * D * k); st.scale.y = 1.4; } }
  // what sits in the grass: darker patches and little flowers, kept off the clear middle
  const onRim = (i, s2, inset = .55) => { // a point on the rim band, outside the clear middle
    for (let k = 0; k < 8; k++) { const x = (hash(i * 8 + k, s2) * 2 - 1) * (W - inset), z = (hash(i * 8 + k, s2 + 1) * 2 - 1) * (D - inset); if (clear && Math.hypot(x, z) < clear + inset) continue;
      if (round ? Math.hypot(x, z) < R - inset && (Math.abs(x) > w / 2 + .25 || Math.abs(z) > d / 2 + .25) : Math.abs(x) > w / 2 + .25 || Math.abs(z) > d / 2 + .25) return [x, z]; }
    return null; };
  const patchM = flat(patch), petal = (petals || ['#ffffff', '#ffd0e4', '#fff1a8', '#d9c8ff']).map(c => flat(c)), mid = flat('#ffb000');
  for (let i = 0; i < 18; i++) { const p = onRim(i, seed + 20, .9); if (!p) continue; const m = put(deco, new THREE.CircleGeometry(.4 + hash(i, 5) * .5, 12), patchM, p[0], .01, p[1]); m.rotation.x = -Math.PI / 2; }
  for (let i = 0; i < flowers; i++) { const p = onRim(i, seed + 40, .3); if (!p) continue; const pc = petal[i % petal.length];
    for (let k = 0; k < 5; k++) { const m = put(deco, new THREE.IcosahedronGeometry(.05, 0), pc, p[0] + Math.cos(k * 1.257) * .06, .03, p[1] + Math.sin(k * 1.257) * .06); m.scale.y = .45; }
    put(deco, new THREE.IcosahedronGeometry(.04, 0), mid, p[0], .05, p[1]); }
  bake(deco); deco.traverse(m => { if (m.isMesh) { m.receiveShadow = true; m.userData.noInk = true; } }); root.add(deco);
  // props round the rim: trees, pines, bushes, rocks and mushrooms
  kinds ||= ['tree', 'bush', 'pine', 'rock', 'bush', 'shroom', 'tree', 'flowers', 'pine', 'bush'];
  // Each prop is built first and measured, so a big tree stands far enough in for its whole crown to stay over the lawn:
  // a crown hanging past the edge was crossed by the lawn's dark outline (Mini Golf, Kuba 2026-11-29).
  const box = new THREE.Box3();
  for (let i = 0; i < props; i++) {
    const a = (i + hash(i, seed + 60) * .6) / props * 6.283, kind = kinds[(i + seed) % kinds.length], g = new THREE.Group();
    (typeof kind === 'function' ? kind : PROPS[kind])(g, (.7 + hash(i, seed + 61) * .5) * size); g.rotation.y = hash(i, 62) * 6.283; g.updateMatrixWorld(true);
    box.setFromObject(g); const ex = Math.max(-box.min.x, box.max.x), ez = Math.max(-box.min.z, box.max.z), inset = Math.max(.55, Math.max(ex, ez) + .1);
    let x = Math.cos(a), z = Math.sin(a);
    if (round) { const k = R - Math.max(.6, inset); x *= k; z *= k; }
    else { const s = Math.min((W - Math.max(.55, ex + .1)) / Math.abs(x || 1e-6), (D - Math.max(.55, ez + .1)) / Math.abs(z || 1e-6)); [x, z] = onLawn(x * s, z * s, inset); if (Math.abs(x) < w / 2 + .25 && Math.abs(z) < d / 2 + .25) continue; }
    if (open && z > (R - .6) * (1 - open)) continue;
    g.position.set(x, 0, z); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); root.add(g);
  }
  for (let i = 0; i < lamps; i++) { const a = (i + .5) / lamps * 6.283, g = new THREE.Group(); PROPS.lamp(g, 1); let x = Math.cos(a), z = Math.sin(a); const s = round ? R - .5 : Math.min((W - .4) / Math.abs(x || 1e-6), (D - .4) / Math.abs(z || 1e-6)); if (round) g.position.set(x * s, 0, z * s); else { const [px, pz] = onLawn(x * s, z * s, .4); g.position.set(px, 0, pz); } if (autoLamps) { g.userData.nightOnly = true; g.visible = isNight(); } root.add(g); }
  lightBulbs(root);
  bake(root);
  root.traverse(m => { if (m.isMesh && m.userData.baked) m.receiveShadow = true; });
  return toonify(root, .05);
}
// Merge every baked mesh under root (the Pet Farm decorations arrive as one or two vertex-coloured meshes each) into one
// mesh per kind of surface, then give the lot one outline. Fifty decorations cost about as much to draw as one.
// (The Plaza and Copycat Isle build their islands this way.)
export function mergeStatic(root, ink) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), keep = [], m4 = new THREE.Matrix4(), sc = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh || o.userData.ink) return;
    const mt = o.material;
    if (o.userData.baked && mt.isMeshStandardMaterial && mt.vertexColors && !mt.transparent && o.geometry.attributes.color) {
      const key = (Math.round(mt.roughness * 5) / 5) + '|' + mt.side; let b = buckets.get(key); if (!b) buckets.set(key, b = { parts: [], n: 0, mt });
      const g = o.geometry.clone(); m4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m4); sc.setFromMatrixScale(m4);
      b.parts.push([g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array, g.attributes.inkd?.array, sc.x]); b.n += g.attributes.position.count;
    } else { o.updateWorldMatrix(true, false); keep.push([o, m4.multiplyMatrices(inv, o.matrixWorld).clone()]); }
  });
  const out = new THREE.Group();
  for (const b of buckets.values()) {
    const pos = new Float32Array(b.n * 3), nor = new Float32Array(b.n * 3), col = new Float32Array(b.n * 3), sz = new Float32Array(b.n); let o = 0;
    for (const [p, n, c, d, s] of b.parts) { pos.set(p, o * 3); nor.set(n, o * 3); col.set(c, o * 3); const cnt = p.length / 3; if (d) for (let i = 0; i < cnt; i++) sz[o + i] = d[i] * s; else sz.fill(.5, o, o + cnt); o += cnt; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('inkd', new THREE.BufferAttribute(sz, 1));
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: b.mt.roughness, side: b.mt.side })); mesh.userData.baked = true; mesh.castShadow = mesh.receiveShadow = true; out.add(mesh);
  }
  for (const [o, m] of keep) { o.removeFromParent(); o.matrix.copy(m); o.matrix.decompose(o.position, o.quaternion, o.scale); o.userData.noInk = true; o.castShadow = false; out.add(o); }
  root.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  return toonify(out, ink);
}

// Fairy-light bulbs and baubles (userData.bulb, e.g. on the winter pines) become one unlit instanced mesh, so they glow
// at night too; tree-top stars (userData.bulb === 'star') get one of their own. Scenes that build their own ground
// from season props (Copycat Isle, Friendship Trail) call this before bake().
export function lightBulbs(root) {
  const balls = [], stars = []; root.updateWorldMatrix(true, true); root.traverse(o => { if (o.userData.bulb) (o.userData.bulb === 'star' ? stars : balls).push(o); });
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (const [list, geo] of [[balls, () => new THREE.IcosahedronGeometry(1, 0)], [stars, () => stars[0].geometry.clone()]]) { if (!list.length) continue;
    const star = list === stars, im = new THREE.InstancedMesh(geo(), new THREE.MeshBasicMaterial({ color: '#ffffff' }), list.length);
    list.forEach((o, i) => { m.multiplyMatrices(inv, o.matrixWorld).decompose(v, q, s); if (!star) s.multiplyScalar(o.geometry.parameters.radius); im.setMatrixAt(i, m.compose(v, q, s)); im.setColorAt(i, o.material.color); o.parent.remove(o); if (!star) o.geometry.dispose(); });
    im.userData.noInk = true; im.castShadow = false; root.add(im); }
}

// ---------- life in the air ----------
export function birds(parent, R, y, n = 3, size = 1) {
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.12, 0, 0, .12, .5, 0, 0], 3));
  const mt = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false }), list = [];
  for (let i = 0; i < n; i++) { const g = new THREE.Group(), a = new THREE.Mesh(wing, mt), b = new THREE.Mesh(wing, mt); b.scale.x = -1; g.add(a, b); g.scale.setScalar(size); parent.add(g); list.push({ g, a, b, ph: i * 2.1 }); }
  return T => { for (const b of list) { const t = T * .12 + b.ph, r = R * (1 + Math.sin(b.ph * 3) * .2), x = Math.cos(t) * r, z = Math.sin(t) * r; b.g.position.set(x, y + Math.sin(t * 3 + b.ph) * 1.2, z); b.g.rotation.y = -t; const w = Math.sin(T * 7 + b.ph * 5) * .7; b.a.rotation.z = w; b.b.rotation.z = -w; } };
}
// Petals and leaves drifting past (snow in winter, falling leaves in autumn: season3d.js LOOK[season].air), one draw call.
export function petals(parent, span, y = 3, { n = 10, colors = ['#ffc1dc', '#ffffff', '#a8e08a', '#ffd9ea', '#ffe9a8', '#c9f0a8'], size = .1, season = seasonLookNow() } = {}) {
  const air = lookOf(season)?.air;
  if (air) { colors = air.colors; n = Math.round(n * (air.more || 1)); if (air.size) size *= air.size / .1; }
  const g = air?.snow ? new THREE.IcosahedronGeometry(.55, 0) : new THREE.OctahedronGeometry(1, 0).scale(.5, .08, 1), list = [];
  const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff' }), n), c = new THREE.Color(), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { im.setColorAt(i, c.set(colors[i % colors.length])); list.push({ ph: i * 2.37, sp: (.5 + hash(i, 81) * .5) * (air?.snow ? .8 : 1) }); }
  im.frustumCulled = false; parent.add(im);
  return T => { list.forEach((p, i) => {
    const u = ((T * p.sp * .07 + p.ph * .13) % 1 + 1) % 1, lane = Math.floor(T * p.sp * .07 + p.ph * .13);
    o.position.set(-span / 2 + u * span + Math.sin(T * 1.1 + p.ph) * .5, y - u * (y - .3) + Math.sin(T * 2.3 + p.ph) * .25, (hash(lane, p.ph) - .5) * span * .8 + Math.sin(T * .8 + p.ph) * .6);
    o.rotation.set(T * 2.1 + p.ph, T * 1.3, Math.sin(T * 3 + p.ph)); o.scale.setScalar(size * Math.min(1, u * 8, (1 - u) * 8)); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  }); im.instanceMatrix.needsUpdate = true; };
}

// ---------- particles ----------
// Shapes in the sprite sheet (drawn by fxart.js): 0 dot, 1 star, 2 confetti square, 3 heart, 4 ring, 5 fish, 6 coin, 7 snowflake.
export const DOT = 0, STAR = 1, CONF = 2, HEART = 3, RING = 4, FISH = 5, COIN = 6, FLAKE = 7;
function sheet() {
  // one cell per shape, white with an ink outline and a grey facet: the particle's colour tints all three
  const C = 128, names = ['dot', 'star', 'conf', 'heart', 'ring', 'fish', 'coin', 'flake'];
  const cv = document.createElement('canvas'); cv.width = C * names.length; cv.height = C; const g = cv.getContext('2d');
  names.forEach((n, i) => drawShape(g, n, C * i + C / 2, C / 2, C * .43, { fill: '#ffffff', shade: n === 'dot' ? '#e9e9e9' : '#cfcfcf', edge: n === 'dot' ? '' : '#4a3a36' }));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// How each win effect (cosmetics.js, kind wn) moves as an in-game shower. The pictures are the full-screen effect's own
// (winfx.js winSheet), shown in their own colours, so the two always match. 4 (fireworks) is drawn as bursts instead.
const WINLOOK = {
  1: { n: 1, size: 1, grav: 2.2, spin: 10, flutter: 2.2 },
  2: { n: .6, size: 2.6, grav: 1.5, spin: 1.5, flutter: 1.6 },
  3: { n: .55, size: 2.2, grav: 3, spin: 2.5, flutter: 1 },
  5: { n: .6, size: 1.3, grav: 4.5, spin: 1, flutter: .6 },
  6: { n: .7, size: 1.5, grav: .9, spin: 2, flutter: 2.4, life: 1.7 },
  7: { n: .6, size: 2.4, grav: 2.4, spin: 2, flutter: 1.2 },
  8: { n: .7, size: 2.2, grav: 1.1, spin: 2, flutter: 2.4, life: 1.5 },
  9: { n: .6, size: 2.2, grav: -.5, spin: 0, flutter: 1.6, life: 1.3 },
  10: { n: .55, size: 2.6, grav: .6, spin: .6, flutter: 2.2, life: 1.2 },
  11: { n: .6, size: 2.2, grav: 2.4, spin: 2, flutter: 1.2 },
  12: { n: .45, size: 2.6, grav: -.7, spin: .3, flutter: 1.2, life: 1.5 },
  13: { n: .55, size: 2.3, grav: 1.2, spin: 1.2, flutter: 1.4 },
  14: { n: .6, size: 2.2, grav: 2.4, spin: 2.2, flutter: 1.1 },
};
const WIN0 = 8; // shape numbers from here on are cells of the win effect strip
export function createFx(scene, { max = 900 } = {}) {
  const P = new Float32Array(max * 3), C = new Float32Array(max * 3), S = new Float32Array(max), A = new Float32Array(max), R = new Float32Array(max), K = new Float32Array(max);
  const st = []; // per live particle: { v, life, max, s0, s1, grav, drag, spin, flut }
  const geo = new THREE.BufferGeometry();
  const at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const aP = at('position', P, 3), aC = at('color', C, 3), aS = at('size', S, 1), aA = at('alpha', A, 1), aR = at('rot', R, 1), aK = at('shape', K, 1);
  const tex = sheet(), win = winSheet(), tex2 = new THREE.CanvasTexture(win.cv); // tex2 is left in screen colours: it is shown as drawn
  tex2.premultiplyAlpha = true; // and its see-through edges must not blend towards black, or small pictures look darker than the full-screen ones
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, map2: { value: tex2 }, scale: { value: 500 } }, transparent: true, premultipliedAlpha: true, depthWrite: false, vertexColors: true,
    vertexShader: `attribute float size; attribute float alpha; attribute float rot; attribute float shape; uniform float scale;
      varying vec3 vC; varying float vA; varying float vR; varying float vK;
      void main() { vC = color; vA = alpha; vR = rot; vK = shape; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform sampler2D map2; varying vec3 vC; varying float vA; varying float vR; varying float vK;
      void main() { vec2 p = gl_PointCoord - .5; float c = cos(vR), s = sin(vR); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + .5;
        if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) discard;
        vec4 t = texture2D(map, vec2((min(vK, 7.) + p.x) / 8., 1. - p.y)), w = texture2D(map2, vec2((max(vK, 8.) - 8. + p.x) / 32., 1. - p.y)); t.rgb *= t.a; if (vK > 7.5) t = w; if (t.a * vA < .02) discard; gl_FragColor = vec4(vC * t.rgb * vA, t.a * vA); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  let n = 0, ringI = 0; const col = new THREE.Color();
  const ringGeo = new THREE.RingGeometry(.78, 1, 32); ringGeo.rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 4; scene.add(m); return { m, t: 1, life: .4, size: 1 }; });
  function add(x, y, z, vx, vy, vz, c, o) {
    if (n >= max) return;
    const i = n++; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; col.set(c); C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b;
    if (o.raw) col.setStyle(c, THREE.LinearSRGBColorSpace), C[i * 3] = col.r, C[i * 3 + 1] = col.g, C[i * 3 + 2] = col.b; // screen colour, for the win strip
    K[i] = o.shape ?? DOT; R[i] = Math.random() * 6.28; S[i] = 0; A[i] = 0;
    st[i] = { vx, vy, vz, life: 0, max: o.life * (.7 + Math.random() * .6), s0: o.size * (.7 + Math.random() * .6), grow: o.grow ?? 0, grav: o.grav ?? 9, drag: o.drag ?? 1.5, spin: (Math.random() - .5) * (o.spin ?? 8), flut: o.flutter ?? 0, ph: Math.random() * 6.28, fade: o.fade ?? 1 };
  }
  const pick = c => Array.isArray(c) ? c[Math.floor(Math.random() * c.length)] : c;
  const api = {
    // a pop of bits flying out: stars, dots, hearts...
    // face: for side-on games, the bits fly out across the screen (x and y) and drift towards the camera at that speed
    burst(p, { n: cnt = 16, colors = '#ffd84a', speed = 4, up = 3, size = .25, life = .8, shape = STAR, grav = 9, drag = 1.2, spin, y = 0, spread = 1, grow, face = 0 } = {}) {
      for (let k = 0; k < cnt; k++) { const a = Math.random() * 6.283, s = speed * (.4 + Math.random() * .6), u = up * (.5 + Math.random() * .8);
        if (face) add(p.x, p.y + y, p.z, Math.cos(a) * s * spread, Math.sin(a) * s * spread + u, face * (.4 + Math.random() * .6), pick(colors), { shape: pick(shape), size, life, grav, drag, spin, grow });
        else add(p.x, p.y + y, p.z, Math.cos(a) * s * spread, u, Math.sin(a) * s * spread, pick(colors), { shape: pick(shape), size, life, grav, drag, spin, grow }); }
    },
    // soft dust ring at the feet, for landings and stomps
    puff(p, { n: cnt = 10, color = '#fff4e2', size = .35, speed = 2.2, life = .55 } = {}) {
      for (let k = 0; k < cnt; k++) { const a = k / cnt * 6.283 + Math.random() * .4;
        add(p.x + Math.cos(a) * .15, p.y + .05, p.z + Math.sin(a) * .15, Math.cos(a) * speed, .4 + Math.random() * .5, Math.sin(a) * speed, pick(color), { shape: DOT, size, life, grav: 0, drag: 4, spin: 0, grow: 1.4, fade: .7 }); }
    },
    // confetti raining down over an area, fluttering as it falls
    // Pass s (a seat number, or 'me') and it becomes that player's win effect from the Wardrobe: hearts, fish, coins...
    confetti(p, { n: cnt = 80, w = 6, h = 4, colors = ['#ff7a59', '#ffc93c', '#7ed3b2', '#8a98ff', '#ff9fb8', '#ffffff'], size = .22, life = 2.6, s } = {}) {
      const k = s == null ? 0 : fxOf(s), L = WINLOOK[k];
      if (k === 4) { // fireworks: a few rings of stars going off above the spot
        const per = Math.max(10, Math.min(26, cnt / 4 | 0));
        for (let b = 0; b < 4; b++) { const cx = p.x + (Math.random() - .5) * w * .8, cy = p.y + h * (.5 + Math.random() * .6), cz = p.z + (Math.random() - .5) * w * .8, c = win.cols[4][(b * 2) % 6];
          for (let j = 0; j < per; j++) { const a = Math.random() * 6.283, e = (Math.random() - .5) * 3.14, sp = 2.6 + Math.random() * 1.6;
            add(cx, cy, cz, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp + 1, Math.sin(a) * Math.cos(e) * sp, c, { shape: WIN0 + win.at[4][0], raw: true, size: size * .6, life: 1.1, grav: 2.5, drag: 1.6, spin: 0, grow: -.5 }); } }
        return;
      }
      if (L) { // bigger pictures, so fewer of them: the same cost or less than plain confetti
        for (let j = 0, m = Math.ceil(cnt * L.n); j < m; j++) add(p.x + (Math.random() - .5) * w, p.y + h * (.6 + Math.random() * .6), p.z + (Math.random() - .5) * w, (Math.random() - .5) * 1.5, Math.random() * 2, (Math.random() - .5) * 1.5, win.cols[k] ? pick(win.cols[k]) : '#ffffff',
          { shape: WIN0 + pick(win.at[k]), raw: true, size: size * L.size, life: life * (L.life || 1), grav: L.grav, drag: 1.4, spin: L.spin, flutter: L.flutter });
        return;
      }
      for (let k = 0; k < cnt; k++) add(p.x + (Math.random() - .5) * w, p.y + h * (.6 + Math.random() * .6), p.z + (Math.random() - .5) * w, (Math.random() - .5) * 1.5, Math.random() * 2, (Math.random() - .5) * 1.5, pick(colors), { shape: CONF, size, life, grav: 2.2, drag: 1.4, spin: 10, flutter: 2.2 });
    },
    // a few twinkles hanging round a spot
    sparkle(p, { n: cnt = 8, colors = '#fff1a8', r = .6, size = .22, life = .9 } = {}) {
      for (let k = 0; k < cnt; k++) add(p.x + (Math.random() - .5) * r * 2, p.y + Math.random() * r, p.z + (Math.random() - .5) * r * 2, 0, .6, 0, pick(colors), { shape: STAR, size, life, grav: 0, drag: 2, spin: 3, grow: -.3 });
    },
    // a widening ring lying flat on the ground
    ring(p, { color = '#ffffff', size = 1.4, life = .45 } = {}) {
      const r = rings[ringI++ % rings.length]; r.t = 0; r.life = life; r.size = size; r.m.material.color.set(color); r.m.position.set(p.x, p.y + .04, p.z); r.m.visible = true;
    },
    // things drifting upwards (steam, embers, bubbles, fireflies); one at a time, call as often as you like
    rise(p, { color = '#ffffff', size = .3, life = 1.6, speed = .8, wobble = .3, shape = DOT, grow = 1 } = {}) {
      add(p.x, p.y, p.z, (Math.random() - .5) * wobble, speed * (.7 + Math.random() * .6), (Math.random() - .5) * wobble, pick(color), { shape, size, life, grav: 0, drag: .2, spin: 1, grow, flutter: wobble * 2, fade: .6 });
    },
    update(dt, camera, H) {
      mat.uniforms.scale.value = H / (2 * Math.tan(camera.fov * Math.PI / 360));
      for (const r of rings) { if (!r.m.visible) continue; r.t += dt; const u = Math.min(1, r.t / r.life), e = 1 - (1 - u) * (1 - u); r.m.scale.setScalar(r.size * (.25 + e * .75)); r.m.material.opacity = .85 * (1 - u); if (u >= 1) r.m.visible = false; }
      for (let i = 0; i < n; i++) {
        const s = st[i]; s.life += dt;
        if (s.life >= s.max) { // swap the last one in
          const j = --n; if (i !== j) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = P[j * 3 + k]; C[i * 3 + k] = C[j * 3 + k]; } S[i] = S[j]; A[i] = A[j]; R[i] = R[j]; K[i] = K[j]; st[i] = st[j]; } i--; continue;
        }
        const d = Math.exp(-s.drag * dt); s.vx *= d; s.vz *= d; s.vy = s.vy * d - s.grav * dt;
        const fl = s.flut ? Math.sin(s.life * 7 + s.ph) * s.flut : 0;
        P[i * 3] += (s.vx + fl) * dt; P[i * 3 + 1] += s.vy * dt; P[i * 3 + 2] += (s.vz + fl * .6) * dt; R[i] += s.spin * dt;
        const u = s.life / s.max;
        S[i] = s.s0 * Math.min(1, s.life * 14) * (1 + s.grow * u); A[i] = u < s.fade ? 1 : 1 - (u - s.fade) / (1 - s.fade || 1);
        if (s.flut) A[i] = Math.min(A[i], 1);
      }
      geo.setDrawRange(0, n);
      if (n) { aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = aA.needsUpdate = aR.needsUpdate = aK.needsUpdate = true; }
      pts.visible = n > 0;
    },
    count: () => n,
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); tex.dispose(); tex2.dispose(); for (const r of rings) { scene.remove(r.m); r.m.material.dispose(); } ringGeo.dispose(); },
  };
  return api;
}

// ---------- camera shake ----------
export function shaker() {
  let amt = 0, t = 0; const off = new THREE.Vector3();
  return {
    kick(a = .3) { amt = Math.max(amt, a); },
    apply(camera, dt) { t += dt; amt *= Math.exp(-dt * 7); if (amt < .002) { amt = 0; return; }
      off.set(Math.sin(t * 61), Math.sin(t * 47 + 1), Math.sin(t * 53 + 2)).multiplyScalar(amt); camera.position.add(off); },
  };
}

// ---------- hover and selection rims ----------
// show(root): wraps the first outline hull under root in a glowing copy. Pass null to clear.
export function rim(color = '#ffffff', thick = .05) {
  const uT = { value: thick };
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, transparent: true, opacity: 1, depthWrite: true });
  m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * uT;'); };
  m.customProgramCacheKey = () => 'scrim';
  let glow = null, on = null;
  return {
    show(root, t = thick) {
      if (root === on) return; if (glow) { glow.parent?.remove(glow); glow = null; } on = root; if (!root) return;
      let hull = null; root.traverse(o => { if (!hull && o.userData.ink && !o.userData.rim) hull = o; }); if (!hull) return;
      glow = new THREE.Mesh(hull.geometry, m); glow.userData = { rim: true, noInk: true }; glow.position.copy(hull.position); glow.quaternion.copy(hull.quaternion); glow.scale.copy(hull.scale);
      uT.value = t / (hull.getWorldScale(new THREE.Vector3()).x || 1); hull.parent.add(glow);
    },
    pulse(T, base = 1) { m.opacity = base * (.75 + Math.sin(T * 6) * .25); },
    get on() { return on; },
    dispose() { if (glow) glow.parent?.remove(glow); m.dispose(); },
  };
}
