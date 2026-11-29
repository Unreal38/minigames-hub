// Beacon Brawl test: options, teams and seats, the teams and pick stages (hidden enemy picks, one pet per team),
// moves the server refuses, fog in the view, and whole bot matches on a fake clock that must end with a winner.
import * as bc from '../server/games/beacon.js';
import { HEROES, HERO_KEYS, MATCH, PICK_MS, LOAD_MS, Q } from '../public/games/beacon/rules.js';
import { SPECIES } from '../public/games/farm/data.js';

const fail = m => { console.error('FAIL', m); process.exit(1); };
const realNow = Date.now; let now = realNow(); Date.now = () => now;
const ppl = n => Array.from({ length: n }, (_, k) => ({ id: 'p' + k, name: 'P' + k, color: '#ff8fab', av: [k] }));
const step = (G, ms) => { for (let t = 0; t < ms && G.ph === 'play'; t += 50) { now += 50; bc.fast(G, now); } };
const toPlay = G => { for (let t = 0; t < PICK_MS + 60000 && G.stage !== 'play'; t += 50) { now += 50; bc.fast(G, now); } if (G.stage !== 'play') fail('never reached play, stuck in ' + G.stage); };

// ----- options -----
{
  const o = bc.cleanOpts({ seats: 7, bots: 'mean' });
  if (o.seats !== 6 || o.bots !== 'chill') fail('bad options not cleaned ' + JSON.stringify(o));
  const g = bc.cleanOpts({ seats: 10, bots: 'sharp' });
  if (g.seats !== 10 || g.bots !== 'sharp') fail('good options lost');
  for (const k of HERO_KEYS) if (!SPECIES[k]) fail('hero is not a Pet Farm pet: ' + k);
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
  const big = bc.create(ppl(7), { seats: 6 });
  if (big.seats.length !== 10 || big.size !== 5) fail('7 people need the 5v5 table');
  // switch team: swaps with a bot on the other side
  const s = 0, other = H.tm[s] === 'b' ? 'r' : 'b';
  if (!bc.act(H, s, { t: 'team', v: other }) || H.tm[s] !== other) fail('team switch refused');
  if (H.tm.filter(t => t === 'b').length !== 3) fail('team switch broke the team sizes');
}

// ----- the pick: enemy picks hidden, one pet per team, bots pick, then load and play -----
{
  const G = bc.create(ppl(2), { seats: 6 });
  bc.act(G, 0, { t: 'ready' }); bc.act(G, 1, { t: 'ready' });
  for (let t = 0; t < 2000 && G.stage === 'teams'; t += 50) { now += 50; bc.fast(G, now); }
  if (G.stage !== 'pick') fail('everyone ready should start the pick, got ' + G.stage);
  const a = 0, b = 1; if (G.tm[a] === G.tm[b]) fail('the two people should be on different teams');
  bc.act(G, a, { t: 'hov', v: 'zapkit' });
  if (!bc.act(G, a, { t: 'lock', v: 'zapkit' })) fail('lock refused');
  if (bc.act(G, a, { t: 'lock', v: 'mossbun' })) fail('locked twice');
  const vb = bc.view(G, b);
  if (vb.pk[a][0] !== '' || vb.pk[a][1] !== 1) fail('the other team should see that I locked, not what: ' + JSON.stringify(vb.pk[a]));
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
}

// ----- whole bot matches: must end with a winner before the hard cap, quickly enough per tick -----
for (const [seats, bots] of [[6, 'chill'], [6, 'sharp'], [10, 'chill']]) {
  const G = bc.create(ppl(1), { seats, bots });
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
