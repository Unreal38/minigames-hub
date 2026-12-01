// Beacon Brawl test: options, teams and seats, the teams and pick stages (hidden enemy picks, one pet per team),
// moves the server refuses, fog in the view, and whole bot matches on a fake clock that must end with a winner.
import * as bc from '../server/games/beacon.js';
import { HEROES, HERO_KEYS, MATCH, PICK_MS, LOAD_MS, Q, STARTERS, freeOn, RECALL, ROLES, AB, PN, powerName, MOVES, PACKS, GUARD, abOf, cdOf, ITEMS, POLISH, ULT_SHAPE, ULT_FX, EL2 } from '../public/games/beacon/rules.js';
import { icon } from '../public/games/beacon/icons.js';
import { dayOf } from '../server/day.js';
import { SPECIES } from '../public/games/farm/data.js';
import { KIT } from '../public/games/farm/battle.js';

const fail = m => { console.error('FAIL', m); process.exit(1); };
const realNow = Date.now; let now = realNow(); Date.now = () => now;
const ppl = n => Array.from({ length: n }, (_, k) => ({ id: 'p' + k, name: 'P' + k, color: '#ff8fab', av: [k] }));
const noGuards = G => { for (const e of G.E) if (e.guard) e.dead = 1e9; for (const g of G.gl) g.gw = -1e9; }; // lamp tests that are not about the guards
const step = (G, ms) => { for (let t = 0; t < ms && G.ph === 'play'; t += 50) { now += 50; bc.fast(G, now); } };
const toPlay = G => { for (let t = 0; t < PICK_MS + 60000 && G.stage !== 'play'; t += 50) { now += 50; bc.fast(G, now); } if (G.stage !== 'play') fail('never reached play, stuck in ' + G.stage); };

// ----- options -----
{
  const o = bc.cleanOpts({ seats: 7, bots: 'mean' });
  if (o.seats !== 6 || o.bots !== 'chill') fail('bad options not cleaned ' + JSON.stringify(o));
  const g = bc.cleanOpts({ seats: 10, bots: 'sharp' });
  if (g.seats !== 6 || g.bots !== 'sharp') fail('5v5 is switched off for now: 10 seats must fall back to 6');
  for (const k of HERO_KEYS) if (!SPECIES[k]) fail('hero is not a Pet Farm pet: ' + k);
  // Kuba's rule (2026-11-29): every Pet Farm pet is a Beacon hero. A new species needs a row in rules.js LIBRARY (and LIB_EL).
  const kits = new Map();
  for (const k of Object.keys(SPECIES)) {
    const H = HEROES[k]; if (!H) fail(`Pet Farm pet "${k}" has no Beacon hero: add it to LIBRARY and LIB_EL in public/games/beacon/rules.js`);
    if (H.el !== SPECIES[k].el) fail(`hero ${k} is ${H.el} but the pet is ${SPECIES[k].el}`);
    if (!ROLES.includes(H.role) || !(H.hp > 0) || !(H.dmg > 0) || !(H.range > 0) || !(H.cd > 0)) fail('hero stats ' + k);
    for (const slot of ['q', 'e']) { const kind = H[slot], A = AB[kind];
      if (!A) fail(`hero ${k} has an unknown power ${kind}`);
      if (!PN[kind] || powerName(k, slot).length !== 2 || powerName(k, slot).some(t => !t)) fail(`power ${kind} has no name in both languages`);
      if (kind !== 'burst' && icon(kind) === icon('burst')) fail(`power ${kind} has no icon`);
      if (!A.dmg && !A.heal && !A.shield && !A.zoom && !MOVES.has(kind)) fail(`power ${kind} does nothing`); }
    // Kuba (2026-11-30): the Beacon role follows the pet's Pet Battles style
    const FIT = { tank: ['Guardian'], bruiser: ['Bruiser'], glass: ['Sharpshooter', 'Caster'], fast: ['Prowler', 'Sharpshooter'], trickster: ['Prowler', 'Caster'], support: ['Helper', 'Caster'], healer: ['Helper'] };
    const style = KIT[k]?.role; if (FIT[style] && !FIT[style].includes(H.role)) fail(`${k} is a ${style} in Pet Battles but a ${H.role} in Beacon: pick one of ${FIT[style].join(' / ')}`);
    const kit = [H.el, H.q, H.e].join(); if (kits.has(kit)) fail(`${k} and ${kits.get(kit)} have the same kit (${kit})`); kits.set(kit, k);
  }
  if (powerName('sproutle', 'r').length !== 2) fail('R names');
}

