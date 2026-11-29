// Beacon Brawl rules shared by the server and the browser: the isle map (lanes, walls, tall grass, camps), walking
// (grid A* with corner cutting, line of sight, wall sliding), the hero pets, powers, items and their stats.
// Plain numbers only (no three.js), so the server can load it. Positions are metres on the isle, x and z, 0 in the middle.
// Blue's home is the top-left corner (-x, +z), Red's the bottom-right one; the red half is the blue half turned round.

export const Q = 10;                    // positions travel as whole tenths of a metre
export const TICK = 50;                 // fast() runs every 50 ms
export const SIZES = [3, 5];            // 3v3 on two lanes, 5v5 on three
export const PICK_MS = 30000, TEAM_MS = 45000, LOAD_MS = 2200;
export const MATCH = { storm: 15 * 60, cap: 25 * 60 };   // storm tide at 15:00 (structures take double), hard end at 25:00
export const ECON = { start: 60, glade: 4, last: 3, rainbow: 1, buffCamp: 14, camp: 10, tower: 30, bop: 20, whale: 30, assist: 6 };
export const WAVE = { first: 3, every: 22 };
export const RESPAWN = lv => 5 + lv;    // seconds a knocked-out pet floats home in its balloon
export const MAX_LV = 8;
// Light the isle
export const GLADE_FR = [.2, .36, .5, .64, .8];   // lane glades, as a share of the lane from Blue's home
export const GLADE_R = 5;
export const ROOM_R = 7.6, DOOR_A = .42;          // camp lamps sit in a ring of hedges this wide, doorways this many radians either side                         // stand this close to a lantern post to light it
export const LIGHT = { hold: 20, sup: .3, supLo: .5, supHi: 1.9, rate: .125, dim: 1 / 25, pay: .02, heal: 10, snuff: 10, snuffR: 6.5, guardR: 9, vis: 7 };
// each role's trick in the light: rate = lights faster, dim = takes the other team's glades faster, anchor = your glades
// this close to you never dim, snuff = snuffs faster, reach = lights posts from further away
export const LIGHT_ROLE = {
  Helper: { rate: 1.6, t: ['Lantern friend: lights glades 60% faster.', 'Przyjaciel latarni: rozświetla polany o 60% szybciej.'] },
  Prowler: { dim: 2, t: ['Mist walker: takes the other team\'s glades twice as fast.', 'Mglisty: przejmuje polany rywali dwa razy szybciej.'] },
  Guardian: { anchor: 7, t: ['Anchor: your glades within 7 m of you never go dark.', 'Kotwica: wasze polany do 7 m od ciebie nigdy nie gasną.'] },
  Bruiser: { snuff: 1.6, rate: 1.2, t: ['Snuffer: puts out a Beacon 60% faster and lights a bit faster.', 'Gasiciel: gasi Latarnię o 60% szybciej i trochę szybciej rozświetla.'] },
  Sharpshooter: { reach: 2.5, t: ['Long glow: lights posts from 2.5 m further away.', 'Daleki blask: rozświetla latarnie z 2,5 m dalej.'] },
  Caster: { reach: 2.5, t: ['Long glow: lights posts from 2.5 m further away.', 'Daleki blask: rozświetla latarnie z 2,5 m dalej.'] },
};
// hold: seconds a freshly lit glade can't be taken by the other team (Kuba); sup: support, x(1 + sup * (our lit neighbours - theirs)) within supLo..supHi; rate: share of a glade lit per second by one pet (more pets light faster); dim: share lost per second by a glade cut off
// from home; pay: acorns per lit glade per second to every pet of the team; heal: hearts per second in your own light when
// not hit for 3 s; snuff: seconds to snuff a Beacon (one pet); snuffR: how close to stand; guardR: a defender this close stops it
export const XP_NEED = lv => 100 + 35 * (lv - 1);   // xp from level lv to the next
export const VR = { hero: 11, minion: 7, tower: 9, beacon: 13, ward: 9 };   // how far each thing lights the fog
export const HOME_R = 9;                // home pad radius: heals and lets you shop
export const ELS = ['Leaf', 'Ember', 'Tide', 'Spark', 'Stone'];
export const BEATS = { Tide: 'Ember', Ember: 'Leaf', Leaf: 'Stone', Stone: 'Spark', Spark: 'Tide' };
export const EL_COL = { Tide: '#2f86cc', Ember: '#e0592f', Leaf: '#3f9a52', Stone: '#8a7f76', Spark: '#d9a400' };
export const TEAM_COL = { b: '#3d8fd6', r: '#e0533f' };

