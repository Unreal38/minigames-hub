// Beacon Brawl: Light the isle. A 3v3 (5v5 is switched off for now, rules.js BIG) battle on a misty bay isle. Everyone plays a Pet Farm pet. The isle is
// split into glades with a lantern post each: stand by a post to light it in your team's colour (it must touch your light),
// lit glades pay acorns, heal and show foes, and a glade cut off from home dims. Lookouts keep their glade lit until they
// fall. When your light reaches the glade next to their home, stand at their Beacon to snuff it and win.
// Wild pets live in the woods between the glades: they give buffs, acorns and firefly jars (a jar lights a glade at once
// or shields your own). The Nimbowhale comes to the Heart glade a few minutes in. Parades walk to the frontier glades.
//
// Real time like Kart Island Race and Blast Bay: each browser walks its own hero pet (click to move, with the same
// map and pathing as here, rules.js) and reports where it is about ten times a second; the server checks every step,
// owns everything else (attacks, powers, projectiles, parades, Lookouts, camps, bots, acorns, levels) and streams the
// match 20 times a second through fast(). Fog of war: each seat is only ever sent what its team can see.
//
// Stages: teams (pick a side, ready) -> pick (30 s blind pet pick) -> load (both teams shown) -> play -> end.
import {
  Q, SIZES, BIG, PICK_MS, PICK_TURN, pickTeams, TEAM_MS, LOAD_MS, MATCH, ECON, WAVE, PACKS, PACK_KEYS, CAMP_R, RESPAWN, MAX_LV, XP_NEED, VR, HOME_R, BEATS, HEROES, HERO_KEYS, AB, CDS, cdOf, elsOf, hitEls, matchup, MOVES, abOf, ITEMS,
  STARTER, BUILD, BAG, SEEDS_MAX, WARDS_MAX, SELL, BELL, BUFF_S, stat, costFor, bagAfter, mapOf, grassAt, blocked, los, sight,
  findPath, stepTo, nearestFree, moveEnd, DASH_SPD, LIGHT, LIGHT_ROLE, CAMP, GUARD, ROLE_PW, PW_LV, UNDER, JAR, WEB, STARTERS, freeOn, AB_LV, RECALL, BUILDS, buildOn,
} from '../../public/games/beacon/rules.js';
import { randomAv } from '../../public/avatar.js';
import { cleanSeats } from '../seats.js';
import { weatherAt } from '../../public/weather.js';
import { dayOf } from '../day.js';

export const meta = { id: 'beacon', name: 'Beacon Brawl', minPlayers: 1, maxPlayers: BIG ? 10 : 6, seats: { only: BIG ? [6, 10] : [6], def: 6 }, joinAt: 'game', farmPets: true }; // farmPets: each player's Pet Farm species (server.js)

const BOT_NAMES = ['Noodle', 'Pudding', 'Sprout', 'Mochi', 'Toffee', 'Clover', 'Waffle', 'Pip', 'Biscuit', 'Maple', 'Pebble', 'Muffin'];
const BOT_COLS = ['#ff8fab', '#ffb547', '#7ed3b2', '#9aa8ff', '#e8a0e0', '#7fd1e8', '#ff7a59', '#c8e66b', '#ffd34d', '#b59cff'];
const EV_MS = 1500;
const PARADE = ['mossbun', 'puddlepup', 'cindercub'];
// Bot skill: how often they think, how likely they use a power when they could, how long they wait before it
export const BOTS = { chill: { think: .5, power: .35, react: .8, buy: .6 }, sharp: { think: .2, power: .9, react: .25, buy: 1 } };

export function cleanOpts(o = {}) {
  return { seats: cleanSeats(meta, o.seats), bots: o.bots === 'sharp' ? 'sharp' : 'chill' };
}

const rnd = Math.random;
export function create(players, optsIn = {}) {
  // test5: only the tests can still ask for the switched-off 5v5 table (table options are cleaned before they get here)
  const opts = cleanOpts(optsIn), total = BIG ? Math.max(opts.seats, players.length > 6 ? 10 : 6) : optsIn.test5 ? 10 : 6, size = total / 2;
  const used = new Set(players.map(p => p.name));
  const names = BOT_NAMES.filter(n => !used.has(n)).sort(() => rnd() - .5);
  const seats = players.slice(0, total).map(p => ({ id: p.id, name: p.name, color: p.color, av: p.av, bot: false, human: true, farm: p.farm && typeof p.farm === 'object' ? p.farm : null }));
  const taken = new Set(seats.map(s => String(s.color || '').toLowerCase()));
  const cols = [...BOT_COLS.filter(c => !taken.has(c)), ...BOT_COLS];
  let bi = 0;
  while (seats.length < total) seats.push({ id: null, name: names[bi % names.length], color: cols[bi++ % cols.length], av: randomAv(), bot: true, human: false });
  // people spread over both teams first (friends can switch in the teams stage), bots fill the rest
  const tm = seats.map(() => ''); let nb = 0, nr = 0;
  // a ranked Arena table hands the teams in (made fair by rating): one 'b' or 'r' per player, and nobody swaps
  const fixed = Array.isArray(optsIn.teams) && optsIn.teams.length === seats.length && seats.every(s => s.human) && optsIn.teams.filter(t => t === 'b').length === size && optsIn.teams.every(t => t === 'b' || t === 'r');
  if (fixed) optsIn.teams.forEach((t, i) => { tm[i] = t; if (t === 'b') nb++; else nr++; });
  seats.forEach((s, i) => { if (!s.human || tm[i]) return; if (nb <= nr) { tm[i] = 'b'; nb++; } else { tm[i] = 'r'; nr++; } });
  seats.forEach((s, i) => { if (tm[i]) return; if (nb < size) { tm[i] = 'b'; nb++; } else { tm[i] = 'r'; nr++; } });
  const now = Date.now(), humans = seats.filter(s => s.human).length;
  const G = {
    free: freeOn(dayOf()), game: 'beacon', ph: 'play', stage: humans > 1 && !fixed ? 'teams' : 'pick', ...(fixed && optsIn.ranked ? { ranked: true } : {}), gid: Math.random().toString(36).slice(2, 8), seats, opts, size, tm,
    ready: seats.map(s => !s.human), hov: seats.map(() => ''), pick: seats.map(() => ''), lock: seats.map(() => false), botPickAt: seats.map(() => 0),
    stageAt: now, endsAt: now + (humans > 1 && !fixed ? TEAM_MS : PICK_MS), playAt: 0, last: now, ev: [], evN: 0, sendN: 0, dirty: true, res: null, id: 0,
    E: [], shots: [], ko: { b: 0, r: 0 }, waveAt: 0, wave: 0, stormed: false, visAt: 0, stats: seats.map(() => ({ bops: 0, helps: 0, outs: 0, last: 0, dmg: 0, tw: 0, lit: 0 })),
  };
  G.map = mapOf(size);
  if (G.stage === 'pick') startPick(G, now);
  return G;
}

function pushEv(G, e) { e.n = ++G.evN; e.at = Date.now(); G.ev.push(e); if (G.ev.length > 160) G.ev.shift(); }
const H = (G, s) => G.heroOf?.[s];
const teamSeats = (G, t) => G.seats.map((_, i) => i).filter(i => G.tm[i] === t);

// ---------- teams and pet pick ----------
function startPick(G, now) {
  G.stage = 'pick'; G.stageAt = now; G.dirty = true;
  // the snake order: each team's seats in seat order, taken by the team pattern B R R B B R ...
  const q = { b: teamSeats(G, 'b'), r: teamSeats(G, 'r') };
  G.order = pickTeams(G.seats.length).map(t => q[t].shift()).filter(s => s != null); G.turn = -1;
  nextTurn(G, now + 2000); // a moment to look at the grid first
  pushEv(G, { t: 'pick' });
}
// the next seat in the order picks; bots (and people away) pick a few seconds into their turn
function nextTurn(G, now) {
  G.turn++; const s = G.order[G.turn]; G.dirty = true;
  if (s == null) return;
  G.endsAt = now + PICK_TURN; G.botPickAt = G.seats.map(() => 0);
  const seat = G.seats[s]; if (!seat.human || seat.bot) G.botPickAt[s] = now + 2500 + rnd() * 3500;
}
// a pet for a bot: fills a missing job in its team first, never a pet a teammate already has
function botPet(G, s) {
  const mates = teamSeats(G, G.tm[s]).filter(i => i !== s), have = mates.map(i => G.lock[i] ? G.pick[i] : G.hov[i]).filter(Boolean);
  const roles = have.map(k => HEROES[k].role), free = HERO_KEYS.filter(k => !have.includes(k) && may(G, s, k));
  const need = [['Guardian', 'Bruiser'], ['Sharpshooter', 'Caster'], ['Helper', 'Prowler']].find(r => !roles.some(x => r.includes(x)));
  const pool = need ? free.filter(k => need.includes(HEROES[k].role)) : free;
  const list = pool.length ? pool : free;
  return list[rnd() * list.length | 0];
}
// may seat s play hero k? bots play anything; people play the starters, today's free pets and the species on their farm
function may(G, s, k) { const seat = G.seats[s]; return !!HEROES[k] && (!seat?.human || STARTERS.includes(k) || G.free.includes(k) || !!seat.farm?.[k]); }
function takenInTeam(G, s, k) { return teamSeats(G, G.tm[s]).some(i => i !== s && G.lock[i] && G.pick[i] === k); }
function lockPick(G, s, k, now = Date.now()) {
  if (G.order && G.order[G.turn] !== s) return false; // not your turn
  if (!HEROES[k] || !may(G, s, k) || takenInTeam(G, s, k)) return false;
  G.pick[s] = k; G.hov[s] = k; G.lock[s] = true; G.dirty = true;
  pushEv(G, { t: 'lk', s, tm: G.tm[s], k });
  if (G.order) nextTurn(G, now);
  return true;
}
function pickTick(G, now) {
  const s = G.order?.[G.turn];
  if (s != null) {
    if (G.botPickAt[s] && now >= G.botPickAt[s]) lockPick(G, s, botPet(G, s), now);
    else if (now >= G.endsAt) { const h = G.hov[s] && may(G, s, G.hov[s]) && !takenInTeam(G, s, G.hov[s]) ? G.hov[s] : botPet(G, s); lockPick(G, s, h, now); }
  }
  if (G.lock.every(Boolean)) {
    G.stage = 'load'; G.stageAt = now; G.endsAt = now + LOAD_MS; G.dirty = true;
    pushEv(G, { t: 'load' });
  }
}