// ----- seats and teams -----
{
  const G = bc.create(ppl(1), { seats: 6 });
  if (G.seats.length !== 6 || G.size !== 3) fail('3v3 should have 6 seats');
  if (G.tm.filter(t => t === 'b').length !== 3) fail('teams uneven');
  if (G.stage !== 'pick') fail('one person goes straight to the pick');
  const H = bc.create(ppl(4), { seats: 6 });
  if (H.stage !== 'teams') fail('friends start in the teams stage');
  const blue = [0, 1, 2, 3].filter(i => H.tm[i] === 'b').length;
  if (blue !== 2) fail('people should spread over both teams, blue has ' + blue);
  const big = bc.create(ppl(7), { seats: 10 });
  if (big.seats.length !== 6 || big.size !== 3 || big.seats.some(x => x.bot)) fail('5v5 is switched off for now: a table is always 3v3');
  const five = bc.create(ppl(7), { test5: true });
  if (five.seats.length !== 10 || five.size !== 5) fail('the 5v5 code should still work for the tests');
  // switch team: swaps with a bot on the other side
  const s = 0, other = H.tm[s] === 'b' ? 'r' : 'b';
  if (!bc.act(H, s, { t: 'team', v: other }) || H.tm[s] !== other) fail('team switch refused');
  if (H.tm.filter(t => t === 'b').length !== 3) fail('team switch broke the team sizes');
}

// ----- the pick: snake turns, enemy hovers hidden but locks open, one pet per team, bots pick, then load and play -----
{
  const G = bc.create(ppl(2), { seats: 6 });
  bc.act(G, 0, { t: 'ready' }); bc.act(G, 1, { t: 'ready' });
  for (let t = 0; t < 2000 && G.stage === 'teams'; t += 50) { now += 50; bc.fast(G, now); }
  if (G.stage !== 'pick') fail('everyone ready should start the pick, got ' + G.stage);
  const a = 0, b = 1; if (G.tm[a] === G.tm[b]) fail('the two people should be on different teams');
  if (G.order.join('') === '' || G.tm[G.order[0]] !== 'b' || G.order.map(i => G.tm[i]).join('') !== 'brrbbr') fail('snake order should be B R R B B R, got ' + G.order.map(i => G.tm[i]).join(''));
  if (bc.view(G, a).turn !== a) fail('the first blue seat (me) should pick first');
  bc.act(G, b, { t: 'hov', v: 'rocktopus' });
  if (bc.view(G, a).pk[b][0] !== '') fail('the other team must not see my hover');
  if (bc.act(G, b, { t: 'lock', v: 'rocktopus' })) fail('locked out of turn');
  bc.act(G, a, { t: 'hov', v: 'zapkit' });
  if (!bc.act(G, a, { t: 'lock', v: 'zapkit' })) fail('lock refused');
  if (bc.act(G, a, { t: 'lock', v: 'mossbun' })) fail('locked twice');
  const vb = bc.view(G, b);
  if (vb.pk[a][0] !== 'zapkit' || vb.pk[a][1] !== 1) fail('the other team should see my locked pet: ' + JSON.stringify(vb.pk[a]));
  if (vb.turn !== b) fail('the first red seat should pick next');
  if (!bc.act(G, b, { t: 'lock', v: 'rocktopus' })) fail('red lock on its turn refused');
  if (bc.view(G, a).pk[a][0] !== 'zapkit') fail('I should see my own pick');
  const mate = G.seats.findIndex((x, i) => i !== a && G.tm[i] === G.tm[a]);
  bc.fast(G, now);
  if (bc.act(G, b, { t: 'lock', v: 'nope' })) fail('unknown pet locked');
  toPlay(G);
  const mine = G.seats.map((_, i) => G.tm[i] === G.tm[a] ? G.pick[i] : null).filter(Boolean);
  if (new Set(mine).size !== mine.length) fail('two of the same pet in one team ' + mine);
  if (G.pick[a] !== 'zapkit') fail('my pick lost');
  if (!G.pick[mate]) fail('bot mate did not pick');
  // play stage: heroes on the map, view sends my state
  const v = bc.view(G, a);
  if (!v.my || !v.e?.length) fail('play view without my state or things');
  if (v.my.ac !== 60) fail('start acorns should be 60, got ' + v.my.ac);
  // fog: no enemy hero is visible from home at the start
  const enemyHero = v.e.filter(r => r[1] === 0 && r[2] !== G.tm[a]);
  if (enemyHero.length) fail('enemy heroes visible through the fog at the start');
  // structures are always visible
  if (!v.e.some(r => r[1] === 3 && r[2] !== G.tm[a])) fail('enemy beacon should always show');
  // refused moves: teleport report, cast unknown power, buy away from home is allowed at home only
  const me = G.heroOf[a], x0 = me.x;
  bc.act(G, a, { t: 'p', x: (me.x + 40) * Q, z: me.z * Q, f: 0, m: 1 });
  if (me.x !== x0) fail('teleport accepted');
  if (bc.act(G, a, { t: 'c', k: 'z', x: 0, z: 0 })) fail('unknown power cast');
  if (bc.act(G, a, { t: 'buy', k: 'nope' })) fail('unknown item bought');
  if (!bc.act(G, a, { t: 'buy', k: 'snack' })) fail('could not buy a snack at home');
  if (bc.view(G, a).my.ac !== 25) fail('snack should cost 35');
  if (bc.act(G, a, { t: 'ward', x: 0, z: 0 })) fail('planted a seed without seeds');
  if (bc.act(G, 4, { t: 'buy', k: 'snack' })) fail('a bot seat acted');
  // a cast that works sets the cooldown and refuses the second one
  if (!bc.act(G, a, { t: 'c', k: 'q', x: (me.x + 3) * Q, z: me.z * Q })) fail('Q refused');
  if (bc.act(G, a, { t: 'c', k: 'q', x: (me.x + 3) * Q, z: me.z * Q })) fail('Q cast twice without cooldown');
  // E opens at level 2 and R at level 4 (Kuba: powers open with match levels)
  if (bc.act(G, a, { t: 'c', k: 'e', x: (me.x + 3) * Q, z: me.z * Q })) fail('E cast at level 1');
  if (bc.act(G, a, { t: 'c', k: 'r', x: (me.x + 3) * Q, z: me.z * Q })) fail('R cast at level 1');
  me.lv = 2; if (!bc.act(G, a, { t: 'c', k: 'e', x: (me.x + 3) * Q, z: me.z * Q })) fail('E refused at level 2');
  if (bc.act(G, a, { t: 'c', k: 'r', x: (me.x + 3) * Q, z: me.z * Q })) fail('R cast at level 2');
  me.lv = 4; if (!bc.act(G, a, { t: 'c', k: 'r', x: (me.x + 3) * Q, z: me.z * Q })) fail('R refused at level 4');
}