// ---------- hero pets ----------
// Species gives the basic attack and Q/E; the element gives R (one power per element).
export const HEROES = {
  sproutle: { el: 'Leaf', role: 'Guardian', range: 2.6, dmg: 35, cd: .9, hp: 960, col: '#9fe08a', q: 'dash', e: 'stomp', diff: 1,
    qn: ['Shell roll', 'Toczenie'], en: ['Sprout snare', 'Sidła'] },
  mossbun: { el: 'Leaf', role: 'Helper', range: 6, dmg: 18, cd: .8, hp: 670, col: '#9fe08a', q: 'heal', e: 'puddle', diff: 1,
    qn: ['Moss patch', 'Mech'], en: ['Burr toss', 'Rzep'] },
  cindercub: { el: 'Ember', role: 'Sharpshooter', range: 7.5, dmg: 27, cd: .75, hp: 640, col: '#ffb060', q: 'hopback', e: 'triple', diff: 1,
    qn: ['Tail flick', 'Machnięcie'], en: ['Ember spit', 'Iskry'] },
  toastoad: { el: 'Ember', role: 'Guardian', range: 3.5, dmg: 24, cd: .8, hp: 830, col: '#ffd27a', q: 'root', e: 'pull', diff: 2,
    qn: ['Sticky tongue', 'Język'], en: ['Belly flop', 'Plask'] },
  puddlepup: { el: 'Tide', role: 'Helper', range: 6, dmg: 18, cd: .8, hp: 670, col: '#8fd8ff', q: 'heal', e: 'puddle', diff: 1,
    qn: ['Splash', 'Chlust'], en: ['Puddle', 'Kałuża'] },
  axolily: { el: 'Tide', role: 'Caster', range: 6.5, dmg: 24, cd: .85, hp: 640, col: '#ff9fd0', q: 'blink', e: 'burst', diff: 2,
    qn: ['Bubble hop', 'Bańkoskok'], en: ['Bubble pop', 'Bańki'] },
  tricerock: { el: 'Stone', role: 'Bruiser', range: 2.6, dmg: 40, cd: .9, hp: 990, col: '#d9c9b0', q: 'dash', e: 'stomp', diff: 2,
    qn: ['Horn charge', 'Szarża'], en: ['Stomp', 'Tupnięcie'] },
  rocktopus: { el: 'Stone', role: 'Caster', range: 6.5, dmg: 24, cd: .85, hp: 700, col: '#c9bfb3', q: 'blink', e: 'burst', diff: 2,
    qn: ['Ink puff', 'Atrament'], en: ['Pebble rain', 'Grad'] },
  zapkit: { el: 'Spark', role: 'Prowler', range: 2.4, dmg: 37, cd: .7, hp: 770, col: '#fff07a', q: 'dash', e: 'stomp', diff: 3,
    qn: ['Zip', 'Zygzak'], en: ['Static pounce', 'Skok'] },
  wattbat: { el: 'Spark', role: 'Prowler', range: 7.5, dmg: 27, cd: .75, hp: 610, col: '#fff07a', q: 'leap', e: 'triple', diff: 3,
    qn: ['Wall swoop', 'Przelot'], en: ['Echo zap', 'Echo'] },
};
export const HERO_KEYS = Object.keys(HEROES);
export const ROLES = ['Guardian', 'Bruiser', 'Sharpshooter', 'Caster', 'Helper', 'Prowler'];
export const RN = { Tide: ['Wave', 'Fala'], Ember: ['Ember ring', 'Krąg żaru'], Leaf: ['Vines', 'Pnącza'], Stone: ['Shield wall', 'Mur'], Spark: ['Chain zap', 'Łańcuch'] };
export const STARTER = { Guardian: ['snack', 'cap', 'shell'], Bruiser: ['snack', 'pebble', 'collar'], Sharpshooter: ['pebble', 'honey', 'sling'],
  Caster: ['berry', 'feather', 'moon'], Helper: ['berry', 'snack', 'pot'], Prowler: ['basket', 'pebble', 'thistle', 'cloak'] };