// ---------- the match ----------
function addE(G, e) { e.id = ++G.id; e.face = e.face || 0; G.E.push(e); return e; }
// (re)fills camp ci: a buff camp is always its one keeper, a plain camp rolls its pack anew
function spawnCamp(G, ci, now, pack = '') {
  const c = G.camps[ci], g = 1 + CAMP.grow * Math.max(0, (now - G.playAt) / 60000), base = c.buff ? CAMP.buffHp : CAMP.hp;
  G.E = G.E.filter(e => !(e.k === 'c' && e.cg === ci));
  c.pack = c.buff ? 'keeper' : pack || PACK_KEYS[rnd() * PACK_KEYS.length | 0]; c.dead = 0;
  const mem = c.buff ? [[1, 1, 3]] : PACKS[c.pack], a0 = rnd() * 6.28;
  mem.forEach(([hs, ds, sz], k) => { const lead = k === 0 && sz > 0, a = a0 + k / mem.length * 6.28, R = mem.length < 2 ? 0 : lead ? .7 : 2, x = c.x + Math.cos(a) * R, z = c.z + Math.sin(a) * R, hp = Math.round(base * hs * g);
    addE(G, { k: 'c', team: 'n', sp: c.sp, buff: c.buff, side: c.side, cg: ci, sz, share: hs, x, z, hx: x, hz: z, hp, max: hp, r: CAMP_R[sz], range: sz ? 2.6 : 2.1, dmg: Math.round(CAMP.dmg * ds * g), rate: CAMP.rate * (sz ? 1 : .85), cd: rnd() * .6, aggro: 0, dead: 0, face: Math.atan2(c.x - x, c.z - z) + Math.PI }); });
  G.dirty = true;
}
// the wild pet that guards lamp i while nobody holds it
const guardable = (G, i) => { const q = G.map.glades[i]; return q.k !== 'home' && q.k !== 'heart' && !G.map.towers.some(t => t.g === i); };
function spawnGuard(G, i, now, team = 'n') { // team 'n': the wild pet at a dark lamp; 'b' / 'r': the friendly pet that settles on a lamp its team lit
  const q = G.map.glades[i], g = 1 + CAMP.grow * Math.max(0, (now - G.playAt) / 60000), a = i * 2.4, x = q.x + Math.cos(a) * 2.1, z = q.z + Math.sin(a) * 2.1, tr = GUARD.tier[q.k] || 1, hp = Math.round(CAMP.hp * GUARD.hp * tr * g * (team === 'n' ? 1 : GUARD.own));
  G.E = G.E.filter(e => !(e.guard && e.g === i));
  addE(G, { k: 'c', team, sp: G.map.camps[i % G.map.camps.length].sp, buff: '', side: '', cg: -1 - i, g: i, guard: 1, sz: tr > 2 ? 3 : tr > 1.2 ? 2 : 1, share: GUARD.hp * tr, x, z, hx: x, hz: z, hp, max: hp, r: CAMP_R[tr > 2 ? 3 : tr > 1.2 ? 2 : 1], range: 2.6, dmg: Math.round(CAMP.dmg * GUARD.dmg * Math.sqrt(tr) * g), rate: CAMP.rate, cd: rnd() * .6, aggro: 0, dead: 0, face: a });
  G.gl[i].gw = 0; G.dirty = true;
}
const wake = (G, c, id) => { for (const o of G.E) if (o.k === 'c' && o.cg === c.cg && !(o.dead > 0)) o.aggro = id; };
function startPlay(G, now) {
  const M = G.map; G.E = []; G.shots = []; G.heroOf = [];
  G.stage = 'play'; G.stageAt = now; G.playAt = now; G.endsAt = 0; G.waveAt = now + WAVE.first * 1000; G.wave = 0; G.dirty = true;
  M.towers.forEach(t => addE(G, { k: 't', team: t.team, x: t.x, z: t.z, hp: WEB.tower, max: WEB.tower, r: 1.4, range: 8.5, dmg: 60, rate: 1.25, cd: 0, lane: t.lane, tier: 0, g: t.g }));
  ['b', 'r'].forEach(t => addE(G, { k: 'B', team: t, x: M.base[t].x, z: M.base[t].z, hp: 2400, max: 2400, r: 3.3, range: 9, dmg: 95, rate: 1.1, cd: 0 }));
  G.camps = M.camps.map(c => ({ ...c, dead: 0, pack: '' })); G.camps.forEach((c, ci) => { const tw = G.camps[ci - 1]; spawnCamp(G, ci, now, ci % 2 && tw && tw.sp === c.sp ? tw.pack : ''); }); // mirrored camps start as the same pack
  addE(G, { k: 'w', team: 'n', x: M.whale.x, z: M.whale.z, hp: 1800, max: 1800, r: 3, range: 0, dead: WEB.whaleAt }); // the Nimbowhale comes to the Heart a few minutes in
  ['b', 'r'].forEach(t => { let lane = 0;
    teamSeats(G, t).forEach((s, j) => {
      const key = G.pick[s] || HERO_KEYS[0], T = HEROES[key], sp = M.spawn(t);
      // a Prowler (the first one) takes the woods and the wild camps; the rest spread over the frontier glades
      const jungle = T.role === 'Prowler' && !teamSeats(G, t).slice(0, j).some(o => G.pick[o] && HEROES[G.pick[o]].role === 'Prowler');
      const e = addE(G, { k: 'h', team: t, s, hero: key, x: sp.x, z: sp.z + (j - (G.size - 1) / 2) * 1.4, hp: T.hp, max: T.hp, base: T.hp, r: .6, range: T.range, dmg: T.dmg, rate: T.cd, cd: 0,
        lv: 1, xp: 0, down: 0, cdq: 0, cde: 0, cdr: 0, cdd: 0, items: [], buffs: {}, ac: ECON.start, seeds: 0, charm: '', tgt: 0, moving: false, repAt: now, bad: 0, snap: 0,
        lane: jungle ? -1 : lane++, path: null, think: 0, gp: -1, reveal: 0, walkT: 0, hideT: 0, earnT: 0 });
      G.heroOf[s] = e;
    }); });
  G.gl = M.glades.map(g => ({ p: g.k === 'home' ? (g.t === 'b' ? 1 : -1) : 0, own: g.k === 'home' ? g.t : '', conn: 1, who: 0 }));
  M.glades.forEach((q, i) => { if (guardable(G, i)) spawnGuard(G, i, now); });
  G.sn = { b: 0, r: 0 }; G.lit = { b: 1, r: 1 };
  lightStep(G, 0, now);
  G.wxAt = 0; wxCheck(G, now);
  pushEv(G, { t: 'go' });
}
// Pet Farm weather reaches the bay (Kuba's weather rule): rain makes Tide powers 10% stronger, a rainbow pays +1 acorn per last hit
function wxCheck(G, now) { if (now < (G.wxAt || 0)) return; G.wxAt = now + 30000; let k = 'sunny'; try { k = weatherAt(now).kind; } catch {} if (k !== G.wx) { G.wx = k; G.rain = k === 'rain' || k === 'storm'; G.rainbow = k === 'rainbow'; G.dirty = true; } }