// ----- fly home: standing still floats you home; walking or a hit stops it -----
{
  const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: 'sproutle' }); toPlay(G);
  const me = G.heroOf[0], b = G.map.base[G.tm[0]];
  G.waveAt = now + 1e9; for (const e of G.E) if (e !== me && (e.k === 'h' || e.k === 'c' || e.k === 'w')) e.down = 1e9, e.dead = 1;
  if (bc.act(G, 0, { t: 'home' })) fail('flew home while at home');
  const out = () => { me.x = 5; me.z = 0; // (the Heart shrine itself is solid)
    me.moving = false; me.repAt = now; };
  out(); if (!bc.act(G, 0, { t: 'home' })) fail('fly home refused away from home');
  if (!(bc.view(G, 0).my.fly > 0)) fail('view should show the fly-home countdown');
  step(G, (RECALL - 1) * 1000); if (Math.hypot(me.x - 5, me.z) > .5) fail('flew home too soon');
  step(G, 1500); if (Math.hypot(me.x - b.x, me.z - b.z) > 9) fail('fly home did not bring the pet home');
  out(); bc.act(G, 0, { t: 'home' }); step(G, 1000); bc.act(G, 0, { t: 'p', x: 5.5 * Q, z: 0, f: 0, m: 1 }); step(G, 100);
  if (me.homeAt) fail('walking should stop flying home');
  out(); me.moving = false; bc.act(G, 0, { t: 'home' }); step(G, 500); me.hp -= 1; bc.act(G, 0, { t: 'c', k: 'q', x: 3 * Q, z: 0 });
  if (me.homeAt) fail('a power should stop flying home');
}

// ----- lamp structures: a bay mill pays the team that holds it, a wing watchtower lifts the fog far round it -----
{
  const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: 'sproutle' }); toPlay(G);
  const M = G.map, me = G.heroOf[0], t = G.tm[0];
  G.waveAt = now + 1e9; for (const e of G.E) if (e !== me && e.k === 'h') e.down = 1e9;
  const bay = M.glades.findIndex(q => q.k === 'bay'), wing = M.glades.findIndex(q => q.k === 'wing' && q.t !== t);
  const hold = i => { G.gl[i].own = t; G.gl[i].p = t === 'b' ? 1 : -1; G.gl[i].hold = 99; };
  step(G, 1000); const a0 = me.ac; step(G, 8000); const plain = me.ac - a0;
  hold(bay); const a1 = me.ac; step(G, 8000); const milled = me.ac - a1;
  if (milled - plain < 1.5) fail(`a held bay mill should pay about 2 more acorns in 8 s (plain ${plain}, with mill ${milled})`);
  const q = M.glades[wing], dx = q.x > 0 ? -1 : 1, px = q.x + dx * 14, pz = q.z;
  const seeAt = () => { const ix = Math.floor(px + M.off), iz = Math.floor(pz + M.off); return !!G.vis[t][iz * M.NG + ix]; };
  hold(wing); step(G, 300); if (!seeAt()) fail('a held watchtower should lift the fog 14 m away');
}