// Targeting per power: line (skillshot from you), point (circle you place), self (circle round you).
export const AB = {
  dash: { t: 'line', r: 7, w: 1.4, dmg: 29 }, leap: { t: 'point', r: 7.5, a: .9 }, hopback: { t: 'line', r: 6, w: 1 }, heal: { t: 'self', r: 6, heal: 120 },
  root: { t: 'line', r: 8, w: 1.2, dmg: 27 }, blink: { t: 'point', r: 7, a: .9 }, stomp: { t: 'self', r: 3.4, dmg: 44 }, puddle: { t: 'point', r: 8, a: 3, dmg: 38 },
  triple: { t: 'line', r: 8.5, w: 1.1, dmg: 24 }, burst: { t: 'point', r: 8, a: 3.2, dmg: 38 }, pull: { t: 'line', r: 7.5, w: 1.2, dmg: 32 },
  ultP: { t: 'point', r: 9, a: 5, dmg: 88 }, ultS: { t: 'self', r: 7, dmg: 32 },
};
export const CDS = { q: 6, e: 8, r: 18 };
export const MOVES = new Set(['dash', 'leap', 'hopback', 'blink']); // powers that move you
export const abOf = (hero, k) => k === 'q' ? HEROES[hero].q : k === 'e' ? HEROES[hero].e : (HEROES[hero].el === 'Stone' ? 'ultS' : 'ultP');