const alive = e => e.hp > 0 && !(e.k === 'h' && e.down > 0) && !((e.k === 'c' || e.k === 'w') && e.dead > 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const byId = (G, id) => G.E.find(e => e.id === id);
const heroSt = (e, k) => stat(e.items, e.buffs, k, e.hp < e.max / 2);
const reachOf = e => e.range + (e.k === 'h' ? heroSt(e, 'reach') : 0);
// the elements of anything that has one: a hero's (both, for a bred pet), a parade or wild pet's species element
const elsE = e => e.k === 'h' ? elsOf(e.hero) : (e.k === 'm' || e.k === 'c' || e.k === 'w') && HEROES[e.sp] ? [HEROES[e.sp].el] : [];
function foe(a, b) {
  if (a.team === b.team || a.k === 'd' || b.k === 'd' || a.k === 'w') return false;
  if (b.k === 'w') return a.k === 'h';
  if (a.team === 'n') return b.k === 'h' && a.aggro === b.id;
  if (b.team === 'n') return a.k === 'h' || (a.k === 'm' && !!b.guard); // parades clear a lamp's guard on their way
  return true;
}
function targetable(G, e) {
  return e.k !== 'B'; // Beacons are snuffed, not hit (see lightStep)
}

// ---------- fog of war ----------
function updVis(G) {
  const M = G.map, N = M.NG, o = M.off;
  G.vis = G.vis || { b: new Uint8Array(N * N), r: new Uint8Array(N * N) };
  for (const t of ['b', 'r']) {
    const V = G.vis[t]; V.fill(0);
    for (const e of G.E) {
      if (e.team !== t || !alive(e)) continue;
      const r = VR[{ h: 'hero', m: 'minion', t: 'tower', B: 'beacon', d: 'ward' }[e.k]]; if (!r) continue;
      for (let iz = Math.max(0, Math.floor(e.z - r + o)); iz <= Math.min(N - 1, Math.ceil(e.z + r + o)); iz++) for (let ix = Math.max(0, Math.floor(e.x - r + o)); ix <= Math.min(N - 1, Math.ceil(e.x + r + o)); ix++) {
        const j = iz * N + ix; if (V[j]) continue; const x = ix - o + .5, z = iz - o + .5;
        if ((x - e.x) ** 2 + (z - e.z) ** 2 > r * r) continue; if (e.k === 'h' && !sight(M, e.x, e.z, x, z)) continue; V[j] = 1;
      }
    }
    // your lit glades push the mist back
    (G.gl || []).forEach((g, i) => { if (g.own !== t) return; const q = M.glades[i], r = Math.max(q.r, LIGHT.vis, buildOn(q.k) === 'tower' ? BUILDS.tower.r : 0);
      for (let iz = Math.max(0, Math.floor(q.z - r + o)); iz <= Math.min(N - 1, Math.ceil(q.z + r + o)); iz++) for (let ix = Math.max(0, Math.floor(q.x - r + o)); ix <= Math.min(N - 1, Math.ceil(q.x + r + o)); ix++)
        if ((ix - o + .5 - q.x) ** 2 + (iz - o + .5 - q.z) ** 2 <= r * r) V[iz * N + ix] = 1; });
  }
}
// one glade as the view sends it: [light -50..50, owner, joined, who stands there, who can light it, hold, guarded]
function glRow(G, i) { const g = G.gl[i]; return [Math.round(g.p * 50), g.own === 'b' ? 1 : g.own === 'r' ? 2 : 0, g.conn, g.who, G.map.glades[i].k === 'home' ? 0 : (g.own !== 'b' && canLight(G, i, 'b') ? 1 : 0) | (g.own !== 'r' && canLight(G, i, 'r') ? 2 : 0), g.own && g.hold > 0 ? Math.ceil(g.hold) : 0, guardFlag(G, i)]; }
// what team t knows of glade i: the live row while it can see the lamp (or holds it), else the last row it saw
function glMemo(G, t, i, row) { const q = G.map.glades[i], mem = (G.glMem = G.glMem || { b: [], r: [] })[t];
  if (q.k === 'home' || G.gl[i].own === t || visAt(G, t, q.x, q.z) || !mem[i]) { mem[i] = row; return row; }
  return mem[i]; }
function visAt(G, t, x, z) { const M = G.map, ix = Math.floor(x + M.off), iz = Math.floor(z + M.off); if (ix < 0 || iz < 0 || ix >= M.NG || iz >= M.NG) return false; return !!G.vis?.[t][iz * M.NG + ix]; }
// can team t see e? (structures and the whale always; heroes in tall grass only up close or when they attack)
export function seen(G, e, t) {
  if (!t || e.team === t || e.k === 't' || e.k === 'B' || e.k === 'w') return true;
  if (!visAt(G, t, e.x, e.z)) return false;
  if (e.k !== 'h' || e.gp < 0 || e.reveal > 0 || gladeAt(G, e.x, e.z, t) >= 0) return true;
  return G.E.some(o => o.k === 'h' && o.team === t && alive(o) && (o.gp === e.gp || dist(o, e) < 2.5));
}

// ---------- Light the isle ----------
const other = t => t === 'b' ? 'r' : 'b';
// the lit glade of team t that (x, z) stands in, or -1
function gladeAt(G, x, z, t) { const M = G.map; if (!G.gl) return -1; for (let i = 0; i < M.glades.length; i++) { const q = M.glades[i]; if (G.gl[i].own === t && Math.hypot(x - q.x, z - q.z) < Math.max(q.r, LIGHT.vis)) return i; } return -1; }
// can team t light glade i? it must touch a glade that is t's and joined to home, and no standing enemy Lookout holds it
// a lamp is guarded against team t while a pet that is not t's own stands on it (a wild pet, the Nimbowhale, or the other team's guard)
const guarded = (G, i, t) => G.E.some(c => (c.k === 'c' || c.k === 'w') && c.g === i && c.hp > 0 && !(c.dead > 0) && c.team !== t);
const guardFlag = (G, i) => { const c = G.E.find(c => (c.k === 'c' || c.k === 'w') && c.g === i && c.hp > 0 && !(c.dead > 0)); return !c ? 0 : c.team === 'b' ? 2 : c.team === 'r' ? 3 : 1; };
// support: a lamp lights faster for the team whose lit lamps surround it, slower for the team reaching in (Kuba: no one-lamp ping-pong)
function support(G, i, t) {
  let us = 0, them = 0; for (const j of G.map.adj[i]) { if (G.map.glades[j].k === 'home') continue; /* homes don't count, so the glade at a home can still fall */ const o = G.gl[j].conn ? G.gl[j].own : ''; if (o === t) us++; else if (o) them++; }
  return Math.max(LIGHT.supLo, Math.min(LIGHT.supHi, 1 + LIGHT.sup * (us - them)));
}
function canLight(G, i, t, anyway = false) { // anyway: as if its guard were gone (where parades and bots should head)
  const g = G.gl[i]; if (G.map.glades[i].k === 'home' || (!anyway && guarded(G, i, t))) return false;
  if (G.E.some(e => e.k === 't' && e.hp > 0 && e.team !== t && e.g === i)) return false;
  return G.map.adj[i].some(j => G.gl[j].own === t && G.gl[j].conn);
}
// a Beacon can be snuffed by team t once t lights a glade next to that home, or in the storm once both its Lookouts fell
function snuffOpen(G, t) { if ((G.last - G.playAt) / 1000 < MATCH.snuffFrom) return false; const h = G.map.glades.findIndex(g => g.k === 'home' && g.t === other(t)); return G.map.adj[h].some(j => G.gl[j].own === t && G.gl[j].conn) || (G.stormed && !G.E.some(e => e.k === 't' && e.team !== t && e.hp > 0)); }
function lightStep(G, dt, now) {
  const M = G.map, GL = M.glades;
  // standing Lookouts keep their glades lit
  for (const e of G.E) if (e.k === 't' && e.hp > 0 && e.g >= 0) { const g = G.gl[e.g]; g.p = e.team === 'b' ? 1 : -1; g.own = e.team; }
  // who stands at each post (pets count 1, parade pets .4)
  for (let i = 0; i < GL.length; i++) {
    const q = GL[i], g = G.gl[i]; if (q.k === 'home') continue;
    let nb = 0, nr = 0, db = 1, dr = 1;
    for (const e of G.E) { if (!alive(e) || (e.k !== 'h' && e.k !== 'm')) continue; const R = e.k === 'h' ? LIGHT_ROLE[HEROES[e.hero].role] : null;
      if (Math.hypot(e.x - q.x, e.z - q.z) > q.r + (R?.reach || 0)) continue;
      const w = e.k === 'h' ? (R?.rate || 1) : (G.stormed ? .8 : .4); if (e.team === 'b') { nb += w; db = Math.max(db, R?.dim || 1); } else { nr += w; dr = Math.max(dr, R?.dim || 1); } }
    g.who = nb > 0 && nr > 0 ? 3 : nb > 0 ? 1 : nr > 0 ? 2 : 0;
    const t = nb > 0 && !nr ? 'b' : nr > 0 && !nb ? 'r' : '', n = Math.max(nb, nr);
    if (g.hold > 0) g.hold -= dt;
    if (t && (g.own === t ? !guarded(G, i, t) : canLight(G, i, t)) && !(g.own && g.own !== t && g.hold > 0)) {
      const sg = t === 'b' ? 1 : -1, before = g.p, taking = g.p * sg < 0 ? (t === 'b' ? db : dr) : 1;
      g.p = Math.max(-1, Math.min(1, g.p + sg * LIGHT.rate * taking * support(G, i, t) * (under(G, t) ? UNDER.rate : 1) * Math.min(2.5, .6 + .4 * n + (n > 1 ? .5 * (n - 1) : 0)) * dt));
      if (g.own && g.own !== t && Math.sign(g.p) !== Math.sign(before) && before !== 0) { pushEv(G, { t: 'gd', g: i, tm: g.own, x: q.x, z: q.z }); g.own = ''; G.dirty = true; }
      if (!g.own && Math.abs(g.p) >= 1) { g.own = t; g.hold = LIGHT.hold; G.dirty = true; pushEv(G, { t: 'gl', g: i, tm: t, x: q.x, z: q.z });
        for (const e of G.E) if (e.k === 'h' && e.team === t && alive(e) && Math.hypot(e.x - q.x, e.z - q.z) <= q.r) { G.stats[e.s].lit = (G.stats[e.s].lit || 0) + 1; give(G, e, ECON.glade, q.x, q.z); } }
    }
  }
  // firefly jars: a pet carrying one lights a glade it could light the moment it steps in, or shields its own glade from a
  // pet of the other team trying to take it (Kuba: camps feed the lamps instead of blocking them)
  for (const e of G.E) { if (e.k !== 'h' || !(e.buffs.jar > 0) || !alive(e)) continue;
    const i = GL.findIndex(q => Math.hypot(e.x - q.x, e.z - q.z) < q.r), q = GL[i], g = G.gl[i]; if (i < 0 || q.k === 'home') continue; const t = e.team, sg = t === 'b' ? 1 : -1;
    if (g.own !== t && canLight(G, i, t) && !(g.own && g.hold > 0)) {
      if (g.own) pushEv(G, { t: 'gd', g: i, tm: g.own, x: q.x, z: q.z });
      g.p = sg; g.own = t; g.hold = LIGHT.hold; e.buffs.jar = 0; G.dirty = true; G.stats[e.s].lit = (G.stats[e.s].lit || 0) + 1; give(G, e, ECON.glade, q.x, q.z);
      pushEv(G, { t: 'gl', g: i, tm: t, x: q.x, z: q.z }); pushEv(G, { t: 'jarU', b: e.id, x: q.x, z: q.z });
    } else if (g.own === t && (g.who === 3 || g.p * sg < .98) && g.hold < JAR.shield) { g.hold = JAR.shield; g.p = sg; e.buffs.jar = 0; G.dirty = true; pushEv(G, { t: 'jarU', b: e.id, x: q.x, z: q.z }); }
  }
  // joined to home? glades cut off dim away
  for (const t of ['b', 'r']) {
    const h = GL.findIndex(q => q.k === 'home' && q.t === t), seen = new Set([h]), st = [h];
    while (st.length) { const i = st.pop(); for (const j of M.adj[i]) if (!seen.has(j) && G.gl[j].own === t) { seen.add(j); st.push(j); } }
    G.gl.forEach((g, i) => { if (g.own !== t) return; const c = seen.has(i) ? 1 : 0; if (c !== g.conn) { g.conn = c; G.dirty = true; }
      if (!c && g.who !== (t === 'b' ? 1 : 2) && !G.E.some(e => e.k === 'h' && e.team === t && alive(e) && LIGHT_ROLE[HEROES[e.hero].role].anchor && Math.hypot(e.x - GL[i].x, e.z - GL[i].z) < LIGHT_ROLE[HEROES[e.hero].role].anchor)) { g.p -= (t === 'b' ? 1 : -1) * LIGHT.dim * dt; if (t === 'b' ? g.p <= 0 : g.p >= 0) { g.p = 0; g.own = ''; g.conn = 1; G.dirty = true; pushEv(G, { t: 'gd', g: i, tm: t, x: GL[i].x, z: GL[i].z }); } } });
    G.lit[t] = G.gl.filter(g => g.own === t && g.conn).length;
    (G.mills = G.mills || {})[t] = G.gl.filter((g, i) => g.own === t && buildOn(GL[i].k) === 'mill').length;
  }
  // light pays every pet of the team, and heals them in it when they have not been hit for 3 s
  for (const e of G.E) {
    if (e.k !== 'h' || e.down > 0) continue;
    e.earnT += (LIGHT.pay * G.lit[e.team] + (G.mills?.[e.team] || 0) * BUILDS.mill.ac / BUILDS.mill.every) * dt; if (e.earnT >= 1) { const n = Math.floor(e.earnT); e.earnT -= n; e.ac += n; }
    if (now - (e.hitAt || 0) > 3000 && gladeAt(G, e.x, e.z, e.team) >= 0) heal(e, LIGHT.heal * dt);
  }
  // snuffing: team t's pets at the other Beacon, with the way open and no defender close, put it out
  for (const t of ['b', 'r']) {
    const B = G.E.find(e => e.k === 'B' && e.team === other(t)); if (!B) continue;
    const open = snuffOpen(G, t);
    const at = open ? G.E.filter(e => e.k === 'h' && e.team === t && alive(e) && dist(e, B) < LIGHT.snuffR).reduce((a, e) => a + (LIGHT_ROLE[HEROES[e.hero].role].snuff || 1), 0) : 0;
    const guard = G.E.filter(e => e.k === 'h' && e.team !== t && alive(e) && dist(e, B) < LIGHT.guardR).length, net = at - guard * (G.stormed ? .5 : 1); // each defender cancels one snuffer (half one in the storm)
    const was = G.sn[t];
    if (at && net > 0) G.sn[t] = Math.min(1, G.sn[t] + Math.max(.5, 1 + .5 * (net - 1)) * (G.stormed ? 1.5 : 1) * dt / LIGHT.snuff);
    else if (!at && !G.stormed) G.sn[t] = Math.max(0, G.sn[t] - dt / 20); // in the storm a half-snuffed Beacon stays that way
    if (was === 0 && G.sn[t] > 0) pushEv(G, { t: 'sn', tm: t });
    if (G.sn[t] >= 1) { B.hp = 0; pushEv(G, { t: 'out', tm: other(t), x: B.x, z: B.z }); finish(G, t, now); return; }
  }
}

// ---------- combat ----------
function heal(e, n) { if (e.cutT > 0) n *= .6; const before = e.hp; e.hp = Math.min(e.max, e.hp + n); return e.hp - before; }
function nearestFoe(G, a, range, pref) {
  let best = null, bd = 1e9; const t = a.team === 'n' ? '' : a.team;
  for (const e of G.E) {
    if (!alive(e) || !foe(a, e) || !targetable(G, e) || !seen(G, e, t)) continue;
    let d = dist(a, e) - e.r; if (d > range) continue;
    if (pref && e.k !== pref) d += 50; if (e.k === 'h' && (a.k === 't' || a.k === 'B') && e.aggroT > 0) d -= 100; // a Lookout turns on a hero who hits a hero under it
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function hit(G, src, dst, dmg, c = 0, now = Date.now()) {
  if (!alive(dst)) return 0;
  if (dst.homeAt && dmg > 0) stopHome(G, dst);
  let mult = 1, ef = 0; const sh = src && src.k === 'h'; // ef: 1 = the element is strong against this pet, 2 = this pet resists it (shown on the damage number)
  if (src && src.k === 'c' && dst.k === 'h') mult *= LIGHT_ROLE[HEROES[dst.hero].role].campHit || 1;
  if (src && src.k === 'm' && src.drum > 0) mult *= BUILDS.drum.dmg;
  if (sh) {
    if (src.pw) mult *= 1 + heroSt(src, 'glow') + (ROLE_PW[HEROES[src.hero].role] || 0) + PW_LV * ((src.lv || 1) - 1);
    if ((dst.k === 'c' || dst.k === 'w') && heroSt(src, 'jung')) mult *= 1.3;
    if (dst.k === 'c' || dst.k === 'w') mult *= LIGHT_ROLE[HEROES[src.hero].role].camp || 1;
    if (src.buffs.nimbus > 0) mult *= 1.15;
    if (!src.pw && src.ambushReady && heroSt(src, 'ambush')) { mult *= 1 + heroSt(src, 'ambush'); src.ambushReady = false; c = 2; }
    const se = hitEls(src.hero, src.pw);
    { const m = matchup(se, elsE(dst)); mult *= m; if (m > 1.01) ef = 1; else if (m < .99) ef = 2; }
    if (dst.charm && se.includes(dst.charm)) { mult *= .7; ef = 2; }
    if (src.pw && G.rain && se.includes('Tide')) mult *= 1.1;
  }
  if (dst.k === 'h') mult *= 1 - Math.min(.5, heroSt(dst, 'shell'));
  if ((dst.k === 't' || dst.k === 'B') && G.stormed) mult *= 2;
  dmg = Math.max(1, Math.round(dmg * mult));
  if (dst.absorb > 0) { const a = Math.min(dst.absorb, dmg); dst.absorb -= a; dmg -= a; }
  if (dst.k === 'h') { // what knocked this pet out: damage by source since it was last left alone for 12 s
    if (now - (dst.hitAt || 0) > 12000) dst.rec = {};
    const key = src ? (src.k === 'h' ? 'h' + src.s : src.k) : 'x'; (dst.rec = dst.rec || {})[key] = (dst.rec[key] || 0) + dmg; }
  dst.hp -= dmg; dst.hitAt = now;
  if (dst.k === 'h' && heroSt(dst, 'tuck') && dst.hp > 0 && dst.hp < dst.max * .3 && !(dst.tuckCd > 0)) { dst.absorb = 150; dst.absorbT = 3; dst.tuckCd = 40; pushEv(G, { t: 'fx', k: 'tuck', b: dst.id, x: dst.x, z: dst.z }); }
  if (sh) {
    const sap = heroSt(src, 'sap'); if (sap) heal(src, dmg * sap);
    if (heroSt(src, 'cut')) dst.cutT = 3;
    if (!src.pw && heroSt(src, 'slowhit')) dst.slow = Math.max(dst.slow || 0, 1);
    if (dst.k === 'h') { src.aggroT = 2.5; dst.lastBy = src.id; dst.lastAt = now; (dst.helpers = dst.helpers || new Map()).set(src.id, now); }
    G.stats[src.s].dmg += dmg;
    if (!src.pw && dst.k === 'h' && heroSt(dst, 'prickly')) { src.hp -= Math.round(dmg * .15); src.cutT = 3; if (src.hp <= 0) kill(G, dst, src, now); }
  }
  if (dst.k === 'c' && sh) wake(G, dst, src.id); if (dst.guard) dst.hitAt = now;
  pushEv(G, { t: 'hit', a: src ? src.id : 0, b: dst.id, d: dmg, c, ef, x: dst.x, z: dst.z });
  if (dst.hp <= 0) kill(G, src, dst, now);
  return dmg;
}
// acorns for a hero; the amount travels as v (n is every event's running number), lh marks a last hit for the first-match goals
function give(G, e, n, x, z, lh = 0) { if (!e || e.k !== 'h') return; e.ac += n; if (G.seats[e.s].human) pushEv(G, { t: 'ac', to: e.s, v: n, x, z, lh }); }
const under = (G, t) => G.lit[t] + UNDER.gap <= G.lit[other(t)]; // this team is well behind on lamps
function giveXp(G, dead, n) {
  for (const h of G.E) {
    if (h.k !== 'h' || !alive(h) || h.team === dead.team || dist(h, dead) > 11) continue;
    h.xp += n * (under(G, h.team) ? UNDER.xp : 1);
    while (h.xp >= XP_NEED(h.lv) && h.lv < MAX_LV) { h.xp -= XP_NEED(h.lv); h.lv++; h.max += 60; h.hp += 60; h.dmg += 2; pushEv(G, { t: 'lv', b: h.id, lv: h.lv, x: h.x, z: h.z }); }
    if (h.lv >= MAX_LV) h.xp = 0;
  }
}
function kill(G, src, dst, now) {
  if (dst.k === 'h' && dst.down > 0) return;
  const st = src && src.k === 'h' ? G.stats[src.s] : null;
  if (dst.k === 'm') {
    if (src && src.k === 'h') { give(G, src, ECON.last + (G.rainbow ? ECON.rainbow : 0), dst.x, dst.z, 1); st.last++; }
    giveXp(G, dst, 18);
    pushEv(G, { t: 'die', b: dst.id, x: dst.x, z: dst.z, by: src?.id || 0 });
  } else if (dst.k === 't') {
    for (const h of G.E) if (h.k === 'h' && h.team !== dst.team) give(G, h, ECON.tower, dst.x, dst.z);
    if (st) st.tw++;
    giveXp(G, dst, 60);
    pushEv(G, { t: 'tw', b: dst.id, tm: dst.team, x: dst.x, z: dst.z });
  } else if (dst.guard) {
    dst.dead = 1e9; dst.aggro = 0; G.gl[dst.g].gw = 0;
    const rw = 1 + ((GUARD.tier[G.map.glades[dst.g].k] || 1) - 1) * .4; // a tougher guard is worth more, but less than its hearts
    if (src && src.k === 'h') give(G, src, Math.max(1, Math.round(ECON.camp * GUARD.ac * rw)), dst.x, dst.z);
    giveXp(G, dst, Math.round(GUARD.xp * rw));
    pushEv(G, { t: 'camp', b: dst.id, x: dst.x, z: dst.z, by: 0 });
  } else if (dst.k === 'c') {
    dst.dead = 1e9; dst.aggro = 0; // the pack comes back together, a while after its last one falls
    const last = !G.E.some(o => o.k === 'c' && o.cg === dst.cg && !(o.dead > 0));
    if (last) G.camps[dst.cg].dead = dst.buff ? 90 : 60;
    if (src && src.k === 'h') give(G, src, Math.max(1, Math.round((dst.buff ? ECON.buffCamp : ECON.camp) * dst.share)), dst.x, dst.z);
    if (last && src && src.k === 'h') {
      if (dst.buff) { src.buffs[dst.buff] = BUFF_S[dst.buff]; pushEv(G, { t: 'buff', to: src.s, k: dst.buff, b: src.id }); }
      if (heroSt(src, 'jung')) heal(src, 50);
      src.buffs.jar = JAR.life; pushEv(G, { t: 'jar', to: src.s, b: src.id });
    }
    giveXp(G, dst, Math.round(22 * dst.share));
    pushEv(G, { t: 'camp', b: dst.id, x: dst.x, z: dst.z, by: last ? src?.id || 0 : 0 });
  } else if (dst.k === 'w') {
    dst.dead = WEB.whaleBack;
    if (src && src.team && src.team !== 'n') {
      for (const h of G.E) if (h.k === 'h' && h.team === src.team) { h.buffs.nimbus = BUFF_S.nimbus; if (alive(h)) h.buffs.jar = JAR.life; give(G, h, ECON.whale / 2 | 0, dst.x, dst.z); }
      pushEv(G, { t: 'whale', tm: src.team, x: dst.x, z: dst.z });
    }
    giveXp(G, dst, 120);
  } else if (dst.k === 'h') {
    dst.down = RESPAWN(dst.lv) * (G.stormed ? 1.7 : 1) * (under(G, dst.team) ? UNDER.back : 1); dst.hp = 0; dst.path = null; dst.tgt = 0; dst.dash = null; dst.retreat = false; dst.snap++;
    const killer = src && src.k === 'h' ? src : (dst.lastBy && now - dst.lastAt < 6000 ? byId(G, dst.lastBy) : null);
    G.ko[dst.team === 'b' ? 'r' : 'b']++; G.stats[dst.s].outs++;
    if (killer) { G.stats[killer.s].bops++; give(G, killer, ECON.bop, dst.x, dst.z); }
    for (const [id, at] of dst.helpers || []) { if (now - at > 10000 || id === killer?.id) continue; const h = byId(G, id); if (h) { G.stats[h.s].helps++; give(G, h, ECON.assist, dst.x, dst.z); } }
    dst.helpers = new Map();
    pushEv(G, { t: 'recap', to: dst.s, r: Object.entries(dst.rec || {}).sort((a, b) => b[1] - a[1]).slice(0, 3) }); dst.rec = {};
    giveXp(G, dst, 80);
    pushEv(G, { t: 'ko', b: dst.id, a: killer?.id || 0, x: dst.x, z: dst.z });
  } else if (dst.k === 'B') {
    finish(G, dst.team === 'b' ? 'r' : 'b', now);
  }
  G.dirty = true;
}
function finish(G, win, now) {
  if (G.ph === 'end') return;
  G.ph = 'end'; G.stage = 'end'; G.endsAt = now; G.win = win;
  const S = G.stats;
  const order = G.seats.map((_, i) => i).sort((a, b) => (G.tm[a] === win ? 0 : 1) - (G.tm[b] === win ? 0 : 1) || (S[b].bops * 3 + S[b].helps * 2 + S[b].tw * 4 + (S[b].lit || 0) * 2 - S[b].outs) - (S[a].bops * 3 + S[a].helps * 2 + S[a].tw * 4 + (S[a].lit || 0) * 2 - S[a].outs));
  G.res = { win, order, place: G.seats.map((_, i) => G.tm[i] === win ? 1 : 2), t: now - G.playAt, stats: S.map(x => ({ ...x })),
    heroes: G.seats.map((_, i) => G.pick[i]), lv: G.seats.map((_, i) => H(G, i)?.lv || 1) };
  pushEv(G, { t: 'end', w: win });
  G.dirty = true;
}
// a ranged attack flies (the hit lands when it arrives); a melee one lands now
function shoot(G, a, b, dmg, c, now, spd) {
  const d = dist(a, b), ms = Math.max(80, d / (spd || (a.k === 't' || a.k === 'B' ? 16 : 20)) * 1000);
  G.shots.push({ a: a.id, b: b.id, dmg, c, at: now + ms, pw: a.pw || false });
  pushEv(G, { t: 'sh', a: a.id, b: b.id, ms: Math.round(ms), c, x: a.x, z: a.z, x2: b.x, z2: b.z });
}
function attackOn(G, a, tgt, now) {
  if (a.cd > 0 || !tgt) return false;
  a.cd = a.rate / (1 + (a.k === 'h' ? heroSt(a, 'pep') : 0));
  a.face = Math.atan2(tgt.x - a.x, tgt.z - a.z);
  const ranged = a.k === 't' || a.k === 'B' || (a.k === 'm' && a.ranged) || (a.k === 'h' && a.range > 4);
  let dm = a.dmg + (a.k === 'h' ? heroSt(a, 'bite') : 0), c = 0;
  if (a.k === 'h') {
    a.reveal = 1.5;
    if (heroSt(a, 'streak')) { a.streakN = (a.streakN || 0) + 1; if (a.streakN % 3 === 0) { dm += 35; c = 2; } }
    if (a.moonReady) { dm += 45; a.moonReady = false; c = 2; }
    if (a.momentumReady) { dm += 50; a.momentumReady = false; a.walkT = 0; tgt.slow = Math.max(tgt.slow || 0, 1.5); c = 2; }
    if (a.staticT > 0) { const o = G.E.find(e => e !== tgt && alive(e) && foe(a, e) && targetable(G, e) && dist(e, tgt) < 4); if (o) { pushEv(G, { t: 'zap', a: tgt.id, b: o.id }); hit(G, a, o, Math.round(dm / 2), 1, now); } }
  }
  pushEv(G, { t: 'atk', a: a.id, b: tgt.id, r: ranged ? 1 : 0 });
  if (ranged) shoot(G, a, tgt, dm, c, now); else hit(G, a, tgt, dm, c, now);
  return true;
}
const losTo = (G, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), stop = Math.max(0, d - b.r - .9); return d < .01 || los(G.map, a.x, a.z, a.x + dx / d * stop, a.z + dz / d * stop); };
const inReach = (G, a, b, slack = 0) => dist(a, b) - b.r <= reachOf(a) + slack && losTo(G, a, b);

// ---------- powers ----------
function firstOnLine(G, a, dx, dz, len, w) {
  let best = null, bt = 1e9;
  for (const e of G.E) {
    if (!alive(e) || !foe(a, e) || !targetable(G, e) || !seen(G, e, a.team)) continue;
    const vx = e.x - a.x, vz = e.z - a.z, t = vx * dx + vz * dz; if (t < 0 || t > len + e.r) continue;
    if (Math.abs(vx * dz - vz * dx) > w / 2 + e.r) continue;
    if (!los(G.map, a.x, a.z, a.x + dx * Math.max(0, t - e.r - .9), a.z + dz * Math.max(0, t - e.r - .9))) continue;
    if (t < bt) { bt = t; best = e; }
  }
  return best;
}
function onLine(G, a, dx, dz, len, w) { // every foe on the line (walls don't stop a wave)
  return G.E.filter(e => { if (!alive(e) || !foe(a, e) || !targetable(G, e) || !seen(G, e, a.team)) return false;
    const vx = e.x - a.x, vz = e.z - a.z, t = vx * dx + vz * dz; return t >= 0 && t <= len + e.r && Math.abs(vx * dz - vz * dx) <= w / 2 + e.r; });
}
function push(G, e, dx, dz, d) { if (e.k === 't' || e.k === 'B' || e.k === 'w') return; const p = { x: e.x, z: e.z }; for (let k = 0; k < 12; k++) if (!stepTo(G.map, p, dx, dz, d / 12)) break; e.x = p.x; e.z = p.z; if (e.k === 'h') e.snap++; }
// Fly home: stand still for RECALL seconds and float back to the home pad
function startHome(G, e, now) {
  if (e.down > 0 || e.dash || e.homeAt || atHome(G, e)) return false;
  e.homeAt = now + RECALL * 1000; e.homeX = e.x; e.homeZ = e.z; e.moving = false; e.tgt = 0;
  pushEv(G, { t: 'home', b: e.id }); G.dirty = true; return true;
}
function stopHome(G, e) { if (!e.homeAt) return; e.homeAt = 0; pushEv(G, { t: 'homeX', b: e.id }); G.dirty = true; }
// what a library power leaves on the foe it hit: held, slowed or set on fire (structures shrug all of it off)
function afflict(e, spec, a) {
  if (e.k === 't' || e.k === 'B' || e.k === 'w') return;
  if (spec.root) e.rooted = Math.max(e.rooted || 0, spec.root);
  if (spec.slow) e.slow = Math.max(e.slow || 0, spec.slow);
  if (spec.burn) { e.burn = Math.max(e.burn || 0, spec.burn); e.burnBy = a.id; }
}
export function cast(G, a, k, tx, tz, now = Date.now()) {
  if (!alive(a) || a['cd' + k] > 0 || (a.lv || 1) < (AB_LV[k] || 1)) return false; // powers open with match levels
  if (a.homeAt) stopHome(G, a);
  const kind = abOf(a.hero, k), spec = AB[kind], T = HEROES[a.hero], M = G.map;
  if (a.rooted > 0 && MOVES.has(kind)) return false;
  let dx = tx - a.x, dz = tz - a.z; const dl = Math.hypot(dx, dz);
  if (dl < .05) { dx = Math.sin(a.face); dz = Math.cos(a.face); } else { dx /= dl; dz /= dl; }
  const reach = Math.min(spec.r, dl || spec.r), px = a.x + dx * reach, pz = a.z + dz * reach;
  a['cd' + k] = cdOf(a.hero, k) * (1 - Math.min(.4, heroSt(a, 'haste')));
  a.face = Math.atan2(dx, dz); a.reveal = 1.5;
  if (heroSt(a, 'moonlit')) a.moonReady = true;
  if (heroSt(a, 'static')) a.staticT = 4;
  if (k === 'r' && heroSt(a, 'rally')) for (const e of G.E) if (e.k === 'h' && e.team === a.team && alive(e) && dist(e, a) < 7) e.buffs.rally = 3;
  a.pw = k; // which power is hitting (q / e / r): a bred pet's powers carry different elements
  const ev = { t: 'cast', a: a.id, k, kind, el: T.el, x: a.x, z: a.z, x2: px, z2: pz };
  if (MOVES.has(kind)) {
    const end = moveEnd(M, kind, a.x, a.z, tx, tz), len = Math.hypot(end.x - a.x, end.z - a.z);
    const dur = kind === 'blink' ? 0 : len / DASH_SPD[kind];
    a.dash = { fx: a.x, fz: a.z, tx: end.x, tz: end.z, t0: now, dur: dur * 1000, kind, hit: new Set() };
    a.path = null; if (kind !== 'hopback') a.tgt = 0;
    ev.x2 = end.x; ev.z2 = end.z; ev.ms = Math.round(dur * 1000);
    if (kind === 'blink') { a.x = end.x; a.z = end.z; a.dash = null; }
    pushEv(G, ev); a.pw = false; G.dirty = true; return true;
  }
  if (spec.t === 'line' && spec.pierce) { // a wave: everything on the line takes it and is shoved along
    ev.x2 = a.x + dx * spec.r; ev.z2 = a.z + dz * spec.r; pushEv(G, ev);
    if (spec.shield) { a.absorb = Math.max(a.absorb || 0, Math.round(spec.shield * (1 + PW_LV * ((a.lv || 1) - 1)))); a.absorbT = 4; pushEv(G, { t: 'fx', k: 'wall', b: a.id }); }
    for (const tg of onLine(G, a, dx, dz, spec.r, spec.w)) { hit(G, a, tg, spec.dmg, 1, now); if (!alive(tg)) continue; if (spec.knock) push(G, tg, dx, dz, spec.knock); afflict(tg, spec, a); }
    a.pw = false; G.dirty = true; return true;
  }
  if (spec.t === 'line') { // the first foe on the line takes it
    const tg = firstOnLine(G, a, dx, dz, spec.r, spec.w);
    ev.x2 = tg ? tg.x : a.x + dx * spec.r; ev.z2 = tg ? tg.z : a.z + dz * spec.r; ev.b = tg?.id || 0;
    pushEv(G, ev);
    if (tg) {
      if (kind === 'triple') for (let i = 0; i < 3; i++) { G.shots.push({ a: a.id, b: tg.id, dmg: spec.dmg, c: 1, at: now + 120 + i * 110 + dist(a, tg) / 24 * 1000, pw: k }); }
      else {
        const before = tg.hp; hit(G, a, tg, spec.dmg, 1, now);
        if (spec.leech) { const n = heal(a, Math.max(0, before - Math.max(0, tg.hp)) * spec.leech); if (n > 0) pushEv(G, { t: 'heal', b: a.id, v: Math.round(n) }); }
        if (alive(tg)) {
          if (kind === 'pull') { const d = Math.max(0, dist(a, tg) - 1.6); push(G, tg, -dx, -dz, d); tg.rooted = .6; }
          afflict(tg, spec, a);
        }
      }
    }
    a.pw = false; G.dirty = true; return true;
  }
  const self = spec.t === 'self', cx = self ? a.x : px, cz = self ? a.z : pz, rad = self ? spec.r : spec.a;
  ev.x2 = cx; ev.z2 = cz; pushEv(G, ev);
  if (spec.heal || spec.shield) { // friends in the circle (own: only the caster)
    for (const e of G.E) if (e.k === 'h' && e.team === a.team && alive(e) && (spec.own ? e === a : Math.hypot(e.x - cx, e.z - cz) < rad + e.r)) {
      if (spec.heal) {
        const n = heal(e, spec.heal * (1 + heroSt(a, 'heal') + heroSt(a, 'glow') + (ROLE_PW[HEROES[a.hero].role] || 0) + PW_LV * ((a.lv || 1) - 1)));
        if (heroSt(a, 'sticky')) { e.absorb = Math.max(e.absorb || 0, 50); e.absorbT = 3; }
        if (n > 0) pushEv(G, { t: 'heal', b: e.id, v: Math.round(n) });
      }
      if (spec.shield) { e.absorb = Math.max(e.absorb || 0, Math.round(spec.shield * (1 + PW_LV * ((a.lv || 1) - 1)))); e.absorbT = 4; pushEv(G, { t: 'fx', k: 'wall', b: e.id }); }
    }
  }
  if (spec.zoom) a.buffs.zoom = spec.zoom;
  if (!spec.dmg) { a.pw = false; G.dirty = true; return true; }
  for (const e of G.E.slice()) {
    if (!alive(e) || !foe(a, e) || !targetable(G, e) || !seen(G, e, a.team) || Math.hypot(e.x - cx, e.z - cz) > rad + e.r) continue;
    hit(G, a, e, spec.dmg, 1, now); if (!alive(e)) continue;
    if (spec.knock) { const ex = e.x - cx, ez = e.z - cz, el = Math.hypot(ex, ez) || 1; push(G, e, ex / el, ez / el, spec.knock); }
    afflict(e, spec, a);
  }
  a.pw = false; G.dirty = true; return true;
}
function ringBell(G, a, now) {
  if (!alive(a) || !a.items.includes('basket') || a.cdd > 0) return false;
  let best = null, bd = 1e9;
  for (const e of G.E) { if (!alive(e) || !(e.k === 'c' || e.k === 'w' || (e.k === 'm' && e.team !== a.team)) || e.team === a.team || !seen(G, e, a.team)) continue; const d = dist(e, a) - e.r; if (d < BELL.r && d < bd) { bd = d; best = e; } }
  if (!best) return false;
  a.cdd = BELL.cd; pushEv(G, { t: 'bell', a: a.id, b: best.id, x: best.x, z: best.z });
  best.hp -= BELL.dmg; pushEv(G, { t: 'hit', a: a.id, b: best.id, d: BELL.dmg, c: 2, x: best.x, z: best.z });
  if (best.k === 'c') wake(G, best, a.id);
  if (best.hp <= 0) kill(G, a, best, now);
  return true;
}
function plant(G, a, x, z) {
  if (!alive(a) || a.seeds <= 0) return false;
  let dx = x - a.x, dz = z - a.z; const d = Math.hypot(dx, dz); if (d > 7) { dx *= 7 / d; dz *= 7 / d; }
  const [px, pz] = nearestFree(G.map, a.x + dx, a.z + dz);
  const mine = G.E.filter(e => e.k === 'd' && e.s === a.s);
  if (mine.length >= WARDS_MAX) { const old = mine[0]; G.E.splice(G.E.indexOf(old), 1); }
  a.seeds--; addE(G, { k: 'd', team: a.team, s: a.s, x: px, z: pz, hp: 1, max: 1, r: .4, life: 90 });
  G.dirty = true; return true;
}
const atHome = (G, e) => Math.hypot(e.x - G.map.base[e.team].x, e.z - G.map.base[e.team].z) < HOME_R + 1;
function buy(G, e, k, el) {
  const I = ITEMS[k]; if (!I || !(atHome(G, e) || e.down > 0)) return false;
  if (I.base && !e.items.includes(I.base)) return false; // polish only what is in the bag
  const c = costFor(e.items, k); if (e.ac < c) return false;
  if (I.t === 'seed') { if (e.seeds >= SEEDS_MAX) return false; e.ac -= c; e.seeds = Math.min(SEEDS_MAX, e.seeds + 2); G.dirty = true; return true; }
  const bag = bagAfter(e.items, k); if (!bag) return false;
  if (I.pick && !BEATS[el]) return false;
  const hpBefore = heroSt(e, 'hp'); e.ac -= c; e.items = bag; if (I.pick) e.charm = el;
  const dh = heroSt(e, 'hp') - hpBefore; e.max += dh; if (e.down <= 0) e.hp = Math.min(e.max, e.hp + Math.max(0, dh));
  G.dirty = true; return true;
}
function sell(G, e, i) {
  const k = e.items[i]; if (!k || !(atHome(G, e) || e.down > 0)) return false;
  const hpBefore = heroSt(e, 'hp'); e.items.splice(i, 1); if (k === 'charm') e.charm = '';
  e.ac += Math.round(ITEMS[k].cost * SELL); const dh = heroSt(e, 'hp') - hpBefore; e.max += dh; e.hp = Math.min(e.max, e.hp);
  G.dirty = true; return true;
}

// ---------- the clock ----------
export function fast(G, now = Date.now()) {
  if (G.ph !== 'play') return false;
  const dt = Math.min(.1, Math.max(0, (now - G.last) / 1000)); G.last = now;
  if (G.stage === 'teams') { if (G.ready.every(Boolean) || now >= G.endsAt) startPick(G, now); }
  else if (G.stage === 'pick') pickTick(G, now);
  else if (G.stage === 'load') { if (now >= G.endsAt) startPlay(G, now); }
  else if (G.stage === 'play') play(G, now, dt);
  G.full = G.dirty || ++G.sendN % 20 === 0; G.dirty = false;
  return true;
}
function play(G, now, dt) {
  const M = G.map, t = (now - G.playAt) / 1000;
  if (now >= G.waveAt) { G.waveAt = now + WAVE.every * 1000; spawnWave(G); }
  if (!G.snOk && t >= MATCH.snuffFrom) { G.snOk = true; pushEv(G, { t: 'open' }); G.dirty = true; }
  if (!G.stormed && t >= MATCH.storm) { G.stormed = true; pushEv(G, { t: 'storm' }); G.dirty = true; }
  // in the storm the Lookouts crumble a little every second, so a stuck match still ends (Kuba: Lighthouses weaken in the storm)
  if (G.stormed && now >= (G.decayAt || 0)) { G.decayAt = now + 1000; for (const e of G.E) if (e.k === 't' && e.hp > 0) { e.hp -= WEB.decay; G.dirty = true; if (e.hp <= 0) kill(G, null, e, now); } }
  if (t >= MATCH.cap) { // more of the isle lit wins; even, then the one closer to snuffing, then Lookout hearts
    const sum = tm => G.E.filter(e => e.k === 't' && e.team === tm).reduce((a, e) => a + Math.max(0, e.hp) / e.max, 0);
    const d = G.lit.b - G.lit.r || G.sn.b - G.sn.r || sum('b') - sum('r'); finish(G, d >= 0 ? 'b' : 'r', now); return; }
  lightStep(G, dt, now); if (G.ph !== 'play') return;
  wxCheck(G, now);
  if (++G.visAt % 3 === 0 || !G.vis) updVis(G);
  for (const e of G.E) {
    if (e.cd > 0) e.cd -= dt; if (e.rooted > 0) e.rooted -= dt; if (e.slow > 0) e.slow -= dt;
    if (e.burn > 0) { e.burn -= dt; e.burnAcc = (e.burnAcc || 0) + 12 * dt; if (e.burnAcc >= 6) { const by = byId(G, e.burnBy); e.burnAcc -= 6; hit(G, by && by.k === 'h' ? by : null, e, 6, 3, now); } }
    if (e.k === 'h') heroStep(G, e, dt, now);
    else if (e.k === 'm') minionStep(G, e, dt, now);
    else if ((e.k === 't' || e.k === 'B') && e.hp > 0) { // a Beacon shoots whoever is snuffing it first
      const sn = e.k === 'B' ? G.E.find(o => o.k === 'h' && o.team !== e.team && alive(o) && dist(o, e) < LIGHT.snuffR) : null;
      const tg = sn || nearestFoe(G, e, e.range, 'm'); if (tg) attackOn(G, e, tg, now); }
    else if (e.k === 'c') campStep(G, e, dt, now);
    else if (e.k === 'w' && e.dead > 0) { e.dead -= dt; if (e.dead <= 0) { e.hp = e.max; G.dirty = true; } }
    else if (e.k === 'd') { e.life -= dt; if (e.life <= 0) e.hp = 0; }
    if (G.ph !== 'play') return;
  }
  G.E = G.E.filter(e => !((e.k === 'm' || e.k === 'd') && e.hp <= 0));
  G.camps.forEach((c, ci) => { if (c.dead > 0 && (c.dead -= dt) <= 0) spawnCamp(G, ci, now); });
  // a lamp left dark gets its guard back
  // lamp guards (Kuba): a lamp a team lights gets one friendly pet that defends it; the other team has to beat it before it can dim
  // the lamp. A dark lamp gets its wild pet back only after standing dark for a while with no pet near, so it never returns
  // in the middle of a capture.
  G.gl.forEach((g, i) => { if (!guardable(G, i)) return; const q = G.map.glades[i];
    if (G.E.some(e => e.guard && e.g === i && e.team !== 'n' && e.team !== g.own)) { G.E = G.E.filter(e => !(e.guard && e.g === i && e.team !== 'n' && e.team !== g.own)); G.dirty = true; }
    if (g.own) { g.gw = 0; if (g.tg !== g.own) { g.tg = g.own; spawnGuard(G, i, now, g.own); } return; }
    g.tg = '';
    if (guarded(G, i) || G.E.some(e => e.k === 'h' && alive(e) && Math.hypot(e.x - q.x, e.z - q.z) < GUARD.clear)) { g.gw = 0; return; }
    if ((g.gw = (g.gw || 0) + dt) >= GUARD.back) spawnGuard(G, i, now); });
  // projectiles land
  for (let i = G.shots.length - 1; i >= 0; i--) { const s = G.shots[i]; if (now < s.at) continue; G.shots.splice(i, 1);
    const a = byId(G, s.a), b = byId(G, s.b); if (!b || !alive(b)) continue;
    if (a) { const pw = a.pw; a.pw = s.pw; hit(G, a, b, s.dmg, s.c, now); a.pw = pw; } else hit(G, null, b, s.dmg, s.c, now);
    if (G.ph !== 'play') return; }
}
// the glades team t should push next: their home when the way is open, then their gates, then our glades being taken
// (nearest our home first), then glades to light (nearest their home first, so the push goes forward)
function frontier(G, t) {
  const M = G.map, GL = M.glades, hops = k => { const h = GL.findIndex(q => q.k === 'home' && q.t === k), hop = GL.map(() => 1e9), st = [h]; hop[h] = 0;
    while (st.length) { const i = st.shift(); for (const j of M.adj[i]) if (hop[j] > hop[i] + 1) { hop[j] = hop[i] + 1; st.push(j); } } return hop; };
  const ours = hops(t), theirs = hops(other(t)), out = [], sg = t === 'b' ? 1 : -1;
  GL.forEach((q, i) => { if (q.k === 'home') return; const g = G.gl[i];
    // their gate (a Lighthouse lamp, standing Lookout or not) our light reaches, our glades being taken, glades to light
    const gate = q.k === 'lh' && q.t !== t && g.own !== t && M.adj[i].some(j => G.gl[j].own === t && G.gl[j].conn);
    if (gate) out.push([i, 1, 0]); else if (g.own === t && g.p * sg < .9) out.push([i, 2, ours[i]]); else if (g.own !== t && canLight(G, i, t, true)) out.push([i, 3, theirs[i]]); });
  if (snuffOpen(G, t)) out.push([GL.findIndex(q => q.k === 'home' && q.t !== t), 0, 0]);
  return out.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]).map(o => o[0]);
}
// every wave each team sends a few parade groups, each to one of its frontier glades (Kuba: parades follow the light)
function spawnWave(G) {
  G.wave++; const M = G.map, big = (G.wave > 5 ? 1 + (G.wave - 5) * .07 : 1) * (G.stormed ? 1.4 : 1);
  ['b', 'r'].forEach(tm => { const fr = frontier(G, tm), n = WEB.groups[G.size] || 2;
    for (let k = 0; k < n; k++) { const gi = fr.length ? fr[k % fr.length] : -1, sp = M.spawn(tm);
      for (let i = 0; i < 3; i++) { const ranged = i === 2;
        addE(G, { k: 'm', team: tm, lane: k, gi, off: (i - 1) * .9, sp: PARADE[(i + G.wave) % 3], x: sp.x + (i - 1) * .7, z: sp.z + (k - 1) * .9, hp: Math.round((ranged ? 110 : 160) * big), max: Math.round((ranged ? 110 : 160) * big),
          range: ranged ? 5 : 1.6, dmg: Math.round((ranged ? 14 : 12) * big), rate: 1.1, cd: rnd(), r: .45, spd: 2.6, ranged, life: WEB.life, path: null, repath: 0 });
      } } });
  pushEv(G, { t: 'wave', v: G.wave }); G.dirty = true;
}
function minionStep(G, e, dt, now) {
  const M = G.map; e.life -= dt; if (e.life <= 0) { e.hp = 0; return; }
  if (e.drum > 0) e.drum -= dt;
  if ((e.drumT = (e.drumT || 0) - dt) <= 0) { e.drumT = .5; // passing one of our drums
    M.glades.forEach((q, i) => { if (q.k === 'mid' && G.gl[i].own === e.team && Math.hypot(e.x - q.x, e.z - q.z) < BUILDS.drum.r) { if (!(e.drum > 0)) G.dirty = true; e.drum = BUILDS.drum.for; } }); }
  const spd0 = e.spd; if (e.drum > 0) e.spd = spd0 * BUILDS.drum.spd;
  try { minionMove(G, e, dt, now); } finally { e.spd = spd0; }
}
function minionMove(G, e, dt, now) {
  const M = G.map;
  const tg = nearestFoe(G, e, e.ranged ? 5.5 : 3);
  if (tg) {
    if (dist(e, tg) - tg.r <= e.range) attackOn(G, e, tg, now);
    else if (!(e.rooted > 0)) { const dx = tg.x - e.x, dz = tg.z - e.z, d = Math.hypot(dx, dz) || 1; stepTo(M, e, dx / d, dz / d, e.spd * (e.slow > 0 ? .5 : 1) * dt); }
    e.face = Math.atan2(tg.x - e.x, tg.z - e.z); e.path = null; return;
  }
  // our glade is lit and safe (or the way to their home closed again): walk on to the next one
  e.retgt = (e.retgt || 0) - dt;
  if (e.retgt <= 0) { e.retgt = 1; const q = M.glades[e.gi], g = G.gl[e.gi], sg = e.team === 'b' ? 1 : -1;
    if (!q || (q.k === 'home' ? !snuffOpen(G, e.team) : g.own === e.team && g.p * sg >= .98)) { const fr = frontier(G, e.team); e.gi = fr.length ? fr[(e.lane + (e.id % 2)) % fr.length] : -1; e.path = null; } }
  const Q = M.glades[e.gi]; if (!Q || e.rooted > 0) return;
  const tx = Q.x + Math.cos(e.id) * Math.min(2.5, Q.r * .5), tz = Q.z + Math.sin(e.id) * Math.min(2.5, Q.r * .5), d = Math.hypot(tx - e.x, tz - e.z);
  if (d < .4) return;
  const sp = e.spd * (e.slow > 0 ? .5 : 1);
  if (d < 7 && los(M, e.x, e.z, tx, tz)) { e.path = null; stepTo(M, e, (tx - e.x) / d, (tz - e.z) / d, Math.min(d, sp * dt)); e.face = Math.atan2(tx - e.x, tz - e.z); return; }
  e.repath -= dt; if (e.repath <= 0 || !e.path || !e.path.length) { e.repath = 1.5; e.path = findPath(M, e.x, e.z, tx, tz, true); } // parades keep to the main roads, never through the camps (Kuba)
  const w = e.path && e.path[0]; if (!w) return;
  const wx = w[0] - e.x, wz = w[1] - e.z, wd = Math.hypot(wx, wz); if (wd < .3) { e.path.shift(); return; }
  stepTo(M, e, wx / wd, wz / wd, Math.min(wd, sp * dt)); e.face = Math.atan2(wx, wz);
}
function campStep(G, e, dt, now) {
  if (e.dead > 0) return;
  let ag = e.aggro ? byId(G, e.aggro) : null;
  if (!ag && e.team !== 'n') { let bd = 6.5; for (const o of G.E) { if ((o.k !== 'h' && o.k !== 'm') || o.team === e.team || !alive(o)) continue; const d = Math.hypot(o.x - e.hx, o.z - e.hz); if (d < bd) { bd = d; ag = o; } } e.aggro = ag ? ag.id : 0; } // a team's guard goes for whoever steps onto its lamp
  if (ag && (!alive(ag) || Math.hypot(ag.x - e.hx, ag.z - e.hz) > 11)) { e.aggro = 0; ag = null; }
  if (ag) { e.face = Math.atan2(ag.x - e.x, ag.z - e.z); if (dist(e, ag) - ag.r > e.range) { const dx = ag.x - e.x, dz = ag.z - e.z, d = Math.hypot(dx, dz) || 1; stepTo(G.map, e, dx / d, dz / d, 3 * dt); } else attackOn(G, e, ag, now); }
  else { if (!(e.guard && now - (e.hitAt || 0) < 4000)) e.hp = Math.min(e.max, e.hp + 40 * e.share * dt); const dx = e.hx - e.x, dz = e.hz - e.z, d = Math.hypot(dx, dz); if (d > .3) stepTo(G.map, e, dx / d, dz / d, 3 * dt); }
}
function heroSpeed(e) { return 5.2 * (1 + heroSt(e, 'zip')) * (e.slow > 0 ? .55 : 1) * (e.rooted > 0 ? 0 : 1); }
function heroStep(G, e, dt, now) {
  const M = G.map;
  e.cdd = Math.max(0, e.cdd - dt); e.cdq = Math.max(0, e.cdq - dt); e.cde = Math.max(0, e.cde - dt); e.cdr = Math.max(0, e.cdr - dt);
  for (const b in e.buffs) if (e.buffs[b] > 0) e.buffs[b] -= dt;
  if (e.down > 0) {
    e.down -= dt;
    if (e.down <= 0) { e.down = 0; e.hp = e.max; const sp = M.spawn(e.team); e.x = sp.x; e.z = sp.z + (rnd() - .5) * 3; e.path = null; e.tgt = 0; e.dash = null; e.buffs = { nimbus: e.buffs.nimbus }; e.snap++; pushEv(G, { t: 'back', b: e.id }); G.dirty = true; }
    return;
  }
  if (e.reveal > 0) e.reveal -= dt;
  if (e.aggroT > 0) e.aggroT -= dt;
  ['cutT', 'tuckCd', 'staticT', 'absorbT'].forEach(k => { if (e[k] > 0) e[k] -= dt; }); if (!(e.absorbT > 0)) e.absorb = 0;
  if (e.buffs.cozy > 0) heal(e, 10 * dt);
  e.gp = grassAt(M, e.x, e.z);
  if (e.dash) {
    const u = e.dash.dur ? Math.min(1, (now - e.dash.t0) / e.dash.dur) : 1;
    e.x = e.dash.fx + (e.dash.tx - e.dash.fx) * u; e.z = e.dash.fz + (e.dash.tz - e.dash.fz) * u;
    if (e.dash.kind === 'dash') for (const o of G.E) if (alive(o) && foe(e, o) && targetable(G, o) && !e.dash.hit.has(o.id) && dist(o, e) < 1.4 + o.r) { e.dash.hit.add(o.id); e.pw = true; hit(G, e, o, AB.dash.dmg, 1, now); e.pw = false; }
    if (u >= 1) { e.dash = null; e.repAt = now; e.bad = 0; }
    return;
  }
  if (e.homeAt) {
    if (e.moving || e.rooted > 0 || Math.hypot(e.x - e.homeX, e.z - e.homeZ) > .4) stopHome(G, e);
    else if (now >= e.homeAt) { e.homeAt = 0; const sp = M.spawn(e.team); e.x = sp.x; e.z = sp.z + (rnd() - .5) * 3; e.path = null; e.tgt = 0; e.snap++; pushEv(G, { t: 'homed', b: e.id }); G.dirty = true; return; }
    else return; // standing still while the balloon fills: no walking, no attacks
  }
  const bot = G.seats[e.s].bot;
  const moved = bot ? botStep(G, e, dt, now) : e.moving;
  if (heroSt(e, 'momentum')) { e.walkT = moved ? e.walkT + dt : Math.max(0, e.walkT - dt); if (e.walkT > 2 && !e.momentumReady) e.momentumReady = true; }
  if (heroSt(e, 'ambush')) { e.hideT = e.gp >= 0 ? e.hideT + dt : 0; if (e.hideT > 1.5) e.ambushReady = true; }
  if (Math.hypot(e.x - M.base[e.team].x, e.z - M.base[e.team].z) < HOME_R) heal(e, 60 * dt);
  if (!bot) {
    // a person: hit the target they clicked when it is in reach; standing still, hit whatever is in reach
    let tg = e.tgt ? byId(G, e.tgt) : null;
    if (tg && (!alive(tg) || !seen(G, tg, e.team) || !targetable(G, tg) || !foe(e, tg))) { tg = null; }
    if (tg) { if (inReach(G, e, tg, .6)) attackOn(G, e, tg, now); }
    else if (!e.moving) { const f = nearestFoe(G, e, reachOf(e)); if (f && losTo(G, e, f) && (f.k !== 'c' && f.k !== 'w')) attackOn(G, e, f, now); }
  }
}