// ----- fog of war on lamps: a lamp you can't see shows what you saw there last -----
{
  const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: 'sproutle' }); toPlay(G);
  const M = G.map, me = G.heroOf[0], t = G.tm[0], o = t === 'b' ? 'r' : 'b', oc = o === 'b' ? 1 : 2;
  G.waveAt = now + 1e9; for (const e of G.E) if (e.k === 'h' && e !== me) e.down = 1e9;
  for (const e of G.E) if (e.k === 'm') e.hp = 0;
  step(G, 300); bc.view(G, 0);
  const vis = i => { const q = M.glades[i], ix = Math.floor(q.x + M.off), iz = Math.floor(q.z + M.off); return !!G.vis[t][iz * M.NG + ix]; };
  const i = M.glades.findIndex((q, j) => q.k !== 'home' && q.k !== 'lh' && !G.gl[j].own && !vis(j));
  if (i < 0) fail('map should have an unlit lamp in the mist');
  G.gl[i].own = o; G.gl[i].p = o === 'b' ? 1 : -1; step(G, 300);
  if (bc.view(G, 0).gl[i][1] === oc) fail('a lamp the other team lit in the mist should still look unlit to us');
  if (!bc.view(G, G.tm.indexOf(o)).gl[i][1]) fail('the team that lit it should see it lit');
  me.x = M.glades[i].x + .5; me.z = M.glades[i].z; me.moving = false; step(G, 400);
  if (bc.view(G, 0).gl[i][1] !== oc) fail('walking up to the lamp should show it is theirs');
}