// ---------- items ----------
export const ITEMS = {
  snack: { n: ['Snack Pack', 'Paczka przekąsek'], ic: '🥪', cost: 35, st: { hp: 90 }, t: 'basic' },
  pebble: { n: ['Sharp Pebble', 'Ostry kamyk'], ic: '🪨', cost: 35, st: { bite: 8 }, t: 'basic' },
  berry: { n: ['Glow Berry', 'Świecąca jagoda'], ic: '🫐', cost: 40, st: { glow: .15 }, t: 'basic' },
  cap: { n: ['Acorn Cap', 'Czapeczka żołędzia'], ic: '🌰', cost: 35, st: { shell: .08 }, t: 'basic' },
  clover: { n: ['Clover Charm', 'Koniczynka'], ic: '🍀', cost: 30, st: { zip: .08 }, t: 'basic' },
  honey: { n: ['Honeycomb', 'Plaster miodu'], ic: '🍯', cost: 35, st: { pep: .15 }, t: 'basic' },
  thistle: { n: ['Thistle', 'Oset'], ic: '🌾', cost: 35, st: { bite: 5, cut: 1 }, t: 'basic', tr: ['Your hits cut the target\'s healing by 40% for 3 s.', 'Twoje trafienia osłabiają leczenie celu o 40% na 3 s.'] },
  feather: { n: ['Feather', 'Piórko'], ic: '🪶', cost: 35, st: { haste: .08 }, t: 'basic' },
  shell: { n: ['Turtle Shell', 'Skorupa żółwia'], ic: '🐢', cost: 115, from: ['snack', 'cap'], st: { hp: 220, shell: .12, tuck: 1 }, t: 'big', a: 'Guardian', tr: ['Tuck in: dropping below 30% hearts gives a 150 shield for 3 s (every 40 s).', 'Schowaj się: poniżej 30% serc dostajesz tarczę 150 na 3 s (co 40 s).'] },
  bramble: { n: ['Bramble Coat', 'Jeżynowy płaszcz'], ic: '🫛', cost: 105, from: ['cap', 'thistle'], st: { shell: .12, hp: 60, prickly: 1, cut: 1 }, t: 'big', a: 'Guardian', tr: ['Prickly: pets that hit you take 15% back and heal 40% less for 3 s.', 'Kolce: kto cię trafi, dostaje 15% z powrotem i leczy się o 40% słabiej przez 3 s.'] },
  collar: { n: ['Thorn Collar', 'Kolczasta obroża'], ic: '🌵', cost: 110, from: ['snack', 'pebble'], st: { hp: 130, bite: 14, sap: .08, wind: 1 }, t: 'big', a: 'Bruiser', tr: ['Second wind: Sap is doubled while you are under half hearts.', 'Drugi oddech: Sok podwojony, gdy masz mniej niż pół serc.'] },
  boots: { n: ['Stomping Boots', 'Tupiące buty'], ic: '🥾', cost: 100, from: ['snack', 'clover'], st: { hp: 80, zip: .12, momentum: 1 }, t: 'big', a: 'Bruiser', tr: ['Momentum: after 2 s of walking, your next hit deals +50 and slows.', 'Rozpęd: po 2 s marszu kolejne trafienie zadaje +50 i spowalnia.'] },
  sling: { n: ['Ember Slingshot', 'Ognista proca'], ic: '🔥', cost: 110, from: ['pebble', 'honey'], st: { bite: 16, pep: .2, streak: 1 }, t: 'big', a: 'Sharpshooter', tr: ['Hot streak: every 3rd basic hit adds 35 fire damage.', 'Gorąca seria: co 3. zwykłe trafienie dodaje 35 obrażeń od ognia.'] },
  bow: { n: ['Pinecone Bow', 'Szyszkowy łuk'], ic: '🏹', cost: 100, from: ['pebble', 'clover'], st: { bite: 12, zip: .06, reach: 1.5 }, t: 'big', a: 'Sharpshooter', tr: ['Long shot: basic attacks reach 1.5 m further.', 'Daleki strzał: zwykłe ataki sięgają 1,5 m dalej.'] },
  darts: { n: ['Thistle Darts', 'Ostowe strzałki'], ic: '🎯', cost: 95, from: ['thistle', 'honey'], st: { bite: 8, pep: .2, cut: 1, slowhit: 1 }, t: 'big', a: 'Sharpshooter', tr: ['Needles: hits cut healing 40% and slow for 1 s. Counter to Helpers.', 'Igiełki: trafienia osłabiają leczenie o 40% i spowalniają na 1 s. Kontra na Pomocników.'] },
  moon: { n: ['Moon Lantern', 'Księżycowa latarnia'], ic: '🌙', cost: 120, from: ['berry', 'feather'], st: { glow: .35, haste: .12, moonlit: 1 }, t: 'big', a: 'Caster', tr: ['Moonlit: after a power, your next basic hit deals +45.', 'Księżycowy blask: po mocy kolejne zwykłe trafienie zadaje +45.'] },
  jar: { n: ['Storm Jar', 'Burzowy słoik'], ic: '⚡', cost: 110, from: ['berry', 'honey'], st: { glow: .25, pep: .15, static: 1 }, t: 'big', a: 'Caster', tr: ['Static: for 4 s after a power, basic hits also zap a 2nd foe for half.', 'Ładunek: przez 4 s po mocy zwykłe trafienia razią też drugiego wroga za połowę.'] },
  pot: { n: ['Honey Pot', 'Garnek miodu'], ic: '🍵', cost: 105, from: ['berry', 'snack'], st: { glow: .2, hp: 100, heal: .3, sticky: 1 }, t: 'big', a: 'Helper', tr: ['Sticky: your heals also give a 50 shield.', 'Lepkie: twoje leczenie daje też tarczę 50.'] },
  chime: { n: ['Wind Chime', 'Dzwonki wietrzne'], ic: '🎐', cost: 95, from: ['feather', 'clover'], st: { haste: .15, zip: .08, rally: 1 }, t: 'big', a: 'Helper', tr: ['Rally: your R makes teammates within 7 m 25% faster for 3 s.', 'Zryw: twoje R przyspiesza drużynę w promieniu 7 m o 25% na 3 s.'] },
  cloak: { n: ['Night Cloak', 'Nocny płaszcz'], ic: '🦇', cost: 110, from: ['pebble', 'thistle'], st: { bite: 14, zip: .06, ambush: .6 }, t: 'big', a: 'Prowler', tr: ['Ambush: after 1.5 s in tall grass, your next hit deals +60%.', 'Zasadzka: po 1,5 s w wysokiej trawie kolejne trafienie +60%.'] },
  charm: { n: ['Element Charm', 'Amulet żywiołu'], ic: '🔮', cost: 95, from: ['cap', 'feather'], st: { glow: .1, shell: .05 }, t: 'big', a: 'Any', pick: 1, tr: ['Pick an element when you buy it: take 30% less damage from that element. One per bag.', 'Wybierz żywioł przy zakupie: o 30% mniej obrażeń od niego. Jeden w torbie.'] },
  basket: { n: ["Forager's Basket", 'Koszyk zbieracza'], ic: '🧺', cost: 35, st: { jung: 1 }, t: 'jungle', d: ['+30% vs wild pets, +50 hearts per camp cleared, Snack Bell (D)', '+30% na dzikie zwierzaki, +50 serc za obóz, Dzwonek (D)'] },
  seed: { n: ['Lantern Seeds', 'Nasiona latarenek'], ic: '🏮', cost: 15, st: {}, t: 'seed', d: ['+2 seeds (max 3). F plants one: lights 9 m of fog for 90 s', '+2 nasiona (max 3). F sadzi: rozjaśnia 9 m mgły na 90 s'] },
};
export const ITEM_KEYS = Object.keys(ITEMS);
export const TRICK_KEYS = ['cut', 'tuck', 'prickly', 'wind', 'momentum', 'streak', 'reach', 'slowhit', 'moonlit', 'static', 'sticky', 'rally', 'jung'];
export const BAG = 5, SEEDS_MAX = 3, WARDS_MAX = 2, SELL = .7, BELL = { dmg: 160, r: 5, cd: 20 };
export const BUFF_S = { cozy: 60, buzz: 60, nimbus: 90 };