// ---------- bots ----------
function follow(G, e, dt) {
  if (!e.path || !e.path.length) return false;
  const [px, pz] = e.path[0]; let dx = px - e.x, dz = pz - e.z; const d = Math.hypot(dx, dz);
  if (d < .35) { e.path.shift(); if (!e.path.length) { e.path = null; return false; } return follow(G, e, dt); }
  const sp = heroSpeed(e); if (!sp) return false;
  dx /= d; dz /= d; stepTo(G.map, e, dx, dz, Math.min(d, sp * dt)); e.face = Math.atan2(dx, dz); return true;
}
function walkTo(G, e, x, z, dt) {
  if (los(G.map, e.x, e.z, x, z)) { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); e.path = null; if (d < .6) return false; const sp = heroSpeed(e); if (!sp) return false; stepTo(G.map, e, dx / d, dz / d, Math.min(d, sp * dt)); e.face = Math.atan2(dx, dz); return true; }
  e.repath = (e.repath || 0) - dt; if (e.repath <= 0 || !e.path) { e.repath = .7; e.path = findPath(G.map, e.x, e.z, x, z); }
  return follow(G, e, dt);
}
// Bots build a whole bag: the starter path, then their role's big items one by one (parts first when the whole item is
// too dear), then they polish what they have. They used to stop at one big item and a few basics.
function botBuy(G, e) {
  const B = BOTS[G.opts.botsBy?.[e.team] || G.opts.bots]; if (rnd() > B.buy) return;
  const role = HEROES[e.hero].role, has = k => e.items.includes(k) || e.items.includes(k + '2');
  const charmEl = () => { const foes = G.E.filter(o => o.k === 'h' && o.team !== e.team).map(o => HEROES[o.hero].el); return foes.sort((a, b) => foes.filter(x => x === b).length - foes.filter(x => x === a).length)[0]; };
  if (e.items.some(k => ITEMS[k].t === 'big' || ITEMS[k].t === 'star')) {
    if (e.seeds < 1 && e.ac >= ITEMS.seed.cost + 40) buy(G, e, 'seed');
    const next = BUILD[role].find(k => !has(k));
    if (next) { const el = next === 'charm' ? charmEl() : undefined;
      if (e.ac >= costFor(e.items, next)) { // make room: a basic that is not one of its parts goes
        if (!bagAfter(e.items, next)) { const i = e.items.findIndex(k => ITEMS[k].t === 'basic' && !ITEMS[next].from.includes(k)); if (i >= 0) sell(G, e, i); }
        if (buy(G, e, next, el)) return; }
      for (const p of ITEMS[next].from) if (!e.items.includes(p) && e.items.length < BAG && buy(G, e, p)) return;
      if (e.items.length < BAG) return; } // saving up for it
    const pol = e.items.find(k => ITEMS[k].t === 'big' && ITEMS[k + '2']); if (pol) buy(G, e, pol + '2');
    return;
  }
  const want = STARTER[role], extra = ['snack', 'cap', 'pebble', 'honey', 'clover', 'charm'];
  for (const k of [...want, ...extra]) { if (e.items.includes(k) || (ITEMS[k].from && want.includes(k) === false && k !== 'charm')) continue;
    if (k === 'charm') { if (e.items.includes('charm')) continue; const foes = G.E.filter(o => o.k === 'h' && o.team !== e.team).map(o => HEROES[o.hero].el); const el = foes.sort((a, b) => foes.filter(x => x === b).length - foes.filter(x => x === a).length)[0]; if (buy(G, e, 'charm', el)) return; continue; }
    if (buy(G, e, k)) return; }
}
function botCast(G, e, now) {
  const B = BOTS[G.opts.botsBy?.[e.team] || G.opts.bots]; if (rnd() > B.power * .25) return;
  const T = HEROES[e.hero];
  const near = (r, pred) => G.E.filter(o => alive(o) && pred(o) && dist(o, e) < r);
  const heroes = near(9, o => o.k === 'h' && foe(e, o) && seen(G, o, e.team));
  const hurt = near(6, o => o.k === 'h' && o.team === e.team && o.hp < o.max * .6);
  for (const k of ['r', 'e', 'q']) {
    if (e['cd' + k] > 0) continue; const kind = abOf(e.hero, k), spec = AB[kind];
    if ((spec.heal || spec.shield) && !spec.dmg) { // help a hurt friend (or yourself); a shield also wants a foe in sight
      const who = spec.own ? null : hurt.sort((p, q) => p.hp / p.max - q.hp / q.max)[0];
      if ((who || e.hp < e.max * .5) && (spec.heal || heroes.length)) { const at = spec.t === 'point' && who ? who : e; cast(G, e, k, at.x, at.z, now); return; } continue; }
    if (spec.zoom) { if (heroes.length && (e.hp < e.max * .35 || heroes.some(h => dist(h, e) > T.range + 1))) { cast(G, e, k, e.x, e.z, now); return; } continue; }
    if (kind === 'hopback') { if (heroes.some(h => dist(h, e) < 3.5)) { const h = heroes[0]; cast(G, e, k, h.x, h.z, now); return; } continue; }
    if (kind === 'blink' || kind === 'leap') { // out of trouble when hurt; onto a foe out of reach when healthy (a leap any foe, a blink one to finish off)
      if (e.hp < e.max * .3 && heroes.length) { const b = G.map.base[e.team]; cast(G, e, k, b.x, b.z, now); return; }
      const far = heroes.filter(h => { const d = dist(h, e); return d > T.range + 1 && d < spec.r + T.range * .6 && (kind === 'leap' ? h.hp < h.max * .8 : h.hp < h.max * .35); }).sort((a, b) => a.hp - b.hp)[0];
      if (far && e.hp > e.max * .55 && heroes.length <= 2) { const d = dist(far, e), stop = Math.max(0, d - Math.min(T.range * .6, 2)); cast(G, e, k, e.x + (far.x - e.x) / d * stop, e.z + (far.z - e.z) / d * stop, now); e.tgt = far.id; return; }
      continue; }
    const r = spec.t === 'self' ? spec.r : spec.r + (spec.a || 0);
    let tg = heroes.filter(h => dist(h, e) < r).sort((a, b) => a.hp - b.hp)[0];
    if (!tg && k !== 'r') { const ms = near(r, o => (o.k === 'm' || o.k === 'c') && foe(e, o)); if (ms.length >= 3 && spec.t !== 'line') tg = ms[0]; }
    if (!tg) continue; if (k === 'r' && heroes.length < 2 && tg.hp > tg.max * .5) continue;
    cast(G, e, k, tg.x, tg.z, now); return;
  }
}
function botStep(G, e, dt, now) {
  const M = G.map, base = M.base[e.team], B = BOTS[G.opts.botsBy?.[e.team] || G.opts.bots];
  if (Math.hypot(e.x - base.x, e.z - base.z) < HOME_R && (e.shopT = (e.shopT || 0) - dt) <= 0) { e.shopT = 1.5; botBuy(G, e); }
  if (e.hp < e.max * .25) e.retreat = true; if (e.retreat && e.hp > e.max * .9) e.retreat = false;
  e.think -= dt; if (e.think <= 0) { e.think = B.think * (.8 + rnd() * .4); botCast(G, e, now); }
  // a Lantern Seed now and then, out in the mist away from our own light
  if (e.seeds > 0 && (e.seedT = (e.seedT || 20) - dt) <= 0 && gladeAt(G, e.x, e.z, e.team) < 0 && Math.hypot(e.x - base.x, e.z - base.z) > 18) { e.seedT = 50; plant(G, e, e.x, e.z); }
  if (e.retreat) { const hx = base.x + (e.team === 'b' ? 4 : -4);
    // far from home with nobody close: fly home instead of walking
    if (Math.hypot(e.x - base.x, e.z - base.z) > 25 && !G.E.some(o => o.k === 'h' && o.team !== e.team && alive(o) && dist(o, e) < 12) && startHome(G, e, now)) return false;
    return walkTo(G, e, hx, base.z, dt); }
  // our Beacon is being snuffed (someone is at it): everyone close enough runs home to stand guard
  if (G.sn[other(e.team)] > 0 && G.E.some(o => o.k === 'h' && o.team !== e.team && alive(o) && Math.hypot(o.x - base.x, o.z - base.z) < LIGHT.snuffR + 5) && Math.hypot(e.x - base.x, e.z - base.z) < 50) { const f = nearestFoe(G, e, e.range + 2, 'h'); if (f && inReach(G, e, f)) { attackOn(G, e, f, now); return false; } return walkTo(G, e, base.x + (e.team === 'b' ? 3 : -3), base.z - (e.team === 'b' ? 3 : -3), dt); }
  // the way to their Beacon is open: go and snuff it (with the parade, or late, or when they are down)
  const late0 = (now - G.playAt) / 1000 > 540;
  if (snuffOpen(G, e.team) && e.hp > e.max * .5) { const eb = M.base[other(e.team)], foes = G.E.filter(o => o.k === 'h' && o.team !== e.team && alive(o) && Math.hypot(o.x - eb.x, o.z - eb.z) < 16).length;
    if (late0 || G.stormed || foes === 0 || G.E.some(m => m.k === 'm' && m.team === e.team && alive(m) && Math.hypot(m.x - eb.x, m.z - eb.z) < 14)) {
      const f = nearestFoe(G, e, e.range + 1, 'h'); if (f && f.k === 'h' && inReach(G, e, f)) { attackOn(G, e, f, now); return false; }
      return walkTo(G, e, eb.x + (e.team === 'b' ? -3 : 3), eb.z + (e.team === 'b' ? 3 : -3), dt); } }
  if (e.lane === -1) return jungle(G, e, dt, now);
  // a hero close by and worth it, else parade pets; structures only with our parade there, or late in the match
  const hero = nearestFoe(G, e, e.range + 3, 'h');
  const tg = hero && hero.k === 'h' && (hero.hp < hero.max * .45 || e.hp > e.max * .6) ? hero : nearestFoe(G, e, e.range + 1.5, 'm');
  const late = (now - G.playAt) / 1000 > 600 && e.hp > e.max * .6;
  if (tg && !((tg.k === 't' || tg.k === 'B') && !late && !G.E.some(m => m.k === 'm' && m.team === e.team && alive(m) && dist(m, tg) < 8))) {
    if (inReach(G, e, tg)) { attackOn(G, e, tg, now); return false; }
    return walkTo(G, e, tg.x, tg.z, dt);
  }
  // nothing to fight: light a glade close by that we can light (or win back one being dimmed)
  const gi = gladeChore(G, e, 13); if (gi >= 0) { const q = M.glades[gi]; return walkTo(G, e, q.x + ((e.s % 3) - 1) * 1.2, q.z + 1, dt); }
  // else head for one of our frontier glades (bots spread over them), with the parade when it is close
  e.frT = (e.frT || 0) - dt; if (e.frT <= 0 || e.fr == null) { e.frT = 3; const fr = frontier(G, e.team); e.fr = fr.length ? fr[e.lane % Math.min(fr.length, 3)] : -1; }
  const q = M.glades[e.fr]; if (!q) return false;
  if (q.k === 'home' && q.t !== e.team) { const B = G.E.find(o => o.k === 'B' && o.team === q.t); if (B && dist(e, B) < LIGHT.snuffR - 1) return false; }
  return walkTo(G, e, q.x + ((e.s % 3) - 1) * 1.2, q.z + 1, dt);
}
// the nearest glade within r metres this bot should stand at: one we can light, or ours while the other team dims it
function gladeChore(G, e, r) {
  const M = G.map; let best = -1, bd = r;
  for (let i = 0; i < M.glades.length; i++) { const q = M.glades[i], g = G.gl[i]; if (q.k === 'home') continue;
    const want = g.own === e.team ? Math.abs(g.p) < .98 : canLight(G, i, e.team, true) && !(g.own && g.hold > 0); if (!want) continue;
    const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; best = i; } }
  return best;
}
function jungle(G, e, dt, now) {
  if (!e.items.includes('basket') && e.ac >= ITEMS.basket.cost) { const b = G.map.base[e.team]; if (Math.hypot(e.x - b.x, e.z - b.z) < HOME_R) buy(G, e, 'basket'); else if (G.wave < 2) return walkTo(G, e, b.x + (e.team === 'b' ? 4 : -4), b.z, dt); }
  const tg = nearestFoe(G, e, e.range + 1.5);
  if (tg && tg.k !== 't' && tg.k !== 'B') { if (inReach(G, e, tg)) { attackOn(G, e, tg, now); if (tg.k === 'c' && tg.hp < BELL.dmg) ringBell(G, e, now); return false; } return walkTo(G, e, tg.x, tg.z, dt); }
  // carrying a jar: take it to the nearest glade it lights (or shields)
  if (e.buffs.jar > 0) { const fr = frontier(G, e.team).filter(i => G.map.glades[i].k !== 'home' && !G.E.some(o => o.k === 't' && o.hp > 0 && o.g === i) && !(G.gl[i].own && G.gl[i].own !== e.team && G.gl[i].hold > 0));
    let bi = -1, bd2 = 1e9; for (const i of fr) { const q = G.map.glades[i], d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd2) { bd2 = d; bi = i; } }
    if (bi >= 0) { const q = G.map.glades[bi]; return walkTo(G, e, q.x, q.z, dt); } }
  const gi = gladeChore(G, e, 13); if (gi >= 0) { const q = G.map.glades[gi]; return walkTo(G, e, q.x, q.z + 1, dt); }
  // wild camps: our side's first, theirs when close
  let best = null, bd = 1e9; for (const c of G.E) if (c.k === 'c' && alive(c) && c.team === 'n') { const d = dist(c, e) + (c.side === e.team ? 0 : 12); if (d < bd) { bd = d; best = c; } }
  if (best) { if (inReach(G, e, best)) { attackOn(G, e, best, now); return false; } return walkTo(G, e, best.x, best.z, dt); }
  // camps are down: light what we can, else join the frontier
  const far = gladeChore(G, e, 60); if (far >= 0) { const q = G.map.glades[far]; return walkTo(G, e, q.x, q.z + 1, dt); }
  const fr = frontier(G, e.team), q = G.map.glades[fr[0]]; return q ? walkTo(G, e, q.x, q.z + 1, dt) : false;
}