// ----- Light the isle: light a glade that touches ours, not one that doesn't; a cut-off glade dims; no snuffing at the start -----
{
  const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: 'tricerock' }); toPlay(G); // a Bruiser: lights 1.2x
  const M = G.map, me = G.heroOf[0], t = G.tm[0], o = t === 'b' ? 'r' : 'b';
  const v = bc.view(G, 0); if (!v.gl || v.gl.length !== M.glades.length) fail('view should carry every glade');
  const home = M.glades.findIndex(q => q.k === 'home' && q.t === t);
  if (v.gl.filter(g => g[1] === (t === 'b' ? 1 : 2)).length < 3) fail('our Lookouts should hold their glades lit at the start');
  // a glade next to one we hold, with no Lookout on it
  G.waveAt = now + 1e9; for (const e of G.E) if (e.k === 'h' && e !== me) e.down = 1e9; // no parades or bots walking in to help
  { // a lamp's wild guard: no lighting while it stands
    const i = M.glades.findIndex((q, j) => q.k !== 'home' && G.gl[j].own === '' && M.adj[j].some(k => G.gl[k].own === t)), gd = G.E.find(e => e.guard && e.g === i);
    if (!gd) fail('a dark lamp next to our light should have a wild guard');
    if (G.E.some(e => e.guard && (M.glades[e.g].k === 'heart' || M.glades[e.g].k === 'home'))) fail('the Heart and the homes have no guard');
    me.x = M.glades[i].x + 4; me.z = M.glades[i].z; me.moving = false; step(G, 6000); if (G.gl[i].p !== 0) fail('a guarded lamp should not take light');
    noGuards(G); }
  const own = i => M.adj[i].filter(j => M.glades[j].k !== 'home' && G.gl[j].own === t).length;
  const okL = M.glades.map((q, i) => i).filter(i => M.glades[i].k !== 'home' && G.gl[i].own === '' && own(i) > 0).sort((a, b) => own(a) - own(b)), ok = okL.length ? okL[0] : -1;
  const far = M.glades.findIndex((q, i) => q.k !== 'home' && G.gl[i].own === '' && !M.adj[i].some(j => G.gl[j].own === t));
  if (ok < 0 || far < 0) fail('map should have glades next to our light and far from it');
  const standAt = i => { me.x = M.glades[i].x + .5; me.z = M.glades[i].z; me.moving = false; };
  const ac0 = me.ac; standAt(far); step(G, 9000); if (G.gl[far].own === t) fail('lit a glade that does not touch our light');
  standAt(ok); step(G, 3500); if (G.gl[ok].own === t) fail('lighting a glade alone (one lit neighbour) should take about 5 s, not 3.5');
  step(G, 5500); if (G.gl[ok].own !== t) fail('standing 9 s at a post next to our light should light it, p=' + G.gl[ok].p);
  if (!(G.gl[ok].hold > 15)) fail('a freshly lit glade should be held for 20 s');
  if (me.ac <= ac0) fail('light should pay acorns');
  if (bc.view(G, 0).lit[t] < 4) fail('lit count should grow');
  // wild camps don't block lamps: beating one gives a firefly jar, which lights a glade we can light the moment we step in
  { const first = G.E.find(e => e.k === 'c' && e.side === t && !e.buff), pack = G.E.filter(e => e.k === 'c' && e.cg === first.cg);
    if (!PACKS[G.camps[first.cg].pack] || pack.length !== PACKS[G.camps[first.cg].pack].length) fail('a plain camp should hold one of the packs');
    if (G.E.filter(e => e.k === 'c' && e.buff).length !== G.camps.filter(c => c.buff).length) fail('a buff camp is always one keeper');
    for (const camp of pack) { const last = camp === pack[pack.length - 1]; me.x = camp.x + 1.5; me.z = camp.z; camp.hp = 1;
      for (let k = 0; k < 60 && !(camp.dead > 0); k++) { bc.act(G, 0, { t: 'tg', id: camp.id }); now += 50; bc.fast(G, now); me.x = camp.x + 1.5; me.z = camp.z; }
      if (!(camp.dead > 0)) fail('could not beat a wild camp'); else if (!last && me.buffs.jar > 0) fail('the jar should wait for the last of the pack'); else if (last && !(me.buffs.jar > 0)) fail('a beaten camp should give a firefly jar'); }
    const j2 = M.glades.findIndex((q, i) => q.k !== 'home' && G.gl[i].own === '' && M.adj[i].some(j => G.gl[j].own === t && G.gl[j].conn));
    if (j2 < 0) fail('no glade to try a jar on'); else { standAt(j2); step(G, 200); if (G.gl[j2].own !== t) fail('a jar should light a glade at once'); if (me.buffs.jar > 0) fail('a jar is used up'); } }
  // cut it off (take away its neighbours' light) and it dims
  for (const j of M.adj[ok]) if (M.glades[j].k !== 'home') { G.gl[j].own = ''; G.gl[j].p = 0; }
  for (const e of G.E) if (e.k === 't') e.hp = 0;                       // no Lookouts holding glades
  me.x = M.base[t].x; me.z = M.base[t].z;
  step(G, 1000); if (G.gl[ok].conn) fail('a glade cut off from home should show it'); 
  step(G, 30000); if (G.gl[ok].own === t) fail('a glade cut off from home should go dark');
  if (bc.view(G, 0).sn[t] !== 0) fail('no snuffing without light next to their home');
  void home; void o;
}

// ----- Pet Farm unlocks: starters and today's free pets for everyone, other heroes only for owners of that species -----
{
  const free = freeOn(dayOf()), locked = HERO_KEYS.filter(k => !STARTERS.includes(k) && !free.includes(k));
  if (STARTERS.length !== 6 || new Set(STARTERS.map(k => HEROES[k].role)).size !== 6) fail('one starter per role');
  if (free.length !== 2 || free.some(k => STARTERS.includes(k))) fail('two free pets a day, never starters');
  if (freeOn('2026-12-01').join() !== freeOn('2026-12-01').join()) fail('free pets are the same all day');
  if (!locked.length) fail('some heroes should be locked');
  const own = locked[0], look = { el: 'Spark' };
  const G = bc.create([{ ...ppl(1)[0], farm: { [own]: { n: 'Biscuit', look, lv: 9 } } }, { ...ppl(2)[1], farm: null }], { seats: 6 });
  bc.act(G, 0, { t: 'ready' }); bc.act(G, 1, { t: 'ready' }); for (let k = 0; k < 400 && G.stage !== 'pick'; k++) { now += 50; bc.fast(G, now); }
  if (G.stage !== 'pick') fail('two people should reach the pick');
  const v1 = bc.view(G, 1);
  if (!v1.may || v1.may.includes(own) || !STARTERS.every(k => v1.may.includes(k)) || !free.every(k => v1.may.includes(k))) fail('a guest may play starters and free pets only');
  if (bc.act(G, 1, { t: 'hov', v: own })) fail('a guest hovered a locked pet');
  if (bc.act(G, 1, { t: 'lock', v: own })) fail('a guest locked a pet they do not own');
  const v0 = bc.view(G, 0); if (!v0.may.includes(own) || v0.mine?.[own] !== 'Biscuit') fail('an owner may play their own species');
  if (!bc.act(G, 0, { t: 'lock', v: own })) fail('an owner could not lock their own species');
  toPlay(G);
  const pv = bc.view(G, 0).pets; if (!pv || pv[0]?.[0] !== 'Biscuit' || pv[0]?.[1]?.el !== 'Spark' || pv[1] !== null) fail('the view should carry each person\'s own pet look');
}