// A stat from items (tricks never stack) and buffs. b: { rally, cozy, buzz } seconds left.
export function stat(items, buffs, k, low = false) {
  let v = 0; for (const i of items) v += ITEMS[i]?.st[k] || 0;
  if (TRICK_KEYS.includes(k)) v = Math.min(v, k === 'reach' ? 1.5 : 1);
  const b = buffs || {};
  if (k === 'zip') { if (b.rally > 0) v += .25; if (b.buzz > 0) v += .15; }
  if (k === 'pep' && b.buzz > 0) v += .25;
  if (k === 'haste' && b.cozy > 0) v += .2;
  if (k === 'sap' && v && items.includes('collar') && low) v *= 2;
  return v;
}
// what an item costs you now: a big item counts the basics you already carry
export function costFor(items, k) {
  const I = ITEMS[k]; if (!I) return Infinity; if (!I.from) return I.cost;
  let c = I.cost; const have = items.slice();
  for (const f of I.from) { const i = have.indexOf(f); if (i >= 0) { have.splice(i, 1); c -= ITEMS[f].cost; } }
  return c;
}
// the bag after buying k (basics it is built from are used up), or null when it does not fit
export function bagAfter(items, k) {
  const I = ITEMS[k]; if (!I || I.t === 'seed') return items.slice();
  if (I.t === 'jungle' && items.includes(k)) return null;
  if (k === 'charm' && items.includes('charm')) return null;
  const out = items.slice(); if (I.from) for (const f of I.from) { const i = out.indexOf(f); if (i >= 0) out.splice(i, 1); }
  out.push(k); return out.length <= BAG ? out : null;
}

// ---------- the isle ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export { mulberry };
// Laid out for the blue half in 3v3 units; the red half is the same turned round (x, z) -> (-x, -z). Scaled with the isle.
const WALLS = [[-22, -10, -22, 1], [-22, 9, -22, 18], [-15, 22, -5, 22], [4, 22, 12, 22], [-10, 1, -10, 10], [-10, 10, -3, 10], [-20, -4, -16, -8], [1, 18, 5, 14]];
const GRASSES = [[-24.8, -16, 2.4, 6], [-16, 15, 5, 3], [-5, 5, 4, 3.5], [8, 19, 5, 2.6], [-19.5, 5.5, 2.4, 3], [-16, 25, 5, 2.2]];
// 3v3 has its own layout: hedges line the lanes with gaps into the woods, each camp sits in a nook with two ways in,
// pillars break up the middle, and the river banks have chokes. Blue half only; the red half is it turned round.
const WALLS3 = [[-22, 15, -22, 20], [-22, -3, -22, 1], [-22, -12, -22, -15], [-19, 22, -14, 22], [-9, 22, -5, 22], [8, 22, 12, 22],
  [-11, 2, -11, 9], [-19, 10.5, -16, 10.5], [-9, 13, -3, 13], [-1, 14, -1, 18], [-14, -6, -12, -1], [-21, -6, -19, -7],
  [-18, 18, -15, 15], [-6, 5, -3, 8], [-4, -1, -1, 3], [-15, -11, -12, -9]];
const GRASS3 = [[-24.6, 9, 2.4, 4.5], [-24.6, -8, 2.4, 4], [-10, 24.6, 5, 2.4], [5, 24.6, 4, 2.4], [-14.5, 14.5, 3.4, 3.4], [-8, 1.5, 3, 3.5],
  [-19, -12.5, 3.2, 3], [2.5, 10, 3, 3], [-6, 9.5, 2.6, 2.6]];
const CAMP_LIST = [['fluffcoon', -15, 6, 'cozy'], ['buzzlet', -5, 17, 'buzz'], ['acornip', -17.5, -2, '']];
const MAPS = {};