// ---------- what people send ----------
export function act(G, s, a) {
  if (!a || typeof a !== 'object' || s < 0 || !G.seats[s]?.human || G.ph !== 'play') return false;
  const now = Date.now();
  if (G.stage === 'teams') {
    if (a.t === 'ready') { G.ready[s] = a.v !== false; G.dirty = true; return true; }
    if (a.t === 'team' && (a.v === 'b' || a.v === 'r') && G.tm[s] !== a.v) {
      // swap with a bot on the other team; no bot there means the team is full of people
      const o = G.seats.findIndex((x, i) => G.tm[i] === a.v && !x.human);
      if (o < 0) return false;
      G.tm[o] = G.tm[s]; G.tm[s] = a.v; G.ready[s] = false; G.dirty = true; pushEv(G, { t: 'sw', s }); return true;
    }
    return false;
  }
  if (G.stage === 'pick') {
    if (a.t === 'hov' && HEROES[a.v] && may(G, s, a.v) && !G.lock[s]) { G.hov[s] = a.v; G.dirty = true; return true; }
    if (a.t === 'lock' && !G.lock[s]) return lockPick(G, s, a.v, now);
    return false;
  }
  if (G.stage !== 'play') return false;
  const e = H(G, s); if (!e) return false;
  if (a.t === 'p') { // where I am (tenths of a metre), facing, walking or not
    const x = +a.x / Q, z = +a.z / Q;
    if (![x, z].every(Number.isFinite) || e.down > 0 || e.dash || G.seats[s].bot) return false;
    const gap = Math.max(.05, (now - e.repAt) / 1000), far = Math.hypot(x - e.x, z - e.z); e.repAt = now;
    const lim = 5.2 * (1 + heroSt(e, 'zip') + .3) * Math.min(gap, 1) * 1.35 + .7;
    if (blocked(G.map, x, z) || far > lim || (e.rooted > .15 && far > .35)) { if (++e.bad >= 3) { e.bad = 0; e.snap++; G.dirty = true; } return false; }
    e.bad = 0; e.x = x; e.z = z; if (Number.isFinite(+a.f)) e.face = +a.f / 100; e.moving = !!a.m;
    return false;
  }
  if (a.t === 'tg') { const tg = a.id ? byId(G, a.id | 0) : null; e.tgt = tg && foe(e, tg) ? tg.id : 0; return false; }
  if (a.t === 'c' && ['q', 'e', 'r'].includes(a.k)) return cast(G, e, a.k, +a.x / Q || e.x, +a.z / Q || e.z, now);
  if (a.t === 'buy') return buy(G, e, String(a.k), String(a.el || ''));
  if (a.t === 'sell') return sell(G, e, a.i | 0);
  if (a.t === 'bell') return ringBell(G, e, now);
  if (a.t === 'home') return startHome(G, e, now);
  if (a.t === 'gg') { // give up: every person on the team who is here has to agree (bots and people who dropped out don't count)
    if ((now - G.playAt) / 1000 < MATCH.ggFrom) return false;
    const tm = e.team, V = (G.gg = G.gg || { b: [], r: [] })[tm], i = V.indexOf(s);
    if (a.v === false) { if (i < 0) return false; V.splice(i, 1); } else if (i < 0) { V.push(s); pushEv(G, { t: 'gg', tm, s }); } else return false;
    const need = teamSeats(G, tm).filter(j => G.seats[j].human && !G.seats[j].bot);
    G.dirty = true; if (need.length && need.every(j => V.includes(j))) { pushEv(G, { t: 'ggEnd', tm }); finish(G, other(tm), now); }
    return true; }
  if (a.t === 'ward') return plant(G, e, +a.x / Q, +a.z / Q);
  if (a.t === 'ping' && ['go', 'care', 'help'].includes(a.k)) { if (now - (e.pingAt || 0) < 700) return false; e.pingAt = now; pushEv(G, { t: 'ping', tm: e.team, s, k: a.k, x: Math.round(+a.x || 0), z: Math.round(+a.z || 0) }); return true; }
  return false;
}