// ----- a lamp that goes dark gets its wild guard back; no snuffing before MATCH.snuffFrom; a team far behind lights faster -----
{
  const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: 'sproutle' }); toPlay(G);
  const M = G.map, me = G.heroOf[0], t = G.tm[0], o = t === 'b' ? 'r' : 'b', sg = t === 'b' ? 1 : -1;
  G.waveAt = now + 1e9; for (const e of G.E) if (e.k === 'h' && e !== me) e.down = 1e9; for (const e of G.E) if (e.k === 'm') e.hp = 0;
  noGuards(G); for (const g of G.gl) g.gw = 0;
  const i = M.glades.findIndex((q, j) => q.k === 'mid' || q.k === 'wing'); G.gl[i].own = ''; G.gl[i].p = 0;
  me.x = M.base[t].x; me.z = M.base[t].z; step(G, (GUARD.back + 2) * 1000);
  const gd = G.E.find(e => e.guard && e.g === i && !(e.dead > 0));
  if (!gd) fail('a lamp left dark should get its guard back after GUARD.back seconds');
  { // the wild pet stays away while a pet is near the dark lamp (it used to come back in the middle of a capture)
    noGuards(G); for (const g of G.gl) g.gw = 0; me.x = M.glades[i].x + 9; me.z = M.glades[i].z; me.moving = false; step(G, (GUARD.back + 3) * 1000);
    if (G.E.some(e => e.guard && e.g === i && !(e.dead > 0))) fail('the wild guard should not return while a pet is near its lamp');
    // a lamp a team lights gets that team's own guard; the other team cannot dim the lamp while it stands
    G.gl[i].own = t; G.gl[i].p = sg; G.gl[i].hold = 0; step(G, 300);
    const fg = G.E.find(e => e.guard && e.g === i && !(e.dead > 0));
    if (!fg || fg.team !== t) fail('a lit lamp should get a guard of its own team');
    G.gl[i].own = ''; G.gl[i].p = 0; step(G, 300);
    if (G.E.some(e => e.guard && e.g === i && e.team !== 'n' && !(e.dead > 0))) fail('a dark lamp keeps no team guard');
    me.x = M.base[t].x; me.z = M.base[t].z; noGuards(G); for (const g of G.gl) g.gw = 0; step(G, (GUARD.back + 2) * 1000); }
  const near = M.glades.findIndex(q => q.k === 'near'), gn = G.E.find(e => e.guard && e.g === near);
  if (gn && gn.team === 'n' && gd.max <= gn.max) fail('a lamp further out should have a tougher guard than one by home');
  // their home's neighbour is ours, we stand at their Beacon: nothing before snuffFrom, snuffing after it
  noGuards(G); const h = M.glades.findIndex(q => q.k === 'home' && q.t === o);
  for (const e of G.E) if (e.k === 't') e.hp = 0;
  for (let j = 0; j < G.gl.length; j++) if (M.glades[j].k !== 'home') { G.gl[j].own = t; G.gl[j].p = sg; G.gl[j].conn = 1; }
  const B = G.E.find(e => e.k === 'B' && e.team === o); B.dmg = 0; me.max = me.hp = 1e6; me.x = B.x + 3; me.z = B.z; me.moving = false;
  step(G, 4000); if (G.sn[t] > 0) fail('a Beacon should not be snuffed before MATCH.snuffFrom');
  G.playAt -= MATCH.snuffFrom * 1000; me.x = B.x + 3; me.z = B.z; step(G, 3000); if (!(G.sn[t] > 0)) fail('a Beacon should be snuffed after MATCH.snuffFrom, sn=' + G.sn[t]);
  void h;
}