export function mapOf(size) {
  size = size === 5 ? 5 : 3;
  if (MAPS[size]) return MAPS[size];
  const S = size === 3 ? 36 : 45, f = S / 36, k = S - 8;
  const base = { b: { x: -k, z: k }, r: { x: k, z: -k } };
  const L = [[base.b, { x: -k, z: -k }, base.r], [base.b, { x: k, z: k }, base.r]];
  if (size === 5) L.push([base.b, base.r]);
  const lanes = L.map(pts => { const segs = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z); segs.push({ a, b, len, s: tot }); tot += len; } return { pts, segs, len: tot }; });
  const camps = [];
  CAMP_LIST.forEach(([sp, x, z, buff]) => { camps.push({ sp, x: x * f, z: z * f, buff, side: 'b' }); camps.push({ sp, x: -x * f, z: -z * f, buff, side: 'r' }); });
  const M = { size, S, f, NG: S * 2, off: S, base, lanes, camps, whale: { x: -13 * f, z: -13 * f, y: 3.4 }, towers: [], wallPts: [], grass: [], paths: [], bridges: [] };
  M.nearLane = (x, z) => nearLane(M, x, z);
  // two Lookouts per lane per team, beside the lane
  lanes.forEach((l, li) => [.2, .36].forEach((fr, j) => ['b', 'r'].forEach(tm => {
    const s = tm === 'b' ? l.len * fr : l.len * (1 - fr), p = laneAt(l, s), d = laneDir(l, s);
    M.towers.push({ team: tm, lane: li, tier: j, s, x: p.x - d.z * 3.3, z: p.z + d.x * 3.3 });
  })));
  // Light the isle: glades with a lantern post each. Homes are always lit; a team lights a glade that touches its light.
  // Lane glades sit at the Lookouts (a standing Lookout keeps its glade lit) and between them, plus one per camp and on the bay.
  const GL = []; M.glades = GL;
  ['b', 'r'].forEach(t => GL.push({ x: base[t].x, z: base[t].z, k: 'home', t, r: HOME_R }));
  lanes.forEach((l, li) => GLADE_FR.forEach(fr => { const p = laneAt(l, l.len * fr); GL.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), k: 'lane', li, fr, r: GLADE_R }); }));
  camps.forEach(c => GL.push({ x: c.x, z: c.z, k: 'camp', r: GLADE_R }));
  (size === 3 ? [[-13, -13], [0, 0], [13, 13]] : [[-13, -13], [13, 13]]).forEach(([x, z]) => GL.push({ x: x * f, z: z * f, k: 'bay', r: GLADE_R }));
  const adj = GL.map(() => new Set()), link = (i, j) => { if (i !== j) { adj[i].add(j); adj[j].add(i); } };
  GL.forEach((g, i) => GL.forEach((h, j) => { if (j > i && g.k !== 'home' && h.k !== 'home' && Math.hypot(g.x - h.x, g.z - h.z) < 18 * f) link(i, j); }));
  lanes.forEach((l, li) => { const on = GL.map((g, i) => [g, i]).filter(([g]) => g.k === 'lane' && g.li === li).sort((a, b) => a[0].fr - b[0].fr).map(([, i]) => i);
    for (let i = 0; i + 1 < on.length; i++) link(on[i], on[i + 1]); link(0, on[0]); link(1, on[on.length - 1]); });
  M.adj = adj.map(a => [...a].sort((x, y) => x - y)); M.links = []; M.adj.forEach((a, i) => a.forEach(j => { if (j > i) M.links.push([i, j]); }));
  M.towers.forEach(t => { const fr = t.team === 'b' ? [.2, .36][t.tier] : 1 - [.2, .36][t.tier]; t.g = GL.findIndex(g => g.k === 'lane' && g.li === t.lane && Math.abs(g.fr - fr) < .01); });
  const segs = (size === 3 ? WALLS3 : WALLS).flatMap(w => [w, [-w[0], -w[1], -w[2], -w[3]]]);
  for (const [x1, z1, x2, z2] of segs) {
    const len = Math.hypot(x2 - x1, z2 - z1) * f, n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) {
      const x = (x1 + (x2 - x1) * i / n) * f, z = (z1 + (z2 - z1) * i / n) * f;
      if (nearLane(M, x, z) < 3.8 || Math.abs(x - z) < 8.5 || camps.some(c => Math.hypot(c.x - x, c.z - z) < 3.5)) continue;
      M.wallPts.push([+x.toFixed(2), +z.toFixed(2)]);
    }
  }
  // rooms: a ring of hedges round each camp lamp, with a doorway toward every glade it links to (Kuba: camps guard lamps)
  GL.forEach((q, gi) => { if (q.k !== 'camp') return;
    const RR = ROOM_R, doors = M.adj[gi].map(j => Math.atan2(GL[j].z - q.z, GL[j].x - q.x));
    M.wallPts = M.wallPts.filter(([x, z]) => Math.hypot(x - q.x, z - q.z) > RR + 1.8);
    const n = Math.round(Math.PI * 2 * RR / 1.5);
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = q.x + Math.cos(a) * RR, z = q.z + Math.sin(a) * RR;
      if (doors.some(d => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))) < DOOR_A)) continue;
      if (nearLane(M, x, z) < 3.8 || Math.abs(x - z) < 8.5 || !inIsle(M, x, z)) continue;
      M.wallPts.push([+x.toFixed(2), +z.toFixed(2)]); } });
  for (const [x, z, w, d] of size === 3 ? GRASS3 : GRASSES) [[x, z], [-x, -z]].forEach(([gx, gz]) => M.grass.push({ x: gx * f, z: gz * f, w: w * f, d: d * f }));
  // wild paths: from each camp lamp out through its doorways to the glades it links to
  for (const [i, j] of M.links) { const A = GL[i], B = GL[j]; if (A.k !== 'camp' && B.k !== 'camp') continue; const d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d;
    M.paths.push([[A.x + ux * A.r * .6, A.z + uz * A.r * .6], [B.x - ux * B.r * .6, B.z - uz * B.r * .6]]); }
  M.bridges = [{ x: -S + 8, z: -S + 8 }, { x: S - 8, z: S - 8 }]; if (size === 5) M.bridges.push({ x: 0, z: 0 });
  // walking grid (1 m cells): off the isle, walls, Lookouts and Beacons are blocked; sight grid: walls only
  const N = M.NG, G = new Uint8Array(N * N), V = new Uint8Array(N * N);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) if (!inIsle(M, ix - S + .5, iz - S + .5)) G[iz * N + ix] = 1;
  const stamp = (arr, x, z, r) => { for (let iz = Math.floor(z - r + S); iz <= Math.ceil(z + r + S); iz++) for (let ix = Math.floor(x - r + S); ix <= Math.ceil(x + r + S); ix++) {
    if (ix < 0 || iz < 0 || ix >= N || iz >= N) continue; if (Math.hypot(ix - S + .5 - x, iz - S + .5 - z) < r) arr[iz * N + ix] = 1; } };
  M.wallPts.forEach(([x, z]) => { stamp(G, x, z, 1.45); stamp(V, x, z, 1.1); });
  M.towers.forEach(t => stamp(G, t.x, t.z, 1.9));
  ['b', 'r'].forEach(tm => stamp(G, base[tm].x, base[tm].z, 3.8));
  M.grid = G; M.wallg = V;
  // where each team's home stall and spawn spots are
  M.spawn = tm => { const b = base[tm], sg = tm === 'b' ? 1 : -1; return { x: b.x + 5.5 * sg, z: b.z - 1.5 * sg }; };
  M.stall = tm => { const b = base[tm], sg = tm === 'b' ? 1 : -1; return { x: b.x + 6 * sg, z: b.z - 6.5 * sg }; };
  MAPS[size] = M;
  return M;
}