export function tick() { return false; } // fast() does the work

// A person who drops out keeps their seat and a bot plays their pet until they are back.
export function setAway(G, s, away) {
  const seat = G.seats[s];
  if (!seat || !seat.human || seat.bot === away) return false;
  seat.bot = away; G.ready[s] = G.ready[s] || away;
  if (away && G.stage === 'pick' && !G.lock[s] && G.order?.[G.turn] === s) G.botPickAt[s] = Date.now() + 3000;
  const e = H(G, s); if (e) { e.path = null; e.think = 0; e.moving = false; if (!away) e.snap++; }
  G.dirty = true;
  return true;
}

// ---------- what each seat sees ----------
const qn = v => Math.round(v * Q);
const KC = { h: 0, m: 1, t: 2, B: 3, c: 4, w: 5, d: 6 };
const SPS = ['fluffcoon', 'buzzlet', 'acornip', ...PARADE];
export function view(G, s) {
  const now = Date.now(), team = s >= 0 ? G.tm[s] : '', me = s >= 0 ? H(G, s) : null;
  const out = {
    game: 'beacon', ph: G.ph, stage: G.stage, gid: G.gid, me: s, ...(G.ranked ? { ranked: 1 } : {}), size: G.size, tm: G.tm, left: Math.max(0, G.endsAt - now),
    t: G.playAt && G.stage !== 'pick' ? now - G.playAt : 0, ko: G.ko, storm: G.stormed ? 1 : 0, wx: G.wx || '', wh: (w => w ? Math.ceil(Math.max(0, w.dead || 0)) : -1)(G.E?.find(e => e.k === 'w')), wave: G.wave, res: G.res, // wh: seconds until the Nimbowhale comes to the Heart (0 = it is there)
  };
  if (G.stage === 'teams' || G.stage === 'pick' || G.stage === 'load') {
    out.ready = G.ready; out.free = G.free;
    if (s >= 0) out.may = HERO_KEYS.filter(k => may(G, s, k)); // the heroes this seat can play (Pet Farm unlocks)
    if (s >= 0 && G.seats[s].farm) out.mine = Object.fromEntries(Object.entries(G.seats[s].farm).filter(([k]) => HEROES[k]).map(([k, v]) => [k, v.n])); // its own farm pets' names
    // the other team's picks stay hidden until loading
    // locked picks show to everyone; the other team's hovers stay hidden
    out.pk = G.seats.map((_, i) => G.lock[i] ? [G.pick[i], 1] : (G.stage === 'load' || !team || G.tm[i] === team) ? [G.hov[i], 0] : ['', 0]);
    if (G.order) { out.order = G.order; out.turn = G.order[G.turn] ?? -1; }
  }
  // each person plays their own farm pet: its name and look (colours, element variant, patterns); stats stay the hero's
  if (G.stage === 'load' || G.stage === 'end' || (G.stage === 'play' && (G.full || s < 0))) out.pets = G.seats.map((x, i) => { const f = x.farm?.[G.pick[i]]; return f ? [f.n, f.look || null] : null; });
  if (G.stage === 'play' || G.stage === 'end') {
    // every thing this seat's team can see: [id, kind, team, x, z, hp, max, face, flags, a, b]
    // flags: 1 down, 2 in grass, 4 rooted, 8 slowed, 16 shield, 32 burning, 64 dashing, 128 targetable, 256 nimbus, 512 carries a jar, 1024 flying home, 2048 a parade pet with the drum
    out.e = [];
    for (const e of G.E) {
      if (e.k === 'm' && e.hp <= 0) continue;
      if (!seen(G, e, team) && !(e.k === 'h' && e.down > 0)) continue;
      const f = (e.down > 0 ? 1 : 0) | (e.gp >= 0 ? 2 : 0) | (e.rooted > 0 ? 4 : 0) | (e.slow > 0 ? 8 : 0) | (e.absorb > 0 ? 16 : 0) | (e.burn > 0 ? 32 : 0) | (e.dash ? 64 : 0) | ((e.k === 'B' ? snuffOpen(G, other(e.team)) : targetable(G, e)) ? 128 : 0) | (e.buffs?.nimbus > 0 ? 256 : 0) | (e.buffs?.jar > 0 ? 512 : 0) | (e.homeAt ? 1024 : 0) | (e.drum > 0 ? 2048 : 0) | ((e.dead > 0) ? 1 : 0);
      const a = e.k === 'h' ? HERO_KEYS.indexOf(e.hero) : e.k === 'm' || e.k === 'c' ? SPS.indexOf(e.sp) : e.k === 't' ? e.lane : e.k === 'd' ? e.s : 0;
      const b = e.k === 'h' ? e.s * 100 + e.lv : e.k === 'm' ? (e.ranged ? 1 : 0) : e.k === 't' ? e.tier : e.k === 'c' ? (e.buff === 'cozy' ? 1 : e.buff === 'buzz' ? 2 : 0) + e.sz * 10 : e.k === 'd' ? Math.round(e.life) : 0;
      out.e.push([e.id, KC[e.k], e.team, qn(e.x), qn(e.z), Math.max(0, Math.round(e.hp)), e.max, Math.round(e.face * 100), f, a, b]);
    }
    if (me) out.my = { id: me.id, ac: me.ac, items: me.items, seeds: me.seeds, charm: me.charm, lv: me.lv, xp: Math.round(me.xp), down: Math.max(0, me.down), snap: me.snap,
      cd: [me.cdq, me.cde, me.cdr, me.cdd].map(v => Math.round(v * 10) / 10), cdm: ['q', 'e', 'r'].map(k => Math.round(cdOf(me.hero, k) * (1 - Math.min(.4, heroSt(me, 'haste'))) * 10) / 10),
      buffs: Object.fromEntries(Object.entries(me.buffs).filter(([, v]) => v > 0).map(([k, v]) => [k, Math.round(v)])), rooted: me.rooted > 0 ? 1 : 0, slow: me.slow > 0 ? 1 : 0, fx: Object.fromEntries(Object.entries({ root: me.rooted, slow: me.slow, burn: me.burn, cut: me.cutT, shield: me.absorb > 0 ? (me.absorbT || 1) : 0 }).filter(([, v]) => v > 0).map(([k, v]) => [k, Math.ceil(v)])),
      spd: Math.round(heroSpeed({ ...me, rooted: 0 }) * 100) / 100, reach: Math.round(reachOf(me) * 10) / 10, home: atHome(G, me) ? 1 : 0, fly: me.homeAt ? Math.max(0, me.homeAt - now) : 0, dash: me.dash ? [qn(me.dash.tx), qn(me.dash.tz)] : null };
    // the glades (everyone sees the whole map of light): [light -50..50, owner 0/1 blue/2 red, joined to home, who stands there, who can light it 1 blue 2 red, seconds it can't be taken yet, a wild pet guards it]
    // fog of war: a team only knows the glades it can see now; the rest show what it saw there last
    const live = G.gl.map((_, i) => glRow(G, i));
    out.gl = !team || G.stage === 'end' ? live : live.map((r, i) => { const m = glMemo(G, team, i, r); if (m === r) return r; const k = team === 'b' ? 1 : 2; return [m[0], m[1], m[2], m[3], (m[4] & ~k) | (r[4] & k), m[5], m[6]]; });
    if (team && G.gg?.[team]?.length) out.gg = [G.gg[team], teamSeats(G, team).filter(j => G.seats[j].human && !G.seats[j].bot).length];
    out.lit = G.lit; out.sn = { b: Math.round(G.sn.b * 100), r: Math.round(G.sn.r * 100) };
    // projectiles in the air that this team can see either end of
    out.sh = G.shots.filter(x => { const a = byId(G, x.a), b = byId(G, x.b); return a && b && (seen(G, a, team) || seen(G, b, team)); }).length;
  }
  // Each event goes to a seat once (it used to ride along on every update for 1.5 s, about 30 times, and was more than
  // half of all Beacon traffic). The socket keeps order and loses nothing, and the page plays only numbers it has not
  // seen. Watchers share one view, so they keep the short window and drop the repeats themselves.
  const sent = s >= 0 ? (G.evSent ||= {})[s] || 0 : 0;
  out.ev = G.ev.filter(e => e.n > sent && now - e.at < EV_MS && evSeen(G, e, s, team)).map(({ at: _, ...e }) => e);
  if (s >= 0) G.evSent[s] = G.evN;
  if (G.full || G.stage !== 'play' || s < 0) out.seats = G.seats.map(x => ({ name: x.name, color: x.color, av: x.av, bot: x.bot, human: x.human, id: x.id }));
  return out;
}
function evSeen(G, e, s, team) {
  if (e.to != null) return e.to === s;
  if (e.tm && (e.t === 'ping' || e.t === 'gg')) return !team || e.tm === team;
  if ((e.t === 'gl' || e.t === 'gd') && e.tm === team) return true; // your own lamps lit or lost, even in the mist
  if (!team || e.x == null || ['ko', 'tw', 'whale', 'end', 'storm', 'open', 'ggEnd', 'wave', 'go', 'load', 'pick', 'lk', 'sw', 'gd', 'sn', 'out'].includes(e.t)) return true;
  return visAt(G, team, e.x, e.z) || (e.x2 != null && visAt(G, team, e.x2, e.z2));
}

// Per-seat outcome: the winning team takes 1st place pay, the other team 2nd (Kuba's rule for team games).
export function results(G) {
  if (G.ph !== 'end' || !G.res) return null;
  return G.seats.map((_, i) => ({ pts: G.res.stats[i].bops * 3 + G.res.stats[i].helps * 2 + G.res.stats[i].tw * 4 + (G.res.stats[i].lit || 0) * 2, win: G.res.place[i] === 1, place: G.res.place[i] }));
}

// for tests
export const _fast = fast;
export const _cast = cast;
export const _seen = seen;
export const _hit = hit;