// ----- ultimates: the role gives the shape, the element the effect; a bred pet carries both elements -----
{
  if (new Set(HERO_KEYS.map(k => cdOf(k, 'q'))).size < 3) fail('Q powers should not all share one wait');
  for (const k of Object.keys(SPECIES)) if ((SPECIES[k].el2 || '') !== (EL2[k] || '')) fail('EL2 in rules.js should match the Pet Farm second element of ' + k);
  const seenKinds = new Set();
  for (const hero of HERO_KEYS) { const kind = abOf(hero, 'r'), A = AB[kind], H = HEROES[hero]; if (seenKinds.has(kind)) continue; seenKinds.add(kind);
    if (!A || !A.ult || A.t !== ULT_SHAPE[H.role].t) fail('ultimate shape should follow the role: ' + hero);
    if (!Object.keys(ULT_FX[H.el]).every(f => A[f] > 0)) fail('ultimate effect should follow the element: ' + hero);
    if (powerName(hero, 'r').length !== 2 || powerName(hero, 'r').some(t => !t)) fail('ultimate name ' + hero);
    const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: STARTERS[0] }); toPlay(G);
    const me = G.heroOf[0], t = G.tm[0], M = G.map; me.hero = hero; me.lv = 4;
    G.waveAt = now + 1e9; for (const e of G.E) if (e.k === 'm') e.hp = 0;
    const foes = G.E.filter(e => e.k === 'h' && e.team !== t), pal = G.E.find(e => e.k === 'h' && e.team === t && e !== me);
    me.x = M.base[t].x + (t === 'b' ? 6 : -6); me.z = M.base[t].z; const dx = t === 'b' ? 1 : -1;
    step(G, 300); foes.forEach((e, i) => { e.x = me.x + dx * (1.5 + i); e.z = me.z; e.max = e.hp = 5000; e.rooted = e.slow = e.burn = 0; }); pal.x = me.x + dx; pal.z = me.z + .5; pal.max = 5000; pal.hp = 1000; pal.absorb = 0; me.absorb = 0;
    const far = foes[foes.length - 1], x0 = far.x; if (!bc._cast(G, me, 'r', me.x + dx * 2, me.z, now)) fail(hero + ' ultimate refused');
    if (!foes.every(e => e.hp < 5000)) fail(kind + ' should hit every foe in it');
    if (A.knock && !(Math.abs(far.x - me.x) > Math.abs(x0 - me.x) + .5)) fail(kind + ' should shove foes');
    if (A.burn && !(foes[0].burn > 0)) fail(kind + ' should set foes on fire');
    if (A.root && !(foes[0].rooted > 0)) fail(kind + ' should hold foes');
    if (A.slow && !(foes[0].slow > 0)) fail(kind + ' should slow foes');
    if (A.heal && !(pal.hp > 1000)) fail(kind + ' should heal friends');
    if (A.shield && !((A.t === 'line' ? me : pal).absorb > 0)) fail(kind + ' should shield');
    if (A.zoom && !(me.buffs.zoom > 0)) fail(kind + ' should make the pet quick');
  }
  if (seenKinds.size < 30) fail('expected at least 30 different ultimates, got ' + seenKinds.size);
  // a bred pet counts as both elements; hits on parade and wild pets use their element too; weak hits do less
  const hy = HERO_KEYS.find(k => HEROES[k].el2), A2 = AB[abOf(hy, 'r')]; if (!Object.keys(ULT_FX[HEROES[hy].el2]).every(f => A2[f] > 0)) fail('a bred pet\'s ultimate should carry its second element');
  const G = bc.create(ppl(1), { seats: 6 }); bc.act(G, 0, { t: 'lock', v: STARTERS[0] }); toPlay(G);
  const me = G.heroOf[0], foe = G.E.find(e => e.k === 'h' && e.team !== G.tm[0]); foe.max = foe.hp = 1e6; foe.items = []; me.items = []; me.buffs = {};
  const dmg = (a, b) => { me.hero = a; foe.hero = b; const h0 = foe.hp; bc._hit(G, me, foe, 100, 0, now); return h0 - foe.hp; };
  const by = el => HERO_KEYS.find(k => HEROES[k].el === el && !HEROES[k].el2 && HEROES[k].role !== 'Guardian');
  if (!(dmg(by('Tide'), by('Ember')) > dmg(by('Tide'), by('Tide')))) fail('Tide should hit Ember harder');
  if (!(dmg(by('Ember'), by('Tide')) < dmg(by('Tide'), by('Tide')))) fail('Ember into Tide should be a weak hit');
  // koalith is Stone and Leaf: basic hits and Q are Stone, E is Leaf, the ultimate both; hits into it multiply over both elements
  const kl = 'koalith', pw = (slot, b) => { me.hero = kl; foe.hero = b; me.pw = slot; const h0 = foe.hp; bc._hit(G, me, foe, 100, 0, now); me.pw = false; return h0 - foe.hp; };
  if (HEROES[kl].el !== 'Stone' || HEROES[kl].el2 !== 'Leaf') fail('koalith should be Stone and Leaf');
  const flat = pw('q', by('Tide'));
  if (!(pw('q', by('Spark')) > flat) || !(pw('e', by('Spark')) <= flat)) fail('a bred pet\'s Q carries its first element');
  if (!(pw('e', by('Stone')) > flat) || !(pw('r', by('Stone')) > flat) || !(pw('r', by('Spark')) > flat)) fail('a bred pet\'s E carries its second element and its ultimate both');
  if (!(dmg(by('Ember'), kl) > dmg(by('Tide'), kl))) fail('Ember beats Leaf, so it should hit a Stone and Leaf pet harder');
  if (dmg(by('Leaf'), kl) !== dmg(by('Tide'), kl) && !(dmg(by('Leaf'), kl) > dmg(by('Tide'), kl))) fail('Leaf into Stone and Leaf: strong against Stone');
}