export function laneAt(lane, s) {
  s = Math.max(0, Math.min(lane.len, s));
  for (const g of lane.segs) if (s <= g.s + g.len + 1e-6) { const t = (s - g.s) / g.len; return { x: g.a.x + (g.b.x - g.a.x) * t, z: g.a.z + (g.b.z - g.a.z) * t }; }
  const p = lane.pts[lane.pts.length - 1]; return { x: p.x, z: p.z };
}
export function laneDir(lane, s) {
  for (const g of lane.segs) if (s <= g.s + g.len + 1e-6) return { x: (g.b.x - g.a.x) / g.len, z: (g.b.z - g.a.z) / g.len };
  return { x: 1, z: 0 };
}
// the lane spot nearest to (x, z) within s0 +- 6 m
export function laneNear(lane, s0, x, z) { let bs = s0, bd = 1e9; for (let s = s0 - 6; s <= s0 + 6; s += .5) { const p = laneAt(lane, s), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bs = s; } } return Math.max(0, Math.min(lane.len, bs)); }
export function nearLane(M, x, z) {
  let best = 1e9;
  for (const l of M.lanes) for (const g of l.segs) { const ax = g.b.x - g.a.x, az = g.b.z - g.a.z, t = Math.max(0, Math.min(1, ((x - g.a.x) * ax + (z - g.a.z) * az) / (ax * ax + az * az))); best = Math.min(best, Math.hypot(g.a.x + ax * t - x, g.a.z + az * t - z)); }
  return best;
}
export function inIsle(M, x, z) {
  const S = M.S, lim = S - 1.2; if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
  const c = S - S * .35, r = S * .35 - 1.2, ex = Math.abs(x) - c, ez = Math.abs(z) - c;
  return !(ex > 0 && ez > 0 && Math.hypot(ex, ez) > r);
}
export function grassAt(M, x, z) { for (let i = 0; i < M.grass.length; i++) { const g = M.grass[i]; if (Math.abs(x - g.x) < g.w / 2 && Math.abs(z - g.z) < g.d / 2) return i; } return -1; }
export function blocked(M, x, z) { const ix = Math.floor(x + M.off), iz = Math.floor(z + M.off); if (ix < 0 || iz < 0 || ix >= M.NG || iz >= M.NG) return true; return M.grid[iz * M.NG + ix] === 1; }
export function los(M, ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .4); for (let i = 1; i <= n; i++) if (blocked(M, ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
// can a hero at (ax, az) see (bx, bz)? walls block sight (not Lookouts)
export function sight(M, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .7), N = M.NG, o = M.off;
  for (let i = 1; i < n; i++) { const ix = Math.floor(ax + (bx - ax) * i / n + o), iz = Math.floor(az + (bz - az) * i / n + o); if (M.wallg[iz * N + ix]) return false; }
  return true;
}
export function nearestFree(M, x, z) {
  if (!blocked(M, x, z)) return [x, z];
  for (let r = 1; r < 9; r++) for (let a = 0; a < 16; a++) { const nx = x + Math.cos(a / 16 * 6.283) * r, nz = z + Math.sin(a / 16 * 6.283) * r; if (!blocked(M, nx, nz)) return [nx, nz]; }
  return [x, z];
}
// A walk from (ax, az) to (bx, bz): grid A* (8 ways, no corner cutting), then pulled tight with line of sight.
export function findPath(M, ax, az, bx, bz) {
  [bx, bz] = nearestFree(M, bx, bz);
  if (los(M, ax, az, bx, bz)) return [[bx, bz]];
  const N = M.NG, o = M.off, GR = M.grid;
  let [sx, sz] = blocked(M, ax, az) ? nearestFree(M, ax, az) : [ax, az];
  const sI = Math.floor(sz + o) * N + Math.floor(sx + o), gI = Math.floor(bz + o) * N + Math.floor(bx + o);
  const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), closed = new Uint8Array(N * N), heap = [];
  const gx = gI % N, gz = (gI / N) | 0;
  const hf = i => { const dx = Math.abs(i % N - gx), dz = Math.abs(((i / N) | 0) - gz); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  g[sI] = 0; push(hf(sI), sI); let found = false, steps = 0;
  while (heap.length && steps++ < 9000) {
    const [, i] = pop(); if (closed[i]) continue; closed[i] = 1; if (i === gI) { found = true; break; }
    const x = i % N, z = (i / N) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = nz * N + nx;
      if (GR[j] || closed[j]) continue; if (dx && dz && (GR[z * N + nx] || GR[nz * N + x])) continue;
      const ng = g[i] + (dx && dz ? 1.414 : 1); if (ng < g[j]) { g[j] = ng; from[j] = i; push(ng + hf(j), j); }
    }
  }
  if (!found) return [[bx, bz]];
  const cells = []; for (let i = gI; i !== -1 && i !== sI; i = from[i]) cells.push(i); cells.reverse();
  const pts = cells.map(i => [i % N - o + .5, ((i / N) | 0) - o + .5]); if (pts.length) pts[pts.length - 1] = [bx, bz]; else pts.push([bx, bz]);
  const out = []; let cx = ax, cz = az, k = 0;
  while (k < pts.length) { let far = k; for (let m = pts.length - 1; m > k; m--) if (los(M, cx, cz, pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); cx = pts[far][0]; cz = pts[far][1]; k = far + 1; }
  return out;
}
// one step with wall sliding; returns false when stuck
export function stepTo(M, p, dx, dz, dist) {
  const nx = p.x + dx * dist, nz = p.z + dz * dist;
  if (!blocked(M, nx, nz)) { p.x = nx; p.z = nz; return true; }
  if (!blocked(M, nx, p.z)) { p.x = nx; return true; }
  if (!blocked(M, p.x, nz)) { p.z = nz; return true; }
  return false;
}
// where a moving power ends: dashes stop at walls, leaps fly over them and land on the nearest free spot short of the aim
export function moveEnd(M, kind, x, z, tx, tz) {
  const spec = AB[kind]; let dx = tx - x, dz = tz - z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const len = kind === 'dash' || kind === 'hopback' ? spec.r : Math.min(spec.r, d);
  if (kind === 'hopback') { dx = -dx; dz = -dz; }
  if (kind === 'leap' || kind === 'blink') {
    let ex = x + dx * len, ez = z + dz * len;
    for (let i = 0; i < 30 && blocked(M, ex, ez); i++) { ex -= dx * .35; ez -= dz * .35; }
    return { x: ex, z: ez, dx, dz };
  }
  const p = { x, z }; let left = len;
  while (left > 0) { const st = Math.min(.25, left); if (!stepTo(M, p, dx, dz, st)) break; left -= st; }
  return { x: p.x, z: p.z, dx, dz };
}
export const BLINK_TIME = .12, DASH_SPD = { dash: 22, hopback: 18, leap: 20 };