// ----- polished items, the knockout summary and giving up -----
{
  const G = bc.create(ppl(2), { seats: 6 }); bc.act(G, 0, { t: 'ready' }); bc.act(G, 1, { t: 'ready' });
  for (let k = 0; k < 4000 && G.stage !== 'play'; k++) { now += 50; bc.fast(G, now); if (G.stage === 'pick') { bc.act(G, 0, { t: 'lock', v: 'sproutle' }); bc.act(G, 1, { t: 'lock', v: 'tricerock' }); } }
  if (G.stage !== 'play') fail('two people never reached play');
  const me = G.heroOf[0], t = G.tm[0], mate = G.tm[1] === t;
  me.ac = 1000;
  if (bc.act(G, 0, { t: 'buy', k: 'shell2' })) fail('polished an item that is not in the bag');
  if (!bc.act(G, 0, { t: 'buy', k: 'shell' })) fail('could not buy a big item at home');
  const hp1 = me.max, ac1 = me.ac; if (!bc.act(G, 0, { t: 'buy', k: 'shell2' })) fail('could not polish a big item');
  if (ac1 - me.ac !== POLISH || me.items.includes('shell') || !me.items.includes('shell2') || !(me.max > hp1)) fail('polishing costs POLISH, swaps the item and grows its numbers');
  if (ITEMS.charm2) fail('the Element Charm is not polished');
  // knocked out: the summary names who did it
  const foe = G.E.find(e => e.k === 'h' && e.team !== t); me.hp = 5; G.evSent = {};
  foe.x = me.x + 1; foe.z = me.z; bc._hit(G, foe, me, 50, 0, now);
  const rc = bc.view(G, 0).ev.find(e => e.t === 'recap'); if (!rc || rc.r[0][0] !== 'h' + foe.s) fail('a knocked-out pet should get a summary of who hit it');
  // giving up: not before MATCH.ggFrom, and every person on the team has to agree
  if (bc.act(G, 0, { t: 'gg', v: true })) fail('gave up before MATCH.ggFrom');
  G.playAt -= MATCH.ggFrom * 1000;
  if (!bc.act(G, 0, { t: 'gg', v: true })) fail('could not vote to give up');
  if (mate) { if (G.ph === 'end') fail('one vote of two should not end the match'); if (bc.view(G, 1).gg?.[1] !== 2) fail('the team should see the vote'); bc.act(G, 1, { t: 'gg', v: true }); }
  if (G.ph !== 'end' || G.res.win === t) fail('a team that all agreed to give up should lose');
}

// ----- whole bot matches: must end with a winner before the hard cap, quickly enough per tick -----
for (const [seats, bots] of [[6, 'chill'], [6, 'sharp'], [10, 'chill']]) {
  const G = bc.create(ppl(1), { seats, bots, test5: seats === 10 });
  bc.setAway(G, 0, true);
  toPlay(G);
  const t0 = process.hrtime.bigint(); let ticks = 0;
  for (let t = 0; t < (MATCH.cap + 5) * 1000 && G.ph === 'play'; t += 50) { now += 50; bc.fast(G, now); ticks++; if (ticks % 400 === 0) for (let s = 0; s < G.seats.length; s++) bc.view(G, s); }
  if (G.ph !== 'end' || !G.res) fail(`${seats}-seat ${bots} bot match did not end`);
  const res = bc.results(G);
  if (res.length !== seats) fail('results for every seat');
  for (let i = 0; i < seats; i++) if (res[i].place !== (G.tm[i] === G.res.win ? 1 : 2)) fail('winners 1st, others 2nd');
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / ticks;
  const mins = (G.res.t / 60000).toFixed(1);
  if (ms > 3) fail(`ticks too slow: ${ms.toFixed(2)} ms`);
  console.log(`  ${seats} seats ${bots}: ${G.res.win} won after ${mins} min, ${ms.toFixed(2)} ms a tick`);
}

Date.now = realNow;
void HEROES; void LOAD_MS;
console.log('beacon ok');
